import { boardSVG, marksSVG, makeDart, dartLabel, dartValue, regionCenter, wedgePath, R, ORDER, pointAt, MISS } from './board.js';
import { CameraUnit, CAL_POINTS, defaultCalPoints, listCameras } from './camera.js';
import { Fusion } from './detector.js';
import { solveH, apply } from './homography.js';
import { GAMES, newGame, addDart, nextTurn, gameName, turnTotal, hint, renderScore, announce } from './games.js';
import { saveGame, knownPlayers, playerStats, removeRecord, loadHistory, deletePlayer } from './stats.js';
import { Link } from './net.js';
import { SimWorld, SimCamera } from './sim.js';

// ---------- úložiště ----------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
};
const settings = Object.assign({ voice: true, sound: true, useCam: true, source: 'camera', deviceId: null }, LS.get('sipky.settings', {}));
const saveSettings = () => LS.set('sipky.settings', settings);
let cal = LS.get('sipky.cal', null);
let setup = LS.get('sipky.setup', { type: 'x01', opts: {}, players: ['Hráč 1'] });
let game = LS.get('sipky.current', null);
let undo = [];
let screen = 'home';
let editSlot = null;
let kp = { open: false, mult: 1 };
let statsPlayer = null;
let showPreview = false;

const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(t, ms = 2200) {
  const el = document.getElementById('toast');
  el.textContent = t; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms);
}

// ---------- zvuk a hlas ----------
let actx = null;
function unlockAudio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { } }
  if (actx && actx.state === 'suspended') actx.resume();
  if (window.speechSynthesis && !unlockAudio.done) { unlockAudio.done = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
}
function beep(freq = 880, dur = 0.08) {
  if (!settings.sound || !actx) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.value = freq; g.gain.value = 0.15;
  o.connect(g); g.connect(actx.destination);
  o.start(); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur); o.stop(actx.currentTime + dur + 0.02);
}
let czVoice = null;
function say(t) {
  if (!settings.voice || !t || !window.speechSynthesis) return;
  if (!czVoice) czVoice = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('cs')) || null;
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'cs-CZ'; u.rate = 1.05; if (czVoice) u.voice = czVoice;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

// ---------- obrazovka nezhasne ----------
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (screen === 'game' || role === 'camera')) keepAwake(true); });

// ---------- kamera ----------
let cam = null, simWorld = null, sim = null;
const detections = []; // poslední detekce pro zobrazení
let role = 'main'; // 'main' | 'camera'
let link = null;
const remotes = {}; // id -> {ready, fps, t}
let linkStatus = '';
let remoteInfo = '';

function slimEv(ev) { return ev.type === 'dart' ? { type: 'dart', tip: ev.tip, axis: ev.axis, len: ev.len } : { type: ev.type }; }

function onLocalEvent(ev) {
  if (ev.type === 'dart') { detections.push({ tip: ev.tip, t: Date.now() }); if (detections.length > 6) detections.shift(); }
  if (role === 'camera') {
    if (link) link.send({ type: 'ev', ev: slimEv(ev) });
    if (ev.type === 'dart') { const d = makeDart(ev.tip[0], ev.tip[1]); lastCamText = dartLabel(d); beep(990); }
    else if (ev.type === 'takeout') lastCamText = 'Šipky vytaženy';
    if (screen === 'calib') updateCalibStatus();
    return;
  }
  fusion.push('local', ev);
}
let lastCamText = '';

const fusion = new Fusion((tip, evs) => {
  const d = makeDart(tip[0], tip[1], 'cam');
  if (screen === 'game' && game && !game.over) registerDart(d, true);
  else { lastCamText = dartLabel(d) + (evs.length > 1 ? ` (${evs.length} kamery)` : ''); beep(990); if (screen === 'calib') updateCalibStatus(); }
}, (ev) => {
  if (screen === 'calib') { lastCamText = ev.type === 'takeout' ? 'Šipky vytaženy' : 'Změna obrazu'; updateCalibStatus(); }
  if (screen !== 'game' || !game || game.over) return;
  if (ev.type === 'takeout' && (game.turn.length > 0 || game.turnDone || game.legOver)) doNext(true);
  else if (ev.type === 'change' && (game.turnDone || game.legOver)) doNext(true);
});
setInterval(() => fusion.tick(), 150);

function updateSources() {
  const s = new Set();
  if (role === 'main' && settings.useCam && cam && cam.ready && cam.running) s.add('local');
  for (const [id, r] of Object.entries(remotes)) if (r.ready) s.add(id);
  fusion.sources = s;
}

async function ensureCamera() {
  if (!cam) cam = new CameraUnit('local', onLocalEvent);
  if (!cam.source) {
    if (settings.source === 'sim') {
      simWorld = new SimWorld();
      sim = new SimCamera(simWorld, { pos: [-520, 300, 950] });
      cam.useSource(sim.canvas, () => sim.render());
      if (!cal || !cal.sim) { cal = { pts: sim.calibPoints(1), side: 'auto', sens: 0.5, sim: true }; LS.set('sipky.cal', cal); }
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Prohlížeč nepovoluje kameru (je potřeba https).');
      await cam.startVideo(settings.deviceId);
      if (cal && cal.sim) cal = null;
    }
  }
  if (!cal) cal = { pts: defaultCalPoints(cam.srcW, cam.srcH), side: 'auto', sens: 0.5, fresh: true };
  cam.setCalibration(cal);
  return cam;
}
function stopCamera() {
  if (cam) { cam.stop(); cam.stopVideo(); }
  sim = null; simWorld = null;
  updateSources();
}
async function startDetection() {
  try {
    await ensureCamera();
    if (cal && !cal.fresh && cam.ready) { if (!cam.running) cam.start(10); }
  } catch (e) { toast('Kamera: ' + e.message, 4000); }
  updateSources();
}

