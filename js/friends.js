// Kamarádi: jednou se telefony spárují kódem, pak si při každém otevření aplikace samy vymění hry (WebRTC přes PeerJS).
// Data jdou přímo z telefonu do telefonu, nikde se neukládají. Spojit se dá jen telefon, který je v seznamu kamarádů.
import { loadPeer } from './net.js';

const PRE = 'sipky-fr-v1-', PAIR = 'sipky-pair-v1-';
const KEY = 'sipky.friends', DEV = 'sipky.dev';
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

// tajné id tohoto telefonu (32 hex znaků) – kdo ho nezná, nemůže se připojit
export function myId() {
  let d = localStorage.getItem(DEV);
  if (!/^[0-9a-f]{32}$/.test(d || '')) { d = hex(16); localStorage.setItem(DEV, d); }
  return d;
}
export function loadFriends() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function saveFriends(f) { localStorage.setItem(KEY, JSON.stringify(f)); }
function upsert(id, patch) {
  const f = loadFriends(), e = f.find(x => x.id === id);
  if (e) Object.assign(e, patch); else f.push({ id, name: 'Kamarád', added: Date.now(), last: 0, ...patch });
  saveFriends(f);
}
const cleanName = n => String(n || '').trim().slice(0, 24) || 'Kamarád';
const HEX64 = /^[0-9a-f]{64}$/;
// profily od kamaráda: jen jméno, barva a sady šipek, vše zkontrolované
const cleanProfs = l => Array.isArray(l) ? l.slice(0, 8).map(p => p && typeof p === 'object' && String(p.name || '').trim() ? {
  name: cleanName(p.name), color: /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#e8e8e8',
  darts: Array.isArray(p.darts) ? p.darts.slice(0, 6).filter(d => d && d.id != null && d.name).map(d => ({ id: String(d.id).slice(0, 24), name: String(d.name).slice(0, 24) })) : [],
  dart: p.dart != null ? String(p.dart).slice(0, 24) : null,
} : null).filter(Boolean) : null;
// důkaz znalosti společného tajemství (HMAC-SHA256); tajemství samo po síti nikdy nejde
async function proof(sec, msg) {
  const k = await crypto.subtle.importKey('raw', new Uint8Array(sec.match(/../g).map(h => parseInt(h, 16))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg))), b => b.toString(16).padStart(2, '0')).join('');
}
const secOf = id => (loadFriends().find(f => f.id === id) || {}).sec;

