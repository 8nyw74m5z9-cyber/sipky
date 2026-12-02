// Propojení dvou telefonů přes WebRTC (PeerJS). Hlavní telefon = hostitel, druhý = kamera.
const PREFIX = 'sipky-rs-v1-';
let loading = null;
export function loadPeer() {
  if (window.Peer) return Promise.resolve();
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = res; s.onerror = () => { loading = null; rej(new Error('Nepodařilo se načíst PeerJS (je internet?)')); };
    document.head.appendChild(s);
  });
  return loading;
}

export class Link {
  constructor({ onMessage, onStatus }) {
    this.onMessage = onMessage || (() => {}); this.onStatus = onStatus || (() => {});
    this.conns = new Map(); this.peer = null; this.role = null; this.code = null;
  }
  async host(code) {
    await loadPeer();
    this.close();
    this.role = 'host'; this.code = code;
    this.peer = new window.Peer(PREFIX + code);
    this.peer.on('open', () => this.onStatus({ state: 'waiting' }));
    this.peer.on('error', e => this.onStatus({ state: 'error', error: e.type === 'unavailable-id' ? 'Kód je obsazený, zkus jiný' : String(e.message || e.type) }));
    this.peer.on('connection', c => {
      let id = 'r1'; if (this.conns.has('r1')) id = 'r2'; if (this.conns.has('r2') && this.conns.has('r1')) { c.close(); return; }
      this.attach(id, c);
    });
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch { } });
  }
  async join(code) {
    await loadPeer();
    this.close();
    this.role = 'camera'; this.code = code;
    this.peer = new window.Peer();
    this.peer.on('error', e => this.onStatus({ state: 'error', error: e.type === 'peer-unavailable' ? 'Hlavní telefon s tímto kódem nenalezen' : String(e.message || e.type) }));
    this.peer.on('open', () => {
      const c = this.peer.connect(PREFIX + code, { reliable: true });
      this.attach('host', c);
    });
  }
  attach(id, c) {
    c.on('open', () => { this.conns.set(id, c); this.onStatus({ state: 'connected', id, count: this.conns.size }); });
    c.on('data', d => this.onMessage(d, id));
    c.on('close', () => { this.conns.delete(id); this.onStatus({ state: 'disconnected', id, count: this.conns.size }); });
    c.on('error', () => { this.conns.delete(id); this.onStatus({ state: 'disconnected', id, count: this.conns.size }); });
  }
  send(msg, to) {
    for (const [id, c] of this.conns) if (!to || to === id) { try { c.send(msg); } catch { } }
  }
  get connected() { return this.conns.size > 0; }
  close() {
    for (const c of this.conns.values()) try { c.close(); } catch { }
    this.conns.clear();
    if (this.peer) try { this.peer.destroy(); } catch { }
    this.peer = null;
  }
}