// ---------- propojení telefonů ----------
function setupLink() {
  if (link) return link;
  link = new Link({
    onStatus: st => {
      if (st.state === 'error') linkStatus = 'Chyba: ' + st.error;
      else if (st.state === 'waiting') linkStatus = 'Čekám na druhý telefon…';
      else if (st.state === 'connected') { linkStatus = role === 'camera' ? 'Připojeno k hlavnímu telefonu' : `Připojené kamery: ${st.count}`; if (role === 'camera') sendCamStatus(); }
      else if (st.state === 'disconnected') { linkStatus = role === 'camera' ? 'Odpojeno' : `Připojené kamery: ${st.count}`; delete remotes[st.id]; updateSources(); }
      if (screen === 'link' || screen === 'calib') render();
      else if (screen === 'game') renderGame();
    },
    onMessage: (m, id) => {
      if (!m || typeof m !== 'object') return;
      if (role === 'main') {
        if (m.type === 'status') { remotes[id] = { ready: !!m.ready, fps: m.fps, t: Date.now() }; updateSources(); if (screen === 'link') render(); else if (screen === 'game') updateCamChips(); }
        else if (m.type === 'ev' && m.ev) { if (remotes[id]) remotes[id].t = Date.now(); fusion.push(id, m.ev); }
      } else if (m.type === 'info') { remoteInfo = String(m.text || ''); if (screen === 'calib') updateCalibStatus(); }
    },
  });
  return link;
}
function sendCamStatus() { if (role === 'camera' && link) link.send({ type: 'status', ready: !!(cam && cam.ready && cam.running && cal && !cal.fresh), fps: cam ? cam.fps : 0 }); }
setInterval(sendCamStatus, 2000);
function sendInfo() {
  if (role !== 'main' || !link || !link.connected || !game) return;
  const p = game.players[game.cur];
  link.send({ type: 'info', text: game.over ? 'Konec hry' : `Hází: ${p.name} · ${gameName(game)}` });
}

// ---------- hra ----------
function persist() { LS.set('sipky.current', game && !game.over ? game : null); }
function pushUndo() { undo.push(JSON.stringify(game)); if (undo.length > 300) undo.shift(); }

function registerDart(d, fromCam) {
  if (!game || game.over) return;
  pushUndo();
  const r = addDart(game, d);
  if (r.ignored) { undo.pop(); return; }
  if (fromCam) beep(d.mult === 0 ? 300 : d.mult === 3 ? 1320 : d.mult === 2 ? 1100 : 900);
  if (game.turnDone) say(announce(game, r));
  afterChange();
}
function doNext(auto) {
  if (!game || game.over) return;
  pushUndo();
  const was = game.turnDone || game.legOver;
  nextTurn(game);
  if (!was) say(announce(game, game.lastResult));
  else if (auto) beep(600, 0.12);
  afterChange();
}
function afterChange() {
  editSlot = null;
  if (game.over && !game.saved) { saveGame(game); game.saved = true; }
  persist(); renderGame(); sendInfo();
}
function doUndo() {
  if (!undo.length) { toast('Není co vrátit'); return; }
  const wasSaved = game && game.saved;
  game = JSON.parse(undo.pop());
  if (wasSaved && !game.over) { removeRecord(game.started); game.saved = false; }
  editSlot = null; persist(); renderGame(); sendInfo();
}
function findTurnStart() {
  for (let j = undo.length - 1; j >= 0; j--) {
    const s = JSON.parse(undo[j]);
    if (s.turnNo === game.turnNo && s.turn.length === 0 && !s.turnDone) return undo[j];
    if (s.turnNo === game.turnNo - 1 && (s.turnDone || s.legOver)) return undo[j];
    if (s.turnNo < game.turnNo - 1) break;
  }
  return null;
}
function replaceDart(i, d) {
  const base = findTurnStart();
  if (!base) { toast('Tento hod už nejde upravit, použij Zpět'); return; }
  const darts = game.turn.map(x => ({ ...x }));
  darts[i] = d;
  pushUndo();
  const g = JSON.parse(base);
  let first = true;
  for (const dd of darts) {
    if (!first && (g.turnDone || g.over)) break; // tah skončil dřív (přes / výhra)
    addDart(g, dd); first = false;
  }
  if (g.over && !g.saved) { saveGame(g); g.saved = true; }
  game = g;
  say(game.turnDone ? announce(game, game.lastResult) : '');
  afterChange();
}
function input(d) {
  unlockAudio();
  if (editSlot != null && editSlot < game.turn.length) replaceDart(editSlot, d);
  else registerDart(d, false);
}

function startGame(type, players, opts) {
  game = newGame(type, players, opts);
  undo = []; editSlot = null;
  persist();
  go('game');
  say(`${gameName(game)}. Začíná ${game.players[0].name}`);
}

// ---------- navigace ----------
function go(s) {
  if (screen === 'calib' && s !== 'calib') stopCalibLoop();
  screen = s;
  if (s === 'game') { keepAwake(true); if (settings.useCam && role === 'main') startDetection(); }
  else if (s === 'calib') { /* spouští se v render */ }
  else if (role !== 'camera') keepAwake(false);
  render();
  window.scrollTo(0, 0);
}

function render() {
  if (role === 'camera' && screen !== 'link' && screen !== 'calib') screen = 'calib';
  ({ home: renderHome, setup: renderSetup, game: renderGame, calib: renderCalib, stats: renderStats, link: renderLink, settings: renderSettings })[screen]();
}

// ---------- domů ----------
function renderHome() {
  const calOk = cal && !cal.fresh;
  app.innerHTML = `<div class="home">
    <div class="logo">${boardSVG()}<h1>Šipky</h1></div>
    <div class="menu">
      ${game && !game.over ? `<button class="btn primary" data-act="resume">▶ Pokračovat: ${esc(gameName(game))}</button>` : ''}
      <button class="btn ${game && !game.over ? '' : 'primary'}" data-act="go" data-to="setup">Nová hra</button>
      <button class="btn" data-act="go" data-to="calib">📷 Kamera a kalibrace ${calOk ? '<span class="ok">✓</span>' : '<span class="warn">nezkalibrováno</span>'}</button>
      <button class="btn" data-act="go" data-to="link">📱 Druhý telefon ${link && link.connected ? '<span class="ok">připojeno</span>' : ''}</button>
      <button class="btn" data-act="go" data-to="stats">📊 Statistiky</button>
      <button class="btn" data-act="go" data-to="settings">⚙ Nastavení</button>
    </div>
  </div>`;
}