export class Friends {
  // myName(), getKeys(), getRecords(keysTheyHave), onRecords(records, name) -> počet nových, onDelete(keys), onChange(), onPaired(name)
  constructor(o) {
    Object.assign(this, { onChange() { }, onPaired() { }, onDelete() { } }, o);
    this.conns = new Map(); this.peer = null; this.pairPeer = null; this.online = false; this.err = '';
  }
  async start() {
    if (!loadFriends().length && !this.peer) return;
    if (this.peer && !this.peer.destroyed) {
      if (this.peer.disconnected) try { this.peer.reconnect(); } catch { }
      this.dial(); return;
    }
    await loadPeer();
    const p = this.peer = new window.Peer(PRE + myId());
    p.on('open', () => { this.online = true; this.err = ''; this.onChange(); this.dial(); });
    p.on('connection', c => {
      const id = c.peer.slice(PRE.length);
      if (!c.peer.startsWith(PRE) || !secOf(id)) { c.close(); return; }
      this.attach(id, c, false);
    });
    p.on('disconnected', () => { this.online = false; this.onChange(); setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch { } }, 3000); });
    p.on('error', e => {
      if (e.type === 'peer-unavailable') return; // kamarád teď nemá aplikaci otevřenou
      this.err = e.type === 'unavailable-id' ? 'Aplikace je otevřená ještě v jiném okně' : String(e.message || e.type);
      this.onChange();
    });
    clearInterval(this.timer); this.timer = setInterval(() => this.dial(), 30000);
  }
  dial() {
    if (!this.peer || !this.peer.open) return;
    for (const f of loadFriends()) if (f.sec && !this.conns.has(f.id)) this.attach(f.id, this.peer.connect(PRE + f.id, { reliable: true }), true);
  }
  attach(id, c, out) {
    c.on('open', () => {
      const ex = this.conns.get(id);
      if (ex && ex !== c && ex.open) {
        // oba se vytočili naráz: nechá se spojení, které vytočil telefon s menším id
        if (out !== (myId() < id)) { c.close(); return; }
        try { ex.close(); } catch { }
      }
      this.conns.set(id, c);
      // nejdřív se oba prokážou společným tajemstvím ze spárování, teprve pak se vyměňují data
      c.authed = false; c.nonce = hex(16);
      c.send({ t: 'auth', n: c.nonce });
      setTimeout(() => { if (!c.authed) try { c.close(); } catch { } }, 15000);
    });
    c.on('data', m => this.data(id, c, m));
    const drop = () => { if (this.conns.get(id) === c) { this.conns.delete(id); this.onChange(); } };
    c.on('close', drop); c.on('error', drop);
  }
  data(id, c, m) {
    if (!m || typeof m !== 'object') return;
    const sec = secOf(id);
    if (!sec) { try { c.close(); } catch { } return; }
    if (m.t === 'auth' && /^[0-9a-f]{32}$/.test(m.n || '')) {
      proof(sec, `${m.n}|${myId()}`).then(h => c.send({ t: 'proof', h }));
      return;
    }
    if (m.t === 'proof') {
      proof(sec, `${c.nonce}|${id}`).then(h => {
        if (h !== m.h) { this.err = 'Neověřené spojení odmítnuto'; try { c.close(); } catch { } this.onChange(); return; }
        if (c.authed) return;
        c.authed = true;
        c.send({ t: 'hello', name: this.myName(), keys: this.getKeys(), profs: this.myProfs ? this.myProfs() : [] });
        if (this.onAuthed) this.onAuthed(id);
        this.onChange();
      });
      return;
    }
    if (!c.authed) return;
    if (m.t === 'hello') {
      const profs = cleanProfs(m.profs);
      upsert(id, profs ? { name: cleanName(m.name), profs } : { name: cleanName(m.name) });
      const recs = this.getRecords(new Set(Array.isArray(m.keys) ? m.keys : []));
      c.send({ t: 'recs', records: recs });
      this.onChange();
    } else if (m.t === 'recs' && Array.isArray(m.records)) {
      const f = loadFriends().find(x => x.id === id);
      upsert(id, { last: Date.now() });
      if (m.records.length) this.onRecords(m.records, f ? f.name : 'Kamarád');
      this.onChange();
    } else if (m.t === 'profs') { const profs = cleanProfs(m.profs); if (profs) { upsert(id, { profs }); this.onChange(); } }
    else if (m.t === 'del' && Array.isArray(m.keys)) this.onDelete(m.keys.map(String));
    else if (typeof m.t === 'string' && m.t[0] === 'm' && this.onMessage) this.onMessage(id, m);
  }
  sendTo(id, msg) { const c = this.conns.get(id); if (c && c.authed) { try { c.send(msg); return true; } catch { } } return false; }
  nameOf(id) { const f = loadFriends().find(x => x.id === id); return f ? f.name : 'Kamarád'; }
  send(msg) { for (const c of this.conns.values()) if (c.authed) try { c.send(msg); } catch { } }
  isOn(id) { const c = this.conns.get(id); return !!(c && c.authed); }
  get onlineCount() { return [...this.conns.values()].filter(c => c.authed).length; }
  remove(id) {
    saveFriends(loadFriends().filter(f => f.id !== id));
    const c = this.conns.get(id); if (c) try { c.close(); } catch { }
    this.conns.delete(id); this.onChange();
  }

  // párování: jeden telefon ukáže kód, druhý ho opíše
  async pairHost() {
    await loadPeer();
    this.stopPair();
    const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b % 10).join('');
    const p = this.pairPeer = new window.Peer(PAIR + code);
    this.pairCode = code;
    p.on('connection', c => c.on('data', m => {
      if (!m || m.t !== 'pair' || !/^[0-9a-f]{32}$/.test(m.id || '') || m.id === myId()) return;
      const sec = hex(32); // společné tajemství, jde jen šifrovaným spojením mezi telefony
      c.send({ t: 'pair', id: myId(), name: this.myName(), sec });
      this.paired(m.id, m.name, sec);
      setTimeout(() => this.stopPair(), 2000);
    }));
    p.on('error', e => { this.err = e.type === 'unavailable-id' ? 'Kód je obsazený, zkus znovu' : String(e.message || e.type); this.onChange(); });
    return code;
  }
  async pairJoin(code) {
    await loadPeer();
    this.stopPair();
    return new Promise((res, rej) => {
      const p = this.pairPeer = new window.Peer();
      const fail = msg => { this.stopPair(); rej(new Error(msg)); };
      const to = setTimeout(() => fail('Nepodařilo se spojit, zkus to znovu'), 20000);
      p.on('error', e => { clearTimeout(to); fail(e.type === 'peer-unavailable' ? 'Telefon s tímhle kódem nenalezen' : String(e.message || e.type)); });
      p.on('open', () => {
        const c = p.connect(PAIR + code, { reliable: true });
        c.on('open', () => c.send({ t: 'pair', id: myId(), name: this.myName() }));
        c.on('data', m => {
          if (!m || m.t !== 'pair' || !/^[0-9a-f]{32}$/.test(m.id || '') || !HEX64.test(m.sec || '')) return;
          clearTimeout(to);
          this.paired(m.id, m.name, m.sec);
          setTimeout(() => this.stopPair(), 1000);
          res(cleanName(m.name));
        });
      });
    });
  }
  paired(id, name, sec) {
    const old = this.conns.get(id); if (old) try { old.close(); } catch { }
    this.conns.delete(id);
    upsert(id, { name: cleanName(name), sec });
    this.onPaired(cleanName(name));
    this.start().catch(() => { });
    setTimeout(() => this.dial(), 1500);
  }
  stopPair() { if (this.pairPeer) try { this.pairPeer.destroy(); } catch { } this.pairPeer = null; this.pairCode = null; }
}