// ---------- nastavení hry ----------
function renderSetup() {
  const E = GAMES[setup.type];
  const opts = { ...E.defaults, ...(setup.optsByType?.[setup.type] || {}) };
  const known = knownPlayers().filter(n => !setup.players.includes(n));
  let h = `<div class="page"><header class="bar"><button class="ic" data-act="go" data-to="home">‹</button><h2>Nová hra</h2></header>
  <h3>Hra</h3><div class="games">`;
  for (const [k, g] of Object.entries(GAMES)) h += `<button class="gcard ${k === setup.type ? 'sel' : ''}" data-act="settype" data-type="${k}">${esc(g.title)}</button>`;
  h += `</div>`;
  if (E.options.length) {
    h += `<h3>Možnosti</h3>`;
    for (const o of E.options) {
      h += `<div class="opt"><span>${esc(o.label)}</span><div class="seg">`;
      for (const [v, l] of o.values) h += `<button class="${opts[o.key] === v ? 'sel' : ''}" data-act="setopt" data-key="${o.key}" data-val='${JSON.stringify(v)}'>${esc(l)}</button>`;
      h += `</div></div>`;
    }
  }
  h += `<h3>Hráči (pořadí hodu)</h3><div class="players">`;
  setup.players.forEach((n, i) => {
    h += `<div class="prow"><span class="pn">${i + 1}.</span><input value="${esc(n)}" data-pi="${i}" class="pname">
      <button class="ic" data-act="pup" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button class="ic" data-act="pdel" data-i="${i}" ${setup.players.length <= 1 ? 'disabled' : ''}>✕</button></div>`;
  });
  h += `<button class="btn small" data-act="padd">+ Přidat hráče</button>`;
  if (known.length) h += `<div class="chips">${known.slice(0, 12).map(n => `<button class="chip" data-act="pknown" data-name="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`;
  h += `</div><button class="btn primary big" data-act="start">Začít hru</button></div>`;
  app.innerHTML = h;
}

// ---------- hra ----------
function targetHighlight(g) {
  const p = g.players[g.cur];
  let seg = null, mult = 0;
  if (g.type === 'atc' || g.type === 'doubles') {
    const seq = [...Array(20)].map((_, i) => i + 1).concat(g.opts.bull ? [25] : []);
    seg = seq[p.pos]; mult = g.opts.mode === 'double' ? 2 : g.opts.mode === 'triple' ? 3 : g.opts.mode === 'single' ? 1 : 0;
  } else if (g.type === 'bobs27') {
    const s = [...Array(20)].map((_, i) => i + 1).concat(25); seg = s[p.idx]; mult = 2;
  } else if (g.type === 'shanghai') { seg = g.round; mult = 0; }
  if (!seg) return '';
  if (seg === 25) return `<circle class="tg" r="${mult === 2 ? R.bullIn : R.bullOut}"/>`;
  const a = ORDER.indexOf(seg) * 18;
  const rings = mult === 2 ? [[R.dblIn, R.dblOut]] : mult === 3 ? [[R.trebIn, R.trebOut]] : mult === 1 ? [[R.bullOut, R.trebIn], [R.trebOut, R.dblIn]] : [[R.bullOut, R.dblOut]];
  return rings.map(([r1, r2]) => `<path class="tg" d="${wedgePath(r1, r2, a - 9, a + 9)}"/>`).join('');
}

function camChipsHTML() {
  if (role !== 'main') return '';
  const chips = [];
  if (settings.useCam) {
    const ok = cam && cam.ready && cam.running;
    chips.push(`<span class="chip ${ok ? 'on' : 'off'}" data-act="go" data-to="calib">📷 ${ok ? (settings.source === 'sim' ? 'sim' : '✓') : (cal && !cal.fresh ? '…' : 'kalibrovat')}</span>`);
  }
  for (const [id, r] of Object.entries(remotes)) chips.push(`<span class="chip ${r.ready ? 'on' : 'off'}">📱${id.slice(1)} ${r.ready ? '✓' : '…'}</span>`);
  return chips.join('');
}
function updateCamChips() { const el = document.querySelector('.camchips'); if (el) el.innerHTML = camChipsHTML(); }

function renderGame() {
  if (screen !== 'game') return;
  if (!game) { go('home'); return; }
  const g = game, p = g.players[g.cur];
  const turnMarks = marksSVG(g.turn.map(d => d.x == null ? d : d));
  const slots = [0, 1, 2].map(i => {
    const d = g.turn[i];
    const lab = d ? dartLabel(d) : '';
    return `<button class="slot ${d ? 'has' : ''} ${d && d.bust ? 'bust' : ''} ${editSlot === i ? 'edit' : ''} ${d && d.src === 'cam' ? 'cam' : ''}" data-act="slot" data-i="${i}" ${d ? '' : 'disabled'}>${lab || '–'}</button>`;
  }).join('');
  const total = turnTotal(g);
  const busted = g.turn.some(d => d.bust);
  const hn = hint(g);
  let overlay = '';
  if (g.over) {
    const w = g.winner != null ? g.players[g.winner].name : null;
    overlay = `<div class="overlay"><div class="dlg"><h2>${g.msg ? esc(g.msg) + '<br>' : ''}${w ? '🏆 ' + esc(w) : 'Konec hry'}</h2>
      ${renderScore(g)}
      <div class="row"><button class="btn primary" data-act="rematch">Odveta</button><button class="btn" data-act="undo">↶ Zpět</button></div>
      <div class="row"><button class="btn" data-act="gostats">Statistiky</button><button class="btn" data-act="endgame">Domů</button></div></div></div>`;
  } else if (g.legOver) {
    overlay = `<div class="banner">${esc(g.msg || 'Leg')} <button class="btn small primary" data-act="next">Další leg ›</button></div>`;
  }
  const kpHTML = kp.open ? `<div class="keypad">
      <div class="kprow">${[1, 2, 3].map(m => `<button class="${kp.mult === m ? 'sel' : ''}" data-act="kpm" data-m="${m}">${m === 1 ? 'Single' : m === 2 ? 'Double' : 'Treble'}</button>`).join('')}</div>
      <div class="kpgrid">${[...Array(20)].map((_, i) => `<button data-act="kpn" data-n="${i + 1}">${i + 1}</button>`).join('')}
      <button data-act="kpn" data-n="25">${kp.mult === 2 ? 'Bull' : '25'}</button><button data-act="kpn" data-n="0">Mimo</button></div></div>` : '';
  app.innerHTML = `<div class="game">
    <header class="gbar"><button class="ic" data-act="menu">☰</button>
      <div class="gtitle">${esc(gameName(g))}${g.opts.legs > 1 ? ` · leg ${g.leg}` : ''}</div>
      <div class="camchips">${camChipsHTML()}</div></header>
    <div class="gmain">
      <div class="boardwrap">${boardSVG(targetHighlight(g) + turnMarks, 'id="gboard"')}
        ${showPreview ? '<div class="preview" id="preview"></div>' : ''}
      </div>
      <div class="side">
        <div class="who"><span class="lbl">Hází</span> <b>${esc(p.name)}</b> ${editSlot != null ? '<span class="editing">oprava hodu ' + (editSlot + 1) + ' – klepni na terč nebo klávesnici</span>' : ''}</div>
        <div class="turnbar">${slots}<div class="ttotal ${busted ? 'bust' : ''}">${busted ? 'PŘES' : total}</div></div>
        ${hn ? `<div class="hint">${esc(hn)}</div>` : ''}
        <div class="actions">
          <button class="btn" data-act="undo">↶ Zpět</button>
          <button class="btn" data-act="miss">Mimo</button>
          <button class="btn ${kp.open ? 'sel' : ''}" data-act="kp">⌨</button>
          <button class="btn primary" data-act="next">Další ›</button>
        </div>
        ${kpHTML}
        ${settings.source === 'sim' && settings.useCam ? `<div class="actions sim"><button class="btn small" data-act="simthrow">🎯 Hod (simulace)</button><button class="btn small" data-act="simclear">✋ Vytáhnout (simulace)</button><button class="btn small" data-act="preview">📷 Náhled</button></div>` : ''}
        <div class="scorecard">${renderScore(g)}</div>
      </div>
    </div>${overlay}</div>`;
  const svg = document.getElementById('gboard');
  if (svg) svg.addEventListener('click', ev => {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (Math.hypot(q.x, q.y) > 228) return;
    input(makeDart(q.x, q.y, 'manual'));
  });
  if (showPreview) attachPreview();
}

let previewTimer = null;
function attachPreview() {
  const box = document.getElementById('preview');
  if (!box || !cam || !cam.source) return;
  const c = document.createElement('canvas'); box.appendChild(c);
  clearInterval(previewTimer);
  previewTimer = setInterval(() => {
    if (!document.body.contains(c)) { clearInterval(previewTimer); return; }
    const w = 240, h = Math.round(w * cam.srcH / cam.srcW);
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(cam.source, 0, 0, w, h);
  }, 200);
}

function renderMenu() {
  const m = document.createElement('div');
  m.className = 'overlay';
  m.innerHTML = `<div class="dlg"><h2>Menu</h2>
    <button class="btn" data-act="closemenu">Pokračovat ve hře</button>
    <button class="btn" data-act="go" data-to="calib">📷 Kamera a kalibrace</button>
    <button class="btn" data-act="togglecam">${settings.useCam ? 'Vypnout kameru (jen ručně)' : 'Zapnout kameru'}</button>
    <button class="btn" data-act="togglevoice">${settings.voice ? '🔇 Vypnout hlas' : '🔊 Zapnout hlas'}</button>
    <button class="btn" data-act="go" data-to="home">Domů (hra zůstane uložená)</button>
    <button class="btn danger" data-act="endgame">Ukončit hru</button></div>`;
  document.querySelector('.game').appendChild(m);
}

// ---------- kalibrace ----------
let calLoop = null, drag = -1, devices = [];
function stopCalibLoop() { if (calLoop) cancelAnimationFrame(calLoop); calLoop = null; }

async function renderCalib() {
  const camRole = role === 'camera';
  app.innerHTML = `<div class="page calib">
    <header class="bar">${camRole ? '' : '<button class="ic" data-act="calback">‹</button>'}<h2>${camRole ? 'Režim kamery' : 'Kamera a kalibrace'}</h2></header>
    ${camRole ? `<div class="camrole"><div>${esc(linkStatus)}</div><div class="rinfo">${esc(remoteInfo)}</div></div>` : ''}
    <div class="calwrap"><canvas id="calc"></canvas><div class="calmsg" id="calmsg">Spouštím kameru…</div></div>
    <div class="calstatus" id="calstatus"></div>
    <p class="help">Přetáhni 5 bodů na terči: průsečíky <b>vnějšího drátu double</b> s dráty mezi výsečemi <b>20|1, 6|10, 3|19, 11|14</b> a <b>střed bullu</b>. Žlutá síť musí sedět na dráty terče. Pak ulož.</p>
    <div class="row"><button class="btn primary" data-act="calsave">Uložit kalibraci</button><button class="btn" data-act="calreset">Výchozí body</button><button class="btn" data-act="calempty">Terč je prázdný</button></div>
    ${settings.source === 'sim' ? '<div class="row"><button class="btn small" data-act="calsim">Auto (simulace)</button><button class="btn small" data-act="simthrow">🎯 Hod</button><button class="btn small" data-act="simclear">✋ Vytáhnout</button></div>' : ''}
    <div class="opt"><span>Zdroj</span><div class="seg"><button class="${settings.source === 'camera' ? 'sel' : ''}" data-act="src" data-v="camera">Kamera</button><button class="${settings.source === 'sim' ? 'sel' : ''}" data-act="src" data-v="sim">Simulace</button></div></div>
    <div class="opt"><span>Kamera</span><select id="camsel"><option value="">Zadní (výchozí)</option></select></div>
    <div class="opt"><span>Poloha kamery</span><select id="sidesel">
      ${[['auto', 'Automaticky (z kalibrace)'], ['left', 'Vlevo'], ['right', 'Vpravo'], ['below-left', 'Vlevo dole'], ['below-right', 'Vpravo dole'], ['below', 'Dole'], ['above', 'Nahoře']].map(([v, l]) => `<option value="${v}" ${cal && cal.side === v ? 'selected' : ''}>${l}</option>`).join('')}
    </select></div>
    <div class="opt"><span>Citlivost</span><input type="range" id="sens" min="0" max="1" step="0.05" value="${cal ? cal.sens ?? 0.5 : 0.5}"></div>
    ${camRole ? '<button class="btn danger" data-act="leavecam">Ukončit režim kamery</button>' : ''}
  </div>`;
  const msg = document.getElementById('calmsg');
  try {
    await ensureCamera();
    msg.style.display = 'none';
    if (cal && !cal.fresh && !cam.running) cam.start(10);
    updateSources();
  } catch (e) { msg.textContent = 'Kamera nejde spustit: ' + e.message; return; }
  devices = await listCameras();
  const sel = document.getElementById('camsel');
  if (sel) {
    for (const d of devices) { const o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || 'Kamera'; if (d.deviceId === settings.deviceId) o.selected = true; sel.appendChild(o); }
    sel.onchange = async () => { settings.deviceId = sel.value || null; saveSettings(); stopCamera(); renderCalib(); };
  }
  document.getElementById('sidesel').onchange = e => { cal.side = e.target.value; applyCal(); };
  document.getElementById('sens').oninput = e => { cal.sens = +e.target.value; cam.det.sens = cal.sens; LS.set('sipky.cal', cal); };
  setupCalCanvas();
  updateCalibStatus();
}
function applyCal() {
  LS.set('sipky.cal', cal);
  const wasRunning = cam.running;
  cam.setCalibration(cal);
  if (!cal.fresh && cam.ready && !wasRunning) cam.start(10);
  updateSources();
}
function updateCalibStatus() {
  const el = document.getElementById('calstatus');
  if (!el) return;
  const parts = [];
  if (cam && cam.ready && cam.running) parts.push(`Detekce běží (${cam.fps} sn/s)`);
  else if (cal && cal.fresh) parts.push('Nastav body a ulož kalibraci');
  if (cam && cam.camInfo) parts.push(`kamera ~${Math.round(Math.hypot(...cam.camInfo.C) / 10)} cm od terče`);
  if (lastCamText) parts.push(`poslední: <b>${esc(lastCamText)}</b>`);
  el.innerHTML = parts.join(' · ');
  const ri = document.querySelector('.rinfo'); if (ri) ri.textContent = remoteInfo;
}

function setupCalCanvas() {
  const c = document.getElementById('calc');
  if (!c || !cam || !cam.source) return;
  const ctx = c.getContext('2d');
  const W = cam.srcW, H = cam.srcH;
  const fit = () => { const w = c.parentElement.clientWidth; c.width = Math.round(w * devicePixelRatio); c.height = Math.round(c.width * H / W); c.style.height = (w * H / W) + 'px'; };
  fit();
  const toSrc = ev => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };
  let dragOff = [0, 0];
  c.onpointerdown = ev => {
    const p = toSrc(ev), r = c.getBoundingClientRect(), tol = 34 / r.width * W;
    let best = -1, bd = Infinity;
    cal.pts.forEach(([nx, ny], i) => { const d = Math.hypot(nx * W - p[0], ny * H - p[1]); if (d < bd) { bd = d; best = i; } });
    if (bd < tol) { drag = best; dragOff = [cal.pts[best][0] * W - p[0], cal.pts[best][1] * H - p[1]]; c.setPointerCapture(ev.pointerId); ev.preventDefault(); }
  };
  c.onpointermove = ev => {
    if (drag < 0) return;
    const p = toSrc(ev);
    cal.pts[drag] = [Math.min(1, Math.max(0, (p[0] + dragOff[0]) / W)), Math.min(1, Math.max(0, (p[1] + dragOff[1]) / H))];
    ev.preventDefault();
  };
  c.onpointerup = c.onpointercancel = () => { if (drag >= 0) { drag = -1; LS.set('sipky.cal', cal); } };
  c.style.touchAction = 'none';
  const draw = () => {
    if (!document.body.contains(c)) { calLoop = null; return; }
    if (sim && !cam.running) sim.render();
    const s = c.width / W;
    ctx.drawImage(cam.source, 0, 0, c.width, c.height);
    const img = cal.pts.map(([nx, ny]) => [nx * W, ny * H]);
    const Hb = solveH(CAL_POINTS.map(p => p.b), img);
    if (Hb) {
      ctx.strokeStyle = 'rgba(255,230,0,0.85)'; ctx.lineWidth = Math.max(1, 1.2 * devicePixelRatio);
      for (const r of [R.bullIn, R.bullOut, R.trebIn, R.trebOut, R.dblIn, R.dblOut]) {
        ctx.beginPath();
        for (let a = 0; a <= 360; a += 4) { const [u, v] = apply(Hb, ...pointAt(r, a)); a ? ctx.lineTo(u * s, v * s) : ctx.moveTo(u * s, v * s); }
        ctx.stroke();
      }
      for (let i = 0; i < 20; i++) {
        const [u1, v1] = apply(Hb, ...pointAt(R.bullOut, i * 18 + 9)), [u2, v2] = apply(Hb, ...pointAt(R.dblOut, i * 18 + 9));
        ctx.beginPath(); ctx.moveTo(u1 * s, v1 * s); ctx.lineTo(u2 * s, v2 * s); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,230,0,0.9)'; ctx.font = `${12 * devicePixelRatio}px sans-serif`; ctx.textAlign = 'center';
      for (let i = 0; i < 20; i++) { const [u, v] = apply(Hb, ...pointAt(190, i * 18)); ctx.fillText(String(ORDER[i]), u * s, v * s + 4 * devicePixelRatio); }
      // detekce
      const now = Date.now();
      for (const d of detections) {
        if (now - d.t > 15000) continue;
        const [u, v] = apply(Hb, d.tip[0], d.tip[1]);
        ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2 * devicePixelRatio;
        ctx.beginPath(); ctx.arc(u * s, v * s, 7 * devicePixelRatio, 0, 7); ctx.stroke();
      }
    }
    cal.pts.forEach(([nx, ny], i) => {
      const x = nx * W * s, y = ny * H * s, rr = 9 * devicePixelRatio;
      ctx.fillStyle = i === drag ? 'rgba(255,60,60,0.5)' : 'rgba(0,200,255,0.35)';
      ctx.strokeStyle = i === drag ? '#ff3c3c' : '#00c8ff'; ctx.lineWidth = 2 * devicePixelRatio;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - rr * 1.6, y); ctx.lineTo(x + rr * 1.6, y); ctx.moveTo(x, y - rr * 1.6); ctx.lineTo(x, y + rr * 1.6); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${11 * devicePixelRatio}px sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(CAL_POINTS[i].name, x + rr * 1.3, y - rr * 1.1);
    });
    // lupa
    if (drag >= 0) {
      const [nx, ny] = cal.pts[drag], L = 70 * devicePixelRatio, Z = 4;
      const lx = nx * W * s < c.width / 2 ? c.width - L - 8 : L + 8, ly = L + 8;
      ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, L, 0, 7); ctx.clip();
      const sw = (2 * L / s) / Z;
      ctx.drawImage(cam.source, nx * W - sw / 2, ny * H - sw / 2, sw, sw, lx - L, ly - L, 2 * L, 2 * L);
      if (Hb) { // síť i v lupě
        ctx.strokeStyle = 'rgba(255,230,0,0.9)'; ctx.lineWidth = 1;
        const k = (2 * L) / sw, ox = lx - L - (nx * W - sw / 2) * k, oy = ly - L - (ny * H - sw / 2) * k;
        for (const r of [R.trebIn, R.trebOut, R.dblIn, R.dblOut, R.bullOut, R.bullIn]) { ctx.beginPath(); for (let a = 0; a <= 360; a += 2) { const [u, v] = apply(Hb, ...pointAt(r, a)); a ? ctx.lineTo(ox + u * k, oy + v * k) : ctx.moveTo(ox + u * k, oy + v * k); } ctx.stroke(); }
        for (let i = 0; i < 20; i++) { const [u1, v1] = apply(Hb, ...pointAt(R.bullOut, i * 18 + 9)), [u2, v2] = apply(Hb, ...pointAt(R.dblOut, i * 18 + 9)); ctx.beginPath(); ctx.moveTo(ox + u1 * k, oy + v1 * k); ctx.lineTo(ox + u2 * k, oy + v2 * k); ctx.stroke(); }
      }
      ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx, ly, L, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#ff3c3c'; ctx.beginPath(); ctx.moveTo(lx - 12, ly); ctx.lineTo(lx + 12, ly); ctx.moveTo(lx, ly - 12); ctx.lineTo(lx, ly + 12); ctx.stroke();
    }
    calLoop = requestAnimationFrame(draw);
  };
  stopCalibLoop();
  calLoop = requestAnimationFrame(draw);
  window.onresize = () => { if (document.body.contains(c)) fit(); };
}

// ---------- statistiky ----------
function renderStats() {
  const names = knownPlayers();
  if (!statsPlayer || !names.includes(statsPlayer)) statsPlayer = names[0] || null;
  let h = `<div class="page stats"><header class="bar"><button class="ic" data-act="go" data-to="home">‹</button><h2>Statistiky</h2></header>`;
  if (!statsPlayer) { app.innerHTML = h + '<p class="help">Zatím žádné dohrané hry.</p></div>'; return; }
  h += `<div class="chips">${names.map(n => `<button class="chip ${n === statsPlayer ? 'sel' : ''}" data-act="statsp" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
  const s = playerStats(statsPlayer), x = s.x01;
  const tile = (l, v, sub = '') => `<div class="tile"><div class="tv">${v}</div><div class="tl">${l}</div>${sub ? `<div class="ts">${sub}</div>` : ''}</div>`;
  const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–';
  h += `<div class="tiles">
    ${tile('Her', s.games)}${tile('Výher', s.wins)}${tile('Šipek', s.darts)}
    ${tile('Průměr (3 š.)', x.tDarts ? (x.points / x.tDarts * 3).toFixed(1) : '–', 'X01')}
    ${tile('Prvních 9', x.f9d ? (x.f9p / x.f9d * 3).toFixed(1) : '–')}
    ${tile('Checkout', pct(x.coHit, x.coAtt), `${x.coHit}/${x.coAtt}`)}
    ${tile('Nejvyšší zavření', x.hiCo || '–')}${tile('Nejlepší leg', x.bestLeg ? x.bestLeg + ' š.' : '–')}
    ${tile('Nejvyšší nához', x.hiTurn || '–')}
    ${tile('100+', x.t100)}${tile('140+', x.t140)}${tile('180', x.t180)}
    ${tile('Kriket MPR', s.cricket.rounds ? (s.cricket.marks / s.cricket.rounds).toFixed(2) : '–')}
  </div>`;
  if (s.trend.length > 1) {
    const vs = s.trend.map(t => t.v), mn = Math.min(...vs) - 2, mx = Math.max(...vs) + 2, W = 300, H = 80;
    const pts = vs.map((v, i) => `${(i / (vs.length - 1) * W).toFixed(1)},${(H - (v - mn) / (mx - mn) * H).toFixed(1)}`).join(' ');
    h += `<h3>Vývoj průměru X01 (posledních ${vs.length} her)</h3><svg class="trend" viewBox="-30 -8 ${W + 40} ${H + 16}"><polyline points="${pts}"/>
      <text x="-4" y="4" text-anchor="end">${mx.toFixed(0)}</text><text x="-4" y="${H}" text-anchor="end">${mn.toFixed(0)}</text></svg>`;
  }
  // double
  const dbl = Object.entries(s.targets).filter(([k]) => /^D\d+$|^Bull$/.test(k)).sort((a, b) => (parseInt(a[0].slice(1)) || 25) - (parseInt(b[0].slice(1)) || 25));
  if (dbl.length) {
    h += `<h3>Úspěšnost na double</h3><div class="dbl">${dbl.map(([k, [a, hh]]) => `<div class="dc"><b>${k}</b><div class="bar"><i style="width:${a ? hh / a * 100 : 0}%"></i></div><span>${pct(hh, a)} <small>${hh}/${a}</small></span></div>`).join('')}</div>`;
  }
  const OT = { 'atc-any': 'Around the Clock (nejméně šipek)', 'atc-single': 'ATC single', 'atc-double': 'ATC double', 'atc-triple': 'ATC treble', doubles: 'Doublové kolečko (nejméně šipek)', bobs27: "Bob's 27", shanghai: 'Shanghai', halveit: 'Halve-It', scoring: 'Sčítání' };
  const oth = Object.entries(s.other);
  if (oth.length) {
    h += `<h3>Tréninkové hry</h3><table class="sc"><thead><tr><th>Hra</th><th>Her</th><th>Nejlepší</th><th>Průměr</th></tr></thead><tbody>`;
    for (const [k, o] of oth) h += `<tr><td>${OT[k] || k}</td><td>${o.games}</td><td>${o.best ?? '–'}</td><td>${o.cnt ? (o.sum / o.cnt).toFixed(1) : '–'}</td></tr>`;
    h += `</tbody></table>`;
  }
  if (s.heat.length) {
    const dots = s.heat.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('');
    h += `<h3>Kam šipky padají (${s.heat.length})</h3><div class="heat">${boardSVG(`<g class="hdots">${dots}</g>`)}</div>`;
  }
  h += `<h3>Poslední hry</h3><div class="recent">${s.recent.map(r => `<div class="rg"><span>${new Date(r.date).toLocaleDateString('cs-CZ')} ${esc(r.title)}</span><span>${r.players.length > 1 ? (r.won ? '🏆 výhra' : 'prohra') : ''} ${r.s.tDarts ? 'Ø ' + (r.s.points / r.s.tDarts * 3).toFixed(1) : r.s.score != null ? r.s.score : ''}</span></div>`).join('')}</div>`;
  h += `<button class="btn danger small" data-act="delplayer">Smazat statistiky hráče ${esc(statsPlayer)}</button></div>`;
  app.innerHTML = h;
}

// ---------- druhý telefon ----------
function renderLink() {
  const isHost = link && link.role === 'host';
  let h = `<div class="page"><header class="bar"><button class="ic" data-act="go" data-to="home">‹</button><h2>Druhý telefon</h2></header>
  <p class="help">Druhý telefon postav z <b>druhé strany terče</b>, čím větší úhel mezi telefony, tím přesnější. Oba telefony musí mít internet (stačí stejná Wi-Fi). Na druhém telefonu otevři tuto aplikaci a zvol „Tento telefon je kamera“.</p>`;
  h += `<h3>Tento telefon počítá skóre</h3>`;
  if (isHost) {
    h += `<div class="code">${esc(link.code)}</div><p class="center">${esc(linkStatus)}</p>`;
    for (const [id, r] of Object.entries(remotes)) h += `<p class="center">📱 Kamera ${id.slice(1)}: ${r.ready ? 'zkalibrovaná, posílá zásahy ✓' : 'připojená, čeká na kalibraci'}</p>`;
    h += `<button class="btn" data-act="linkclose">Zrušit propojení</button>`;
  } else h += `<button class="btn primary" data-act="linkhost">Vytvořit kód pro propojení</button>`;
  h += `<h3>Tento telefon je jen kamera</h3><div class="row"><input id="codein" inputmode="numeric" maxlength="4" placeholder="kód" class="codein"><button class="btn" data-act="linkjoin">Připojit</button></div>
  ${role === 'camera' ? `<p>${esc(linkStatus)}</p>` : ''}</div>`;
  app.innerHTML = h;
}

// ---------- nastavení ----------
function renderSettings() {
  const sw = (k, l) => `<div class="opt"><span>${l}</span><div class="seg"><button class="${settings[k] ? 'sel' : ''}" data-act="setb" data-k="${k}" data-v="1">Ano</button><button class="${!settings[k] ? 'sel' : ''}" data-act="setb" data-k="${k}" data-v="0">Ne</button></div></div>`;
  app.innerHTML = `<div class="page"><header class="bar"><button class="ic" data-act="go" data-to="home">‹</button><h2>Nastavení</h2></header>
    ${sw('voice', 'Hlásit skóre hlasem')}${sw('sound', 'Pípnutí při zásahu')}${sw('useCam', 'Počítat kamerou')}
    <p class="help">Aplikace ukládá vše jen v tomto telefonu. Hlas používá český hlas systému (iPhone: Nastavení → Zpřístupnění → Předčítání → Hlasy → Čeština).</p>
    <button class="btn danger" data-act="wipe">Smazat všechna data</button>
    <p class="help">Verze 0.1 · ${loadHistory().length} uložených her</p></div>`;
}

// ---------- akce ----------
const actions = {
  go: el => go(el.dataset.to),
  resume: () => { undo = []; go('game'); },
  settype: el => { setup.type = el.dataset.type; LS.set('sipky.setup', setup); renderSetup(); },
  setopt: el => { setup.optsByType = setup.optsByType || {}; const o = setup.optsByType[setup.type] = setup.optsByType[setup.type] || {}; o[el.dataset.key] = JSON.parse(el.dataset.val); LS.set('sipky.setup', setup); renderSetup(); },
  padd: () => { setup.players.push('Hráč ' + (setup.players.length + 1)); LS.set('sipky.setup', setup); renderSetup(); },
  pdel: el => { setup.players.splice(+el.dataset.i, 1); LS.set('sipky.setup', setup); renderSetup(); },
  pup: el => { const i = +el.dataset.i; [setup.players[i - 1], setup.players[i]] = [setup.players[i], setup.players[i - 1]]; LS.set('sipky.setup', setup); renderSetup(); },
  pknown: el => { const n = el.dataset.name; if (setup.players.length === 1 && /^Hráč \d+$/.test(setup.players[0])) setup.players = [n]; else setup.players.push(n); LS.set('sipky.setup', setup); renderSetup(); },
  start: () => {
    unlockAudio();
    const names = setup.players.map(n => n.trim()).filter(Boolean);
    if (!names.length) { toast('Zadej hráče'); return; }
    if (new Set(names).size !== names.length) { toast('Jména hráčů se nesmí opakovat'); return; }
    startGame(setup.type, names, setup.optsByType?.[setup.type] || {});
  },
  slot: el => { const i = +el.dataset.i; editSlot = editSlot === i ? null : i; renderGame(); },
  miss: () => input({ ...MISS }),
  next: () => { unlockAudio(); doNext(false); },
  undo: () => doUndo(),
  kp: () => { kp.open = !kp.open; renderGame(); },
  kpm: el => { kp.mult = +el.dataset.m; renderGame(); },
  kpn: el => {
    const n = +el.dataset.n;
    let d;
    if (n === 0) d = { ...MISS };
    else { const m = n === 25 ? Math.min(2, kp.mult) : kp.mult; const [x, y] = regionCenter(n, m); d = { seg: n, mult: m, x, y, src: 'manual' }; }
    kp.mult = 1;
    input(d);
  },
  menu: () => renderMenu(),
  closemenu: () => renderGame(),
  togglecam: () => { settings.useCam = !settings.useCam; saveSettings(); if (settings.useCam) startDetection(); else { cam && cam.stop(); updateSources(); } renderGame(); },
  togglevoice: () => { settings.voice = !settings.voice; saveSettings(); renderGame(); },
  endgame: () => { if (game && !game.over && game.log.length && !confirm('Ukončit rozehranou hru? Neuloží se do statistik.')) return; game = null; persist(); go('home'); },
  rematch: () => { const g = game; startGame(g.type, g.players.map(p => p.name), g.opts); },
  gostats: () => { statsPlayer = game.winner != null ? game.players[game.winner].name : game.players[0].name; go('stats'); },
  preview: () => { showPreview = !showPreview; renderGame(); },
  simthrow: () => { if (simWorld) { simWorld.throwRandom(); } else toast('Simulace neběží'); },
  simclear: () => { if (simWorld) simWorld.clear(); },
  calback: () => go(game && !game.over ? 'game' : 'home'),
  calsave: () => { delete cal.fresh; applyCal(); toast('Kalibrace uložena'); updateCalibStatus(); if (role === 'camera') sendCamStatus(); },
  calreset: () => { cal.pts = defaultCalPoints(cam.srcW, cam.srcH); LS.set('sipky.cal', cal); },
  calempty: () => { if (cam) cam.det.markEmpty(); toast('Prázdný terč zapamatován'); },
  calsim: () => { if (sim) { cal.pts = sim.calibPoints(1); delete cal.fresh; applyCal(); toast('Zkalibrováno'); } },
  src: el => { settings.source = el.dataset.v; saveSettings(); stopCamera(); cal = LS.get('sipky.cal', null); if (cal && (!!cal.sim) !== (settings.source === 'sim')) cal = null; if (cam) cam.cal = null; renderCalib(); },
  statsp: el => { statsPlayer = el.dataset.name; renderStats(); },
  delplayer: () => { if (confirm(`Smazat statistiky hráče ${statsPlayer}?`)) { deletePlayer(statsPlayer); statsPlayer = null; renderStats(); } },
  setb: el => { settings[el.dataset.k] = el.dataset.v === '1'; saveSettings(); renderSettings(); },
  wipe: () => { if (confirm('Opravdu smazat všechny hry, statistiky i kalibraci?')) { localStorage.clear(); location.reload(); } },
  linkhost: async () => {
    role = 'main';
    const code = String(Math.floor(1000 + Math.random() * 9000));
    linkStatus = 'Připojuji…'; renderLink();
    try { await setupLink().host(code); } catch (e) { linkStatus = e.message; }
    renderLink();
  },
  linkjoin: async () => {
    const code = (document.getElementById('codein').value || '').trim();
    if (!/^\d{4}$/.test(code)) { toast('Zadej 4místný kód z hlavního telefonu'); return; }
    role = 'camera'; linkStatus = 'Připojuji…';
    try { await setupLink().join(code); } catch (e) { linkStatus = e.message; }
    keepAwake(true);
    go('calib');
  },
  linkclose: () => { if (link) link.close(); link = null; for (const k of Object.keys(remotes)) delete remotes[k]; updateSources(); linkStatus = ''; renderLink(); },
  leavecam: () => { if (link) link.close(); link = null; role = 'main'; linkStatus = ''; go('home'); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const f = actions[el.dataset.act];
  if (f) { e.preventDefault(); f(el); }
});
document.addEventListener('input', e => {
  if (e.target.classList.contains('pname')) { setup.players[+e.target.dataset.pi] = e.target.value; LS.set('sipky.setup', setup); }
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
window.__sipky = { get game() { return game; }, get cam() { return cam; }, get sim() { return simWorld; }, actions };
render();
