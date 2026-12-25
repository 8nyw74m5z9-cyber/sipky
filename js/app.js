import { boardTextureURL, boardSVG, marksSVG, makeDart, dartLabel, dartValue, regionCenter, wedgePath, R, ORDER, pointAt, MISS } from './board.js';
import { CameraUnit, CAL_POINTS, defaultCalPoints, listCameras } from './camera.js';
import { trackSnapshot, trackCalibration } from './track.js';
import { Fusion } from './detector.js';
import { solveH, apply } from './homography.js';
import { GAMES, newGame, addDart, nextTurn, gameName, turnTotal, hint, renderScore, announce } from './games.js';
import { saveGame, knownPlayers, playerStats, removeRecord, loadHistory, deletePlayer, renamePlayer, playerRecords, monthlyStats, headToHead, summarize, exportPlayer, importData, historyKeys, recordsMissing, forgetRecords, recordKey, t20Offsets, doubleOffsets, dartSetStats, recordByDate, seasonStats, lastMonthAvg } from './stats.js';
import { gameReview } from './review.js';
import { Friends, loadFriends } from './friends.js';
import { Coach, METRICS, SOURCES, dartEffect, shapeNotes, shapeSVG } from './coach.js';
import { introFor } from './walkon.js';
import { SCHEMES, LOGOS, schemeOf, logoHTML, resizeLogo } from './brand.js';
import { x01Call } from './caller.js';
import { numEn, segments } from './numen.js';
import { mediaPut, mediaGet, mediaDel } from './media.js';
import { loadPose, detectPose, drawPose } from './pose.js';
import { resultCard, statsCard, shareCanvas, shareJSON } from './share.js';
import { loadProfiles, addProfile, updateProfile, deleteProfile, profileByName, remoteProfiles, shareProfiles, GOAL_TYPES, COLORS, goalState, goalText, fmtValue, checkGoals } from './profiles.js';
import { Link } from './net.js';
import { SimWorld, SimCamera } from './sim.js';
import { aimAdvice, biasText, doubleAdvice } from './aim.js';
import { weekPlan } from './training.js';
import { makeBackup, backupInfo, restoreBackup, persistStorage } from './backup.js';
import { haptic, setHaptic } from './haptic.js';
import { logSample, loadDbg, exportDbg, clearDbg } from './camdebug.js';
import { BOT_LEVELS, isBot, botName, botDart, botAim, ghostName, setGhost } from './bot.js';
import { dailyFor, markDaily, badgesOf, newBadges } from './challenges.js';
import { Highlights, loadClips, clipBlob, deleteClip, canRecord } from './highlights.js';
import { VoiceControl } from './voicectl.js';
import { loadTour, saveTour, clearTour, createTour, recordResult, table as tourTable, nextMatch, roundName, mergeTour } from './tour.js';
import { setPersonal, hasPersonal } from './checkout.js';
import { autoCalibrateSource } from './autocal.js';
import { GEAR, SITS, DEF, FACTS, SRC, advice as gearAdvice, dartSVG } from './radce.js';
import { LOOKS, setLook, placeScene, playIntro, introState } from './vzhled.js';
const VERSION = '25. 12. – 74';


// ---------- ikony (čárové, ve stylu SF Symbols) ----------
const ic = (d, extra = '') => `<svg class="i" viewBox="0 0 24 24" ${extra}>${d}</svg>`;
const I = {
  back: ic('<path d="M15 5l-7 7 7 7"/>'),
  chev: ic('<path d="M9 5l7 7-7 7"/>'),
  menu: ic('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  play: ic('<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  camera: ic('<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>'),
  phone: ic('<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M11 18.5h2"/>'),
  chart: ic('<path d="M5 20V12M12 20V5M19 20v-7"/>'),
  gear: ic('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5"/>'),
  undo: ic('<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>'),
  keys: ic('<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M10.5 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>'),
  target: ic('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  pull: ic('<path d="M12 19V6M7 11l5-5 5 5"/>'),
  eye: ic('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  sound: ic('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mute: ic('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  trophy: ic('<path d="M8 4h8v4a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3.5 4M16 6h3a3 3 0 0 1-3.5 4M12 12v3.5M8.5 20h7M10 15.5h4V20h-4z"/>'),
  home: ic('<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>'),
  stop: ic('<rect x="6" y="6" width="12" height="12" rx="2.5"/>'),
  check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  x: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  up: ic('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  user: ic('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-4 4.2-6 7.5-6s6.3 2 7.5 6"/>'),
  trash: ic('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>'),
  users: ic('<circle cx="9" cy="8.5" r="3.3"/><path d="M2.5 20c1-3.6 3.6-5.4 6.5-5.4s5.5 1.8 6.5 5.4"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 14.9c2 .7 3.3 2.4 4 5.1"/>'),
  coach: ic('<circle cx="9" cy="4.8" r="2.2"/><path d="M9 7.5v7l-2.5 6.5M9 14.5l3 6.5M9 9.5l4.5-2.5 3-4"/><path d="M17 3l4 0"/>'),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
  film: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>'),
  share: ic('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1"/>'),
};

// ---------- úložiště ----------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
};
const settings = Object.assign({ voice: true, sound: true, useCam: true, source: 'camera', deviceId: null, walkon: true, voiceURI: null, rate: 1.05, pitch: 1, caller: 'cs', comments: true, voiceEnURI: null, sounds: {}, numLang: 'en', bounce: true, clips: true, voiceCtl: false, neural: true, callerPack: 'chraplak', camDebug: true, review: true, precheck: true, haptic: true, look: 'arena', intro: true }, LS.get('sipky.settings', {}));
if (!settings.chrapMig) { settings.callerPack = 'chraplak'; settings.chrapMig = 1; LS.set('sipky.settings', settings); } // v69: nový vyvolávač Chraplák jako výchozí
setHaptic(settings.haptic);
const saveSettings = () => LS.set('sipky.settings', settings);
let cal = LS.get('sipky.cal', null);
let setup = LS.get('sipky.setup', { type: 'x01', opts: {}, players: ['Hráč 1'] });
let game = LS.get('sipky.current', null);
let undo = [];
let screen = 'home';
let editSlot = null;
let kp = { open: false, mult: 1 };
let statsPlayer = null, statsPeriod = 'all', statsVs = null;
let profEdit = null, profGType = 'avg';
let showPreview = false;

const app = document.getElementById('app');
{ const amb = document.createElement('div'); amb.className = 'ambient'; document.body.prepend(amb); const t = boardTextureURL(); if (t) document.documentElement.style.setProperty('--board-img', `url(${t})`); setLook(settings.look, amb); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(t, ms = 2200) {
  const el = document.getElementById('toast');
  el.textContent = t; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms);
}

// ---------- zvuk a hlas ----------
let actx = null;
// iOS: relace „playback“ = hraje přes reproduktor naplno a i se ztlumeným přepínačem
// (bez ní se při zapnutém mikrofonu přepne na tichý režim hovoru); při hlasovém ovládání se nechá na systému
function audioSessionMode() {
  try { if (navigator.audioSession) navigator.audioSession.type = settings.voiceCtl ? 'auto' : 'playback'; } catch { }
}
// společný výstup všech zvuků: zesílení podle nastavení + omezovač, aby hlasitější zvuk nechrčel
let outNode = null;
function audioOut() {
  if (!outNode) {
    const g = actx.createGain(), c = actx.createDynamicsCompressor();
    c.threshold.value = -14; c.knee.value = 6; c.ratio.value = 12; c.attack.value = 0.003; c.release.value = 0.15;
    g.connect(c); c.connect(actx.destination); outNode = g;
  }
  outNode.gain.value = settings.volume ?? 2;
  return outNode;
}
function unlockAudio() {
  audioSessionMode();
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { } }
  if (actx && actx.state === 'suspended') actx.resume();
  if (window.speechSynthesis && !unlockAudio.done) { unlockAudio.done = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
}
function beep(freq = 880, dur = 0.08) {
  if (!settings.sound || !actx) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.value = freq; g.gain.value = 0.15;
  o.connect(g); g.connect(audioOut());
  o.start(); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur); o.stop(actx.currentTime + dur + 0.02);
}
// hlas: vybraný v nastavení (jinak první český), rychlost a výška
const voices = () => window.speechSynthesis ? speechSynthesis.getVoices() : [];
function pickVoice(lang = 'cs') {
  const V = voices(), uri = lang === 'en' ? settings.voiceEnURI : settings.voiceURI;
  const by = re => V.find(v => re.test(v.lang || ''));
  return V.find(v => v.voiceURI === uri && (lang === 'en' ? /^en/i : /^cs/i).test(v.lang)) || (lang === 'en' ? by(/^en[-_]GB/i) || by(/^en/i) : by(/^cs/i)) || null;
}
function utter(t, lang = 'cs') {
  const u = new SpeechSynthesisUtterance(t), v = pickVoice(lang);
  u.lang = v ? v.lang : lang === 'en' ? 'en-GB' : 'cs-CZ'; if (v) u.voice = v;
  u.rate = settings.rate || 1.05; u.pitch = settings.pitch || 1;
  return u;
}
// řeč po kouscích: čísla anglicky (když je zapnuté), zbytek česky; vrací poslední promluvu
function speakSegs(t, lang = 'cs', cancel = true) {
  if (!settings.voice || !t || !window.speechSynthesis) return null;
  const segs = lang === 'en' ? [{ t: String(t).replace(/\d+/g, m => numEn(+m)), lang: 'en' }] : segments(t, settings.numLang !== 'cs');
  if (cancel) speechSynthesis.cancel();
  let u = null;
  for (const sg of segs) { u = utter(sg.t, sg.lang); speechSynthesis.speak(u); }
  return u;
}
function say(t, lang = 'cs') { speakSegs(t, lang, true); }
// vlastní zvuky událostí (180, leg, přes …) z IndexedDB
const SOUND_EVENTS = [['180', '180'], ['140', '140 a víc'], ['100', '100 a víc'], ['highco', 'Zavření 100+'], ['leg', 'Vyhraný leg'], ['match', 'Vyhraný zápas'], ['bust', 'Přes']];
const soundCache = new Map();
async function playSound(key) {
  if (!settings.sounds || !settings.sounds[key] || !actx) return false;
  let buf = soundCache.get(key);
  if (!buf) {
    const blob = await mediaGet('snd:' + key);
    if (!blob) return false;
    buf = await actx.decodeAudioData(await blob.arrayBuffer()).catch(() => null);
    if (!buf) return false;
    soundCache.set(key, buf);
  }
  if (actx.state === 'suspended') await actx.resume().catch(() => { });
  return new Promise(res => {
    const s = actx.createBufferSource(); s.buffer = buf; s.connect(audioOut());
    s.onended = () => res(true); s.start();
    setTimeout(() => res(true), Math.min(15, buf.duration) * 1000 + 200);
  });
}
// po náhozu: X01 má volače a komentátora (česky/anglicky), ostatní hry svoje hlášení
// ---------- hlasové ovládání ----------
let vcState = 'off';
const vc = new VoiceControl((p, text) => {
  if (screen !== 'game' || !game || game.over) return;
  if (p.cmd === 'next') { if (!remoteBlocked()) doNext(false); }
  else if (p.cmd === 'undo') doUndo();
  else if (p.cmd === 'miss') input({ ...MISS, src: 'voice' });
  else { const [x, y] = regionCenter(p.seg, p.mult); input({ seg: p.seg, mult: p.mult, x, y, src: 'voice' }); }
  toast(`Slyším: ${text}`, 1200);
}, st => { vcState = st; if (st === 'denied') toast('Mikrofon není povolený'); updateCamChips(); });
vc.mute = () => !!(window.speechSynthesis && speechSynthesis.speaking);
function vcRun() { audioSessionMode(); if (screen === 'game' && settings.voiceCtl && !vc.on && vcState !== 'denied') vc.start(); else if (!settings.voiceCtl && vc.on) vc.stop(); }

// ---------- nejlepší momenty (video) ----------
const hl = new Highlights();
function hlRun() { if (screen === 'game' && settings.clips && cam && cam.running && cam.source && canRecord()) hl.start(cam.source); else hl.stop(); }
function clipCheck(g, r) {
  if (!hl.timer) return;
  const p = g.players[g.cur], t = g.turns[g.turns.length - 1] || {};
  let title = null;
  if (g.type === 'x01' && t.total === 180) title = 'Sto osmdesát!';
  else if (g.type === 'x01' && r && r.legWon && t.co >= 100) title = `Zavření ${t.co}`;
  else if (g.over && r && (r.legWon || r.gameWon)) title = 'Vítězná šipka';
  if (!title) return;
  const sub = `${p.name} · ${gameName(g)} · ${new Date().toLocaleDateString('cs-CZ')}`;
  hl.clip(title, sub).then(m => { if (m) toast(`Uloženo do Momentů: ${title}`); });
}
// ---------- nahraný vyvolávač (balíčky nahrávek voice/<balíček>/*.mp3, seznam ve voice/packs.json) ----------
let packs = null;
function loadPacks() { if (!packs) packs = fetch('voice/packs.json').then(r => r.json()).catch(() => [{ id: 'thomas', name: 'Thomas', desc: '' }]); return packs; }
const clipCache = new Map();
async function clipBuf(name) {
  if (name.startsWith('name:')) { // jméno hráče nahrané v profilu
    if (!clipCache.has(name)) clipCache.set(name, mediaGet('callname:' + name.slice(5)).then(b => { if (!b) throw new Error('none'); return b.arrayBuffer(); }).then(b => actx.decodeAudioData(b)).catch(e => { clipCache.delete(name); throw e; }));
    return clipCache.get(name);
  }
  name = (settings.callerPack || 'chraplak') + '/' + name;
  if (!clipCache.has(name)) clipCache.set(name, fetch(`voice/${name}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => actx.decodeAudioData(b)).catch(e => { clipCache.delete(name); throw e; }));
  return clipCache.get(name);
}
let neuralSeq = 0;
function playBuf(buf) { return new Promise(res => { const s = actx.createBufferSource(); s.buffer = buf; s.connect(audioOut()); s.onended = res; s.start(); }); }
function speakP(t, lang) {
  return new Promise(res => {
    if (!t || !settings.voice || !window.speechSynthesis) return res();
    const u = utter(t, lang); u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
    setTimeout(res, 300 + t.length * 120); // pojistka, kdyby onend nepřišlo
  });
}
// kroky: 'clip:n60' = nahrávka, jinak [text, jazyk] přes systémový hlas
async function neuralSay(steps) {
  if (!settings.voice) return;
  unlockAudio();
  if (window.speechSynthesis) speechSynthesis.cancel();
  const my = ++neuralSeq;
  const bufs = steps.map(st => typeof st === 'string' ? clipBuf(st).catch(() => null) : null); // načíst dopředu
  for (let i = 0; i < steps.length; i++) {
    if (my !== neuralSeq) return; // mezitím přišla další hláška
    const st = steps[i];
    if (typeof st === 'string') { const b = await bufs[i]; if (b) await playBuf(b); }
    else await speakP(st[0], st[1]);
  }
}
const neuralOn = () => settings.neural !== false && !!actx;
function callTurn(g, r) {
  clipCheck(g, r);
  if (g.type !== 'x01' || (r && r.bull != null)) return say(announce(g, r));
  if (neuralOn() && (settings.caller === 'en' || settings.numLang !== 'cs')) return neuralCall(g, r);
  const lang = settings.caller === 'en' ? 'en' : 'cs', numsEn = settings.numLang !== 'cs';
  const c = x01Call(g, r, { lang, comments: settings.comments !== false, reqEn: numsEn });
  const req = () => { if (c.req) speakSegs(c.req, 'en', false); }; // „Robert, you require one hundred and four“
  if (c.event && settings.sounds && settings.sounds[c.event]) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    playSound(c.event).then(okp => { speakSegs(okp ? c.tail : c.text, lang, true); req(); });
    return;
  }
  if (c.event === '180' && (lang === 'en' || numsEn) && settings.voice && window.speechSynthesis) {
    // dlouze protažené maximum jako v televizi
    speechSynthesis.cancel();
    const u = utter('One hundred... and eighty!', 'en'); u.rate = Math.max(0.6, (settings.rate || 1) * 0.72); u.pitch = Math.min(1.6, (settings.pitch || 1) * 1.15);
    speechSynthesis.speak(u); if (c.tail) speakSegs(c.tail, lang, false); req();
    return;
  }
  speakSegs(c.text, lang, true); req();
}
// promluví a počká, až domluví
// jméno nahrané v profilu (jinak vyvolávač jméno vynechá)
function nameClip(n) { const pr = profileByName(n); return pr && pr.callname ? 'name:' + pr.id : null; }
function neuralCall(g, r) {
  const lang = settings.caller === 'en' ? 'en' : 'cs';
  const c = x01Call(g, r, { lang, comments: settings.comments !== false, noReq: true });
  const p = g.players[g.cur], t = g.turns[g.turns.length - 1] || {};
  const steps = [];
  const custom = c.event && settings.sounds && settings.sounds[c.event];
  if (custom) { if (window.speechSynthesis) speechSynthesis.cancel(); playSound(c.event).then(() => neuralRest()); return; }
  if (r.legWon) {
    const setWon = g.opts.sets > 1 && g.setOver;
    const legNo = g.opts.sets > 1 ? g.players.reduce((a, q) => a + q.legs, 0) : g.leg;
    steps.push(g.over ? 'match' : setWon ? `set${Math.min(11, g.setNo || 1)}` : `leg${Math.min(11, legNo)}`);
    const nm = nameClip(p.name); if (nm) steps.push(nm);
  } else if (r.bust) steps.push('noscore');
  else steps.push(`n${Math.max(0, Math.min(180, t.total || 0))}`);
  neuralRest();
  function neuralRest() {
    // mluví jen nahraný vyvolávač – jméno ani komentář systémovým hlasem (jinak se hlas v půlce hlášky mění)
    if (!r.legWon && !g.over && p.score >= 2 && p.score <= 170 && hint(g)) { const nm = nameClip(p.name); if (nm) steps.push(nm); steps.push(`r${p.score}`); }
    neuralSay(custom ? steps.filter(x => typeof x !== 'string' || x[0] === 'r') : steps);
  }
}
function sayWait(t) {
  return new Promise(res => {
    if (!settings.voice || !window.speechSynthesis) return setTimeout(res, 2500);
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    setTimeout(fin, 2500 + t.length * 100 / (settings.rate || 1));
    const u = speakSegs(t, 'cs', true);
    if (!u) return fin();
    u.onend = fin; u.onerror = fin;
  });
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { if (typeof screen !== 'undefined' && screen === 'settings') renderSettings(); };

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

function slimEv(ev) { return ev.type === 'dart' ? { type: 'dart', tip: ev.tip, axis: ev.axis, len: ev.len } : { type: ev.type, removal: !!ev.removal }; }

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
  if (evs.length === 1 && evs[0].axis) d.axis = evs[0].axis.map(v => +v.toFixed(3));
  if (screen === 'game' && game && !game.over) { if (remoteBlocked()) return; registerDart(d, true); lastCamDart = Date.now(); }
  else if (screen === 'check' && chk) chkDart(d);
  else { lastCamText = dartLabel(d) + (evs.length > 1 ? ` (${evs.length} kamery)` : ''); beep(990); if (screen === 'calib') updateCalibStatus(); }
}, (ev) => {
  if (screen === 'calib') { lastCamText = ev.type === 'takeout' ? 'Šipky vytaženy' : 'Změna obrazu'; updateCalibStatus(); }
  if (screen === 'check' && chk && ev.type === 'bounce' && settings.bounce && chk.darts.length < 3 && !chk.takeout && Date.now() - lastBounce > 1500 && Date.now() - lastCamDart > 1500) {
    lastBounce = Date.now(); toast('Šipka mimo / nezabodnutá – počítá se 0', 2500); beep(250, 0.2); chkDart({ ...MISS, src: 'cam', bounce: true });
  }
  if (screen === 'check' && chk && ev.type === 'takeout' && chk.darts.length && !chk.takeout) { chk.takeout = true; beep(1180, 0.1); renderCheck(); }
  if (screen !== 'game' || !game || game.over || remoteBlocked()) return;
  // odražená šipka: kamera viděla let šipky, ale v terči nic nezůstalo -> mimo (za 0)
  if (ev.type === 'bounce') {
    if (settings.bounce && !game.turnDone && !game.legOver && Date.now() - lastBounce > 1500 && Date.now() - lastCamDart > 1500) {
      lastBounce = Date.now(); registerDart({ ...MISS, src: 'cam', bounce: true }, false); toast('Šipka mimo / nezabodnutá – počítá se 0 (Zpět, když ne)', 2800); beep(250, 0.2);
    }
    return;
  }
  // šipka vypadla: obraz se krátce po zásahu vrátil k prázdnému terči -> poslední šipka za 0
  if (ev.removal && !game.legOver && game.turn.length && Date.now() - lastCamDart < 3000 && game.turn[game.turn.length - 1].src === 'cam') { bounceOut(); return; }
  // další hráč až když kamera pozná, že jsou šipky vytažené (terč zase odpovídá prázdnému)
  if (ev.type === 'takeout' && (game.turn.length > 0 || game.turnDone || game.legOver)) { doNext(true); setTimeout(() => calCheck(true), 1200); }
  else if (ev.type === 'change' && (game.turnDone || game.legOver)) { pullHint = true; renderGame(); }
});
setInterval(() => fusion.tick(), 150);
let lastCamDart = 0, lastBounce = 0, lastNoDart = 0, lastBurst = null;
// údaje pro přehrání hodu na počítači: kalibrace, rozměry zdroje, citlivost
const truthMeta = () => ({ cal: cal && cal.pts, sens: cal && cal.sens, tipAdj2: cal && (cal.tipAdj2 ?? 3), src: cam && [cam.srcW, cam.srcH], v: VERSION });
// zkušební sada: hod se skutečnou polohou (potvrzenou nebo opravenou) + snímky před a po hodu
function truthLog(e, real) {
  if (!dbgOn() || !e || !e.burst) return;
  const b = e.burst;
  logSample(cam, { kind: 'truth', expect: 'dart', ev: b.ev ? b.ev.type : null, det: e.d ? dartLabel(e.d) : null, detXY: e.d ? [e.d.x, e.d.y] : null, axis: e.d && e.d.axis, hiShift: e.hi ? e.hi.shift : null, hiCut: e.hi || null, fix: dartLabel(real), fixXY: [real.x, real.y], ...truthMeta(), ...b.info }, b.before, b.after);
}
function bounceOut() {
  lastCamDart = 0;
  replaceDart(game.turn.length - 1, { ...MISS, src: 'cam', bounce: true });
  toast('Šipka vypadla – počítá se 0', 2600); say('Vypadla, nula'); beep(250, 0.2);
}
// osobní zavírací cesty podle úspěšnosti hráče na doubly
function personalize(g) { if (g) for (const p of g.players) if (!isBot(p.name)) setPersonal(p.name, playerStats(p.name).targets); }
personalize(game);
// počítač hází sám
let botTimer = null;
function botTick() {
  clearTimeout(botTimer); botTimer = null;
  if (screen !== 'game' || !game || game.over || remoteBlocked()) return;
  if (!isBot(game.players[game.cur].name)) return;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (screen !== 'game' || !game || game.over || !isBot(game.players[game.cur].name)) return;
    if (game.turnDone || game.legOver) doNext(false); else registerDart(botDart(game), false);
  }, game.turnDone || game.legOver ? 2200 : 1100);
}
// zápas na dálku: každý hází na svůj terč, stav hry se posílá přes spojení Kamarádi
function remoteBlocked() { return !!(game && game.remote && !game.over && !game.turnDone && !game.legOver && game.cur !== game.remote.me); }
function remoteSend() { if (game && game.remote && friends) friends.sendTo(game.remote.id, { t: 'mstate', g: game }); }
const localPlayer = () => (loadProfiles()[0] || {}).name || myName();
function onFriendMsg(id, m) {
  const who = friends.nameOf(id);
  if (m.t === 'minv' && GAMES[m.type]) {
    if (game && !game.over && !confirm(`${who} tě vyzývá na zápas, ale máš rozehranou hru. Ukončit ji a přijmout?`)) { friends.sendTo(id, { t: 'mno' }); return; }
    if (!(game && !game.over) && !confirm(`${who} tě vyzývá na zápas: ${GAMES[m.type].title}. Přijmout?`)) { friends.sendTo(id, { t: 'mno' }); return; }
    friends.sendTo(id, { t: 'macc', name: localPlayer() });
    toast('Přijato, čekám na start…');
  } else if (m.t === 'mno') toast(`${who} výzvu nepřijal(a)`);
  else if (m.t === 'macc' && pendingInvite && pendingInvite.id === id) {
    const inv = pendingInvite; pendingInvite = null;
    let a = localPlayer(), b = String(m.name || who).slice(0, 24); if (a === b) b += ' (host)';
    startGame(inv.type, [a, b], inv.opts);
    game.remote = { id, me: 0 }; persist(); renderGame(); remoteSend();
  } else if (m.t === 'mstate' && m.g && m.g.players) {
    const me = game && game.remote && game.remote.id === id ? game.remote.me : 1;
    const before = game && game.remote && game.remote.id === id ? game.turnDone : null;
    const fresh = !(game && game.remote && game.remote.id === id && game.started === m.g.started);
    game = m.g; game.remote = { id, me };
    if (fresh) { undo = []; toast(`Zápas na dálku s ${who}`); go('game'); } else { persist(); renderGame(); }
    if (before === false && game.turnDone) callTurn(game, game.lastResult);
    persist();
  } else if (m.t === 'mtour' && m.tour) {
    const r = mergeTour(m.tour);
    if (r.adopted) toast(`Turnaj od ${who}: ${r.t.name}`);
    else if (r.changed) toast(`Turnaj: nové výsledky od ${who}`);
    if (r.changed && screen === 'tour') renderTour(); else if (r.changed && screen === 'home') renderHome();
  } else if (m.t === 'mbye' && game && game.remote && game.remote.id === id) { toast(`${who} ukončil(a) zápas`); delete game.remote; persist(); renderGame(); }
}
let pendingInvite = null;
let callRec = null;
function saveCallname(blob) {
  const id = profEdit;
  return mediaPut('callname:' + id, blob).then(() => { clipCache.delete('name:' + id); updateProfile(id, p => { p.callname = true; }); toast('Jméno uloženo'); renderProfileEdit(); });
}
function tourShare() { const t = loadTour(); if (t && friends) friends.send({ t: 'mtour', tour: t }); }
let persisted = false;
persistStorage().then(v => { persisted = v; });

function updateSources() {
  const s = new Set();
  if (role === 'main' && settings.useCam && cam && cam.ready && cam.running) s.add('local');
  for (const [id, r] of Object.entries(remotes)) if (r.ready) s.add(id);
  fusion.sources = s;
}

async function ensureCamera() {
  if (!cam) {
    cam = new CameraUnit('local', onLocalEvent);
    // pohyb v terči, ze kterého nevznikla šipka: uložit snímek před a po do Ladění kamery (nejvýš jednou za 4 s)
    cam.onBurst = b => {
      lastBurst = { ...b, t: Date.now() };
      // zkušební sada: v Kontrole kamery se ukládá každý hod se skutečnou polohou (viz truthLog), tady jen vytažení
      if (screen === 'check' && chk) {
        // jen výrazný pohyb (ruka u terče), drobné pohyby při příchodu k terči nejsou vytažení
        if (chk.darts.length >= 3 && (chk.toLogged || 0) < 2 && dbgOn() && b.info && b.info.frames >= 4 && b.info.peak >= 5 * b.info.motionMin) {
          chk.toLogged = (chk.toLogged || 0) + 1;
          logSample(cam, { kind: 'truth', expect: 'takeout', ev: b.ev ? b.ev.type : null, ...truthMeta(), ...b.info }, b.before, b.after);
          if (b.ev && b.ev.type === 'takeout') chk.toLogged = 9;
        }
        return;
      }
      if (!dbgOn() || screen !== 'game' || (b.ev && b.ev.type === 'dart')) return;
      if (b.ev && b.ev.type === 'takeout') return;
      if (Date.now() - lastNoDart < 4000) return;
      lastNoDart = Date.now();
      logSample(cam, { kind: 'nodart', ev: b.ev ? b.ev.type : null, ...b.info, screen }, b.before);
    };
  }
  if (!cam.source) {
    if (settings.source === 'sim') {
      simWorld = new SimWorld();
      sim = new SimCamera(simWorld, { pos: [-520, 300, 950] });
      cam.useSource(sim.canvas, () => sim.render());
      if (!cal || !cal.sim) { cal = { pts: sim.calibPoints(1), side: 'auto', sens: 0.5, sim: true }; LS.set('sipky.cal', cal); }
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Prohlížeč nepovoluje kameru (je potřeba https).');
      await cam.startVideo(settings.deviceId);
      if (cam.fellBack) { settings.deviceId = null; saveSettings(); } // uložená kamera už neexistuje → příště výchozí zadní
      if (settings.zoom) await cam.setZoom(settings.zoom);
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
// AR model odhodové čáry, posunutý dolů o tolik, o kolik iPhone vzal za podlahu vyšší plochu
const arHref = () => `ar/${settings.arDrop ? 'oche_' + settings.arDrop : 'oche'}.usdz#allowsContentScaling=0`;
// srozumitelná česká hláška místo anglické chyby prohlížeče
function camErrText(e) {
  const n = e && e.name, m = String(e && e.message || '');
  if (n === 'NotAllowedError' || /not allowed|denied|permission/i.test(m)) return 'Kamera nemá povolení. Zavři aplikaci, otevři ji znovu a kameru povol – případně v Nastavení iPhonu → Safari → Kamera.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Kameru se nepodařilo najít. Zkus v Kamera a kalibrace vybrat jinou.';
  if (n === 'NotReadableError' || n === 'AbortError') return 'Kameru teď používá jiná aplikace. Zavři ji a zkus to znovu.';
  return 'Kamera se nespustila (' + (n || 'chyba') + (m ? ': ' + m.slice(0, 80) : '') + '). Zkus aplikaci zavřít a znovu otevřít.';
}
async function startDetection() {
  try {
    await ensureCamera();
    if (cal && !cal.fresh && cam.ready) { if (!cam.running) cam.start(10); setTimeout(() => calCheck(true), 1500); }
  } catch (e) { toast(camErrText(e), 6000); }
  updateSources();
}
// ---------- kontrola kalibrace: porovná obraz terče se snímkem uloženým při kalibraci ----------
const TH = 48;
function camThumb() {
  if (!cam || !cam.ready || !cam.canvas.width) return null;
  try { cam.grab(); } catch { return null; }
  const c = document.createElement('canvas'); c.width = c.height = TH;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cam.canvas, 0, 0, TH, TH);
  const d = x.getImageData(0, 0, TH, TH).data, g = new Array(TH * TH);
  for (let i = 0; i < g.length; i++) g[i] = Math.round(0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]);
  return g;
}
function thumbCompare(a, b) {
  const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return { ncc: sab / Math.sqrt(saa * sbb || 1), light: mb / (ma || 1) };
}
let calWarn = '', calChecked = 0;
// terč znovu najít sám: nejdřív podle barev (autokalibrace), když to nejde, sledováním posunu proti snímku z poslední kalibrace
function reCalibrate(dartsIn) {
  if (!cam || !cam.source || !cal || cal.fresh || cal.sim) return null;
  // se šipkami v terči jen sledování posunu (barevné hledání by šipky mohly zmást)
  let a = null; if (!dartsIn) try { a = autoCalibrateSource(cam.source); } catch { a = null; }
  // nové body použít jen při skutečném posunu – každé přenastavení vynuluje detektor (šipka by se ztratila)
  const moved = pts => Math.max(...pts.map((p, i) => Math.hypot((p[0] - cal.pts[i][0]) * cam.srcW, (p[1] - cal.pts[i][1]) * cam.srcH)));
  if (a && a.ok) { if (moved(a.pts) < 4) return 'same'; cal.pts = a.pts; delete cal.fresh; applyCal(); return 'auto'; }
  let t = null; try { t = trackCalibration(cam, cal.track, cal.pts); } catch (e) { console.warn(e); }
  if (t && t.ok) { if (moved(t.pts) < 4) return 'same'; cal.pts = t.pts; applyCal(); return 'track'; }
  return null;
}
function calCheck(force) {
  if (!cal || cal.fresh || cal.sim || !cal.thumb || !cam || !cam.running) return;
  if (!force && Date.now() - calChecked < 10000) return;
  // nekontrolovat uprostřed pohybu (ruka před terčem)
  if (cam.det && (cam.det.sawMotion || cam.det.motion > cam.det.motionMin)) return;
  // jen s prázdným terčem (šipky by obraz zkreslily) – v61 to běželo i se šipkami a detekce se zasekla
  if (game && (game.turn.length || game.turnDone)) return;
  const dartsIn = false;
  calChecked = Date.now();
  const t = camThumb(); if (!t) return;
  let r = thumbCompare(cal.thumb, t);
  // kamera se pohnula (třeba dotykem): terč najít znovu sám, varovat jen když to nejde
  if (r.ncc < (dartsIn ? 0.7 : 0.85) && cam.source) {
    const rc = reCalibrate(dartsIn);
    if (rc === 'same') { r = { ncc: 1, light: r.light }; if (!dartsIn) cal.thumb = t; } // terč na místě, jen jiné světlo/obraz
    else if (rc) { r = { ncc: 1, light: 1 }; toast('Kamera se pohnula – terč jsem znovu našel sám', 2500); }
  }
  const w = r.ncc < 0.75 ? 'Kamera se asi pohnula – zkontroluj kalibraci' : (r.light < 0.6 || r.light > 1.6) ? 'Změnilo se světlo – zkontroluj kalibraci, ať kamera počítá správně' : '';
  if (w !== calWarn) { calWarn = w; if (w) { toast(w, 4500); beep(440, 0.2); } if (screen === 'game') renderGame(); }
}
// kalibrace se hlídá průběžně ve hře i v Kontrole kamery
setInterval(() => { if (screen === 'game') calCheck(false); }, 10000);

// ---------- propojení telefonů ----------
const coaches = new Set(); // připojené telefony s koučem
const tvs = new Set(); // připojené velké displeje
function tvSend() {
  if (!tvs.size || !link) return;
  const g = game, msg = { type: 'tv', g, hint: g && !g.over ? hint(g) : '', total: g ? turnTotal(g) : 0, name: g ? gameName(g) : '' };
  for (const id of tvs) link.send(msg, id);
}
// ---------- velký displej (TV / tablet): jen ukazuje stav hry z hlavního telefonu ----------
let tvState = null, tvLast180 = 0;
function renderTV() {
  if (screen !== 'tv') return;
  const S = tvState, g = S && S.g;
  if (!g) { app.innerHTML = `<div class="tv"><div class="tvwait">${esc(linkStatus || 'Čekám na hru…')}<small>Na hlavním telefonu spusť hru.</small><button class="btn small" data-act="tvexit">Ukončit</button></div></div>`; return; }
  const p = g.players[g.cur], last = g.turns[g.turns.length - 1];
  const is180 = last && last.total === 180 && g.turns.length !== tvLast180;
  if (is180) tvLast180 = g.turns.length;
  const slots = [0, 1, 2].map(i => `<div class="tvslot">${g.turn[i] ? dartLabel(g.turn[i]) : ''}</div>`).join('');
  const big = g.type === 'x01' ? p.score : '';
  app.innerHTML = `<div class="tv ${is180 ? 'flash' : ''}">
    <div class="tvtop"><span>${esc(S.name)}</span><button class="ic" data-act="tvexit">${I.x}</button></div>
    ${g.over ? `<div class="tvwin">${I.trophy}<b>${esc(g.winner != null ? g.players[g.winner].name : 'Konec')}</b></div>` : `
    <div class="tvcur"><div class="tvname">${esc(p.name)}</div>${big !== '' ? `<div class="tvbig">${big}</div>` : ''}
      <div class="tvturn">${slots}<div class="tvtot">${S.total}</div></div>${S.hint ? `<div class="tvhint">${esc(S.hint)}</div>` : ''}</div>`}
    ${is180 ? '<div class="tv180">180</div>' : ''}
    <div class="tvscore">${renderScore(g)}</div></div>`;
}
function setupLink() {
  if (link) return link;
  link = new Link({
    onStatus: st => {
      if (st.state === 'error') linkStatus = 'Chyba: ' + st.error;
      else if (st.state === 'waiting') linkStatus = 'Čekám na druhý telefon…';
      else if (st.state === 'connected' && link.role === 'tv') { linkStatus = 'Propojeno – velký displej'; link.send({ type: 'hello', role: 'tv' }); }
      else if (st.state === 'disconnected' && link.role === 'tv') linkStatus = 'Spojení s hlavním telefonem přerušeno';
      else if (st.state === 'connected' && link.role === 'coach') { linkStatus = 'Propojeno – kouč dostává, kam šipky dopadly'; link.send({ type: 'hello', role: 'coach' }); }
      else if (st.state === 'disconnected' && link.role === 'coach') linkStatus = 'Propojení s terčem přerušeno';
      else if (st.state === 'connected') { linkStatus = role === 'camera' ? 'Připojeno k hlavnímu telefonu' : `Připojené kamery: ${st.count}`; if (role === 'camera') sendCamStatus(); }
      else if (st.state === 'disconnected') { coaches.delete(st.id); tvs.delete(st.id); linkStatus = role === 'camera' ? 'Odpojeno' : `Připojené kamery: ${st.count}`; delete remotes[st.id]; updateSources(); }
      if (screen === 'link' || screen === 'calib') render();
      else if (screen === 'game') renderGame();
      else if (screen === 'coach') { const el = document.getElementById('clinkst'); if (el) el.textContent = linkStatus; }
      else if (screen === 'tv') renderTV();
    },
    onMessage: (m, id) => {
      if (!m || typeof m !== 'object') return;
      if (m.type === 'hello' && m.role === 'tv') { tvs.add(id); toast('Velký displej připojený'); tvSend(); return; }
      if (m.type === 'tv' && link.role === 'tv') { tvState = m; if (screen === 'tv') renderTV(); return; }
      if (m.type === 'hello' && m.role === 'coach') { coaches.add(id); toast('Kouč je připojený – posílám mu dopady šipek'); return; }
      if (m.type === 'dart' && link.role === 'coach') { coachDart(m); return; }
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
  const aim = coaches.size && link && !game.turnDone && !game.legOver ? botAim(game) : null, who = game.players[game.cur].name;
  const r = addDart(game, d);
  if (r.ignored) { undo.pop(); return; }
  if (aim) {
    const [ax, ay] = regionCenter(aim[0], aim[1] || 1), dist = d.x != null ? Math.round(Math.hypot(d.x - ax, d.y - ay)) : null;
    const good = d.seg === aim[0] && (d.mult === (aim[1] || 1) || (aim[0] === 25 && d.mult >= 1 && aim[1] !== 2));
    for (const id of coaches) link.send({ type: 'dart', label: dartLabel(d), aim: dartLabel({ seg: aim[0], mult: aim[1] || 1 }), dist, good, who, at: Date.now() }, id);
  }
  if (fromCam) beep(d.mult === 0 ? 300 : d.mult === 3 ? 1320 : d.mult === 2 ? 1100 : 900);
  { const last = game.turns && game.turns[game.turns.length - 1];
    haptic(game.over || r.legWon || r.gameWon ? 'win' : r.bust ? 'bust' : game.type === 'x01' && game.turnDone && last && last.total === 180 ? 'big' : d.mult === 3 ? 'treble' : d.mult === 2 ? 'double' : fromCam ? 'dart' : 'none'); }
  if (r.kick) { toast(`${r.kick.join(', ')} → 0`, 1800); say(`${r.kick.join(' a ')} jde na nulu`); beep(220, 0.25); }
  if (game.turnDone) callTurn(game, r);
  afterChange();
}
let pullHint = false; // kamera viděla změnu, ale v terči ještě něco zůstalo
function doNext(auto) {
  if (!game || game.over) return;
  pullHint = false;
  pushUndo();
  const was = game.turnDone || game.legOver, leg0 = game.leg;
  nextTurn(game);
  if (game.leg !== leg0 && !game.over && !game.bullDone && neuralOn()) neuralSay(['legstart']); // další leg: „Game on!“
  if (game.bullDone) { const n = game.bullDone; game.bullDone = null; toast(`Začíná ${n}`, 2500); if (neuralOn()) neuralSay(['gameon']); else say(`Začíná ${n}. Hra!`); }
  else if (game.bullup && game.bullup.again && !game.turn.length && game.cur === game.legStarter) toast('Nerozhodně – házejte znovu');
  if (!was) callTurn(game, game.lastResult);
  else if (auto) beep(600, 0.12);
  afterChange();
}
function afterChange() {
  editSlot = null;
  remoteSend();
  if (game.over && !game.saved && !(game.remote && game.remote.me !== 0)) { saveGame(game); game.saved = true; goalsAfterSave(game); pushLastGame(); }
  persist(); renderGame(); sendInfo();
}
function doUndo() {
  if (!undo.length) { toast('Není co vrátit'); return; }
  const last = game && game.turn[game.turn.length - 1];
  if (last && last.src === 'cam' && !last.bounce && dbgOn()) logSample(cam, dbgInfo('extra', last, null));
  const wasSaved = game && game.saved;
  game = JSON.parse(undo.pop());
  if (wasSaved && !game.over) { const gone = removeRecord(game.started); game.saved = false; if (friends && gone.length) friends.send({ t: 'del', keys: gone }); }
  editSlot = null; persist(); renderGame(); sendInfo(); remoteSend();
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
// volba Ano/Ne: vybrané Ano zeleně, vybrané Ne šedě
const tgl = (k, l) => `<div class="opt"><span>${l}</span><div class="seg yn"><button class="${settings[k] ? 'sel on' : ''}" data-act="setb" data-k="${k}" data-v="1">Ano</button><button class="${!settings[k] ? 'sel off' : ''}" data-act="setb" data-k="${k}" data-v="0">Ne</button></div></div>`;
// celý snímek z kamery (do 1280 px) pro ladění automatické kalibrace
const autoShot = src => { const w = src.videoWidth || src.width, h = src.videoHeight || src.height, k = Math.min(1, 1280 / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
const dbgOn = () => settings.camDebug && settings.useCam && cam && cam.running && cal && !cal.sim;
const dbgInfo = (kind, a, b) => ({ kind, det: a ? dartLabel(a) : null, detXY: a ? [a.x, a.y] : null, fix: b ? dartLabel(b) : null, fixXY: b ? [b.x, b.y] : null, cal: cal && cal.pts, game: game && game.type, v: VERSION, st: camState() });
// stav kamery a detektoru pro ladění (proč šipku nevidí)
const camState = () => { if (!cam) return null; const d = cam.det || {}, ld = d.lastDebug || {}; return { run: cam.running, ready: cam.ready, fps: cam.fps, black: cam.blackFrames || 0, motion: d.motion, motionMin: d.motionMin, saw: d.sawMotion, stable: d.stable, why: ld.why, burstAgo: lastBurst ? Math.round((Date.now() - lastBurst.t) / 1000) : null, burstEv: lastBurst && lastBurst.ev ? lastBurst.ev.type : null }; };
function replaceDart(i, d) {
  const old = game.turn[i];
  if (old && old.src === 'cam') learnTip(old, d);
  if (old && old.src === 'cam' && dbgOn()) logSample(cam, dbgInfo('wrong', old, d));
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
  g.remote = game.remote;
  if (g.over && !g.saved && !(g.remote && g.remote.me !== 0)) { saveGame(g); g.saved = true; goalsAfterSave(g); pushLastGame(); }
  game = g;
  if (game.turnDone) callTurn(game, game.lastResult);
  afterChange();
}
function input(d) {
  unlockAudio();
  if (remoteBlocked()) { toast('Teď hází soupeř'); return; }
  if (editSlot == null && d.mult > 0 && d.src !== 'voice' && dbgOn() && !game.turnDone) logSample(cam, dbgInfo('missed', null, d));
  if (editSlot != null && editSlot < game.turn.length) replaceDart(editSlot, d);
  else registerDart(d, false);
}

const activeSet = n => { const pr = profileByName(n); const d = pr && pr.darts && pr.darts.find(x => x.id === pr.dart); return d ? d.name : null; };
function startGame(type, players, opts) {
  game = newGame(type, players, opts);
  game.players.forEach(p => { const d = activeSet(p.name); if (d) p.dset = d; });
  personalize(game);
  undo = []; editSlot = null;
  persist();
  go('game');
  if (game.bullup) { if (neuralOn()) neuralSay(['bullup']); else say('Bull o začátek'); }
  else if (neuralOn()) { toast(`Začíná ${game.players[0].name}`, 2500); neuralSay(['gameon']); }
  else say(`${gameName(game)}. Začíná ${game.players[0].name}`);
}

// ---------- navigace ----------
function go(s) {
  if (screen === 'calib' && s !== 'calib') stopCalibLoop();
  if (screen === 'coach' && s !== 'coach') coachStop();
  if (s !== 'game') { hl.stop(); if (vc.on) vc.stop(); }
  screen = s;
  if (s === 'game') { keepAwake(true); if (settings.useCam && role === 'main') startDetection(); }
  else if (s === 'calib') { /* spouští se v render */ }
  else if (role !== 'camera') keepAwake(false);
  render();
  window.scrollTo(0, 0);
}

function render() {
  setTimeout(placeScene);
  if (role === 'camera' && screen !== 'link' && screen !== 'calib') screen = 'calib';
  document.body.dataset.s = screen;
  ({ home: renderHome, setup: renderSetup, game: renderGame, calib: renderCalib, stats: renderStats, link: renderLink, settings: renderSettings, profiles: renderProfiles, friends: renderFriends, coach: renderCoach, tour: renderTour, clips: renderClips, plan: renderPlan, tv: renderTV, replay: renderReplay, season: renderSeason, check: renderCheck, radce: renderRadce })[screen]();
}

// ---------- domů ----------
function renderHome() {
  const calOk = cal && !cal.fresh;
  app.innerHTML = `<div class="home">
    <div class="hero">${boardSVG()}<h1>Šipky</h1><p>Kamera počítá, ty házíš.</p><small class="ver">verze ${VERSION}</small></div>
    ${dailyHTML()}${backupNag()}
    <div class="menu">
      ${game && !game.over ? `<button class="btn primary" data-act="resume">${I.play}<span>Pokračovat · ${esc(gameName(game))}</span></button>` : ''}
      <button class="btn ${game && !game.over ? '' : 'primary'}" data-act="go" data-to="setup">${I.target}<span>Nová hra</span></button>
      <button class="btn" data-act="go" data-to="plan">${I.chart}<span class="grow">Tréninkový plán</span></button>
      <button class="btn" data-act="go" data-to="tour">${I.trophy}<span class="grow">Turnaj a liga</span>${loadTour() && !loadTour().done ? '<span class="ok">běží</span>' : ''}</button>
      <button class="btn" data-act="go" data-to="coach">${I.coach}<span class="grow">Trénink s koučem</span></button>
      <button class="btn" data-act="go" data-to="radce">${I.target}<span class="grow">Úchop a násadka</span></button>
      <button class="btn" data-act="go" data-to="clips">${I.film}<span class="grow">Momenty (videa)</span>${loadClips().length ? `<span class="ok">${loadClips().length}</span>` : ''}</button>
      <button class="btn" data-act="go" data-to="calib">${I.camera}<span class="grow">Kamera a kalibrace</span>${calOk ? `<span class="ok">${I.check}</span>` : '<span class="warn">nastavit</span>'}</button>
      <button class="btn" data-act="go" data-to="link">${I.phone}<span class="grow">Druhý telefon</span>${link && link.connected ? '<span class="ok">připojeno</span>' : ''}</button>
      <button class="btn" data-act="go" data-to="friends">${I.users}<span class="grow">Kamarádi</span>${friendsBadge()}</button>
      <button class="btn" data-act="go" data-to="profiles">${I.user}<span class="grow">Profily a cíle</span>${loadProfiles().length ? `<span class="ok">${loadProfiles().length}</span>` : ''}</button>
      <button class="btn" data-act="go" data-to="season">${I.chart}<span class="grow">Sezóna</span>${seasonLeader() ? `<small class="ok">${esc(seasonLeader())}</small>` : ''}</button>
      <div class="row" style="margin:0"><button class="btn" data-act="go" data-to="stats">${I.chart}<span>Statistiky</span></button><button class="btn" data-act="go" data-to="settings">${I.gear}<span>Nastavení</span></button></div>
    </div>
    <small class="ver2">verze ${VERSION}</small>
  </div>`;
}

function backupNag() {
  const lb = +LS.get('sipky.lastBackup', 0);
  if (loadHistory().length < 10 || (lb && Date.now() - lb < 30 * 864e5)) return '';
  return `<button class="btn small nag" data-act="go" data-to="settings">${lb ? 'Záloha je starší než měsíc' : 'Data nejsou zálohovaná'} – zálohovat v Nastavení</button>`;
}
function dailyHTML() {
  const me = (loadProfiles()[0] || {}).name;
  if (!me) return '';
  const c = dailyFor(me);
  return `<div class="daily ${c.done ? 'done' : ''}"><div class="dl">Denní výzva · ${esc(me)}</div><div class="dt">${esc(c.text)}</div>
    <div class="bar"><i style="width:${c.val / c.need * 100}%"></i></div><small>${c.done ? 'Splněno' : `${c.val} / ${c.need}`}</small></div>`;
}

// ---------- týdenní tréninkový plán ----------
let planWho = null;
function renderPlan() {
  const names = loadProfiles().map(p => p.name);
  const who = planWho || names[0] || myName();
  const P = weekPlan(who), S = P.stats, pc = x => x == null ? '–' : Math.round(x * 100) + ' %';
  const WN = { dbl: 'doubly', co: 'zavírání', score: 'bodování' };
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Tréninkový plán</h2></header>
    ${names.length > 1 ? `<div class="chips">${names.map(n => `<button class="chip ${n === who ? 'sel' : ''}" data-act="planwho" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    <div class="tiles">${[['Průměr', S.avg == null ? '–' : S.avg.toFixed(1)], ['Prvních 9', S.f9 == null ? '–' : S.f9.toFixed(1)], ['Doubly', pc(S.dbl)], ['Zavření', pc(S.co)]].map(([l, v]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <p class="help">Plán na tento týden pro <b>${esc(who)}</b>: nejvíc trénuješ <b>${WN[P.weak]}</b>. Každý den jedna hra na 15–20 minut, splněné se odškrtnou samy podle odehraných her.</p>
    <div class="plan">${P.days.map(d => `<div class="pday ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}"><div class="pd">${d.name}${d.done ? ` ${I.check}` : ''}</div>
      <div class="pt"><b>${esc(d.bot ? d.t.replace('počítači', `počítači ${P.botLevel}`) : d.t)}</b><small>${esc(d.why)}</small></div>
      ${!d.done && !d.past ? `<button class="chip" data-act="planplay" data-i="${d.i}">Začít</button>` : ''}</div>`).join('')}</div>
    <p class="help small">Plán se každé pondělí sestaví znovu podle statistik. Doubly počítají šipky na double ve všech hrách, zavření pokusy o zavření v X01.</p></div>`;
  app.innerHTML = h;
}

// ---------- kontrola kamery před hrou: kalibrace sedí? + 3 zkušební šipky ----------
let chk = null; // { darts: [{ d, ok, fix }], fixing: číslo šipky | 'new' | null, takeout, cal, then }
let chkBypass = false;
const CHK_KEY = 'sipky.lastCheck', CHK_EVERY = 3 * 3600e3;
function needCheck() {
  if (chkBypass || !settings.useCam || !settings.precheck || role !== 'main') return false;
  const l = LS.get(CHK_KEY, null);
  return !l || Date.now() - l.t > CHK_EVERY;
}
// spustí akci až po kontrole (nebo hned, když kontrola není potřeba)
function withCheck(fn) { if (!needCheck()) return fn(); openCheck(() => { chkBypass = true; try { fn(); } finally { chkBypass = false; } }); }
function openCheck(then) {
  chk = { darts: [], fixing: null, takeout: false, cal: { k: 'wait', t: 'Spouštím kameru…' }, then: then || null };
  go('check');
  startDetection().then(() => setTimeout(() => { if (chk) { chkAutoCal(); renderCheck(); } }, 1200));
}
// na začátku kontroly (terč je prázdný) se terč najde znovu sám; když hledání selže, zůstane stará kalibrace
function chkAutoCal() {
  chk.cal = calStatus();
  if (!cam || !cam.running || !cam.source || !cal || cal.sim || settings.source === 'sim') return;
  if (chk.cal.k === 'ok') { // kamera je na místě: jen doplnit snímek pro sledování (starší kalibrace ho nemají)
    if (!cal.track) { try { const s = trackSnapshot(cam); if (s) { cal.track = s; LS.set('sipky.cal', cal); } } catch { } }
    return;
  }
  const how = reCalibrate();
  if (how) chk.cal = { k: 'ok', t: how === 'auto' ? 'Terč jsem znovu automaticky našel.' : 'Kamera se pohnula – kalibraci jsem posunul za ní.' };
  else if (chk.cal.k !== 'ok') chk.cal.t += ' Automatické hledání terče se nepovedlo – zkus Kalibrovat.';
}
// živý stav kamery v kontrole: jestli běží, jestli vidí pohyb a co naposledy poznala
let chkLiveT = null;
function chkLive() {
  const el = document.getElementById('chklive');
  if (!el || screen !== 'check') { clearInterval(chkLiveT); chkLiveT = null; return; }
  if (!cam || !cam.running) { el.textContent = 'Kamera: neběží'; return; }
  const d = cam.det, ld = d.lastDebug, ev = ld && ld.ev;
  const what = !ld ? 'zatím nic' : ev && ev.type === 'dart' ? 'šipka' : ld.why || 'beze změny';
  el.textContent = `Kamera ${cam.fps} sn/s · pohyb ${d.motion || 0}/${d.motionMin}${cam.blackFrames ? ` · černé snímky ${cam.blackFrames}` : ''} · naposledy: ${what}`;
}
function calStatus() {
  const camOn = (cam && cam.running) || fusion.sources.size > (cam && cam.running ? 1 : 0);
  if (!camOn) return { k: 'bad', t: 'Kamera neběží – zkontroluj povolení kamery nebo spojení s druhým telefonem.' };
  if (!(cam && cam.running)) return { k: 'ok', t: 'Počítá kamera na druhém telefonu (kalibrace se kontroluje tam).' };
  if (!cal || cal.fresh) return { k: 'bad', t: 'Kamera ještě není zkalibrovaná.' };
  if (cal.sim) return { k: 'ok', t: 'Simulace – kalibrace v pořádku.' };
  if (!cal.thumb) return { k: 'warn', t: 'Kalibrace je ze starší verze bez kontrolního snímku – pro jistotu ji udělej znovu.' };
  const t = camThumb(); if (!t) return { k: 'warn', t: 'Nepodařilo se porovnat obraz.' };
  const r = thumbCompare(cal.thumb, t), pc = Math.round(Math.max(0, r.ncc) * 100);
  if (r.ncc < 0.75) return { k: 'bad', t: `Kamera se pohnula (shoda s kalibrací ${pc} %) – udělej kalibraci.` };
  if (r.light < 0.6 || r.light > 1.6) return { k: 'warn', t: `Jiné světlo než při kalibraci (${Math.round(r.light * 100)} %) – může počítat hůř.` };
  return { k: r.ncc < 0.85 ? 'warn' : 'ok', t: `Kamera je na místě (shoda s kalibrací ${pc} %).` };
}
function chkDart(d) {
  if (!chk || chk.darts.length >= 3) return;
  const bu = lastBurst && Date.now() - lastBurst.t < 3000 && !lastBurst.used ? lastBurst : null;
  if (bu) bu.used = true;
  const hi = cam && cam.lastHi && Date.now() - cam.lastHi.t < 4000 ? cam.lastHi : null; if (hi) cam.lastHi = null;
  chk.darts.push({ d, ok: null, burst: bu, hi }); beep(990);
  renderCheck();
}
// zpřesnění hrotu: když opravíš šipku z kamery o kousek, změří se, o kolik byl hrot posunutý podél šipky,
// a detekce ho příště posune o medián posledních oprav (jen podél osy šipky; daleké opravy = jiná chyba, nepočítají se)
function learnTip(old, fix) {
  if (!old || !fix || !old.axis || old.x == null || fix.x == null || !cal || cal.sim) return;
  const dx = fix.x - old.x, dy = fix.y - old.y;
  if (Math.hypot(dx, dy) > 30) return;
  const along = -(dx * old.axis[0] + dy * old.axis[1]);
  // v67: opravy klepnutím jsou nepřesné (±2 cm), proto až od 5 oprav a jen v rozmezí 0–10 mm (staré tipAdj 12 mm přestřelovalo)
  const h = (cal.tipHist2 || []).concat([+along.toFixed(1)]).slice(-15);
  const med = [...h].sort((a, b) => a - b)[h.length >> 1];
  cal.tipHist2 = h; cal.tipAdj2 = h.length >= 5 ? Math.max(0, Math.min(10, med)) : 3;
  LS.set('sipky.cal', cal);
  if (cam) cam.det.tipExtend = cal.tipAdj2;
}
function chkTap(x, y) {
  if (!chk || chk.fixing == null) return;
  const f = makeDart(x, y, 'manual');
  if (chk.fixing === 'new') {
    if (chk.darts.length >= 3) return;
    // nepoznaná šipka: poslední pohyb v terči, ze kterého šipka nevznikla
    const nb = lastBurst && Date.now() - lastBurst.t < 60000 && !(lastBurst.ev && lastBurst.ev.type === 'dart') && !lastBurst.used ? lastBurst : null;
    const ne = { d: null, ok: false, fix: f, burst: nb };
    chk.darts.push(ne);
    if (nb) { nb.used = true; truthLog(ne, f); ne.burst = null; }
    else if (dbgOn()) logSample(cam, { ...dbgInfo('missed', null, f), check: true });
  } else {
    const e = chk.darts[chk.fixing]; if (!e) return;
    e.ok = false; e.fix = f;
    learnTip(e.d, f);
    if (e.burst) { truthLog(e, f); e.burst = null; } else if (dbgOn()) logSample(cam, { ...dbgInfo('wrong', e.d, f), check: true });
  }
  chk.fixing = null; renderCheck();
}
function chkVerdict() {
  const D = chk.darts, judged = D.filter(e => e.ok != null);
  if (D.length < 3 || judged.length < 3) return null;
  const good = D.filter(e => e.ok).length, off = D.filter(e => e.d && e.fix && e.d.x != null);
  let shift = null;
  if (off.length >= 2) {
    const dx = off.reduce((a, e) => a + e.d.x - e.fix.x, 0) / off.length, dy = off.reduce((a, e) => a + e.d.y - e.fix.y, 0) / off.length, m = Math.hypot(dx, dy);
    if (m > 8) shift = `Kamera posouvá zásahy asi o ${Math.round(m)} mm ${Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'nahoru' : 'dolů') : (dx > 0 ? 'doprava' : 'doleva')} – kalibrace to spraví.`;
  }
  const k = good === 3 ? 'ok' : good === 2 ? 'warn' : 'bad';
  const t = good === 3 ? 'Kamera počítá správně, můžeš hrát.' : good === 2 ? 'Většinou správně – můžeš hrát, chyby oprav klepnutím na hod.' : 'Kamera se plete – doporučuji kalibraci.';
  return { k, t, good, shift };
}
function renderCheck() {
  if (screen !== 'check' || !chk) return;
  const C = chk, V = chkVerdict(), st = { ok: 'Dobré', warn: 'Pozor', bad: 'Špatně', wait: '…' };
  const marks = marksSVG(C.darts.flatMap(e => [e.d && e.d.x != null ? { ...e.d, src: 'cam' } : null, e.fix ? { ...e.fix, src: 'manual' } : null]).filter(Boolean));
  const row = (e, i) => `<div class="chkd ${e.ok === true ? 'ok' : e.ok === false ? 'bad' : ''}"><span class="n">${i + 1}.</span><b>${e.d ? esc(dartLabel(e.d)) : 'nepoznala'}</b>${e.fix ? `<small>ve skutečnosti ${esc(dartLabel(e.fix))}</small>` : ''}
    ${e.ok == null ? `<span class="grow"></span><button class="chip ok" data-act="chkok" data-i="${i}">${I.check} Správně</button><button class="chip" data-act="chkbad" data-i="${i}">Špatně</button>` : `<span class="grow"></span><span class="tag">${e.ok ? 'správně' : 'opraveno'}</span>`}</div>`;
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="chkback">${I.back}</button><h2>Kontrola kamery</h2></header>
    <div class="chkst ${C.cal.k}"><b>1. Kalibrace · ${st[C.cal.k]}</b><span>${esc(C.cal.t)}</span>${C.cal.k === 'bad' || C.cal.k === 'warn' ? `<button class="btn small" data-act="go" data-to="calib">Kalibrovat</button>` : ''}</div>
    <div class="chkst ${V ? V.k : ''}"><b>2. Hoď 3 šipky kamkoli</b><span>${C.fixing != null ? 'Klepni do terče, kam šipka opravdu dopadla.' : C.darts.length < 3 ? `Kamera zatím poznala ${C.darts.filter(e => e.d).length} z 3. U každé potvrď, jestli sedí.` : V ? esc(V.t) : 'Potvrď u každé šipky, jestli sedí.'}</span>${V && V.shift ? `<span>${esc(V.shift)}</span>` : ''}</div>
    <p class="help small" id="chklive"></p>
    <div class="boardwrap chkb ${C.fixing != null ? 'fixing' : ''}">${boardSVG(marks, 'id="chkboard"')}</div>
    <div class="chklist">${C.darts.map(row).join('')}</div>
    ${C.darts.length < 3 && C.fixing == null ? `<button class="btn small" data-act="chkmiss">Šipka je v terči, ale kamera ji nepoznala</button>` : ''}
    ${C.fixing != null ? `<button class="btn small" data-act="chkcancel">Zrušit opravu</button>` : ''}
    ${settings.source === 'sim' ? `<div class="row"><button class="btn small" data-act="simthrow">${I.target}<span>Hod (simulace)</span></button><button class="btn small" data-act="simclear">${I.pull}<span>Vytáhnout</span></button></div>` : ''}
    <div class="chkst ${C.takeout ? 'ok' : ''}"><b>3. Vytáhni šipky</b><span>${C.takeout ? 'Kamera poznala vytažení – další hráč se přepne sám.' : C.darts.length ? 'Kamera hlídá, jestli pozná vytažené šipky.' : 'Až budou šipky potvrzené.'}</span></div>
    <div class="row">${C.darts.length ? `<button class="btn" data-act="chkreset">Znovu</button>` : ''}<button class="btn ${V && V.k !== 'bad' ? 'primary' : ''}" data-act="chkdone">${C.then ? (V ? 'Začít zápas' : 'Přeskočit a hrát') : 'Hotovo'}</button></div>
    <p class="help small">Opravené šipky se uloží do Ladění kamery (pokud je zapnuté). Kontrola se před zápasem nabídne nejvýš jednou za 3 hodiny – vypnout jde v Nastavení.</p></div>`;
  app.innerHTML = h;
  chkLive(); if (!chkLiveT) chkLiveT = setInterval(chkLive, 400);
  const svg = document.getElementById('chkboard');
  if (svg) boardLoupe(svg, chkTap, () => chk && chk.fixing != null);
}

// lupa nad prstem: při dotyku na terč ukáže zvětšené okolí s křížkem a polem; šipka se zapíše až po zvednutí prstu,
// takže jde prstem doladit přesné místo (tah mimo terč = zrušit)
function boardLoupe(svg, pick, active) {
  const wrap = svg.parentElement; if (!wrap) return;
  const R = 26, SZ = 140;
  let lp = null, last = null, id = null;
  const toBoard = (cx, cy) => { const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  const show = (cx, cy) => {
    const q = toBoard(cx, cy); last = q;
    if (!lp) {
      lp = document.createElement('div'); lp.className = 'loupe';
      lp.innerHTML = `<svg class="lsv" viewBox="0 0 10 10">${svg.innerHTML}</svg><i class="lh"></i><i class="lv"></i><b class="ll"></b>`;
      document.body.appendChild(lp);
    }
    lp.querySelector('.lsv').setAttribute('viewBox', `${q.x - R} ${q.y - R} ${2 * R} ${2 * R}`);
    const inB = Math.hypot(q.x, q.y) <= 228;
    lp.querySelector('.ll').textContent = inB ? dartLabel(makeDart(q.x, q.y)) : 'mimo – pustit = zrušit';
    const top = cy - SZ - 70 < 8 ? cy + 60 : cy - SZ - 70;
    Object.assign(lp.style, { left: Math.max(8, Math.min(innerWidth - SZ - 8, cx - SZ / 2)) + 'px', top: top + 'px' });
  };
  if (!active || active()) wrap.style.touchAction = 'none';
  // pohyb a zvednutí prstu se poslouchají na celém okně: když se obrazovka mezitím překreslí (kamera poznala šipku),
  // terč pod prstem zmizí a lupa by jinak zůstala viset
  const onMove = ev => { if (ev.pointerId === id) show(ev.clientX, ev.clientY); };
  const onUp = ev => {
    if (ev.pointerId !== id) return;
    const alive = svg.isConnected;
    if (alive) show(ev.clientX, ev.clientY);
    const q = last; end();
    if (q && Math.hypot(q.x, q.y) <= 228) pick(q.x, q.y); // souřadnice na terči platí i po překreslení
  };
  const end = () => {
    if (lp) lp.remove(); lp = null; id = null;
    removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', end); removeEventListener('touchend', endT);
  };
  const endT = ev => { if (!ev.touches || !ev.touches.length) setTimeout(() => { if (id != null && lp) end(); }, 300); };
  wrap.addEventListener('pointerdown', ev => {
    if (active && !active()) return;
    if (!ev.isPrimary || (ev.target !== svg && !svg.contains(ev.target) && !ev.target.classList.contains('hapboard'))) return;
    document.querySelectorAll('.loupe').forEach(x => x.remove());
    id = ev.pointerId;
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', end); addEventListener('touchend', endT);
    show(ev.clientX, ev.clientY);
  });
}

// ---------- sezóna: tabulka za měsíc / rok, vzájemná bilance, rekordy ----------
let seasonPer = 'month';
const MONTHS_FULL = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
function seasonRange(per) {
  const n = new Date(), m0 = new Date(n.getFullYear(), n.getMonth(), 1).getTime();
  if (per === 'month') return [m0, Infinity];
  if (per === 'prev') return [new Date(n.getFullYear(), n.getMonth() - 1, 1).getTime(), m0];
  if (per === 'year') return [new Date(n.getFullYear(), 0, 1).getTime(), Infinity];
  return [0, Infinity];
}
function seasonLeader() {
  const R = seasonStats(...seasonRange('month'), isBot).rows;
  return R.length > 1 && R[0].games >= 3 && R[0].w > 0 ? R[0].name : null;
}
function renderSeason() {
  const n = new Date(), [a, b] = seasonRange(seasonPer), S = seasonStats(a, b, isBot), R = S.rows;
  const per = { month: MONTHS_FULL[n.getMonth()], prev: MONTHS_FULL[(n.getMonth() + 11) % 12], year: String(n.getFullYear()), all: 'celkem' };
  const lt = { month: 'Hráč měsíce', prev: 'Hráč minulého měsíce', year: 'Hráč roku', all: 'Nejlepší hráč' }[seasonPer];
  const lead = R.length > 1 && R[0].games >= 3 && R[0].w > 0 ? R[0] : null;
  const f1 = v => v == null ? '–' : v.toFixed(1), dt = d => { const x = new Date(d); return `${x.getDate()}. ${x.getMonth() + 1}.`; };
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Sezóna</h2></header>
    <div class="chips">${Object.entries({ month: 'Tento měsíc', prev: 'Minulý měsíc', year: 'Tento rok', all: 'Celkem' }).map(([k, l]) => `<button class="chip ${k === seasonPer ? 'sel' : ''}" data-act="seasonper" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (!R.length) return void (app.innerHTML = h + `<p class="help">Za období <b>${per[seasonPer]}</b> zatím žádný zápas aspoň dvou hráčů.</p></div>`);
  if (lead) h += `<div class="seasonlead">${I.trophy}<div><small>${lt} · ${per[seasonPer]}</small><b>${esc(lead.name)}</b><span>${lead.w} výher z ${lead.games} zápasů${lead.avg ? ` · průměr ${f1(lead.avg)}` : ''}</span></div></div>`;
  h += `<table class="sc season"><thead><tr><th></th><th>Hráč</th><th>Z</th><th>V</th><th>P</th><th>%</th><th>Prům.</th><th>180</th></tr></thead><tbody>${R.map((r, i) => `<tr><td>${i + 1}.</td><td class="nm">${esc(r.name)}</td><td>${r.games}</td><td class="big">${r.w}</td><td>${r.l}</td><td>${Math.round(r.pct)}</td><td>${f1(r.avg)}</td><td>${r.t180 || '–'}</td></tr>`).join('')}</tbody></table>`;
  const M = R.slice(0, 6);
  if (M.length > 1) h += `<div class="plabel">Vzájemná bilance (výhry řádku : výhry sloupce)</div><table class="sc h2hm"><thead><tr><th></th>${M.map(r => `<th>${esc(r.name.slice(0, 6))}</th>`).join('')}</tr></thead><tbody>${M.map(x => `<tr><td class="nm">${esc(x.name)}</td>${M.map(y => x === y ? '<td>·</td>' : (() => { const p = S.h2h[x.name + '\u0001' + y.name] || 0, q = S.h2h[y.name + '\u0001' + x.name] || 0; return `<td class="${p > q ? 'up' : p < q ? 'down' : ''}">${p || q ? p + ':' + q : '–'}</td>`; })()).join('')}</tr>`).join('')}</tbody></table>`;
  const RL = [['avg', 'Nejvyšší průměr v zápase', f1], ['hiTurn', 'Nejvyšší nához', v => v], ['hiCo', 'Nejvyšší zavření', v => v], ['bestLeg', 'Nejkratší leg', v => v + ' šipek']].filter(([k]) => S.rec[k]);
  if (RL.length) h += `<div class="plabel">Rekordy období</div><div class="recs">${RL.map(([k, l, fm]) => `<div class="rec"><b>${fm(S.rec[k].v)}</b><span>${l}</span><small>${esc(S.rec[k].name)} · ${dt(S.rec[k].d)}</small></div>`).join('')}</div>`;
  h += `<p class="help small">Počítají se zápasy aspoň dvou hráčů (bez počítače a stínu), i hry na dálku a hry od spárovaných kamarádů. ${lt}: nejvíc výher, aspoň 3 zápasy.</p></div>`;
  app.innerHTML = h;
}

// ---------- záznam zápasu šipku po šipce ----------
let rp = null; // { title, type, players, turns: [{ leg, p, darts, total, rem, bust }], i }
function replayFrom(src) {
  // src: hra (log objektů) nebo uložený záznam (log polí)
  const log = (src.log || []).map(e => Array.isArray(e) ? { p: e[0], seg: e[1], mult: e[2], x: e[3], y: e[4], leg: e[5], turn: e[6], bust: !!e[7] } : e).filter(e => !e.bull);
  if (!log.length) return null;
  const players = src.players.map(p => typeof p === 'string' ? p : p.name), opts = src.opts || {}, x01 = src.type === 'x01';
  const startOf = n => (opts.hcp && opts.hcp[n]) || opts.start || 501;
  const turns = [], rem = {};
  let cur = null;
  for (const e of log) {
    if (!cur || cur.leg !== e.leg || cur.turnNo !== e.turn || cur.p !== e.p) { cur = { leg: e.leg, turnNo: e.turn, p: e.p, darts: [], total: 0, bust: false }; turns.push(cur); }
    cur.darts.push(e); if (e.bust) cur.bust = true;
  }
  for (const t of turns) {
    t.total = t.bust ? 0 : t.darts.reduce((s, d) => s + d.seg * d.mult, 0);
    if (x01) { const k = t.leg + '|' + t.p; if (rem[k] == null) rem[k] = startOf(players[t.p]); rem[k] -= t.total; t.rem = rem[k]; }
  }
  return { title: src.title || gameName(src), type: src.type, players, turns, i: turns.length - 1 };
}
function renderReplay() {
  if (!rp) return go('home');
  const T = rp.turns[rp.i];
  const marks = marksSVG(T.darts.filter(d => d.x != null).map(d => ({ ...d, src: 'cam' })));
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="rpback">${I.back}</button><h2>Záznam zápasu</h2></header>
    <div class="tourhead">${esc(rp.title)} · ${esc(rp.players.join(' – '))}</div>
    <div class="rpb">${boardSVG(marks)}</div>
    <div class="rpnow"><b>${esc(rp.players[T.p])}</b> · leg ${T.leg} · ${T.darts.map(d => dartLabel(d)).join(' ')} = <b>${T.bust ? 'přes' : T.total}</b>${T.rem != null ? ` → zbývá ${T.rem}` : ''}</div>
    <div class="row"><button class="btn" data-act="rpstep" data-d="-1" ${rp.i ? '' : 'disabled'}>${I.back}<span>Předchozí</span></button><button class="btn" data-act="rpstep" data-d="1" ${rp.i < rp.turns.length - 1 ? '' : 'disabled'}><span>Další</span>${I.chev}</button></div>
    <div class="rplist">`;
  let leg = null;
  rp.turns.forEach((t, i) => {
    if (t.leg !== leg) { leg = t.leg; h += `<div class="plabel">Leg ${leg}</div>`; }
    h += `<button class="rpt ${i === rp.i ? 'sel' : ''} ${t.rem === 0 ? 'co' : ''}" data-act="rpgo" data-i="${i}"><span>${esc(rp.players[t.p])}</span><span>${t.darts.map(d => dartLabel(d)).join(' ')}</span><b>${t.bust ? 'přes' : t.total}</b>${t.rem != null ? `<small>${t.rem}</small>` : ''}</button>`;
  });
  app.innerHTML = h + '</div></div>';
  const sel = document.querySelector('.rpt.sel'); if (sel) sel.scrollIntoView({ block: 'nearest' });
}
let rpBack = 'home';

// ---------- momenty ----------
function renderClips() {
  const L = loadClips();
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Momenty</h2></header>
    <p class="help">Když kamera počítá hru, drží si posledních pár sekund obrazu. Při 180, zavření za 100 a víc a vítězné šipce z nich udělá krátké video. Videa zůstávají jen v tomto telefonu (nejvíc ${20}).</p>`;
  if (!canRecord()) h += `<p class="help">Tento prohlížeč neumí nahrávat video.</p>`;
  if (!L.length) h += `<p class="center help">Zatím žádný moment. Zapni kameru a hoď 180!</p>`;
  h += L.map(m => `<div class="clip"><video id="clip${m.id}" controls playsinline muted></video><div class="ci"><b>${esc(m.title)}</b><small>${esc(m.sub)}</small></div>
    <div class="row"><button class="btn small" data-act="clipshare" data-id="${m.id}">${I.share}<span>Sdílet</span></button><button class="btn small" data-act="clipdel" data-id="${m.id}">${I.trash}<span>Smazat</span></button></div></div>`).join('');
  app.innerHTML = h + '</div>';
  for (const m of L) clipBlob(m.id).then(b => { const v = document.getElementById('clip' + m.id); if (b && v) v.src = URL.createObjectURL(b); });
}

// ---------- turnaj ----------
let tourSetup = { kind: 'league', type: 'x01', players: [], twice: false, name: '' };
function renderTour() {
  const t = loadTour();
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Turnaj a liga</h2></header>`;
  if (!t) {
    const S = tourSetup;
    const pool = [...new Set([...loadProfiles().map(p => p.name), ...knownPlayers().filter(n => !/^(Hráč|Host) \d+$/.test(n) && !isBot(n)), ...BOT_LEVELS.map(([l]) => botName(l))])];
    h += `<h3>Nový turnaj</h3><input id="tourname" class="myname" placeholder="Název (např. Zimní liga)" value="${esc(S.name)}">
      <div class="opt"><span>Formát</span><div class="seg"><button class="${S.kind === 'league' ? 'sel' : ''}" data-act="tourkind" data-v="league">Liga</button><button class="${S.kind === 'cup' ? 'sel' : ''}" data-act="tourkind" data-v="cup">Pavouk</button></div></div>
      ${S.kind === 'league' ? `<div class="opt"><span>Zápasů</span><div class="seg"><button class="${!S.twice ? 'sel' : ''}" data-act="tourtwice" data-v="0">Jednou</button><button class="${S.twice ? 'sel' : ''}" data-act="tourtwice" data-v="1">Doma a venku</button></div></div>` : ''}
      <div class="opt"><span>Hra</span><select id="tourtype">${Object.entries(GAMES).map(([k, g]) => `<option value="${k}" ${k === S.type ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></div>
      <p class="help">Možnosti hry (např. 501, počet legů) se vezmou z obrazovky Nová hra.</p>
      <h3>Hráči (${S.players.length})</h3><div class="chips">${pool.map(n => `<button class="chip ${S.players.includes(n) ? 'sel' : ''}" data-act="tourpl" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <div class="row"><input id="tournew" class="myname" placeholder="Další hráč"><button class="btn small" data-act="touradd">${I.plus}<span>Přidat</span></button></div>
      <button class="btn primary big" data-act="tourcreate" ${S.players.length < 2 ? 'disabled' : ''}>Rozlosovat</button>`;
    app.innerHTML = h + '</div>'; return;
  }
  const nm = nextMatch(t);
  h += `<div class="tourhead"><b>${esc(t.name)}</b> · ${t.kind === 'cup' ? 'pavouk' : 'liga'} · ${esc(GAMES[t.type].title)}</div>`;
  if (t.done) h += `<div class="champ">${I.trophy}<div>Vítěz turnaje</div><b>${esc(t.champion)}</b></div>`;
  else if (nm) h += `<button class="btn primary big" data-act="tourplay" data-id="${nm.id}">Hrát: ${esc(nm.a)} – ${esc(nm.b)}</button>`;
  if (t.kind === 'league') {
    h += `<h3>Tabulka</h3><table class="sc ttab"><thead><tr><th></th><th>Hráč</th><th>Z</th><th>V</th><th>P</th><th>Legy</th><th>Body</th></tr></thead><tbody>${tourTable(t).map((r, i) => `<tr><td>${i + 1}.</td><td class="nm">${esc(r.name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${r.lf}:${r.la}</td><td class="big">${r.pts}</td></tr>`).join('')}</tbody></table>`;
  }
  const rounds = [...new Set(t.matches.map(m => m.round))].sort((a, b) => a - b);
  h += `<div class="${t.kind === 'cup' ? 'bracket' : ''}">`;
  for (const r of rounds) {
    h += `<div class="tround"><h3>${roundName(t, r)}</h3>`;
    for (const m of t.matches.filter(x => x.round === r)) {
      const nmA = m.a ? esc(m.a) : '…', nmB = m.bye ? 'volno' : m.b ? esc(m.b) : '…';
      h += `<div class="tm ${m.winner ? 'fin' : ''}"><span class="${m.winner && m.winner === m.a ? 'w' : ''}">${nmA}</span><small>${m.legs ? m.legs.join(':') : m.winner ? '' : 'vs'}</small><span class="${m.winner && m.winner === m.b ? 'w' : ''}">${nmB}</span>
        ${!m.winner && m.a && m.b ? `<button class="chip" data-act="tourplay" data-id="${m.id}">Hrát</button>` : ''}</div>`;
    }
    h += '</div>';
  }
  h += `</div><p class="help small">Turnaj se sám posílá spárovaným kamarádům (Kamarádi), když mají aplikaci otevřenou – zápas může odehrát a zapsat kdokoli z nich.</p><button class="btn" data-act="tourdel">${I.x}<span>Ukončit a smazat turnaj</span></button></div>`;
  app.innerHTML = h;
}

// ---------- nastavení hry ----------
function renderSetup() {
  const E = GAMES[setup.type];
  const opts = { ...E.defaults, ...(setup.optsByType?.[setup.type] || {}) };
  const profs = loadProfiles(), profNames = profs.map(p => p.name);
  const freeProfs = profs.filter(p => !setup.players.includes(p.name));
  const others = knownPlayers().filter(n => !setup.players.includes(n) && !profNames.includes(n) && !remoteProfiles().some(p => p.name === n) && !/^(Hráč|Host) \d+$/.test(n));
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Nová hra</h2></header>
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
    const pr = profileByName(n);
    h += `<div class="prow"><span class="pn">${pr ? `<i class="pdot" style="background:${pr.color}"></i>` : i + 1 + '.'}</span><input value="${esc(n)}" data-pi="${i}" class="pname">
      ${pr && pr.remote ? `<span class="chip dim" title="Profil z telefonu: ${esc(pr.from)}">${I.phone}</span>` : ''}
      ${pr ? '' : `<button class="chip guest" data-act="pmkprof" data-i="${i}" title="Uložit jako profil">host · ${I.plus}profil</button>`}
      ${pr && pr.darts && pr.darts.length > 1 ? `<button class="chip" data-act="psetcyc" data-i="${i}" title="Sada šipek">${esc(activeSet(n) || '')}</button>` : ''}
      ${setup.type === 'x01' && setup.players.length > 1 ? `<button class="chip hcp ${(setup.hcp || {})[n] ? 'sel' : ''}" data-act="phcp" data-i="${i}" title="Handicap: začíná z nižšího skóre">${(setup.hcp || {})[n] ? 'od ' + (opts.start - setup.hcp[n]) : 'H'}</button>` : ''}
      <button class="ic" data-act="pup" data-i="${i}" ${i === 0 ? 'disabled' : ''}>${I.up}</button>
      <button class="ic" data-act="pdel" data-i="${i}" ${setup.players.length <= 1 ? 'disabled' : ''}>${I.x}</button></div>`;
  });
  const remProfs = remoteProfiles().filter(p => !setup.players.includes(p.name));
  if (remProfs.length) h += `<div class="plabel">Ze spárovaných telefonů</div><div class="chips">${remProfs.map(p => `<button class="chip" data-act="pknown" data-name="${esc(p.name)}" title="Z telefonu: ${esc(p.from)}"><i class="pdot" style="background:${p.color}"></i>${esc(p.name)} ${I.phone}</button>`).join('')}</div>`;
  if (freeProfs.length) h += `<div class="plabel">Přidat z profilů</div><div class="chips">${freeProfs.map(p => `<button class="chip" data-act="pknown" data-name="${esc(p.name)}"><i class="pdot" style="background:${p.color}"></i>${esc(p.name)}</button>`).join('')}</div>`;
  h += `<div class="plabel">Hra proti počítači</div><div class="chips">${BOT_LEVELS.map(([l, n]) => `<button class="chip" data-act="pbot" data-l="${l}" ${setup.players.includes(botName(l)) ? 'disabled' : ''}>+ ${n} (${l})</button>`).join('')}</div>`;
  const ghs = setup.players.filter(n => n && !isBot(n) && !/^(Hráč|Host) \d+$/.test(n)).map(n => { const a = lastMonthAvg(n); return a ? [n, Math.max(20, Math.round(a.avg)), a.label] : null; }).filter(Boolean);
  if (ghs.length) h += `<div class="plabel">Stín – ty z minulého měsíce</div><div class="chips">${ghs.map(([n, l, lab]) => `<button class="chip" data-act="pghost" data-name="${esc(n)}" data-l="${l}" ${setup.players.includes(ghostName(n, l)) ? 'disabled' : ''} title="${esc(lab)}">+ Stín ${esc(n)} (${l})</button>`).join('')}</div><p class="help small">Stín hází tvým průměrem z minulého měsíce a s tvou typickou odchylkou od T20. Porazíš ho = zlepšuješ se.</p>`;
  h += `<button class="btn small" data-act="padd" ${setup.players.length >= 8 ? 'disabled' : ''}>${I.plus}<span>Přidat hosta${setup.players.length >= 8 ? ' (max 8)' : ''}</span></button>`;
  if (setup.type === 'x01' && setup.players.length > 1) h += `<p class="help small">H = handicap: klepáním nastavíš, o kolik nižší skóre hráč začíná (−100, −150, −200, −250).</p>`;
  if (!profs.length) h += `<p class="help">Tip: v <b>Profily a cíle</b> si založ profil – statistiky se ti pak budou sbírat dlouhodobě.</p>`;
  if (others.length) h += `<div class="plabel">Dříve hráli</div><div class="chips">${others.slice(0, 12).map(n => `<button class="chip" data-act="pknown" data-name="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`;
  h += `</div><button class="btn primary big" data-act="start">Začít hru</button></div>`;
  app.innerHTML = h;
}

// ---------- hra ----------
function targetHighlight(g) {
  const p = g.players[g.cur];
  let seg = null, mult = 0;
  if (g.type === 'atc' || g.type === 'doubles') {
    const seq = g.seq || [...Array(20)].map((_, i) => i + 1).concat(g.opts.bull ? [25] : []);
    seg = seq[p.pos]; mult = g.opts.mode === 'double' ? 2 : g.opts.mode === 'triple' ? 3 : g.opts.mode === 'single' ? 1 : 0;
  } else if (g.type === 'bobs27') {
    const s = [...Array(20)].map((_, i) => i + 1).concat(25); seg = s[p.idx]; mult = 2;
  } else if (g.type === 'shanghai') { seg = g.round; mult = 0; }
  else if (g.type === 'killer' && !p.killer) { seg = p.num; mult = 2; }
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
    chips.push(`<span class="chip ${ok ? 'on' : 'off'}" data-act="go" data-to="calib">${I.camera}${ok ? (settings.source === 'sim' ? 'sim' : '') : (cal && !cal.fresh ? '…' : 'kalibrovat')}</span>`);
  }
  if (settings.voiceCtl) chips.push(`<span class="chip ${vc.on ? 'on' : 'off'}" data-act="vctoggle">${I.mic}</span>`);
  for (const [id, r] of Object.entries(remotes)) chips.push(`<span class="chip ${r.ready ? 'on' : 'off'}">${I.phone}${id.slice(1)}${r.ready ? '' : ' …'}</span>`);
  return chips.join('');
}
function updateCamChips() { const el = document.querySelector('.camchips'); if (el) el.innerHTML = camChipsHTML(); }

// skorekarta: jen 3 hráči, ten kdo hází je vždy nahoře; po hodu jde na konec a ostatní se posunou nahoru
let lastScorePos = null;
function arrangeScore() {
  const g = game, table = document.querySelector('.panel.scorecard table.sc');
  if (!g || !table) { lastScorePos = null; return; }
  const n = g.players.length, order = [];
  for (let k = 0; k < Math.min(3, n); k++) order.push((g.cur + k) % n);
  const cols = table.classList.contains('cricket');
  const groups = {}; // hráč -> jeho buňky
  if (cols) {
    for (const tr of table.querySelectorAll('tr')) {
      const pc = Array.from(tr.children).slice(1);
      pc.forEach(c => c.remove());
      pc.forEach((c, i) => (groups[i] = groups[i] || []).push(c));
      order.forEach(i => pc[i] && tr.appendChild(pc[i]));
    }
  } else {
    const tb = table.tBodies[0], rows = Array.from(tb.children);
    rows.forEach(r => r.remove());
    rows.forEach((r, i) => { groups[i] = Array.from(r.children); });
    order.forEach(i => rows[i] && tb.appendChild(rows[i]));
  }
  // plynulý posun (FLIP): buňky vyjedou z místa, kde byly minule
  const t0 = table.getBoundingClientRect(), pos = {};
  for (const i of order) { const r = groups[i][0].getBoundingClientRect(); pos[i] = cols ? r.left - t0.left : r.top - t0.top; }
  if (lastScorePos && lastScorePos.cur !== g.cur && !document.body.classList.contains('demo')) {
    const step = order.length > 1 ? Math.abs(pos[order[1]] - pos[order[0]]) : 40;
    for (const i of order) {
      const was = lastScorePos.p[i];
      const d = was != null ? was - pos[i] : step;
      if (!d) continue;
      const from = cols ? `translateX(${d}px)` : `translateY(${d}px)`;
      for (const c of groups[i]) c.animate([{ transform: from, opacity: was != null ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.3, 1.15, .5, 1)' });
    }
  }
  lastScorePos = { cur: g.cur, p: pos };
}

// šipka u hráče, který je na řadě – při střídání přeskočí k dalšímu
const DART_PTR = '<svg viewBox="0 0 26 12" aria-hidden="true"><path class="fl" d="M1 1.5l6 4.5-6 4.5h4.2l4.3-4.5-4.3-4.5z"/><rect class="sh" x="8.5" y="5" width="7" height="2" rx="1"/><path class="br" d="M15 3.6h5.5l1.4 1.6h3.6l-3.6.8-1.4 1.6H15z"/></svg>';
let ptrPos = null;
function placeTurnPointer() {
  const sc = document.querySelector('.panel.scorecard');
  if (!sc || !game || game.over) { ptrPos = null; return; }
  const row = sc.querySelector('tr.cur'), col = sc.querySelector('th.cur');
  const b = sc.getBoundingClientRect();
  let to, down = false;
  if (row) { const r = row.getBoundingClientRect(); to = { x: r.left - b.left + 5, y: r.top - b.top + r.height / 2 - 6 }; }
  else if (col) { const r = col.getBoundingClientRect(); to = { x: r.left - b.left + r.width / 2 - 13, y: r.top - b.top - 3 }; down = true; }
  else { ptrPos = null; return; }
  const el = document.createElement('div');
  el.className = 'turnptr' + (down ? ' down' : '');
  el.innerHTML = DART_PTR;
  const from = ptrPos && ptrPos.down === down ? ptrPos : to;
  el.style.transform = `translate(${from.x}px, ${from.y}px)`;
  sc.appendChild(el);
  if (from.x !== to.x || from.y !== to.y) {
    el.getBoundingClientRect();
    el.classList.add('hop');
    el.style.transform = `translate(${to.x}px, ${to.y}px)`;
  }
  ptrPos = { ...to, down };
}

function renderGame() {
  if (screen !== 'game') return;
  document.body.dataset.s = 'game';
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
    overlay = `<div class="overlay vyhra"><div class="dlg"><div class="winner">${I.trophy}${g.msg ? `<h2>${esc(g.msg)}</h2>` : ''}<div class="wn">${w ? esc(w) : 'Konec hry'}</div></div>
      ${renderScore(g)}
      ${g.review && g.review.length ? `<div class="review"><b>Rozbor</b>${g.review.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
      <div class="row">${g.tour ? `<button class="btn primary" data-act="go" data-to="tour">${I.trophy}<span>Turnaj</span></button>` : g.type === 'warmup' && setup.type !== 'warmup' ? `<button class="btn primary" data-act="start">Začít zápas</button>` : `<button class="btn primary" data-act="rematch">Odveta</button>`}<button class="btn" data-act="undo">${I.undo}<span>Zpět</span></button></div>
      <div class="row"><button class="btn" data-act="sharegame">${I.share}<span>Sdílet</span></button><button class="btn" data-act="replaygame">Záznam</button><button class="btn" data-act="gostats">Statistiky</button><button class="btn" data-act="endgame">Domů</button></div></div></div>`;
  } else if (g.legOver) {
    overlay = `<div class="banner">${esc(g.msg || 'Leg')} <button class="btn small primary" data-act="next">Další leg</button></div>`;
  }
  const kpHTML = kp.open ? `<div class="keypad">
      <div class="kprow">${[1, 2, 3].map(m => `<button class="${kp.mult === m ? 'sel' : ''}" data-act="kpm" data-m="${m}">${m === 1 ? 'Single' : m === 2 ? 'Double' : 'Treble'}</button>`).join('')}</div>
      <div class="kpgrid">${[...Array(20)].map((_, i) => `<button data-act="kpn" data-n="${i + 1}">${i + 1}</button>`).join('')}
      <button data-act="kpn" data-n="25">${kp.mult === 2 ? 'Bull' : '25'}</button><button data-act="kpn" data-n="0">Mimo</button></div></div>` : '';
  const pp = profileByName(p.name), sch = pp && schemeOf(pp);
  app.innerHTML = `<div class="game ${sch ? 'themed' : ''}" ${sch ? `style="--pa:${sch.a};--pb:${sch.b}"` : ''}>
    <header class="gbar"><button class="ic" data-act="menu">${I.menu}</button>
      <div class="gtitle">${esc(gameName(g))}${g.opts.legs > 1 ? ` <small>· leg ${g.leg}</small>` : ''}</div>
      <div class="camchips">${camChipsHTML()}</div></header>
    <div class="gmain">
      <div class="boardwrap">${boardSVG(targetHighlight(g) + turnMarks, 'id="gboard"')}
        ${showPreview ? '<div class="preview" id="preview"></div>' : ''}
      </div>
      <div class="side">
        <div class="panel">
          <div class="who">${logoHTML(pp, 34)}<span class="lbl">Hází</span><b>${esc(p.name)}</b>${pp && pp.nick ? `<small class="wnick">„${esc(pp.nick)}“</small>` : ''}${(g.turnDone || g.legOver) && ((cam && cam.running) || fusion.sources.size) ? `<span class="pullwait${pullHint ? ' warn' : ''}">${pullHint ? 'V terči ještě něco zůstalo' : 'Vytáhni šipky'}</span>` : ''}${editSlot != null ? '<span class="editing">Oprava hodu ' + (editSlot + 1) + ' – klepni na terč nebo na klávesnici</span>' : ''}</div>
          <div class="turnbar">${slots}<div class="ttotal ${busted ? 'bust' : ''}">${busted ? 'PŘES' : g.type === 'cricket' ? `${p.tm || 0}<small>mk</small>` : total}</div></div>
          ${hn ? `<div class="hint">${esc(hn)}${g.type === 'x01' && hasPersonal(p.name) && /Zavření/.test(hn) ? ' <small class="pers">podle tvých doublů</small>' : ''}</div>` : ''}${isBot(p.name) && !g.over ? '<div class="botmsg">Počítač hází…</div>' : ''}${g.remote && !g.over ? `<div class="botmsg">${remoteBlocked() ? `Na dálku: hází ${esc(p.name)} na svém terči…` : `Na dálku s ${esc(friends ? friends.nameOf(g.remote.id) : '')} – házíš ty`}${friends && !friends.isOn(g.remote.id) ? ' · spojení přerušeno' : ''}</div>` : ''}
          <div class="actions">
            <button class="btn" data-act="undo">${I.undo}<span>Zpět</span></button>
            <button class="btn" data-act="miss">Mimo</button>
            <button class="btn ${kp.open ? 'sel' : ''}" data-act="kp" aria-label="Klávesnice">${I.keys}</button>
            <button class="btn primary" data-act="next"><span>Další</span>${I.chev}</button>
          </div>
          ${kpHTML}${calWarn ? `<button class="btn small nag" data-act="go" data-to="calib">${esc(calWarn)}</button>` : ''}
        </div>
        ${settings.source === 'sim' && settings.useCam ? `<div class="simrow"><button class="btn small" data-act="simthrow">${I.target}<span>Hod (simulace)</span></button><button class="btn small" data-act="simclear">${I.pull}<span>Vytáhnout</span></button><button class="btn small" data-act="preview">${I.eye}<span>Náhled</span></button></div>` : ''}
        <div class="panel scorecard">${renderScore(g)}</div>
      </div>
    </div>${overlay}</div>`;
  const svg = document.getElementById('gboard');
  if (svg) boardLoupe(svg, (x, y) => input(makeDart(x, y, 'manual')));
  if (showPreview) attachPreview();
  tvSend();
  botTick(); hlRun(); vcRun();
  arrangeScore();
  placeTurnPointer();
  placeScene();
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
    <button class="btn" data-act="closemenu">${I.play}<span>Pokračovat ve hře</span></button>
    <button class="btn" data-act="go" data-to="calib">${I.camera}<span>Kamera a kalibrace</span></button>
    <button class="btn" data-act="togglecam">${I.eye}<span>${settings.useCam ? 'Vypnout kameru (zadávat ručně)' : 'Zapnout kameru'}</span></button>
    <button class="btn" data-act="togglevoice">${settings.voice ? I.mute : I.sound}<span>${settings.voice ? 'Vypnout hlas' : 'Zapnout hlas'}</span></button>
    <button class="btn" data-act="go" data-to="home">${I.home}<span>Domů (hra zůstane uložená)</span></button>
    <button class="btn danger" data-act="endgame">${I.stop}<span>Ukončit hru</span></button></div>`;
  document.querySelector('.game').appendChild(m);
}

// ---------- kalibrace ----------
let calLoop = null, drag = -1, devices = [], calView = 1;
function stopCalibLoop() { if (calLoop) cancelAnimationFrame(calLoop); calLoop = null; }

async function renderCalib() {
  const camRole = role === 'camera';
  app.innerHTML = `<div class="page calib">
    <header class="topbar">${camRole ? '' : `<button class="ic" data-act="calback">${I.back}</button>`}<h2>${camRole ? 'Režim kamery' : 'Kamera a kalibrace'}</h2></header>
    ${camRole ? `<div class="camrole glass"><div>${esc(linkStatus)}</div><div class="rinfo">${esc(remoteInfo)}</div></div>` : ''}
    <div class="calwrap"><canvas id="calc"></canvas><div class="calmsg" id="calmsg">Spouštím kameru…</div></div>
    <div class="calstatus" id="calstatus"></div>
    <div class="row"><button class="btn primary" data-act="calauto">${I.target}<span>Najít terč automaticky</span></button></div>
    ${settings.useCam && cal && !cal.fresh ? `<div class="row"><button class="btn" data-act="chkcheck">${I.eye}<span>Kontrola kamery (3 zkušební šipky)</span></button></div>` : ''}
    <h3>Umístění terče a odhodové čáry</h3>
    <a href="ar/oche_zed.usdz?v=48#allowsContentScaling=0" class="btn primary">${I.target}<span>Vyznačit čáru a střed terče (AR na zeď)</span></a>
    <p class="help"><b>Doporučeno.</b> Otevře se rozšířená realita iPhonu (LiDAR, skutečná velikost, nahoře zvolené <b>AR</b>). Namiř na zeď <b>tam, kde bude střed terče</b> – model se na ni přichytí křížkem napřed, takže vzdálenost čáry od zdi sedí sama.
      Pak ho prstem posouvej po zdi <b>dolů a do strany</b>, až <b>bílá čára</b> leží přesně na patě zdi (spára zeď–podlaha) pod místem pro terč.
      <b>Červený křížek</b> = střed bullu 173 cm nad podlahou (žlutý kruh = obrys terče), <b>zelená čára</b> na podlaze = odhodová čára, hrana blíž k terči je 237 cm od zdi.
      Visí-li terč na zdi, je jeho čelo asi o 4 cm blíž – čáru si pak vyznač o 4 cm dál. Křížek se při chůzi trochu posouvá, protože iPhone zná rovinu zdi jen na pár cm přesně (AR v prohlížeči nedovolí víc). Proto: nejdřív pomalu přejeď telefonem po celé zdi, pak bílou čáru dorovnej k podlaze a místo si označ, až stojíš <b>kolmo před křížkem</b> asi 1 m od zdi. Pro jistotu zkontroluj metrem. Prsty model nezvětšíš, měřítko je 1 : 1. Znovu umístit: přepni nahoře na Objekt a zpět na AR.</p>
    <a href="${arHref()}" id="arlink" class="btn">${I.target}<span>Totéž položené na podlahu</span></a>
    <p class="help">Na podlahu: namiř na volnou podlahu, model dosedne; pak ho dotáhni bílou čarou k patě zdi. Když iPhone vezme za podlahu vyšší plochu a čára visí, nastav o kolik a otevři znovu:</p>
    <div class="opt"><span>Čára nad podlahou o</span><div class="row" style="margin:0;align-items:center;flex-wrap:nowrap"><button class="btn small" data-act="ardrop" data-d="-10">−10</button><button class="btn small" data-act="ardrop" data-d="-2">−2</button><b id="ardropv" style="min-width:58px;text-align:center">${settings.arDrop || 0} cm</b><button class="btn small" data-act="ardrop" data-d="2">+2</button><button class="btn small" data-act="ardrop" data-d="10">+10</button></div></div>
    <p class="help">Vytáhni šipky a ťukni na <b>Najít terč automaticky</b>. Žlutá síť musí sedět na dráty terče a číslo <b>20</b> být u dvacítky – když je jinde, otoč síť šipkami. Jde to i ručně: přetáhni 5 bodů (průsečíky <b>vnějšího drátu double</b> s dráty <b>20|1, 6|10, 3|19, 11|14</b> a <b>střed bullu</b>) a ulož.</p>
    <div class="row"><button class="btn small" data-act="calrot" data-d="-36">↺ Otočit</button><button class="btn small" data-act="calrot" data-d="36">Otočit ↻</button></div>
    <div class="row"><button class="btn" data-act="calsave">Uložit kalibraci</button><button class="btn" data-act="calreset">Výchozí body</button><button class="btn" data-act="calempty">Terč je prázdný</button></div>
    ${settings.source === 'sim' ? `<div class="row"><button class="btn small" data-act="calsim">Auto (simulace)</button><button class="btn small" data-act="simthrow">${I.target}<span>Hod</span></button><button class="btn small" data-act="simclear">${I.pull}<span>Vytáhnout</span></button></div>` : ''}
    <div class="opt"><span>Zdroj</span><div class="seg"><button class="${settings.source === 'camera' ? 'sel' : ''}" data-act="src" data-v="camera">Kamera</button><button class="${settings.source === 'sim' ? 'sel' : ''}" data-act="src" data-v="sim">Simulace</button></div></div>
    <div class="opt"><span>Kamera</span><select id="camsel"><option value="">Zadní (výchozí)</option></select></div>
    <div class="opt" id="zoomrow"></div>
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
  } catch (e) {
    // klepnutí na tlačítko = gesto uživatele, iPhone pak spolehlivěji ukáže dotaz na povolení kamery
    msg.innerHTML = `<div style="display:grid;gap:12px;justify-items:center;padding:0 16px">${esc(camErrText(e))}<small style="opacity:.6">${esc((e && e.name || '') + ' ' + (e && e.message || ''))}</small><button class="btn primary small" data-act="camretry">Spustit kameru</button></div>`;
    return;
  }
  devices = await listCameras();
  const sel = document.getElementById('camsel');
  if (sel) {
    for (const d of devices) { const o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || 'Kamera'; if (d.deviceId === settings.deviceId) o.selected = true; sel.appendChild(o); }
    sel.onchange = async () => { settings.deviceId = sel.value || null; settings.zoom = null; saveSettings(); stopCamera(); renderCalib(); };
  }
  setupZoom();
  document.getElementById('sidesel').onchange = e => { cal.side = e.target.value; applyCal(); };
  document.getElementById('sens').oninput = e => { cal.sens = +e.target.value; cam.det.sens = cal.sens; LS.set('sipky.cal', cal); };
  setupCalCanvas();
  updateCalibStatus();
  // poprvé (ještě nezkalibrováno) zkusí terč najít sám, až se kamera ustálí
  if (cal && cal.fresh && !calAutoTried) { calAutoTried = true; setTimeout(() => { if (screen === 'calib') actions.calauto(true); }, 1200); }
}
let calAutoTried = false;
// zoom: dál od terče a pořád dost velký obraz; po změně se terč hledá znovu
function setupZoom() {
  const zr = document.getElementById('zoomrow');
  if (!zr) return;
  // přiblížení náhledu: kolem bullu, aby šly body přesně nastavit i u vzdáleného terče
  const pv = document.createElement('div'); pv.className = 'opt';
  pv.innerHTML = `<span>Zoom náhledu <b id="pzv">${calView.toFixed(1)}×</b></span><input type="range" id="pzoom" min="1" max="5" step="0.25" value="${calView}">`;
  zr.after(pv);
  const pin = pv.querySelector('input');
  pin.oninput = () => { calView = +pin.value; document.getElementById('pzv').textContent = calView.toFixed(1) + '×'; };
  if (settings.source !== 'camera') { zr.remove(); return; }
  const z = cam && cam.zoomInfo();
  // Safari na iPhonu optický zoom webu nedává – zbývá vysoké rozlišení a zoom náhledu
  if (!z) { zr.remove(); return; }
  const max = Math.min(z.max, 10), val = Math.min(max, Math.max(z.min, settings.zoom || z.cur));
  zr.innerHTML = `<span>Zoom kamery <b id="zoomv">${val.toFixed(1)}×</b></span><input type="range" id="zoom" min="${z.min}" max="${max}" step="${z.step}" value="${val}">`;
  const inp = zr.querySelector('input');
  inp.oninput = () => { document.getElementById('zoomv').textContent = (+inp.value).toFixed(1) + '×'; cam.setZoom(+inp.value); };
  inp.onchange = async () => {
    settings.zoom = +inp.value; saveSettings();
    const ok = await cam.setZoom(+inp.value);
    await new Promise(r => setTimeout(r, 700));
    const now = cam.zoomNow();
    if (!ok || (now != null && Math.abs(now - inp.value) > 0.15)) {
      toast(`Kamera zoom nepřijala (je ${now != null ? now.toFixed(1) + '×' : '?'}). Zkus v „Kamera“ teleobjektiv.`, 4500);
      return;
    }
    toast(`Zoom ${(now ?? +inp.value).toFixed(1)}× – hledám terč znovu`);
    setTimeout(() => { if (screen === 'calib') actions.calauto(); }, 400);
  };
}
function applyCal() {
  const wasRunning = cam.running;
  cam.setCalibration(cal);
  if (!cal.fresh && !cal.sim && cam.ready) {
    const t = camThumb(); if (t) { cal.thumb = t; calWarn = ''; }
    try { const s = trackSnapshot(cam); if (s) cal.track = s; } catch { }
  }
  LS.set('sipky.cal', cal);
  if (!cal.fresh && cam.ready && !wasRunning) cam.start(10);
  updateSources();
}
function updateCalibStatus() {
  const el = document.getElementById('calstatus');
  if (!el) return;
  const parts = [];
  if (cam && cam.ready && cam.running) parts.push(`Detekce běží (${cam.fps} sn/s)`);
  else if (cal && cal.fresh) parts.push('Nastav body a ulož kalibraci');
  if (cam && cam.srcW && settings.source === 'camera') parts.push(`${esc(cam.label || 'kamera')} ${cam.srcW}×${cam.srcH}`);
  if (lastCamText) parts.push(`poslední: <b>${esc(lastCamText)}</b>`);
  el.innerHTML = parts.join(' · ');
  const ri = document.querySelector('.rinfo'); if (ri) ri.textContent = remoteInfo;
}

function setupCalCanvas() {
  const c = document.getElementById('calc');
  if (!c || !cam || !cam.source) return;
  const ctx = c.getContext('2d');
  const W = cam.srcW, H = cam.srcH;
  // obraz se vejde do pevného okna nahoře (na výšku i na šířku), okno stojí hned pod hlavičkou
  const fit = () => {
    const box = c.parentElement, tb = document.querySelector('.calib .topbar');
    if (tb) box.style.top = tb.getBoundingClientRect().height + 'px';
    // obraz vyplní celé okno; co přečnívá, se ořízne (výřez se drží kolem bullu)
    const w = box.clientWidth, h = box.clientHeight;
    c.width = Math.round(w * devicePixelRatio); c.height = Math.round(h * devicePixelRatio);
    c.style.width = w + 'px'; c.style.height = h + 'px';
  };
  fit();
  // výřez náhledu (zoom kolem bullu); při tažení bodu zůstává stát
  let vx = 0, vy = 0, vw = W, vh = H;
  const view = () => {
    const a = c.width / c.height;
    const vw0 = W / H > a ? H * a : W, vh0 = W / H > a ? H : W / a;
    vw = vw0 / calView; vh = vh0 / calView;
    const [bx, by] = cal.pts[4] || [0.5, 0.5];
    vx = Math.min(W - vw, Math.max(0, bx * W - vw / 2)); vy = Math.min(H - vh, Math.max(0, by * H - vh / 2));
  };
  view();
  const toSrc = ev => { const r = c.getBoundingClientRect(); return [vx + (ev.clientX - r.left) / r.width * vw, vy + (ev.clientY - r.top) / r.height * vh]; };
  let dragOff = [0, 0];
  c.onpointerdown = ev => {
    const p = toSrc(ev), r = c.getBoundingClientRect(), tol = 34 / r.width * vw;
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
    if (drag < 0) view();
    const s = c.width / vw, X = u => (u - vx) * s, Y = v => (v - vy) * s;
    ctx.drawImage(cam.source, vx, vy, vw, vh, 0, 0, c.width, c.height);
    const img = cal.pts.map(([nx, ny]) => [nx * W, ny * H]);
    const Hb = solveH(CAL_POINTS.map(p => p.b), img);
    if (Hb) {
      ctx.strokeStyle = 'rgba(255,230,0,0.85)'; ctx.lineWidth = Math.max(1, 1.2 * devicePixelRatio);
      for (const r of [R.bullIn, R.bullOut, R.trebIn, R.trebOut, R.dblIn, R.dblOut]) {
        ctx.beginPath();
        for (let a = 0; a <= 360; a += 4) { const [u, v] = apply(Hb, ...pointAt(r, a)); a ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v)); }
        ctx.stroke();
      }
      for (let i = 0; i < 20; i++) {
        const [u1, v1] = apply(Hb, ...pointAt(R.bullOut, i * 18 + 9)), [u2, v2] = apply(Hb, ...pointAt(R.dblOut, i * 18 + 9));
        ctx.beginPath(); ctx.moveTo(X(u1), Y(v1)); ctx.lineTo(X(u2), Y(v2)); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,230,0,0.9)'; ctx.font = `${12 * devicePixelRatio}px sans-serif`; ctx.textAlign = 'center';
      for (let i = 0; i < 20; i++) { const [u, v] = apply(Hb, ...pointAt(190, i * 18)); ctx.fillText(String(ORDER[i]), X(u), Y(v) + 4 * devicePixelRatio); }
      // detekce
      const now = Date.now();
      for (const d of detections) {
        if (now - d.t > 15000) continue;
        const [u, v] = apply(Hb, d.tip[0], d.tip[1]);
        ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2 * devicePixelRatio;
        ctx.beginPath(); ctx.arc(X(u), Y(v), 7 * devicePixelRatio, 0, 7); ctx.stroke();
      }
    }
    cal.pts.forEach(([nx, ny], i) => {
      const x = X(nx * W), y = Y(ny * H), rr = 9 * devicePixelRatio;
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
      const lx = X(nx * W) < c.width / 2 ? c.width - L - 8 : L + 8, ly = L + 8;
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

// ---------- profily a cíle ----------
function goalsAfterSave(g) {
  const msgs = [];
  for (const p of g.players) {
    if (isBot(p.name)) continue;
    for (const b of newBadges(p.name)) msgs.push(`${p.name}: nový odznak – ${b.n}`);
    if (markDaily(p.name, dailyFor(p.name))) msgs.push(`${p.name}: denní výzva splněna!`);
  }
  msgs.forEach((m, i) => setTimeout(() => { toast(m, 3800); beep(1180, 0.12); }, 600 + i * 4000));
  if (g.tour) {
    const t = loadTour();
    if (t && t.id === g.tour.tid && g.winner != null) {
      const legs = g.type === 'x01' && g.opts.legs > 1 ? [g.players[0].legs, g.players[1].legs] : null;
      recordResult(t, g.tour.mid, g.players[g.winner].name, legs);
      tourShare();
      if (t.done) setTimeout(() => { toast(`${t.name}: vítěz ${t.champion}!`, 5000); say(`Vítězem turnaje je ${t.champion}!`); }, 900);
    }
  }
  const done = checkGoals(g.players.map(p => p.name), playerStats, loadHistory());
  done.forEach((d, i) => setTimeout(() => {
    toast(`${d.name}: cíl splněn – ${goalText(d.goal)}`, 5000);
    beep(1320, 0.15);
    if (settings.voice) say(`${d.name} má splněný cíl. ${goalText(d.goal).replace('≥', 'aspoň').replace('≤', 'nejvýš')}`);
  }, 1800 + i * 5200));
  try { g.review = gameReview(g, isBot); } catch (e) { g.review = []; console.warn(e); }
  if (g.review.length && settings.review && settings.voice) setTimeout(() => speakSegs(g.review.join(' '), 'cs', false), 3200 + done.length * 5200);
}

function goalHTML(goal, st, name) {
  const s = goalState(goal, st, loadHistory(), name) || { value: null, pct: 0, done: false };
  const T = GOAL_TYPES[goal.type];
  const when = goal.doneAt ? new Date(goal.doneAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' }) : '';
  return `<div class="goal ${s.done ? 'done' : ''}">
    <div class="gh"><span class="gt">${esc(goalText(goal))}</span><span class="gv">${s.done ? `${I.check} ${when}` : `${fmtValue(goal, s.value)} / ${goal.target}${T.unit || ''}`}</span></div>
    <div class="bar"><i style="width:${Math.round((s.done ? 1 : s.pct) * 100)}%"></i></div>
    <small>${esc(T.hint)}</small></div>`;
}

function renderProfiles() {
  if (profEdit) return renderProfileEdit();
  const list = loadProfiles();
  let h = `<div class="page profiles"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Profily a cíle</h2></header>
    <div class="newprof"><input id="newpname" class="pname" placeholder="Jméno nového hráče" maxlength="24" autocomplete="off"><button class="btn primary" data-act="profnew">${I.plus}<span>Založit</span></button></div>`;
  if (!list.length) h += `<p class="help">Založ si profil a nastav si cíl, čeho chceš dosáhnout – třeba <b>průměr 60</b>, <b>30 % na zavření</b> nebo <b>první 180</b>. Pokrok se počítá sám z odehraných her a splnění aplikace ohlásí.</p>`;
  for (const p of list) {
    const st = playerStats(p.name), avg = st.trend.length ? (st.trend.reduce((a, b) => a + b.v, 0) / st.trend.length).toFixed(1) : null;
    h += `<div class="pcard panel">
      <div class="ph">${logoHTML(p, 36) || `<i class="pdot big" style="background:${p.color}"></i>`}<div class="grow"><div class="pnm">${esc(p.name)}</div><small>${st.games} ${st.games === 1 ? 'hra' : st.games >= 2 && st.games <= 4 ? 'hry' : 'her'}${avg ? ` · průměr ${avg}` : ''}${st.games ? ` · výher ${st.wins}` : ''}</small></div>
      <button class="ic" data-act="profedit" data-id="${p.id}">${I.gear}</button></div>
      ${p.goals.length ? p.goals.map(g => goalHTML(g, st, p.name)).join('') : `<button class="btn small" data-act="profedit" data-id="${p.id}">${I.target}<span>Nastavit cíl</span></button>`}
    </div>`;
  }
  app.innerHTML = h + '</div>';
}

function renderProfileEdit() {
  const p = loadProfiles().find(q => q.id === profEdit);
  if (!p) { profEdit = null; return renderProfiles(); }
  const T = GOAL_TYPES[profGType] || GOAL_TYPES.avg, st = playerStats(p.name);
  let h = `<div class="page profiles"><header class="topbar"><button class="ic" data-act="profback">${I.back}</button><h2>${esc(p.name)}</h2></header>
    <h3>Jméno</h3><div class="newprof"><input id="profname" class="pname" value="${esc(p.name)}" maxlength="24" autocomplete="off"><button class="btn" data-act="profrename">Uložit</button></div>
    <h3>Barevné schéma</h3><div class="schemes">${SCHEMES.map(s => `<button class="sch ${schemeOf(p).k === s.k ? 'sel' : ''}" data-act="profscheme" data-k="${s.k}" style="--a:${s.a};--b:${s.b}"><i></i><span>${s.n}</span></button>`).join('')}</div>
    <h3>Logo</h3><div class="logos"><button class="lg ${!p.logo ? 'sel' : ''}" data-act="proflogo" data-k="">bez</button>${Object.entries(LOGOS).map(([k, [n]]) => `<button class="lg ${p.logo && p.logo.t === 'preset' && p.logo.k === k ? 'sel' : ''}" data-act="proflogo" data-k="${k}" title="${n}">${logoHTML({ ...p, logo: { t: 'preset', k } }, 40)}</button>`).join('')}${p.logo && p.logo.t === 'img' ? `<button class="lg sel">${logoHTML(p, 40)}</button>` : ''}</div>
    <label class="btn small imp">Nahrát vlastní logo (obrázek)<input type="file" id="lgfile" accept="image/*" hidden></label>
    <h3>Přezdívka</h3><div class="newprof"><input id="profnick" class="pname" value="${esc(p.nick || '')}" maxlength="24" autocomplete="off" placeholder="např. Kladivo"><button class="btn" data-act="profnick">Uložit</button></div>
    <h3>Moje šipky</h3>
    <p class="help small">Zapiš si sady šipek (třeba „Target 22 g“). Hry se pak ukládají s vybranou sadou a ve statistikách uvidíš, se kterou ti to jde líp.</p>
    ${(p.darts || []).map(d => `<div class="pack ${d.id === p.dart ? 'sel' : ''}"><button class="pk" data-act="dsetsel" data-id="${d.id}"><b>${esc(d.name)}</b><small>${d.id === p.dart ? 'teď házím těmito' : 'klepni = házím těmito'}</small></button><button class="ic" data-act="dsetdel" data-id="${d.id}">${I.trash}</button></div>`).join('')}
    <div class="newprof"><input id="dsetname" class="pname" maxlength="30" placeholder="Název sady, např. Target 22 g" autocomplete="off"><button class="btn" data-act="dsetadd">${I.plus}<span>Přidat</span></button></div>
    <h3>Jméno pro vyvolávače</h3>
    <p class="help small">Nahraj své jméno tak, jak ho má vyvolávač říkat (třeba „Robert!“ nebo přezdívku) – pak řekne „Robert… you require 40“. Bez nahrávky jméno vynechá.</p>
    <div class="row">${callRec ? `<button class="btn primary" data-act="cnstop">${I.stop}<span>Nahrávám… stop</span></button>` : `<button class="btn" data-act="cnrec">${I.mic}<span>Nahrát mikrofonem</span></button>`}<label class="btn imp">Nahrát soubor<input type="file" id="cnfile" accept="audio/*" hidden></label></div>
    ${p.callname ? `<div class="row"><button class="btn small" data-act="cnplay">${I.play}<span>Přehrát s vyvolávačem</span></button><button class="btn small" data-act="cndel">${I.trash}<span>Smazat</span></button></div>` : ''}
    <h3>Nástupní hudba</h3>`;
  if (p.music) h += `<div class="panel music"><div class="mname">${I.sound}<b>${esc(p.music.name)}</b></div>
      <div class="opt"><span>Začít od (s)</span><input id="mstart" class="numin" type="number" inputmode="numeric" min="0" step="1" value="${p.music.start || 0}"></div>
      <div class="opt"><span>Délka</span><div class="seg">${[15, 30, 45, 60].map(v => `<button class="${(p.music.len || 30) === v ? 'sel' : ''}" data-act="profmlen" data-v="${v}">${v} s</button>`).join('')}</div></div>
      <div class="row"><button class="btn" data-act="proftry">${I.play}<span>Vyzkoušet nástup</span></button><button class="btn" data-act="profmdel">${I.trash}<span>Odebrat</span></button></div></div>`;
  else h += `<p class="help">Nahraj mp3 – při nástupu do hry se přehraje a hlasatel tě představí (přezdívka, forma, série, bilance se soupeřem…). Nástup jde přeskočit.</p>`;
  h += `<label class="btn imp">${p.music ? 'Vyměnit hudbu' : 'Nahrát hudbu (mp3)'}<input type="file" id="mfile" accept="audio/*,.mp3,.m4a,.wav" hidden></label>
    ${p.music ? '' : `<button class="btn small" data-act="proftry">${I.play}<span>Vyzkoušet nástup bez hudby</span></button>`}
    <h3>Cíle</h3>`;
  if (!p.goals.length) h += `<p class="help">Zatím žádný cíl.</p>`;
  p.goals.forEach((g, i) => { h += `<div class="goalrow">${goalHTML(g, st, p.name)}<button class="ic" data-act="profgdel" data-i="${i}">${I.trash}</button></div>`; });
  const cur = T.value(st, loadHistory(), p.name, { created: Date.now() });
  h += `<h3>Přidat cíl</h3><div class="panel addgoal">
    <select id="gtype">${Object.entries(GOAL_TYPES).map(([k, t]) => `<option value="${k}" ${k === profGType ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select>
    <small>${esc(T.hint)}${cur != null && !['n180', 'n100'].includes(profGType) ? ` · teď: <b>${T.fmt(cur)}${T.unit || ''}</b>` : ''}</small>
    <div class="chips">${T.presets.map(v => `<button class="chip" data-act="profgadd" data-v="${v}">${v}${T.unit || ''}</button>`).join('')}</div>
    <div class="newprof"><input id="gcustom" class="pname" type="number" inputmode="decimal" step="any" placeholder="Vlastní hodnota"><button class="btn" data-act="profgaddc">${I.plus}<span>Přidat</span></button></div>
  </div>
  <button class="btn danger" data-act="profdel">${I.trash}<span>Smazat profil (statistiky zůstanou)</span></button></div>`;
  app.innerHTML = h;
  document.getElementById('gtype').onchange = e => { profGType = e.target.value; renderProfileEdit(); };
}

function addGoal(v) {
  v = parseFloat(String(v).replace(',', '.'));
  if (!isFinite(v) || v <= 0) return toast('Zadej kladné číslo');
  updateProfile(profEdit, p => p.goals.push({ type: profGType, target: v, created: Date.now() }));
  toast('Cíl přidán'); renderProfileEdit();
}

// ---------- statistiky ----------
const PERIODS = [['week', 'Týden', 7], ['month', 'Měsíc', 30], ['year', 'Rok', 365], ['all', 'Vše', 0]];
const MONTHS = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
const fmtD = d => new Date(d).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: '2-digit' });
const avgOf = x => x.tDarts ? x.points / x.tDarts * 3 : null;

function renderStats() {
  // profily první, pak ostatní hráči z historie
  const profs = loadProfiles(), names = [...new Set([...profs.map(p => p.name), ...knownPlayers()])];
  if (!statsPlayer || !names.includes(statsPlayer)) statsPlayer = names[0] || null;
  let h = `<div class="page stats"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Statistiky</h2>${statsPlayer ? `<button class="ic" data-act="sharestats" aria-label="Sdílet">${I.share}</button>` : ''}</header>`;
  if (!statsPlayer) { app.innerHTML = h + '<p class="help">Zatím žádné dohrané hry.</p></div>'; return; }
  const dot = n => { const p = profileByName(n); return p ? `<i class="pdot" style="background:${p.color}"></i>` : ''; };
  h += `<div class="chips">${names.map(n => `<button class="chip ${n === statsPlayer ? 'sel' : ''}" data-act="statsp" data-name="${esc(n)}">${dot(n)}${esc(n)}</button>`).join('')}</div>`;
  const per = PERIODS.find(p => p[0] === statsPeriod) || PERIODS[3], since = per[2] ? Date.now() - per[2] * 864e5 : 0;
  h += `<div class="opt"><span>Období</span><div class="seg">${PERIODS.map(([k, l]) => `<button class="${k === per[0] ? 'sel' : ''}" data-act="statsper" data-v="${k}">${l}</button>`).join('')}</div></div>`;
  if (statsVs) return renderCompare(h, since, per);
  const s = playerStats(statsPlayer, since), x = s.x01;
  const tile = (l, v, sub = '') => `<div class="tile"><div class="tval">${v}</div><div class="tl">${l}</div>${sub ? `<div class="ts">${sub}</div>` : ''}</div>`;
  const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–';
  if (!s.games) h += `<p class="help">V tomhle období žádná hra.</p>`;
  else h += `<h3>Přehled · ${per[1].toLowerCase()}</h3><div class="tiles">
    ${tile('Her', s.games)}${tile('Výher', s.wins, s.mp ? pct(s.wins, s.mp) : '')}${tile('Šipek', s.darts)}
    ${tile('Průměr (3 š.)', avgOf(x) ? avgOf(x).toFixed(1) : '–', 'X01')}
    ${tile('Prvních 9', x.f9d ? (x.f9p / x.f9d * 3).toFixed(1) : '–')}
    ${tile('Zavírání', pct(x.coHit, x.coAtt), `${x.coHit}/${x.coAtt}`)}
    ${tile('Doubly', s.dbl != null ? Math.round(s.dbl) + ' %' : '–')}
    ${tile('Nejvyšší zavření', x.hiCo || '–')}${tile('Nejlepší leg', x.bestLeg ? x.bestLeg + ' š.' : '–')}
    ${tile('Nejvyšší nához', x.hiTurn || '–')}${tile('Bodů naházeno', x.points)}
    ${tile('100+', x.t100)}${tile('140+', x.t140)}${tile('180', x.t180)}
    ${tile('Kriket MPR', s.cricket.rounds ? (s.cricket.marks / s.cricket.rounds).toFixed(2) : '–')}
  </div>`;
  // rekordy
  const R = playerRecords(statsPlayer);
  const rec = (k, l, f) => R[k] ? tile(l, f(R[k].v), fmtD(R[k].d)) : '';
  const recs = [rec('bestAvg', 'Nejlepší průměr', v => v.toFixed(1)), rec('bestF9', 'Nejlepších 9', v => v.toFixed(1)), rec('hiTurn', 'Nejvyšší nához', v => v),
    rec('hiCo', 'Nejvyšší zavření', v => v), rec('bestLeg', 'Nejkratší leg', v => v + ' š.'), rec('most180', '180 v zápase', v => v),
    rec('bestMpr', 'Kriket MPR', v => v.toFixed(2)), rec('streak', 'Výher v řadě', v => v)].join('');
  if (recs) h += `<h3>Rekordy (celkově)</h3><div class="tiles">${recs}</div>`;
  if (!isBot(statsPlayer)) {
    const AD = aimAdvice(t20Offsets(statsPlayer));
    if (AD) {
      const [tx, ty] = regionCenter(20, 3);
      const dots = AD.offs.slice(-250).map(([dx, dy]) => `<circle cx="${tx + dx}" cy="${ty + dy}" r="3.5" fill="#5ec8ff" opacity=".7"/>`).join('');
      const mark = `<circle cx="${AD.best.x}" cy="${AD.best.y}" r="7" fill="none" stroke="#7dffa8" stroke-width="3"/><circle cx="${tx + AD.bias[0]}" cy="${ty + AD.bias[1]}" r="4" fill="#ffd25e"/>`;
      const gain = AD.best.v - AD.t20;
      h += `<h3>Kam mířit · ${AD.n} šipek na T20</h3><div class="aim"><div class="aimb">${boardSVG(dots + mark)}</div><div class="aimt">
        <p>Na T20 nahodíš v průměru <b>${(AD.t20 * 3).toFixed(1)}</b> na 3 šipky. Šipky ti padají ${biasText(AD.bias)}, rozptyl ±${Math.round(AD.sd)} mm.</p>
        ${gain * 3 >= 2 ? `<p>Pro tvůj rozptyl je nejvýhodnější mířit ${AD.bestLabel === 'T20' ? 'na <b>T20, ale kousek proti tvému posunu</b>' : `na <b>${AD.bestLabel}</b>`} (zelený kroužek): ${(AD.best.v * 3).toFixed(1)} na 3 šipky, o ${(gain * 3).toFixed(1)} víc.</p>` : '<p>T20 je pro tebe správný cíl, jinde bys nahodil míň.</p>'}
        <p class="help small">Pro srovnání: T19 ${(AD.named.T19 * 3).toFixed(1)} · T18 ${(AD.named.T18 * 3).toFixed(1)} · Bull ${(AD.named.Bull * 3).toFixed(1)} (při stejném rozptylu). Žlutá tečka = kam ti šipky padají v průměru.</p></div></div>`;
    }
    const B = badgesOf(statsPlayer), got = B.filter(b => b.got).length;
    h += `<h3>Odznaky ${got} / ${B.length}</h3><div class="badges">${B.map(b => `<div class="bdg ${b.got ? 'got' : ''}" title="${esc(b.d)}"><b>${esc(b.n)}</b><small>${esc(b.d)}</small></div>`).join('')}</div>`;
  }
  // vývoj po měsících
  const M = monthlyStats(statsPlayer, 12);
  if (M.some(m => m.games)) {
    const mx = Math.max(10, ...M.map(m => m.avg || 0)), mg = Math.max(1, ...M.map(m => m.games));
    h += `<h3>Vývoj po měsících</h3><div class="months">${M.map(m => `<div class="mo" title="${m.games} her">
      <span class="mv">${m.avg ? m.avg.toFixed(0) : ''}</span>
      <div class="mb"><i style="height:${m.avg ? m.avg / mx * 100 : 0}%"></i></div>
      <div class="mg"><i style="width:${m.games / mg * 100}%"></i></div>
      <span class="ml">${MONTHS[m.m]}</span></div>`).join('')}</div><p class="help small">Sloupec = průměr X01 na 3 šipky, čárka pod ním = počet her v měsíci.</p>`;
  }
  // bilance
  const hh = headToHead(statsPlayer, since);
  if (hh.length) {
    h += `<h3>Bilance se soupeři · ${per[1].toLowerCase()}</h3><div class="h2h">${hh.map(e => {
      const t = e.w + e.l;
      return `<button class="h2r" data-act="statsvs" data-name="${esc(e.name)}"><span class="hn">${dot(e.name)}${esc(e.name)}</span>
        <span class="hs"><b class="w">${e.w}</b> : <b class="l">${e.l}</b>${e.games > t ? ` <small>(${e.games} her)</small>` : ''}</span>
        <span class="hb"><i style="width:${t ? e.w / t * 100 : 50}%"></i></span>${I.chev}</button>`;
    }).join('')}</div>`;
  }
  if (s.trend.length > 1) {
    const vs = s.trend.map(t => t.v), mn = Math.min(...vs) - 2, mxx = Math.max(...vs) + 2, W = 300, H = 80;
    const pts = vs.map((v, i) => `${(i / (vs.length - 1) * W).toFixed(1)},${(H - (v - mn) / (mxx - mn) * H).toFixed(1)}`).join(' ');
    h += `<h3>Průměr X01 v posledních ${vs.length} hrách</h3><svg class="trend" viewBox="-30 -8 ${W + 40} ${H + 16}"><polyline points="${pts}"/>
      <text x="-4" y="4" text-anchor="end">${mxx.toFixed(0)}</text><text x="-4" y="${H}" text-anchor="end">${mn.toFixed(0)}</text></svg>`;
  }
  const dbl = Object.entries(s.targets).filter(([k]) => /^D\d+$|^Bull$/.test(k)).sort((a, b) => (parseInt(a[0].slice(1)) || 25) - (parseInt(b[0].slice(1)) || 25));
  if (dbl.length) {
    const DS = dartSetStats(statsPlayer);
    if (DS.length) h += `<h3>Podle šipek</h3><table class="sc ttab"><thead><tr><th>Sada</th><th>Her</th><th>Průměr</th><th>Prvních 9</th><th>Doubly</th></tr></thead><tbody>${DS.map(o => `<tr><td class="nm">${esc(o.name)}</td><td>${o.games}</td><td class="big">${o.d ? (o.pts / o.d * 3).toFixed(1) : '–'}</td><td>${o.f9d ? (o.f9p / o.f9d * 3).toFixed(1) : '–'}</td><td>${o.dA ? Math.round(o.dH / o.dA * 100) + ' %' : '–'}</td></tr>`).join('')}</tbody></table>`;
    const DA = doubleAdvice(doubleOffsets(statsPlayer));
    if (DA) {
      const pc = x => Math.round(x * 100) + ' %', [br, bt] = DA.bias, mm = v => Math.round(Math.abs(v));
      const rad = Math.abs(br) < 2 ? 'na střed doublu' : `${mm(br)} mm ${br > 0 ? 'ven (mimo terč)' : 'dovnitř'}`;
      const sid = Math.abs(bt) < 3 ? '' : ` a ${mm(bt)} mm ${bt > 0 ? 'po směru hodinových ručiček' : 'proti směru hodinových ručiček'}`;
      const adv = DA.best.a === 0 && Math.abs(bt) < 3 ? 'Míříš dobře, zlepšit jde jen menší rozptyl.' :
        `Miř ${DA.best.a < 0 ? `o ${-DA.best.a} mm víc dovnitř` : DA.best.a > 0 ? `o ${DA.best.a} mm víc ven` : 'radiálně stejně'}${Math.abs(bt) >= 3 ? ` a o ${mm(bt)} mm ${bt > 0 ? 'proti směru hodin' : 'po směru hodin'}` : ''} → podle modelu trefy ${pc(DA.now.hit)} → ${pc(DA.best.hit)}, ven za nulu ${pc(DA.now.out)} → ${pc(DA.best.out)}.`;
      h += `<h3>Kam mířit na doubly · ${DA.n} šipek</h3><div class="panel"><p>Trefuješ <b>${pc(DA.real)}</b>. Šipky ti padají v průměru ${rad}${sid}, rozptyl ±${mm(DA.sd[0])} mm do hloubky a ±${mm(DA.sd[1])} mm do strany. Ven (za 0) jde ${pc(DA.now.out)} šipek.</p><p><b>${adv}</b></p>
        <p class="help small">Double je široký jen 8 mm. Mířit kousek dovnitř se vyplatí i za cenu pár tref: netrefa uvnitř je single a dá se dál zavírat, venku je to nula.</p></div>`;
    }
    h += `<h3>Úspěšnost na double</h3><div class="dbl">${dbl.map(([k, [a, hh2]]) => `<div class="dc"><b>${k}</b><div class="bar"><i style="width:${a ? hh2 / a * 100 : 0}%"></i></div><span>${pct(hh2, a)} <small>${hh2}/${a}</small></span></div>`).join('')}</div>`;
  }
  const OT = { 'atc-any': 'Around the Clock (nejméně šipek)', 'atc-single': 'ATC single', 'atc-double': 'ATC double', 'atc-triple': 'ATC treble', doubles: 'Doublové kolečko (nejméně šipek)', 'doubles-pct': 'Doublové kolečko s limitem (úspěšnost %)', bobs27: "Bob's 27", shanghai: 'Shanghai', halveit: 'Halve-It', scoring: 'Sčítání', parchis: 'Parchís (nejvíc vyhození v jedné hře)', killer: 'Killer (vzaté životy)', c121: '121 (nejvyšší zavřený cíl)', checkouts: 'Náhodná zavření (úspěšnost %)', golf: 'Golf (nejméně ran)', baseball: 'Baseball (body)', mickey: 'Mickey Mouse (body)', warmup: 'Rozehrání (zásahy)', catch40: 'Catch 40 (body)', ttt: 'Piškvorky (obsazená pole)' };
  const oth = Object.entries(s.other);
  if (oth.length) {
    h += `<h3>Tréninkové hry</h3><table class="sc"><thead><tr><th>Hra</th><th>Her</th><th>Nejlepší</th><th>Průměr</th></tr></thead><tbody>`;
    for (const [k, o] of oth) h += `<tr><td>${OT[k] || k}</td><td>${o.games}</td><td>${o.best ?? '–'}</td><td>${o.cnt ? (o.sum / o.cnt).toFixed(1) : '–'}</td></tr>`;
    h += `</tbody></table>`;
  }
  if (s.heat.length) {
    const dots = s.heat.map(([x2, y]) => `<circle cx="${x2}" cy="${y}" r="3.2"/>`).join('');
    h += `<h3>Kam šipky padají (${s.heat.length})</h3><div class="heat">${boardSVG(`<g class="hdots">${dots}</g>`)}</div>`;
  }
  if (s.recent.length) h += `<h3>Poslední hry</h3><div class="recent">${s.recent.map(r => `<div class="rg" data-act="replayrec" data-date="${r.date}"><span>${new Date(r.date).toLocaleDateString('cs-CZ')} ${esc(r.title)}</span><span>${r.players.length > 1 ? (r.won ? 'výhra' : 'prohra') : ''} ${r.s.tDarts ? 'Ø ' + (r.s.points / r.s.tDarts * 3).toFixed(1) : r.s.score != null ? r.s.score : ''}</span></div>`).join('')}</div>`;
  h += `<h3>Sdílení</h3><div class="row"><button class="btn" data-act="sharestats">${I.share}<span>Sdílet statistiky</span></button><button class="btn" data-act="sharedata">${I.share}<span>Poslat data</span></button></div>
    <label class="btn small imp">Načíst data od kamaráda<input type="file" id="impfile" accept=".json,application/json" hidden></label>
    <p class="help small">„Sdílet statistiky“ pošle obrázek. „Poslat data“ pošle soubor, který si kamarád načte do své aplikace – uvidí tvoje statistiky a vaše společné bilance. Komu, vybereš v nabídce sdílení.</p>`;
  h += `<button class="btn danger small" data-act="delplayer">Smazat statistiky hráče ${esc(statsPlayer)}</button></div>`;
  app.innerHTML = h;
}

// obrázek výsledku dohrané hry
function gameCard(g) {
  const S = summarize(g);
  const rows = g.players.map((p, i) => {
    const s = S[p.name] || {}, col = (profileByName(p.name) || {}).color;
    const r = { name: p.name, color: col, win: g.winner === i };
    if (g.type === 'x01') {
      r.value = s.tDarts ? (s.points / s.tDarts * 3).toFixed(1) : '–'; r.label = 'průměr';
      r.detail = [s.legsWon ? `legy ${s.legsWon}` : '', s.hiCo ? `zavření ${s.hiCo}` : '', s.t180 ? `180× ${s.t180}` : '', s.hiTurn ? `max ${s.hiTurn}` : ''].filter(Boolean).join(' · ');
    } else if (g.type === 'cricket') {
      r.value = s.rounds ? (s.marks / s.rounds).toFixed(2) : '–'; r.label = 'MPR';
      r.detail = `${s.marks || 0} zásahů · ${s.darts} šipek`;
    } else {
      r.value = s.score != null ? s.score + (s.pct ? ' %' : '') : ''; r.detail = `${s.darts} šipek`;
    }
    return r;
  });
  return resultCard(gameName(g), rows);
}
function shareErr(e) { toast('Sdílení se nepovedlo'); console.warn(e); }
const fileSafe = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '_');

// srovnání dvou hráčů: bilance vzájemných her a v čem je kdo lepší
function renderCompare(h, since, per) {
  const A = statsPlayer, B = statsVs, a = playerStats(A, since), b = playerStats(B, since);
  const e = headToHead(A, since).find(q => q.name === B) || { games: 0, w: 0, l: 0 };
  const dot = n => { const p = profileByName(n); return `<i class="pdot big" style="background:${p ? p.color : '#888'}"></i>`; };
  h += `<button class="btn small" data-act="statsvs" data-name="">${I.back}<span>Zpět</span></button>
    <div class="vshead panel"><div class="vp">${dot(A)}<b>${esc(A)}</b></div><div class="vsc"><div><span class="w">${e.w}</span> : <span class="l">${e.l}</span></div><small>${e.games} společných her · ${per[1].toLowerCase()}</small></div><div class="vp">${dot(B)}<b>${esc(B)}</b></div></div>`;
  const mpr = st => st.cricket.rounds ? st.cricket.marks / st.cricket.rounds : null;
  const per1 = (st, k) => st.x01.games ? st.x01[k] / st.x01.games : null;
  const rows = [
    ['Průměr (3 š.)', avgOf(a.x01), avgOf(b.x01), v => v.toFixed(1)],
    ['Prvních 9', a.x01.f9d ? a.x01.f9p / a.x01.f9d * 3 : null, b.x01.f9d ? b.x01.f9p / b.x01.f9d * 3 : null, v => v.toFixed(1)],
    ['Zavírání %', a.x01.coAtt ? a.x01.coHit / a.x01.coAtt * 100 : null, b.x01.coAtt ? b.x01.coHit / b.x01.coAtt * 100 : null, v => Math.round(v) + ' %'],
    ['Doubly %', a.dbl, b.dbl, v => Math.round(v) + ' %'],
    ['Nejvyšší zavření', a.x01.hiCo || null, b.x01.hiCo || null, v => v],
    ['Nejvyšší nához', a.x01.hiTurn || null, b.x01.hiTurn || null, v => v],
    ['Nejlepší leg', a.x01.bestLeg, b.x01.bestLeg, v => v + ' š.', true],
    ['180 na zápas', per1(a, 't180'), per1(b, 't180'), v => v.toFixed(2)],
    ['100+ na zápas', a.x01.games ? (a.x01.t100 + a.x01.t140 + a.x01.t180) / a.x01.games : null, b.x01.games ? (b.x01.t100 + b.x01.t140 + b.x01.t180) / b.x01.games : null, v => v.toFixed(1)],
    ['Kriket MPR', mpr(a), mpr(b), v => v.toFixed(2)],
    ['Výher %', a.mp ? a.wins / a.mp * 100 : null, b.mp ? b.wins / b.mp * 100 : null, v => Math.round(v) + ' %'],
  ];
  let better = 0, worse = 0;
  h += `<div class="cmp">${rows.map(([l, va, vb, f, lower]) => {
    if (va == null && vb == null) return '';
    const win = va != null && vb != null && va !== vb ? ((lower ? va < vb : va > vb) ? 'a' : 'b') : '';
    if (win === 'a') better++; else if (win === 'b') worse++;
    const tot = (va || 0) + (vb || 0), wa = lower ? (vb || 0) : (va || 0);
    return `<div class="cr"><span class="ca ${win === 'a' ? 'win' : ''}">${va != null ? f(va) : '–'}</span><span class="cl">${l}<span class="cbar"><i style="width:${va != null && vb != null && tot ? wa / tot * 100 : 50}%"></i></span></span><span class="cb ${win === 'b' ? 'win' : ''}">${vb != null ? f(vb) : '–'}</span></div>`;
  }).join('')}</div>
  <p class="help center">${esc(A)} je lepší v <b>${better}</b> ${better === 1 ? 'věci' : 'věcech'}, ${esc(B)} v <b>${worse}</b>.</p></div>`;
  app.innerHTML = h;
}

// ---------- kamarádi: přímé spojení telefonů, hry se vyměňují samy ----------
let friends = null, pairMsg = '';
const myName = () => LS.get('sipky.myname', null) || (loadProfiles()[0] || {}).name || 'Kamarád';
function setupFriends() {
  if (friends) return friends;
  friends = new Friends({
    myName,
    myProfs: shareProfiles,
    getKeys: historyKeys,
    getRecords: have => recordsMissing(have),
    onRecords: (recs, name) => {
      const r = importData({ app: 'sipky', records: recs });
      if (r.added) {
        toast(`Od ${name}: ${r.added} ${r.added === 1 ? 'nová hra' : r.added < 5 ? 'nové hry' : 'nových her'}`);
        if (screen === 'stats') renderStats();
      }
    },
    onDelete: keys => { forgetRecords(keys); if (screen === 'stats') renderStats(); },
    onChange: () => { if (screen === 'friends') renderFriends(); else if (screen === 'home') renderHome(); else if (screen === 'setup') renderSetup(); },
    onMessage: (id, m) => onFriendMsg(id, m),
    onAuthed: id => { const t = loadTour(); if (t) friends.sendTo(id, { t: 'mtour', tour: t }); },
    onPaired: name => { pairMsg = ''; toast(`Spárováno s: ${name}`); beep(1320, 0.12); if (screen === 'friends') renderFriends(); },
  });
  return friends;
}
// změněné profily hned poslat spárovaným telefonům
let profPushT = null;
addEventListener('sipky-profiles', () => { clearTimeout(profPushT); profPushT = setTimeout(() => { if (friends && friends.onlineCount) friends.send({ t: 'profs', profs: shareProfiles() }); }, 800); });
function pushLastGame() {
  if (!friends || !friends.onlineCount) return;
  const h = loadHistory(), r = h[h.length - 1];
  if (r) friends.send({ t: 'recs', records: recordsMissing(new Set(h.slice(0, -1).map(recordKey))) });
}
function friendsBadge() {
  const n = loadFriends().length;
  if (!n) return '';
  const on = friends ? friends.onlineCount : 0;
  return on ? `<span class="ok">${on} online</span>` : `<span class="dim">${n}</span>`;
}
function renderFriends() {
  const F = setupFriends(), list = loadFriends();
  const when = t => t ? new Date(t).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'zatím ne';
  let h = `<div class="page friends"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Kamarádi</h2></header>
  <p class="help">Telefony se spárují jednou kódem. Pak si při každém otevření aplikace samy vymění odehrané hry – ty uvidíš jejich statistiky a bilance, oni tvoje. Data jdou přímo z telefonu do telefonu, nikam se neukládají. Vyměnit se můžou, jen když mají oba aplikaci otevřenou (stačí chvilka).</p>
  <div class="opt"><span>Moje jméno pro kamarády</span><input id="myname" class="myname" maxlength="24" value="${esc(myName())}"></div>`;
  if (list.length) {
    h += `<h3>Spárovaní (${list.length})</h3><div class="flist">${list.map(f => `<div class="fr"><i class="fdot ${F.isOn(f.id) ? 'on' : ''}"></i>
      <span class="fn"><b>${esc(f.name)}</b><small>${!f.sec ? 'spáruj znovu (starší spárování)' : F.isOn(f.id) ? 'online – hry se vyměňují' : 'naposledy: ' + when(f.last)}${f.profs && f.profs.length ? ' · profily: ' + f.profs.map(p => esc(p.name)).join(', ') : ''}</small></span>
      ${F.isOn(f.id) ? `<button class="chip" data-act="minv" data-id="${f.id}">Vyzvat na zápas</button>` : ''}<button class="ic" data-act="frdel" data-id="${f.id}" aria-label="Odebrat">${I.trash}</button></div>`).join('')}</div>
      <p class="help small">Zápas na dálku: každý hází doma na svůj terč, skóre se ukazuje oběma. Hraje se hra nastavená v Nové hře (${esc(GAMES[setup.type].title)}).</p>
      <button class="btn small" data-act="frsync">Zkusit spojit teď</button>`;
    if (F.err) h += `<p class="help small">${esc(F.err)}</p>`;
  }
  h += `<h3>Přidat kamaráda</h3>`;
  if (F.pairCode) h += `<p class="help">Na telefonu kamaráda otevři Kamarádi → Mám kód a opiš:</p><div class="code">${F.pairCode.replace(/(\d{4})(?=\d)/, '$1 ')}</div><p class="center help">${esc(pairMsg || 'Čekám na kamaráda…')}</p><button class="btn small" data-act="frcancel">Zrušit</button>`;
  else h += `<button class="btn primary" data-act="frcode">Ukázat kód</button>
    <div class="row"><input id="frcodein" inputmode="numeric" maxlength="10" placeholder="Mám kód (8 číslic)" class="codein"><button class="btn" data-act="frjoin">Spárovat</button></div>
    ${pairMsg ? `<p class="center help">${esc(pairMsg)}</p>` : ''}`;
  h += `<p class="help small">Pro tři a víc telefonů spáruj každý s každým (nebo aspoň všechny s jedním – hry se pak přeposílají dál, když jsou otevřené zároveň). Každý má svůj profil a svoje statistiky.</p></div>`;
  app.innerHTML = h;
}

// ---------- nástupy hráčů: hudba + hlasatel ----------
let wo = null, woAudio = null, woGain = null;
function silentUrl() {
  const b = new ArrayBuffer(46), d = new DataView(b), w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 38, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
// volá se přímo z ťuknutí: iPhone pak dovolí pustit hudbu i později
function woPrime() {
  unlockAudio();
  if (!woAudio) {
    woAudio = new Audio(); woAudio.playsInline = true; woAudio.setAttribute('playsinline', ''); woAudio.preload = 'auto';
    try { if (actx) { woGain = actx.createGain(); actx.createMediaElementSource(woAudio).connect(woGain); woGain.connect(audioOut()); } } catch { woGain = null; }
  }
  woAudio.src = silentUrl(); woAudio.play().catch(() => { });
}
function woVol(v, sec = 0.4) {
  if (woGain && actx) { const g = woGain.gain; g.cancelScheduledValues(actx.currentTime); g.setValueAtTime(g.value, actx.currentTime); g.linearRampToValueAtTime(v, actx.currentTime + sec); }
  else if (woAudio) woAudio.volume = v;
}
function woStopMusic() { if (woAudio) { woAudio.pause(); if (woAudio.src.startsWith('blob:')) URL.revokeObjectURL(woAudio.src); } }
function runWalkons(names, done) {
  wo = { names, i: -1, done };
  woNext();
}
async function woNext() {
  if (!wo) return;
  woStopMusic(); clearTimeout(wo.timer);
  if (window.speechSynthesis) speechSynthesis.cancel();
  wo.i++;
  if (wo.i >= wo.names.length) { const d = wo.done; wo = null; document.getElementById('wo')?.remove(); d(); return; }
  const tok = wo.tok = {}, name = wo.names[wo.i], prof = profileByName(name);
  const intro = introFor(name, prof, loadHistory(), wo.names.filter(n => n !== name));
  let el = document.getElementById('wo');
  if (!el) { el = document.createElement('div'); el.id = 'wo'; el.className = 'wo'; document.body.appendChild(el); }
  el.style.setProperty('--pc', prof ? schemeOf(prof).a : '#ffd25e');
  el.innerHTML = `<div class="woin"><small class="wonum">Nástup ${wo.i + 1} / ${wo.names.length}</small>
    ${logoHTML(prof, 96, 'wologo')}${intro.nick ? `<div class="wonick">„${esc(intro.nick)}“</div>` : ''}<div class="woname">${esc(name)}</div>
    <div class="wofacts">${intro.lines.map(([l, v]) => `<div class="wof"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="womusic" id="womusic"></div></div>
    <div class="wobtns"><button class="btn" data-act="woskip">Přeskočit</button>${wo.names.length - wo.i > 1 ? '<button class="btn" data-act="woall">Přeskočit vše</button>' : ''}</div>`;
  let playing = false, len = 0;
  if (prof && prof.music) {
    const blob = await mediaGet('walkon:' + prof.id);
    if (!wo || wo.tok !== tok) return;
    if (blob) {
      len = Math.min(60, prof.music.len || 30);
      woAudio.src = URL.createObjectURL(blob);
      await new Promise(r => { woAudio.onloadedmetadata = r; setTimeout(r, 1500); });
      try { woAudio.currentTime = prof.music.start || 0; } catch { }
      woVol(0.3, 0.01);
      playing = await woAudio.play().then(() => true, () => false);
      if (!playing) document.getElementById('womusic').innerHTML = `<button class="btn primary" data-act="woplay">${I.play}<span>Pustit hudbu</span></button>`;
      else document.getElementById('womusic').innerHTML = `<span class="wonote">${I.sound} ${esc(prof.music.name)}</span>`;
      if (!wo || wo.tok !== tok) return;
      wo.timer = setTimeout(() => { if (wo && wo.tok === tok) { woVol(0, 1.5); setTimeout(() => { if (wo && wo.tok === tok) woNext(); }, 1600); } }, len * 1000 - 1500);
    }
  }
  await sayWait(intro.text);
  if (!wo || wo.tok !== tok) return;
  if (playing) woVol(1, 0.8);
  else if (!len) wo.timer = setTimeout(() => { if (wo && wo.tok === tok) woNext(); }, 1200);
}

// ---------- trénink s koučem (selfie kamera sleduje techniku hodu) ----------
const coachSt = { hand: LS.get('sipky.coachHand', 'R'), facing: LS.get('sipky.coachCam', 'user'), running: false, name: null, last: null, tip: null, coach: null, stream: null, raf: 0, msg: '' };
let coachVid = null;
// ---------- rádce: úchop, násadka, jak šipka sedí ----------
function renderRadce() {
  const s = Object.assign({}, DEF, LS.get('sipky.radce', {})), A = gearAdvice(s);
  app.innerHTML = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Úchop a násadka</h2></header>
    <p class="help">Nastav, jak držíš a co máš na šipce. Obrázek ukáže, jak si pak šipka nejspíš sedne do terče. Žlutá šipka ukazuje, kde ji držíš.</p>
    <div class="glass rbox">${dartSVG(s)}</div>
    ${Object.entries(GEAR).map(([k, [n, o]]) => `<div class="opt"><span>${n}</span><div class="seg">${o.map(([v, l]) => `<button class="${s[k] === v ? 'sel' : ''}" data-act="radce" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`).join('')}
    <h3>Jak ti šipky opravdu sedí v terči?</h3>
    <div class="chips">${SITS.map(([v, l]) => `<button class="chip ${s.sit === v ? 'sel' : ''}" data-act="radce" data-k="sit" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="ctip good rtip">${esc(A.t)}${A.steps.map((t, i) => `<small>${A.steps.length > 1 ? i + 1 + '. ' : ''}${esc(t)}</small>`).join('')}</div>
    <p class="help">Měň vždy jen jednu věc a hoď s ní aspoň 50 šipek, než ji posoudíš.</p>
    <details class="guide"><summary>Co dělá úchop, násadka a letka</summary>${FACTS.map(([a, b]) => `<div class="gitem"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}
      <p class="help small">Sklon na obrázku je orientační. U délky násadky se zdroje v podrobnostech liší, proto ber rady jako návod, co vyzkoušet. Zdroje: ${SRC.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p></details>
    <button class="btn" data-act="go" data-to="coach">${I.coach}<span class="grow">Rozbor postoje a hodu kamerou</span>${I.chev}</button></div>`;
}
const GW = ['oprav', 'ujde', 'dobře'];
function coachVideo() {
  if (!coachVid) { coachVid = document.createElement('video'); coachVid.muted = true; coachVid.playsInline = true; coachVid.setAttribute('playsinline', ''); coachVid.autoplay = true; }
  return coachVid;
}
function renderCoach() {
  const c = coachSt, names = loadProfiles().map(p => p.name);
  if (!c.name) c.name = names[0] || myName();
  app.innerHTML = `<div class="page coach"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Trénink s koučem</h2></header>
    <div class="cvbox"><div class="cvin ${c.facing === 'user' ? 'mirror' : ''}" id="cvin"><canvas id="ccan"></canvas></div><div class="cvmsg" id="cvmsg">${esc(c.msg || (c.running ? '' : 'Kouč je vypnutý'))}</div></div>
    <button class="btn ${c.running ? '' : 'primary'}" data-act="${c.running ? 'coachstop' : 'coachstart'}">${c.running ? 'Ukončit trénink' : 'Spustit kouče'}</button>
    <div id="cout"></div>
    <h3>Propojit s terčem</h3>
    ${link && link.role === 'coach' ? `<p class="help" id="clinkst">${esc(linkStatus)}</p><button class="btn small" data-act="linkclose">Odpojit</button>` : `<p class="help small">Na hlavním telefonu (ten, co počítá skóre) otevři Druhý telefon → Vytvořit kód a opiš ho sem. Kouč pak ke každému hodu ví, kam šipka dopadla, a porovná techniku u tref a netref.</p>
    <div class="row"><input id="ccode" inputmode="numeric" maxlength="10" placeholder="8místný kód" class="codein"><button class="btn" data-act="coachlink">Propojit</button></div>`}
    <h3>Nastavení</h3>
    ${names.length > 1 ? `<div class="chips">${names.map(n => `<button class="chip ${n === c.name ? 'sel' : ''}" data-act="coachname" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    <div class="opt"><span>Házející ruka</span><div class="seg"><button class="${c.hand === 'R' ? 'sel' : ''}" data-act="coachhand" data-v="R">Pravá</button><button class="${c.hand === 'L' ? 'sel' : ''}" data-act="coachhand" data-v="L">Levá</button></div></div>
    <div class="opt"><span>Kamera</span><div class="seg"><button class="${c.facing === 'user' ? 'sel' : ''}" data-act="coachcam" data-v="user">Přední</button><button class="${c.facing === 'environment' ? 'sel' : ''}" data-act="coachcam" data-v="environment">Zadní</button></div></div>
    <p class="help">Postav telefon <b>bokem k sobě, na stranu házející ruky</b>, 2–3 m daleko ve výšce hrudníku, ať je vidět celá postava i ruka nad hlavou. Kouč pozná každý hod, ohodnotí loket, hlavu, tělo, dotažení, bod puštění, nápřah a tempo a když se chyba opakuje, řekne, co změnit. Video zůstává v telefonu, nikam se neposílá.</p>
    <p class="help small">Telefon nemůže naráz snímat terč i tebe – při tréninku s koučem zapisuj skóre ručně, nebo terč snímá druhý telefon.</p>
    <details class="guide"><summary>Jak správně házet (podle čeho kouč hodnotí)</summary>
      <p class="help small">Posbíráno z trenérských webů a studií. Kouč kontroluje všechno, co jde poznat z kamery bokem. Úchop prstů a švih zápěstí kamera nepozná.</p>
      ${Object.values(METRICS).map(M => `<div class="gitem"><b>${esc(M.name)}</b><span>${esc(M.tip)}</span><small>${esc(M.why)}</small></div>`).join('')}
      <div class="gitem"><b>Postoj</b><span>Nohy zhruba na šířku ramen, přední noha (strana házející ruky) celou plochou na zemi, zadní může být na špičce.</span><small>Ramena i oko v jedné linii s cílem, stát bokem.</small></div>
      <div class="gitem"><b>Puštění</b><span>Šipku pusť v nejrychlejším bodě pohybu, všemi prsty naráz, dlaň při nápřahu nahoru.</span><small>Bez švihu zápěstí letí šipka špičkou nahoru a padá vysoko.</small></div>
      <p class="help small">Zdroje: ${Object.values(SOURCES).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>
    </details>
    <div id="chist"></div></div>`;
  const v = coachVideo(); document.getElementById('cvin').prepend(v);
  coachOut(); coachHist();
}
function coachMsg(t) { coachSt.msg = t; const el = document.getElementById('cvmsg'); if (el) { el.textContent = t; el.style.display = t ? '' : 'none'; } }
async function coachStart() {
  const c = coachSt, v = coachVideo();
  coachMsg('Spouštím kameru…');
  try {
    stopCamera();
    c.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: c.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    v.srcObject = c.stream; await v.play().catch(() => { });
    coachMsg('Načítám rozpoznání postavy… (poprvé chvíli trvá)');
    await loadPose();
  } catch (e) { coachStop(); coachMsg(''); toast(e && e.name === 'NotAllowedError' ? 'Kamera není povolená – povol ji pro Safari / Šipky' : e && e.name ? 'Kameru nejde spustit' : (e.message || 'Kameru nejde spustit'), 4000); renderCoach(); return; }
  c.coach = new Coach({ hand: c.hand, onThrow: coachThrow });
  c.coach.onSwap = h => { c.hand = h; toast(`Sleduji ${h === 'R' ? 'pravou' : 'levou'} ruku – tu vidím líp`); };
  c.running = true; c.last = null; c.tip = null; c.msg = '';
  keepAwake(true); renderCoach(); coachLoop();
}
// zpomalený záznam: poslední ~3 s obrazu (malé snímky) s body postavy
const RB_W = 240, rb = [], rbPool = [];
let rbLast = 0;
function rbPush(v, t, P) {
  if (t - rbLast < 45 || !v.videoWidth) return; rbLast = t;
  const H = Math.round(RB_W * v.videoHeight / v.videoWidth);
  while (rb.length && t - rb[0].t > 3000) rbPool.push(rb.shift().f);
  const f = rbPool.pop() || document.createElement('canvas');
  if (f.width !== RB_W || f.height !== H) { f.width = RB_W; f.height = H; }
  f.getContext('2d').drawImage(v, 0, 0, RB_W, H);
  rb.push({ t, f, P });
}
const JOINT = { R: { s: 12, e: 14, w: 16, a: 28, b: 27 }, L: { s: 11, e: 13, w: 15, a: 27, b: 28 } };
const METRIC_JOINT = { elbow: 'e', reach: 'e', follow: 'w', drop: 'w', smooth: 'w', release: 'w', cock: 'w', tempo: 'w', head: 'n', body: 's', lean: 's', feet: 'b' };
function grabReplay(r) {
  // od začátku nápřahu (asi 1,2 s před puštěním) do 0,4 s po něm; snímky se zkopírují, ať je buffer nepřepíše
  const fr = rb.filter(x => x.t >= r.t - 1300 && x.t <= r.t + 450).map(x => { const c = document.createElement('canvas'); c.width = x.f.width; c.height = x.f.height; c.getContext('2d').drawImage(x.f, 0, 0); return { t: x.t, f: c, P: x.P }; });
  if (fr.length < 5) return;
  const bad = Object.entries(r.g).sort((a, b) => a[1] - b[1])[0];
  coachSt.replay = { n: r.n, fr, rel: r.t, key: bad && bad[1] < 2 ? bad[0] : null, hand: coachSt.hand };
  const el = document.getElementById('creplay'); if (el) el.disabled = false;
}
function playReplay() {
  const c = coachSt, R = c.replay, cv = document.getElementById('ccan'); if (!R || !cv || c.playing) return;
  c.playing = true;
  const ctx = cv.getContext('2d'), sx = cv.width / R.fr[0].f.width, sy = cv.height / R.fr[0].f.height;
  const J = JOINT[R.hand], ji = R.key ? (METRIC_JOINT[R.key] === 'n' ? 0 : J[METRIC_JOINT[R.key]]) : null;
  coachMsg(R.key ? `Hod ${R.n} zpomaleně · ${METRICS[R.key].name}: ${METRICS[R.key].tip}` : `Hod ${R.n} zpomaleně · technika v pořádku`);
  let i = 0;
  const step = () => {
    if (!c.playing || i >= R.fr.length) { c.playing = false; coachMsg(''); return; }
    const F = R.fr[i];
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(F.f, 0, 0, cv.width, cv.height);
    if (F.P) {
      drawPose(ctx, F.P, R.hand);
      if (ji != null && F.P[ji] && F.P[ji].visibility >= 0.3) { ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(F.P[ji].x, F.P[ji].y, 34, 0, 7); ctx.stroke(); }
    }
    if (Math.abs(F.t - R.rel) < 50) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, cv.width, cv.height); } // záblesk v okamžiku puštění
    const next = R.fr[i + 1]; i++;
    setTimeout(step, next ? Math.min(400, (next.t - F.t) * 4) : 1200); // 4× zpomaleně
  };
  step();
}
function coachLoop() {
  const c = coachSt, v = coachVideo();
  if (!c.running) return;
  c.raf = requestAnimationFrame(coachLoop);
  if (v.currentTime === c.vt) return;
  c.vt = v.currentTime;
  const now = performance.now(), P = detectPose(v, now);
  const cv = document.getElementById('ccan');
  if (cv && !c.playing) {
    if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; }
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    if (c.last && now - c.last.t < 2500 && c.last.trail.length > 1) {
      ctx.strokeStyle = c.last.score >= 80 ? '#3ccf6e' : c.last.score >= 55 ? '#ffd25e' : '#ff6b6b'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]);
      ctx.beginPath(); c.last.trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.setLineDash([]);
    }
    if (P) drawPose(ctx, P, c.hand);
  }
  if (P) c.coach.push(now, P);
  rbPush(v, now, P);
  const want = !P ? 'Nevidím tě – ustup, ať jsi celý v záběru' : !c.coach.visible ? 'Nevidím házející ruku – dej telefon na její stranu' : '';
  if (want !== c.msg) coachMsg(want);
}
function coachThrow(r) {
  const c = coachSt;
  r.at = Date.now();
  setTimeout(() => grabReplay(r), 500);
  c.last = r;
  const a = c.coach.advice();
  if (a) { c.tip = a; if (settings.voice) say(a.text); else beep(a.kind === 'good' ? 1320 : 660, 0.1); }
  else if (settings.sound) beep(990, 0.05);
  coachOut();
}
function coachOut() {
  const el = document.getElementById('cout'), c = coachSt;
  if (!el) return;
  const r = c.last, S = c.coach && c.coach.summary();
  let h = '';
  if (c.tip) h += `<div class="ctip ${c.tip.kind}">${esc(c.tip.text)}${c.tip.key ? `<small>${esc(METRICS[c.tip.key].why)}</small>` : ''}</div>`;
  if (r) h += `<h3>Hod ${r.n} · forma ${r.score} %</h3><div class="cms">${Object.keys(METRICS).filter(k => r.g[k] != null).map(k => `<div class="cm"><span>${METRICS[k].name}</span><b class="g${r.g[k]}">${GW[r.g[k]]}</b></div>`).join('')}</div>`;
  else if (c.running) h += `<p class="help center">Házej – po každém hodu tu uvidíš hodnocení.</p>`;
  if (r && r.shape) h += `<h3>Postoj a dráha hodu</h3><div class="glass rbox">${shapeSVG(r)}<div class="rleg"><span><i style="background:#64d2ff"></i>nápřah a švih</span><span><i style="background:#3ccf6e"></i>dotažení</span><span><i style="background:#ffd25e"></i>směr odhodu</span></div></div>
    <div class="cms">${shapeNotes(c.coach ? c.coach.throws : [r]).map(([n, v, g, t]) => `<div class="cm sh"><span>${n}<em>${esc(t)}</em></span><b class="${g == null ? '' : 'g' + g}">${esc(v)}</b></div>`).join('')}</div>`;
  if (c.replay || r) h += `<button class="btn small" id="creplay" data-act="creplay" ${c.replay ? '' : 'disabled'}>${I.play}<span>Přehrát poslední hod zpomaleně</span></button>`;
  if (r && r.dart) h += `<p class="help center">Dopad: <b>${esc(r.dart.label)}</b> (cíl ${esc(r.dart.aim)}${r.dart.dist != null ? `, ${r.dart.dist} mm od středu` : ''}) ${r.dart.good ? '– trefa' : ''}</p>`;
  if (c.coach) {
    const E = dartEffect(c.coach.throws);
    if (E.pairs) {
      h += `<h3>Co dělá rozdíl · ${E.hit} trefa z ${E.pairs}</h3>`;
      const top = E.rows.filter(x => x.diff >= 0.25).slice(0, 3);
      if (!E.rows.length) h += `<p class="help">Potřebuju aspoň 3 trefy a 3 netrefy se spárovaným dopadem.</p>`;
      else if (!top.length) h += `<p class="help">Technika je u tref i netref stejná – rozptyl je spíš v míření než v pohybu.</p>`;
      else h += `<div class="cms">${top.map(x => `<div class="cm"><span>${METRICS[x.key].name}</span><small>trefy ${Math.round(x.good / 2 * 100)} % · netrefy ${Math.round(x.bad / 2 * 100)} %</small></div>`).join('')}</div><p class="help">Když trefíš, máš lepší hlavně <b>${METRICS[top[0].key].name.toLowerCase()}</b>. ${esc(METRICS[top[0].key].tip)}</p>`;
    }
  }
  if (S && S.throws > 1) h += `<h3>Trénink: ${S.throws} hodů · forma ${S.score} %</h3><div class="cms">${Object.entries(S.per).map(([k, p]) => `<div class="cm"><span>${METRICS[k].name}</span><span class="cbarw"><i style="width:${Math.round(p.good * 100)}%"></i></span><small>${Math.round(p.good * 100)} % dobře</small></div>`).join('')}</div>
    ${S.worst ? `<p class="help">Nejčastěji: <b>${METRICS[S.worst].name.toLowerCase()}</b> – ${esc(METRICS[S.worst].tip)}</p>` : ''}`;
  el.innerHTML = h;
}
function coachDart(m) {
  const c = coachSt; if (!c.coach) return;
  const T = c.coach.throws, now = Date.now();
  for (let i = T.length - 1; i >= 0; i--) {
    const r = T[i]; if (now - r.at > 5000) break;
    if (!r.dart) { r.dart = { label: String(m.label), aim: String(m.aim), dist: m.dist, good: !!m.good }; if (settings.sound) beep(m.good ? 1320 : 520, 0.08); coachOut(); return; }
  }
}
function coachHist() {
  const el = document.getElementById('chist');
  if (!el) return;
  const H = LS.get('sipky.coach', []).filter(s => s.name === coachSt.name).slice(-10).reverse();
  if (!H.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<h3>Minulé tréninky · ${esc(coachSt.name)}</h3><div class="recent">${H.map((s, i) => {
    const prev = H[i + 1], d = prev ? s.score - prev.score : 0;
    return `<div class="rg"><span>${fmtD(s.date)} · ${s.throws} hodů${s.worst ? ' · ' + METRICS[s.worst].name.toLowerCase() : ''}</span><span>forma ${s.score} %${prev && d ? ` <small class="${d > 0 ? 'g2' : 'g0'}">${d > 0 ? '+' : ''}${d}</small>` : ''}</span></div>`;
  }).join('')}</div>`;
}
function coachStop() {
  const c = coachSt;
  cancelAnimationFrame(c.raf);
  if (c.running && c.coach) {
    const S = c.coach.summary();
    if (S && S.throws >= 3) {
      const H = LS.get('sipky.coach', []);
      H.push({ date: Date.now(), name: c.name, hand: c.hand, throws: S.throws, score: S.score, worst: S.worst, per: Object.fromEntries(Object.entries(S.per).map(([k, p]) => [k, Math.round(p.good * 100)])) });
      LS.set('sipky.coach', H.slice(-300));
      toast(`Trénink uložen: ${S.throws} hodů, forma ${S.score} %`);
    }
  }
  c.running = false;
  if (c.stream) c.stream.getTracks().forEach(t => t.stop());
  c.stream = null;
  if (coachVid) coachVid.srcObject = null;
  keepAwake(false);
}

// ---------- druhý telefon ----------
function renderLink() {
  const isHost = link && link.role === 'host';
  let h = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Druhý telefon</h2></header>
  <p class="help">Druhý telefon postav z <b>druhé strany terče</b>, čím větší úhel mezi telefony, tím přesnější. Oba telefony musí mít internet (stačí stejná Wi-Fi). Na druhém telefonu otevři tuto aplikaci a zvol „Tento telefon je kamera“.</p>`;
  h += `<h3>Tento telefon počítá skóre</h3>`;
  if (isHost) {
    h += `<div class="code">${esc(link.code.replace(/(\d{4})(?=\d)/, '$1 '))}</div><p class="center">${esc(linkStatus)}</p>`;
    if (coaches.size) h += `<p class="center">Připojený kouč: dostává dopady šipek</p>`;
    for (const [id, r] of Object.entries(remotes)) h += `<p class="center">Kamera ${id.slice(1)}: ${r.ready ? 'zkalibrovaná, posílá zásahy ✓' : 'připojená, čeká na kalibraci'}</p>`;
    h += `<button class="btn" data-act="linkclose">Zrušit propojení</button>`;
  } else h += `<button class="btn primary" data-act="linkhost">Vytvořit kód pro propojení</button>`;
  if (isHost && tvs.size) h += `<p class="center">Velký displej připojený</p>`;
  h += `<h3>Tento telefon/tablet je velký displej</h3><p class="help small">Na TV prohlížeči nebo tabletu otevři tuto aplikaci a zadej kód z hlavního telefonu – ukáže velké skóre, zavírací cestu a 180 přes celou obrazovku.</p>
    <div class="row"><input id="tvcode" inputmode="numeric" maxlength="10" placeholder="8místný kód" class="codein"><button class="btn" data-act="linktv">Zobrazit</button></div>
  <h3>Tento telefon je jen kamera</h3><div class="row"><input id="codein" inputmode="numeric" maxlength="10" placeholder="8místný kód" class="codein"><button class="btn" data-act="linkjoin">Připojit</button></div>
  ${role === 'camera' ? `<p>${esc(linkStatus)}</p>` : ''}</div>`;
  app.innerHTML = h;
}

// ---------- nastavení ----------
function renderPacks() {
  loadPacks().then(L => {
    const el = document.getElementById('packs'); if (!el) return;
    const cur = settings.callerPack || 'chraplak';
    el.innerHTML = `<div class="plabel">Vyvolávač (${L.length})</div>` + L.map(p => `<div class="pack ${p.id === cur ? 'sel' : ''}"><button class="pk" data-act="setpack" data-id="${esc(p.id)}"><b>${esc(p.name)}</b><small>${esc(p.desc || '')}</small></button><button class="chip" data-act="packtry" data-id="${esc(p.id)}">${I.play}Ukázka</button></div>`).join('');
  });
}
function renderSettings() {
  renderPacks(); // doplní se asynchronně po vykreslení
  const sw = (k, l) => tgl(k, l);
  app.innerHTML = `<div class="page"><header class="topbar"><button class="ic" data-act="go" data-to="home">${I.back}</button><h2>Nastavení</h2></header>
    <h3>Vzhled</h3>
    <div class="opt"><div class="seg">${LOOKS.map(([k, n]) => `<button class="${settings.look === k ? 'sel' : ''}" data-act="look" data-v="${k}">${n}</button>`).join('')}</div></div>
    ${sw('intro', 'Úvodní video při spuštění')}<button class="btn small" data-act="introplay">${I.play}<span>Přehrát úvodní video</span></button>${introState() ? `<p class="help small">Úvodní video naposledy: ${esc(introState())}</p>` : ''}
    <h3>Hra a zvuk</h3>
    <div class="opt"><span>Hlasitost <b id="volv">${Math.round((settings.volume ?? 2) * 100)} %</b></span><input id="vvol" type="range" min="1" max="4" step="0.25" value="${settings.volume ?? 2}"></div>${sw('voice', 'Hlásit skóre hlasem')}${sw('sound', 'Pípnutí při zásahu')}${sw('useCam', 'Počítat kamerou')}${sw('bounce', 'Nezabodnutá nebo letící mimo šipka = 0')}${sw('clips', 'Ukládat videa nejlepších momentů')}${sw('neural', 'Volač nahraným hlasem (kvalitní britský, X01)')}<div id="packs" class="packs"></div>${VoiceControl.supported ? sw('voiceCtl', 'Hlasové ovládání (další, zpět, mimo, treble dvacet…)') : ''}${sw('walkon', 'Nástupy hráčů (hudba a hlasatel)')}
    <h3>Volač a komentátor (X01)</h3>
    <div class="opt"><span>Volač</span><div class="seg"><button class="${settings.caller !== 'en' ? 'sel' : ''}" data-act="setv" data-k="caller" data-v="cs">Česky</button><button class="${settings.caller === 'en' ? 'sel' : ''}" data-act="setv" data-k="caller" data-v="en">Anglicky (jako v TV)</button></div></div>
    ${settings.caller !== 'en' ? `<div class="opt"><span>Čísla říkat</span><div class="seg"><button class="${settings.numLang !== 'cs' ? 'sel' : ''}" data-act="setv" data-k="numLang" data-v="en">Anglicky</button><button class="${settings.numLang === 'cs' ? 'sel' : ''}" data-act="setv" data-k="numLang" data-v="cs">Česky</button></div></div>` : ''}
    ${sw('comments', 'Hlášky komentátora během hry')}
    ${sw('review', 'Rozbor po hře hlasem (co nešlo, co zkusit)')}
    ${sw('haptic', 'Haptická odezva (cvaknutí při klepnutí, doublu, trebli, přes a výhře)')}
    ${sw('precheck', 'Kontrola kamery před zápasem (nejvýš jednou za 3 hodiny)')}
    ${settings.caller === 'en' || settings.numLang !== 'cs' ? (() => {
      const V = voices().filter(v => /^en/i.test(v.lang)), cur = pickVoice('en');
      if (!V.length) return '<p class="help small">V tomhle zařízení zatím není anglický hlas – na iPhonu ho stáhneš v Nastavení → Zpřístupnění → Předčítaný obsah → Hlasy → Angličtina.</p>';
      return `<div class="opt"><span>Anglický hlas</span><select id="vsel_en" class="vsel">${V.map(v => `<option value="${esc(v.voiceURI)}" ${cur && cur.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></div>
      <p class="help small">Nejlíp zní britský mužský hlas (na iPhonu „Daniel“ nebo „Arthur“, ideálně vylepšená verze, stáhneš ho v Předčítaném obsahu → Hlasy → Angličtina → Angličtina (Spojené království)).</p>`;
    })() : ''}
    <h3>Ladění kamery</h3><p class="help small">Když opravíš šipku, kterou kamera spočítala špatně (nebo ji nepoznala či viděla navíc), uloží se snímek terče a co bylo správně. Po pár hrách pošli soubor – podle skutečných chyb se doladí rozpoznávání. Uloženo vzorků: <b>${loadDbg().length}</b> (nejvíc 80).</p>
    ${sw('camDebug', 'Sbírat ladicí vzorky')}<div class="row"><button class="btn" data-act="dbgexp" ${loadDbg().length ? '' : 'disabled'}>${I.share}<span>Poslat ladicí data</span></button><button class="btn" data-act="dbgclr" ${loadDbg().length ? '' : 'disabled'}>${I.trash}<span>Smazat</span></button></div>
    <h3>Záloha dat</h3>${(() => {
      const lb = +LS.get('sipky.lastBackup', 0), days = lb ? Math.floor((Date.now() - lb) / 864e5) : null;
      return `<p class="help small">Všechno (hry, profily, cíle, nastavení, kalibrace, hudba, zvuky) je jen v tomto telefonu. Záloha je jeden soubor – ulož ho do Souborů / iCloudu. ${lb ? `Poslední záloha: ${days === 0 ? 'dnes' : `před ${days} dny`}.` : '<b>Zatím žádná záloha.</b>'} ${persisted ? 'iOS má data trvale uložená.' : ''}</p>
      <div class="row"><button class="btn" data-act="backup">${I.share}<span>Zálohovat</span></button><label class="btn imp">Obnovit ze zálohy<input type="file" id="bkfile" accept=".json,application/json" hidden></label></div>
      ${tgl('bkClips', 'Do zálohy i videa momentů')}`;
    })()}
    <h3>Vlastní zvuky</h3><p class="help small">Místo hlasu se při události přehraje tvůj zvuk (mp3, pár vteřin) – třeba vlastní nahrané „Sto osmdesát!“. Po něm volač dořekne zbytek.</p>
    <div class="snds">${SOUND_EVENTS.map(([k, n]) => `<div class="snd"><span>${n}</span>${settings.sounds && settings.sounds[k] ? `<small>${esc(settings.sounds[k])}</small><button class="ic" data-act="sndtest" data-k="${k}">${I.play}</button><button class="ic" data-act="snddel" data-k="${k}">${I.trash}</button>` : '<small>hlas</small>'}<label class="btn small">${settings.sounds && settings.sounds[k] ? 'Změnit' : 'Nahrát'}<input type="file" id="sndf-${k}" accept="audio/*,.mp3,.m4a,.wav" hidden></label></div>`).join('')}</div>
    <h3>Hlas</h3>${(() => {
      const V = voices(), cs = V.filter(v => /^cs/i.test(v.lang)), cur = pickVoice();
      const opt = v => `<option value="${esc(v.voiceURI)}" ${cur && cur.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)}${/^cs/i.test(v.lang) ? '' : ' (' + esc(v.lang) + ')'}</option>`;
      return `<div class="opt"><span>Hlas</span><select id="vsel" class="vsel">${cs.map(opt).join('')}${V.length > cs.length ? `<optgroup label="Jiné jazyky (česky špatně)">${V.filter(v => !/^cs/i.test(v.lang)).map(opt).join('')}</optgroup>` : ''}</select></div>
      <div class="opt"><span>Rychlost ${(settings.rate || 1.05).toFixed(2)}</span><input id="vrate" type="range" min="0.6" max="1.5" step="0.05" value="${settings.rate || 1.05}"></div>
      <div class="opt"><span>Výška ${(settings.pitch || 1).toFixed(2)}</span><input id="vpitch" type="range" min="0.5" max="1.6" step="0.05" value="${settings.pitch || 1}"></div>
      <button class="btn small" data-act="vtest">${I.sound}<span>Vyzkoušet hlas</span></button>
      ${cs.length <= 1 ? `<p class="help small">Na iPhonu je česky hlavně „Zuzana“. Lépe zní její <b>vylepšená / prémiová</b> verze: Nastavení → Zpřístupnění → Předčítaný obsah → Hlasy → Čeština → stáhnout Zuzana (vylepšený). Pak ji tu vyber. Hlubší hlas hlasatele: snížit výšku a rychlost.</p>` : ''}`;
    })()}
    <p class="help">Aplikace ukládá vše jen v tomto telefonu. Hlas používá český hlas systému (iPhone: Nastavení → Zpřístupnění → Předčítání → Hlasy → Čeština).</p>
    <button class="btn danger" data-act="wipe">Smazat všechna data</button>
    <p class="help">Verze ${VERSION} · ${loadHistory().length} uložených her</p></div>`;
}

// ---------- akce ----------
const actions = {
  go: el => go(el.dataset.to),
  woskip: () => { woPrime(); woNext(); },
  woall: () => { if (!wo) return; wo.i = wo.names.length - 1; woNext(); },
  woplay: () => { unlockAudio(); woAudio.play().then(() => { woVol(1, 0.3); document.getElementById('womusic').innerHTML = ''; }).catch(() => toast('Hudbu nejde přehrát')); },
  profnick: () => { const v = document.getElementById('profnick').value.trim().slice(0, 24); updateProfile(profEdit, p => { p.nick = v; }); toast(v ? 'Přezdívka uložena' : 'Přezdívka smazána'); renderProfileEdit(); },
  profmlen: el => { updateProfile(profEdit, p => { if (p.music) p.music.len = +el.dataset.v; }); renderProfileEdit(); },
  profmdel: () => { mediaDel('walkon:' + profEdit); updateProfile(profEdit, p => { delete p.music; }); renderProfileEdit(); },
  proftry: () => { const p = loadProfiles().find(q => q.id === profEdit); if (!p) return; woPrime(); runWalkons([p.name], () => renderProfileEdit()); },
  vtest: () => { unlockAudio(); const was = settings.voice; settings.voice = true; say('Sto osmdesát! Na terč nastupuje Kladivo!'); settings.voice = was; },
  coachstart: () => coachStart(),
  creplay: () => playReplay(),
  coachlink: async () => {
    const code = (document.getElementById('ccode').value || '').replace(/\D/g, '');
    if (code.length < 6) return toast('Zadej kód z hlavního telefonu');
    linkStatus = 'Připojuji…'; await setupLink().join(code, 'coach').catch(e => { linkStatus = e.message; }); renderCoach();
  },
  coachstop: () => { coachStop(); coachSt.msg = ''; renderCoach(); },
  coachhand: el => { coachSt.hand = el.dataset.v; LS.set('sipky.coachHand', coachSt.hand); if (coachSt.coach) coachSt.coach.hand = coachSt.hand; renderCoach(); },
  coachcam: el => { const run = coachSt.running; coachSt.facing = el.dataset.v; LS.set('sipky.coachCam', coachSt.facing); if (run) { coachStop(); coachStart(); } else renderCoach(); },
  coachname: el => { coachSt.name = el.dataset.name; renderCoach(); },
  frcode: async () => { pairMsg = ''; try { await setupFriends().pairHost(); } catch (e) { pairMsg = e.message; } renderFriends(); },
  frcancel: () => { if (friends) friends.stopPair(); pairMsg = ''; renderFriends(); },
  frjoin: async () => {
    const code = (document.getElementById('frcodein').value || '').replace(/\D/g, '');
    if (!/^\d{8}$/.test(code)) return toast('Zadej 8místný kód z telefonu kamaráda');
    pairMsg = 'Páruji…'; renderFriends();
    try { await setupFriends().pairJoin(code); pairMsg = ''; } catch (e) { pairMsg = e.message; }
    renderFriends();
  },
  frdel: el => { const f = loadFriends().find(x => x.id === el.dataset.id); if (f && confirm(`Odebrat ${f.name}? Jeho hry ve statistikách zůstanou.`)) friends.remove(f.id); renderFriends(); },
  frsync: () => { setupFriends().start().catch(e => toast(e.message)); toast('Hledám kamarády…'); },
  sharegame: () => {
    if (!game) return;
    const w = game.winner != null ? game.players[game.winner].name : null;
    shareCanvas(gameCard(game), 'sipky_vysledek.png', `${gameName(game)}${w ? ' – vyhrál(a) ' + w : ''}`).catch(shareErr);
  },
  sharestats: () => {
    const per = PERIODS.find(p => p[0] === statsPeriod) || PERIODS[3], since = per[2] ? Date.now() - per[2] * 864e5 : 0;
    const s = playerStats(statsPlayer, since), x = s.x01, R = playerRecords(statsPlayer);
    const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–';
    const tiles = [['Her', s.games], ['Výher', s.mp ? `${s.wins} (${pct(s.wins, s.mp)})` : s.wins], ['Průměr', avgOf(x) ? avgOf(x).toFixed(1) : '–'],
      ['Prvních 9', x.f9d ? (x.f9p / x.f9d * 3).toFixed(1) : '–'], ['Zavírání', pct(x.coHit, x.coAtt)], ['Doubly', s.dbl != null ? Math.round(s.dbl) + ' %' : '–'],
      ['100+', x.t100], ['140+', x.t140], ['180', x.t180]];
    const rec = [['Nejlepší průměr', 'bestAvg', v => v.toFixed(1)], ['Nejvyšší nához', 'hiTurn', v => v], ['Nejvyšší zavření', 'hiCo', v => v],
      ['Nejkratší leg', 'bestLeg', v => v + ' š.'], ['180 v zápase', 'most180', v => v], ['Výher v řadě', 'streak', v => v]].filter(r => R[r[1]]).map(([l, k, f]) => [l, f(R[k].v)]);
    const c = statsCard(statsPlayer, (profileByName(statsPlayer) || {}).color, per[1].toLowerCase(), tiles, rec);
    shareCanvas(c, `sipky_${fileSafe(statsPlayer)}.png`, `Moje šipky – ${statsPlayer}`).catch(shareErr);
  },
  sharedata: () => {
    const d = exportPlayer(statsPlayer);
    shareJSON(d, `sipky_data_${fileSafe(statsPlayer)}.json`, `Data ze Šipek – ${statsPlayer} (${d.records.length} her). Otevři Šipky → Statistiky → Načíst data od kamaráda.`).catch(shareErr);
  },
  profnew: () => {
    const r = addProfile(document.getElementById('newpname').value);
    if (r.err) return toast(r.err);
    profEdit = r.profile.id; renderProfiles();
  },
  profedit: el => { profEdit = el.dataset.id; renderProfiles(); },
  profback: () => { profEdit = null; renderProfiles(); },
  profrename: () => {
    const p = loadProfiles().find(q => q.id === profEdit), n = document.getElementById('profname').value.trim().slice(0, 24);
    if (!p || !n || n === p.name) return;
    if (loadProfiles().some(q => q.id !== p.id && q.name.toLowerCase() === n.toLowerCase())) return toast('Profil s tímhle jménem už je');
    renamePlayer(p.name, n);
    setup.players = setup.players.map(x => x === p.name ? n : x); LS.set('sipky.setup', setup);
    updateProfile(p.id, q => { q.name = n; });
    toast('Přejmenováno i ve statistikách'); renderProfileEdit();
  },
  profscheme: el => { const s = SCHEMES.find(x => x.k === el.dataset.k); updateProfile(profEdit, p => { p.scheme = s.k; p.color = s.a; }); renderProfileEdit(); },
  proflogo: el => { const k = el.dataset.k; updateProfile(profEdit, p => { if (k) p.logo = { t: 'preset', k }; else delete p.logo; }); renderProfileEdit(); },
  sndtest: el => { unlockAudio(); playSound(el.dataset.k); },
  snddel: el => { const k = el.dataset.k; mediaDel('snd:' + k); soundCache.delete(k); delete settings.sounds[k]; saveSettings(); renderSettings(); },
  profcolor: el => { updateProfile(profEdit, p => { p.color = el.dataset.c; }); renderProfileEdit(); },
  profgadd: el => addGoal(el.dataset.v),
  profgaddc: () => addGoal(document.getElementById('gcustom').value),
  profgdel: el => { updateProfile(profEdit, p => p.goals.splice(+el.dataset.i, 1)); renderProfileEdit(); },
  profdel: () => {
    const p = loadProfiles().find(q => q.id === profEdit);
    if (p && confirm(`Smazat profil ${p.name}? Odehrané hry ve statistikách zůstanou.`)) { mediaDel('walkon:' + p.id); mediaDel('callname:' + p.id); deleteProfile(p.id); profEdit = null; renderProfiles(); }
  },
  resume: () => { undo = []; go('game'); },
  settype: el => { setup.type = el.dataset.type; LS.set('sipky.setup', setup); renderSetup(); },
  setopt: el => { setup.optsByType = setup.optsByType || {}; const o = setup.optsByType[setup.type] = setup.optsByType[setup.type] || {}; o[el.dataset.key] = JSON.parse(el.dataset.val); LS.set('sipky.setup', setup); renderSetup(); },
  pmkprof: el => {
    const n = setup.players[+el.dataset.i], r = addProfile(n);
    if (r.err) return toast(r.err);
    toast(`Profil ${r.profile.name} založen – statistiky se budou sbírat`); renderSetup();
  },
  padd: () => { if (setup.players.length >= 8) return toast('Nejvíc 8 hráčů'); let k = 1; while (setup.players.includes('Host ' + k)) k++; setup.players.push('Host ' + k); LS.set('sipky.setup', setup); renderSetup(); },
  setpack: el => { settings.callerPack = el.dataset.id; saveSettings(); renderPacks(); },
  packtry: el => { unlockAudio(); const was = settings.callerPack, v = settings.voice; settings.callerPack = el.dataset.id; settings.voice = true; neuralSay(['n140', 'r36']).finally(() => { settings.voice = v; }); settings.callerPack = was; },
  dbgexp: async () => {
    toast('Připravuji ladicí data…');
    try { const d = await exportDbg({ version: VERSION, cal, settings: { source: settings.source }, ua: navigator.userAgent }); await shareJSON(d, `sipky_ladeni_${Date.now()}.json`, `Ladicí data kamery: ${d.samples.length} vzorků`); } catch (e) { shareErr(e); }
  },
  dbgclr: () => { if (confirm('Smazat všechny ladicí vzorky?')) { clearDbg(); renderSettings(); } },
  backup: async () => {
    toast('Připravuji zálohu…');
    try {
      const b = await makeBackup({ clips: !!settings.bkClips }), I2 = backupInfo(b), d = new Date();
      await shareJSON(b, `sipky_zaloha_${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`, `Záloha Šipek: ${I2.games} her, ${I2.files} souborů`);
      LS.set('sipky.lastBackup', Date.now()); renderSettings();
    } catch (e) { shareErr(e); }
  },
  cnrec: async () => {
    unlockAudio();
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } });
      const rec = new MediaRecorder(st), ch = [];
      rec.ondataavailable = e => { if (e.data.size) ch.push(e.data); };
      rec.onstop = () => { st.getTracks().forEach(t => t.stop()); callRec = null; const b = new Blob(ch, { type: rec.mimeType || 'audio/mp4' }); if (b.size) saveCallname(b); else renderProfileEdit(); };
      rec.start(); callRec = rec; renderProfileEdit();
      setTimeout(() => { if (callRec === rec) rec.stop(); }, 4000); // nejvýš 4 s
    } catch { toast('Mikrofon není povolený'); }
  },
  cnstop: () => { if (callRec) callRec.stop(); },
  cnplay: () => { unlockAudio(); const p = loadProfiles().find(q => q.id === profEdit); if (!p) return; const v = settings.voice; settings.voice = true; neuralSay(['n100', 'name:' + p.id, 'r40']).finally(() => { settings.voice = v; }); },
  cndel: () => { mediaDel('callname:' + profEdit); clipCache.delete('name:' + profEdit); updateProfile(profEdit, p => { delete p.callname; }); renderProfileEdit(); },
  vctoggle: () => { if (vc.on) { vc.stop(); vcState = 'paused'; } else { vcState = 'off'; vc.start(); } updateCamChips(); },
  clipdel: el => { if (confirm('Smazat tento moment?')) { deleteClip(+el.dataset.id); renderClips(); } },
  clipshare: async el => {
    const m = loadClips().find(c => c.id === +el.dataset.id), b = m && await clipBlob(m.id); if (!b) return;
    const f = new File([b], `moment-${m.id}.${/mp4/.test(b.type) ? 'mp4' : 'webm'}`, { type: b.type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: m.title }).catch(() => { });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); }
  },
  minv: el => {
    const id = el.dataset.id; unlockAudio();
    pendingInvite = { id, type: setup.type, opts: { ...GAMES[setup.type].defaults, ...(setup.optsByType?.[setup.type] || {}) } };
    if (friends.sendTo(id, { t: 'minv', type: pendingInvite.type, opts: pendingInvite.opts })) toast(`Výzva odeslána: ${friends.nameOf(id)}`); else toast('Kamarád není online');
  },
  planwho: el => { planWho = el.dataset.name; renderPlan(); },
  planplay: el => {
    const names = loadProfiles().map(p => p.name), who = planWho || names[0] || myName();
    const P = weekPlan(who), d = P.days[+el.dataset.i]; if (!d) return;
    unlockAudio();
    startGame(d.type, d.bot ? [who, botName(P.botLevel)] : [who], { ...GAMES[d.type].defaults, ...d.opts });
  },
  tourkind: el => { tourSetup.kind = el.dataset.v; renderTour(); },
  tourtwice: el => { tourSetup.twice = el.dataset.v === '1'; renderTour(); },
  tourpl: el => { const n = el.dataset.name, P = tourSetup.players; const i = P.indexOf(n); if (i >= 0) P.splice(i, 1); else P.push(n); tourSetup.name = (document.getElementById('tourname') || {}).value || ''; renderTour(); },
  touradd: () => { const v = document.getElementById('tournew').value.trim().slice(0, 24); if (!v) return; if (!tourSetup.players.includes(v)) tourSetup.players.push(v); tourSetup.name = document.getElementById('tourname').value; renderTour(); },
  tourcreate: () => {
    const S = tourSetup; S.type = document.getElementById('tourtype').value; S.name = document.getElementById('tourname').value.trim();
    if (S.players.length < 2) return toast('Aspoň 2 hráči');
    createTour({ name: S.name, kind: S.kind, type: S.type, opts: { ...GAMES[S.type].defaults, ...(setup.optsByType?.[S.type] || {}) }, players: S.players, twice: S.twice });
    tourShare();
    renderTour();
  },
  tourplay: el => {
    const t = loadTour(), m = t && t.matches.find(x => x.id === +el.dataset.id); if (!m) return;
    unlockAudio();
    const run = () => { startGame(t.type, [m.a, m.b], t.opts); game.tour = { tid: t.id, mid: m.id }; persist(); };
    const humans = [m.a, m.b].filter(n => !isBot(n));
    if (settings.walkon && humans.length) { woPrime(); runWalkons(humans, run); } else run();
  },
  tourdel: () => { if (confirm('Smazat celý turnaj včetně výsledků? Odehrané hry ve statistikách zůstanou.')) { clearTour(); renderTour(); } },
  pghost: el => {
    const n = el.dataset.name, gn = ghostName(n, +el.dataset.l);
    if (setup.players.length >= 8) return toast('Nejvíc 8 hráčů'); if (setup.players.includes(gn)) return;
    const o = t20Offsets(n).slice(-300);
    setGhost(gn, o.length >= 30 ? [o.reduce((a, q) => a + q[0], 0) / o.length, o.reduce((a, q) => a + q[1], 0) / o.length] : [0, 0]);
    setup.players.push(gn); LS.set('sipky.setup', setup); renderSetup();
  },
  chkcheck: () => openCheck(null),
  chkok: el => { const e = chk && chk.darts[+el.dataset.i]; if (e) { e.ok = true; truthLog(e, e.d); e.burst = null; renderCheck(); } },
  chkbad: el => { if (chk) { chk.fixing = +el.dataset.i; renderCheck(); } },
  chkmiss: () => { if (chk) { chk.fixing = 'new'; renderCheck(); } },
  chkcancel: () => { if (chk) { chk.fixing = null; renderCheck(); } },
  chkreset: () => { if (chk) { chk.darts = []; chk.fixing = null; chk.takeout = false; chk.toLogged = 0; chk.cal = calStatus(); renderCheck(); } },
  chkback: () => { chk = null; go('home'); },
  chkdone: () => {
    const V = chk && chkVerdict(), then = chk && chk.then;
    if (V || (chk && chk.cal.k === 'ok' && !chk.darts.length && !then)) LS.set(CHK_KEY, { t: Date.now(), good: V ? V.good : null, cal: chk.cal.k });
    else if (then) LS.set(CHK_KEY, { t: Date.now() - CHK_EVERY + 30 * 60e3, skipped: true }); // přeskočeno: zeptat se znovu za 30 min
    chk = null;
    if (then) then(); else go('home');
  },
  seasonper: el => { seasonPer = el.dataset.v; renderSeason(); },
  pbot: el => { const n = botName(+el.dataset.l); if (setup.players.length >= 8) return toast('Nejvíc 8 hráčů'); if (setup.players.includes(n)) return; setup.players.push(n); LS.set('sipky.setup', setup); renderSetup(); },
  warmup: () => withCheck(() => {
    unlockAudio();
    const names = setup.players.map(n => n.trim()).filter(n => n && !isBot(n));
    if (!names.length) return toast('Nejdřív nastav hráče v Nové hře');
    startGame('warmup', names, {});
  }),
  replaygame: () => { rp = replayFrom(game); if (!rp) return toast('Záznam není k dispozici'); rpBack = 'game'; go('replay'); },
  replayrec: el => { const r = recordByDate(+el.dataset.date); rp = r && replayFrom(r); if (!rp) return toast('U téhle hry záznam šipek není (jen u posledních 60 her)'); rpBack = 'stats'; go('replay'); },
  rpback: () => go(rpBack),
  rpstep: el => { rp.i = Math.max(0, Math.min(rp.turns.length - 1, rp.i + +el.dataset.d)); renderReplay(); },
  rpgo: el => { rp.i = +el.dataset.i; renderReplay(); },
  dsetadd: () => { const v = document.getElementById('dsetname').value.trim().slice(0, 30); if (!v) return; const id = 'd' + Date.now().toString(36); updateProfile(profEdit, p => { p.darts = [...(p.darts || []), { id, name: v }]; p.dart = id; }); renderProfileEdit(); },
  dsetsel: el => { updateProfile(profEdit, p => { p.dart = el.dataset.id; }); renderProfileEdit(); },
  dsetdel: el => { updateProfile(profEdit, p => { p.darts = (p.darts || []).filter(d => d.id !== el.dataset.id); if (p.dart === el.dataset.id) p.dart = p.darts[0] ? p.darts[0].id : null; }); renderProfileEdit(); },
  psetcyc: el => { const pr = profileByName(setup.players[+el.dataset.i]); if (!pr || !pr.darts || pr.darts.length < 2) return; const i = pr.darts.findIndex(d => d.id === pr.dart); updateProfile(pr.id, p => { p.dart = p.darts[(i + 1) % p.darts.length].id; }); renderSetup(); },
  phcp: el => {
    const n = setup.players[+el.dataset.i], H = setup.hcp = setup.hcp || {}, steps = [0, 100, 150, 200, 250];
    H[n] = steps[(steps.indexOf(H[n] || 0) + 1) % steps.length]; if (!H[n]) delete H[n];
    LS.set('sipky.setup', setup); renderSetup();
  },
  pdel: el => { setup.players.splice(+el.dataset.i, 1); LS.set('sipky.setup', setup); renderSetup(); },
  pup: el => { const i = +el.dataset.i; [setup.players[i - 1], setup.players[i]] = [setup.players[i], setup.players[i - 1]]; LS.set('sipky.setup', setup); renderSetup(); },
  pknown: el => { const n = el.dataset.name; if (setup.players.length >= 8) return toast('Nejvíc 8 hráčů'); if (setup.players.length === 1 && /^(Hráč|Host) \d+$/.test(setup.players[0])) setup.players = [n]; else setup.players.push(n); LS.set('sipky.setup', setup); renderSetup(); },
  start: () => withCheck(() => {
    unlockAudio();
    const names = setup.players.map(n => n.trim()).filter(Boolean);
    if (!names.length) { toast('Zadej hráče'); return; }
    if (new Set(names).size !== names.length) { toast('Jména hráčů se nesmí opakovat'); return; }
    const o = { ...(setup.optsByType?.[setup.type] || {}) };
    if (setup.type === 'x01' && names.length > 1 && setup.hcp) {
      const st = o.start || GAMES.x01.defaults.start, h = {};
      for (const n of names) if (setup.hcp[n]) h[n] = Math.max(101, st - setup.hcp[n]);
      if (Object.keys(h).length) o.hcp = h;
    }
    const run = () => startGame(setup.type, names, o);
    const humans = names.filter(n => !isBot(n));
    if (settings.walkon && humans.length && (names.length > 1 || humans.some(n => (profileByName(n) || {}).music))) { woPrime(); runWalkons(humans, run); }
    else run();
  }),
  slot: el => { const i = +el.dataset.i; editSlot = editSlot === i ? null : i; renderGame(); },
  miss: () => input({ ...MISS }),
  next: () => { unlockAudio(); if (remoteBlocked()) return toast('Teď hází soupeř'); doNext(false); },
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
  mbye: () => {},
  rematch: () => { const g = game; startGame(g.type, g.players.map(p => p.name), g.opts); },
  gostats: () => { statsPlayer = game.winner != null ? game.players[game.winner].name : game.players[0].name; go('stats'); },
  preview: () => { showPreview = !showPreview; renderGame(); },
  simthrow: () => { if (simWorld) { simWorld.throwRandom(); } else toast('Simulace neběží'); },
  simclear: () => { if (simWorld) simWorld.clear(); },
  calback: () => go(game && !game.over ? 'game' : 'home'),
  calsave: () => { delete cal.fresh; applyCal(); toast('Kalibrace uložena'); updateCalibStatus(); if (role === 'camera') sendCamStatus(); },
  calreset: () => { cal.pts = defaultCalPoints(cam.srcW, cam.srcH); LS.set('sipky.cal', cal); },
  calauto: quiet => {
    if (!cam || !cam.source) { toast('Kamera neběží'); return; }
    if (sim && !cam.running) sim.render();
    const r = autoCalibrateSource(cam.source);
    if (r.ok) {
      cal.pts = r.pts; delete cal.fresh; applyCal(); updateCalibStatus();
      if (role === 'camera') sendCamStatus();
      toast('Terč nalezen – zkontroluj, že síť sedí na drátech', 3500);
    } else {
      if (r.pts) { cal.pts = r.pts; LS.set('sipky.cal', cal); }
      if (quiet !== true || r.pts) toast(r.msg + ' Snímek jsem uložil do Ladění kamery.', 5000);
      // snímek, na kterém hledání selhalo, do ladicího exportu (Nastavení → Ladění kamery)
      if (!sim && quiet !== true) logSample({ canvas: autoShot(cam.source), grab() { } }, { kind: 'autocal', msg: r.msg, score: r.score || 0, cal: r.pts || null, src: [cam.source.videoWidth || cam.source.width, cam.source.videoHeight || cam.source.height] });
    }
  },
  calrot: el => {
    // otočí síť o dvě výseče (barvy musí dál sedět), když automatika vybrala špatnou dvacítku
    const d = +el.dataset.d, Hb = solveH(CAL_POINTS.map(p => p.b), cal.pts);
    if (!Hb) return;
    cal.pts = CAL_POINTS.map(p => { const r = Math.hypot(...p.b); const a = Math.atan2(p.b[0], -p.b[1]) * 180 / Math.PI; return apply(Hb, ...(r ? pointAt(r, a + d) : p.b)); });
    if (cal.fresh) LS.set('sipky.cal', cal); else applyCal();
  },
  calempty: () => { if (cam) cam.det.markEmpty(); toast('Prázdný terč zapamatován'); },
  calsim: () => { if (sim) { cal.pts = sim.calibPoints(1); delete cal.fresh; applyCal(); toast('Zkalibrováno'); } },
  src: el => { settings.source = el.dataset.v; saveSettings(); stopCamera(); cal = LS.get('sipky.cal', null); if (cal && (!!cal.sim) !== (settings.source === 'sim')) cal = null; if (cam) cam.cal = null; renderCalib(); },
  statsp: el => { statsPlayer = el.dataset.name; statsVs = null; renderStats(); },
  statsper: el => { statsPeriod = el.dataset.v; renderStats(); },
  statsvs: el => { statsVs = el.dataset.name || null; renderStats(); window.scrollTo(0, 0); },
  delplayer: () => { if (confirm(`Smazat statistiky hráče ${statsPlayer}?`)) { deletePlayer(statsPlayer); statsPlayer = null; renderStats(); } },
  radce: el => { LS.set('sipky.radce', { ...DEF, ...LS.get('sipky.radce', {}), [el.dataset.k]: el.dataset.v }); renderRadce(); },
  look: el => { settings.look = el.dataset.v; saveSettings(); setLook(settings.look); renderSettings(); },
  introplay: () => playIntro(true),
  setv: el => { settings[el.dataset.k] = el.dataset.v; saveSettings(); renderSettings(); },
  setb: el => { settings[el.dataset.k] = el.dataset.v === '1'; saveSettings(); setHaptic(settings.haptic); syncHapLayers(); renderSettings(); },
  wipe: () => { if (confirm('Opravdu smazat všechny hry, statistiky i kalibraci?')) { localStorage.clear(); location.reload(); } },
  linkhost: async () => {
    role = 'main';
    const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b % 10).join(''); // 8 číslic = 100 milionů možností, nedá se uhodnout
    linkStatus = 'Připojuji…'; renderLink();
    try { await setupLink().host(code); } catch (e) { linkStatus = e.message; }
    renderLink();
  },
  linktv: async () => {
    const code = (document.getElementById('tvcode').value || '').replace(/\D/g, '');
    if (!/^\d{8}$/.test(code)) return toast('Zadej 8místný kód z hlavního telefonu');
    linkStatus = 'Připojuji…'; tvState = null;
    try { await setupLink().join(code, 'tv'); } catch (e) { linkStatus = e.message; }
    keepAwake(true); go('tv');
  },
  tvexit: () => { if (link) link.close(); link = null; tvState = null; keepAwake(false); go('home'); },
  linkjoin: async () => {
    const code = (document.getElementById('codein').value || '').replace(/\D/g, '');
    if (!/^\d{8}$/.test(code)) { toast('Zadej 8místný kód z hlavního telefonu'); return; }
    role = 'camera'; linkStatus = 'Připojuji…';
    try { await setupLink().join(code); } catch (e) { linkStatus = e.message; }
    keepAwake(true);
    go('calib');
  },
  linkclose: () => { if (link) link.close(); link = null; coaches.clear(); for (const k of Object.keys(remotes)) delete remotes[k]; updateSources(); linkStatus = ''; render(); },
  ardrop: el => {
    settings.arDrop = Math.max(0, Math.min(60, (settings.arDrop || 0) + +el.dataset.d)); saveSettings();
    const v = document.getElementById('ardropv'), a = document.getElementById('arlink');
    if (v) v.textContent = settings.arDrop + ' cm'; if (a) a.href = arHref();
  },
  camretry: () => { if (cam) cam.stopVideo(); renderCalib(); },
  leavecam: () => { if (link) link.close(); link = null; role = 'main'; linkStatus = ''; go('home'); },
};

// iPhone neumí vibrace z webu, ale cvakne, když prst klepne na skutečný přepínač <input switch>.
// Do každého tlačítka se proto vloží neviditelný přepínač přes celou plochu: klepnutí jde na něj (cvak),
// událost probublá do tlačítka a akce proběhne normálně.
const IOS_HAP = !navigator.vibrate && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
function addHapLayers(root) {
  if (!IOS_HAP || !settings.haptic) return;
  // tlačítka cvakají jen ve hře a v kontrole kamery: jinde se stránka posouvá a skrytý přepínač by posouvání blokoval
  // výjimka: okna (dialogy), která se celá vejdou na displej a nic se v nich neposouvá
  const playing = screen === 'game' || screen === 'check';
  const ok = b => playing || (b.closest('.dlg') && b.closest('.dlg').scrollHeight <= b.closest('.dlg').clientHeight + 1);
  document.querySelectorAll('.haplayer:not(.hapboard)').forEach(x => { if (!ok(x.parentElement)) { delete x.parentElement.dataset.hap; x.remove(); } });
  for (const b of root.querySelectorAll('button:not([data-hap]), .chip:not([data-hap])')) {
    if (!ok(b)) continue;
    b.dataset.hap = '1';
    if (b.closest('svg')) continue;
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'haplayer'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.appendChild(i);
  }
  // terč: přepínač přes celý terč, klepnutí se pak předá terči se stejnými souřadnicemi
  for (const svg of root.querySelectorAll('svg#gboard:not([data-hap]), svg#chkboard:not([data-hap])')) {
    svg.dataset.hap = '1';
    const wrap = svg.parentElement; if (!wrap) continue;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'haplayer hapboard'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    const place = () => { const a = wrap.getBoundingClientRect(), r = svg.getBoundingClientRect(); Object.assign(i.style, { left: r.left - a.left + 'px', top: r.top - a.top + 'px', width: r.width + 'px', height: r.height + 'px', inset: 'auto' }); };
    let px = null, py = null;
    i.addEventListener('pointerdown', ev => { px = ev.clientX; py = ev.clientY; });
    i.addEventListener('touchstart', ev => { const t = ev.touches[0]; if (t) { px = t.clientX; py = t.clientY; } }, { passive: true });
    i.addEventListener('click', ev => {
      ev.stopPropagation(); i.checked = false;
      px = py = null; // zápis šipky řeší lupa (boardLoupe) při zvednutí prstu
    });
    wrap.appendChild(i); place(); requestAnimationFrame(place);
  }
}
// vypnutá haptika = neviditelné přepínače pryč, zapnutá = znovu přidat
function syncHapLayers() {
  if (settings.haptic) return addHapLayers(document.body);
  document.querySelectorAll('.haplayer').forEach(x => x.remove());
  document.querySelectorAll('[data-hap]').forEach(x => delete x.dataset.hap);
}
if (IOS_HAP) new MutationObserver(() => addHapLayers(document.body)).observe(document.body, { childList: true, subtree: true });
// posouvání prstem nesmí otevřít dlaždici: dotyk, který ujel víc než 10 px, nebo začal u samého kraje displeje, se nebere jako klepnutí
let tch = null;
document.addEventListener('touchstart', e => { const t = e.touches[0]; tch = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, moved: false, edge: t.clientX < 14 || t.clientX > innerWidth - 14, at: Date.now() } : null; }, { capture: true, passive: true });
document.addEventListener('touchmove', e => { const t = e.touches[0]; if (tch && t && Math.hypot(t.clientX - tch.x, t.clientY - tch.y) > 10) tch.moved = true; }, { capture: true, passive: true });
document.addEventListener('click', e => {
  if (!tch || Date.now() - tch.at > 1500) return;
  const bad = tch.moved || (tch.edge && !e.target.closest('svg, .hapboard, .btn.primary, .btn.big'));
  if (bad) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
// cvaknutí na každé tlačítko, čip, přepínač i klepnutí do terče (ještě před akcí, dokud trvá dotyk)
document.addEventListener('click', e => {
  const t = e.target.closest('button, [data-act], a, label, select, input[type=checkbox], input[type=radio], svg');
  if (t && !t.disabled && !document.head.contains(t) && !e.target.classList.contains('haplayer') && !e.target.closest('.tglrow')) haptic('tap'); // head = vlastní cvakací přepínač haptiky
}, true);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const f = actions[el.dataset.act];
  if (f) { if (!e.target.classList.contains('haplayer')) e.preventDefault(); f(el); }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.sw) {
    const k = e.target.dataset.sw; settings[k] = e.target.checked; saveSettings(); setHaptic(settings.haptic);
    setTimeout(() => { if (screen === 'settings') { const y = scrollY; renderSettings(); scrollTo(0, y); } }, 260);
    return;
  }
  const id = e.target.id;
  if (id === 'mfile' && e.target.files[0]) {
    const f = e.target.files[0];
    if (f.size > 25e6) return toast('Soubor je moc velký (max 25 MB)');
    mediaPut('walkon:' + profEdit, f).then(() => {
      updateProfile(profEdit, p => { p.music = { name: f.name.replace(/\.[^.]+$/, '').slice(0, 40), start: 0, len: 30 }; });
      toast('Hudba nahrána'); renderProfileEdit();
    }).catch(() => toast('Hudbu se nepodařilo uložit'));
    return;
  }
  if (id === 'cnfile' && e.target.files[0]) { const f = e.target.files[0]; if (f.size > 2e6) return toast('Nahrávka je moc dlouhá (stačí 1–2 s)'); saveCallname(f); return; }
  if (id === 'lgfile' && e.target.files[0]) {
    resizeLogo(e.target.files[0]).then(src => { updateProfile(profEdit, p => { p.logo = { t: 'img', src }; }); toast('Logo nahráno'); renderProfileEdit(); }).catch(() => toast('Obrázek nejde načíst'));
    return;
  }
  if (id.startsWith('sndf-') && e.target.files[0]) {
    const k = id.slice(5), f = e.target.files[0];
    if (f.size > 5e6) return toast('Zvuk je moc velký (max 5 MB, stačí pár vteřin)');
    mediaPut('snd:' + k, f).then(() => { soundCache.delete(k); settings.sounds = { ...(settings.sounds || {}), [k]: f.name.replace(/\.[^.]+$/, '').slice(0, 30) }; saveSettings(); toast('Zvuk uložen'); renderSettings(); });
    return;
  }
  if (id === 'vsel_en') { settings.voiceEnURI = e.target.value || null; saveSettings(); return; }
  if (id === 'mstart') { const v = Math.max(0, Math.round(+e.target.value || 0)); updateProfile(profEdit, p => { if (p.music) p.music.start = v; }); return; }
  if (id === 'vsel') { settings.voiceURI = e.target.value || null; saveSettings(); return; }
  if (id === 'vvol') { settings.volume = +e.target.value; saveSettings(); const v = document.getElementById('volv'); if (v) v.textContent = Math.round(settings.volume * 100) + ' %'; if (actx) { audioOut(); beep(880, 0.12); } return; }
  if (id === 'vrate' || id === 'vpitch') { settings[id === 'vrate' ? 'rate' : 'pitch'] = +e.target.value; saveSettings(); renderSettings(); return; }
  if (id === 'bkfile' && e.target.files[0]) {
    e.target.files[0].text().then(async t => {
      let b; try { b = JSON.parse(t); } catch { return toast('Soubor nejde přečíst'); }
      if (!b || b.app !== 'sipky-backup') return toast('Tohle není záloha Šipek');
      const I2 = backupInfo(b);
      if (!confirm(`Obnovit zálohu z ${new Date(I2.date).toLocaleString('cs-CZ')} (${I2.games} her, ${I2.files} souborů)? Současná data v telefonu se nahradí.`)) return;
      try { await restoreBackup(b); toast('Záloha obnovena'); setTimeout(() => location.reload(), 800); } catch (err) { toast(err.message || 'Obnova se nepovedla'); }
    });
    return;
  }
  if (e.target.id !== 'impfile' || !e.target.files[0]) return;
  e.target.files[0].text().then(t => {
    let r; try { r = importData(JSON.parse(t)); } catch { r = { err: 'Soubor nejde přečíst' }; }
    if (r.err) return toast(r.err);
    toast(r.added ? `Načteno ${r.added} her${r.player ? ' hráče ' + r.player : ''}` : 'Nic nového, všechny hry už tu jsou');
    if (r.player) statsPlayer = r.player;
    renderStats();
  });
});
document.addEventListener('input', e => {
  if (e.target.id === 'myname') { const v = e.target.value.trim().slice(0, 24); LS.set('sipky.myname', v || null); return; }
  if (e.target.classList.contains('pname')) { setup.players[+e.target.dataset.pi] = e.target.value; LS.set('sipky.setup', setup); }
});

// kamarádi: spojit se po startu a při každém návratu do aplikace
if (loadFriends().length && !new URLSearchParams(location.search).has('demo')) setupFriends().start().catch(() => { });
document.addEventListener('visibilitychange', () => { if (!document.hidden && loadFriends().length) setupFriends().start().catch(() => { }); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
window.__sipky = { get game() { return game; }, input, startGame, get friends() { return friends; }, pushLastGame, coachSt, coachThrow, get cam() { return cam; }, get sim() { return simWorld; }, actions };

// ---------- ukázkový režim pro náhledy (?demo=home|game|cricket|menu|stats|calib|win) ----------
function demoThrow(aim, sigma, rnd) {
  const g = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return makeDart(aim[0] + g() * sigma, aim[1] + g() * sigma, 'cam');
}
function aimFor(label) {
  if (!label) return regionCenter(20, 3);
  if (label === 'Bull') return [0, 0];
  if (label === '25') return regionCenter(25, 1);
  const m = label[0] === 'T' ? 3 : label[0] === 'D' ? 2 : 1;
  return regionCenter(parseInt(m === 1 ? label : label.slice(1)), m);
}
function demoX01(rnd, names, skill) {
  const g = newGame('x01', names, { start: 501 });
  let guard = 0;
  while (!g.over && guard++ < 400) {
    const p = g.players[g.cur];
    const h = hint(g).replace('Zavření: ', '');
    const first = h ? h.split(' ')[0] : null;
    addDart(g, demoThrow(aimFor(p.score <= 170 ? first : 'T20'), skill[g.cur], rnd));
    if (g.turnDone || g.legOver) nextTurn(g);
  }
  return g;
}
function runDemo(kind) {
  settings.voice = false; settings.sound = false; settings.useCam = false;
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 9; i++) { const g = demoX01(rnd, ['Robert', 'Pepa'], [16 + i % 3, 19]); saveGame(g); }
  for (let i = 0; i < 3; i++) {
    const g = newGame('doubles', ['Robert']); let k = 0;
    while (!g.over && k++ < 300) { const p = g.players[0]; const n = p.pos < 20 ? p.pos + 1 : 25; addDart(g, demoThrow(n === 25 ? [0, 0] : regionCenter(n, 2), 14, rnd)); if (g.turnDone) nextTurn(g); }
    saveGame(g);
  }
  setup = { type: 'x01', players: ['Robert', 'Pepa'], optsByType: { x01: { start: 501 } } };
  if (kind === 'game' || kind === 'menu' || kind === 'win') {
    game = newGame('x01', ['Robert', 'Pepa'], { start: 501 });
    const seq = [[20, 3], [20, 1], [20, 3], [20, 1], [1, 1], [19, 3], [20, 3], [20, 3], [5, 1], [19, 3], [19, 1], [3, 1], [20, 3], [19, 3]];
    for (const [n, m] of seq) {
      const [x, y] = regionCenter(n, m);
      addDart(game, { seg: n, mult: m, x: x + (rnd() - .5) * 8, y: y + (rnd() - .5) * 4, src: 'cam' });
      if (game.turnDone && !game.over) nextTurn(game);
    }
    if (kind === 'win') {
      for (let k = 0; k < 40 && !game.over; k++) {
        const pl = game.players[game.cur];
        const h = hint(game).replace('Zavření: ', '');
        const aim = game.cur === 0 ? aimFor(pl.score <= 170 && h ? h.split(' ')[0] : 'T20') : regionCenter(20, 1);
        const d = makeDart(aim[0], aim[1], 'cam');
        addDart(game, d);
        if ((game.turnDone || game.legOver) && !game.over) nextTurn(game);
      }
    }
    if (game.over && !game.saved) { saveGame(game); game.saved = true; }
    screen = 'game'; renderGame();
    if (kind === 'menu') renderMenu();
    return;
  }
  if (kind === 'game8' || kind === 'cricket8') {
    const names = ['Robert', 'Pepa', 'Jirka', 'Honza', 'Martin', 'Tomáš', 'Lukáš', 'Petr'];
    const cr = kind === 'cricket8';
    game = newGame(cr ? 'cricket' : 'x01', names, cr ? {} : { start: 501 });
    for (let k = 0; k < 3 * 8 * 2 + 9; k++) { const n = [20, 19, 18, 17, 1, 5][k % 6], m = 1 + (k % 3); const [x, y] = regionCenter(n, m); addDart(game, { seg: n, mult: m, x, y, src: 'cam' }); if (game.turnDone) nextTurn(game); }
    screen = 'game'; renderGame(); return;
  }
  if (kind === 'killer' || kind === 'c121' || kind === 'checkouts' || kind === 'crazy') {
    const t = kind === 'crazy' ? 'cricket' : kind;
    game = newGame(t, ['Robert', 'Pepa', 'Jirka'], kind === 'crazy' ? { nums: 'crazy' } : {});
    for (let k = 0; k < 14; k++) {
      const p = game.players[game.cur];
      let d;
      if (t === 'killer') { const tg = p.killer ? game.players.find(q => q !== p && q.lives > 0).num : p.num; d = rnd() < 0.5 ? { seg: tg, mult: 2 } : { seg: tg, mult: 1 }; }
      else if (t === 'cricket') { const n = game.nums[Math.floor(rnd() * 7)]; d = { seg: n, mult: 1 + Math.floor(rnd() * 2) }; }
      else d = { seg: 20, mult: rnd() < 0.5 ? 3 : 1 };
      const [x, y] = d.seg === 25 ? [0, 0] : regionCenter(d.seg, d.mult);
      addDart(game, { ...d, x, y, src: 'cam' }); if (game.turnDone && !game.over) nextTurn(game);
    }
    screen = 'game'; renderGame(); return;
  }
  if (kind === 'dbl') {
    game = newGame('doubles', ['Robert', 'Pepa'], { order: 'board', limit: 3 });
    for (let k = 0; k < 16; k++) {
      const p = game.players[game.cur], n = game.seq[p.pos];
      const d = rnd() < 0.4 ? { seg: n, mult: 2 } : { seg: n, mult: 1 };
      const [x, y] = n === 25 ? [0, 0] : regionCenter(d.seg, d.mult);
      addDart(game, { ...d, x, y, src: 'cam' }); if (game.turnDone && !game.over) nextTurn(game);
    }
    screen = 'game'; renderGame(); return;
  }
  if (kind === 'setupdbl') { setup.type = 'doubles'; screen = 'setup'; render(); return; }
  if (kind === 'parchis') {
    game = newGame('parchis', ['Robert', 'Pepa', 'Jirka'], { target: 301 });
    const seq = [[20, 1], [20, 1], [5, 1], [20, 3], [1, 1], [5, 1], [19, 1], [19, 1], [7, 1], [20, 1], [20, 1], [1, 1], [18, 3], [12, 1], [9, 1], [20, 1], [20, 1], [6, 1], [20, 1], [5, 1]];
    for (const [n, m] of seq) { const [x, y] = regionCenter(n, m); addDart(game, { seg: n, mult: m, x, y, src: 'cam' }); if (game.turnDone) nextTurn(game); }
    screen = 'game'; renderGame(); return;
  }
  if (kind === 'cricket') {
    game = newGame('cricket', ['Robert', 'Pepa', 'Jirka']);
    const seq = [[20, 3], [20, 1], [19, 2], [20, 2], [18, 3], [1, 1], [19, 1], [17, 3], [25, 1], [20, 1], [16, 1], [3, 1], [19, 3], [18, 1], [15, 2], [20, 3], [17, 1]];
    for (const [n, m] of seq) { const [x, y] = regionCenter(n, m); addDart(game, { seg: n, mult: m, x, y, src: 'cam' }); if (game.turnDone) nextTurn(game); }
    screen = 'game'; renderGame(); return;
  }
  if (kind === 'radce') { screen = 'radce'; render(); return; }
  if (kind === 'coach') { // umělá postava: tři hody vypočtené kinematikou paže
    screen = 'coach'; render(); const C = coachSt.coach = new Coach({ hand: 'R', onThrow: x => { coachSt.last = x; } });
    let t = 0; const T = 200, P = (x, y) => ({ x, y, visibility: 1 });
    for (let n = 0; n < 5; n++) for (let i = 0; i < 150; i++, t += 16.7) {
      const u = i * 16.7, ss = (a, b) => { const q = Math.max(0, Math.min(1, (u - a) / (b - a))); return q * q * (3 - 2 * q); };
      const ang = 95 - 35 * ss(500, 900) + 112 * ss(900, 1080 + n * 6) - 77 * ss(1700, 2200), up = 22 * ss(900, 1120) - 22 * ss(1700, 2200);
      const s = [420, 300], a1 = (8 + up) * Math.PI / 180, e = [s[0] + 130 * Math.cos(a1), s[1] + 30 - 130 * Math.sin(a1)], back = (180 - ang + 8 + up) * Math.PI / 180;
      const w = [e[0] + 125 * Math.cos(back), e[1] - 125 * Math.sin(back)], p = Array.from({ length: 33 }, () => P(0, 0));
      p[0] = P(445, 235); p[12] = P(...s); p[14] = P(...e); p[16] = P(...w); p[24] = P(395, 498); p[28] = P(455, 860); p[27] = P(300, 850); C.push(t, p);
    }
    coachOut(); return;
  }
  if (kind === 'stats') { statsPlayer = 'Robert'; screen = 'stats'; render(); return; }
  if (kind === 'setup') { screen = 'setup'; render(); return; }
  if (kind === 'calib') { settings.source = 'sim'; screen = 'calib'; render(); setTimeout(() => { actions.calsim(); simWorld && simWorld.throwRandom(); }, 600); return; }
  screen = 'home'; render();
}
const demoKind = new URLSearchParams(location.search).get('demo');
if (demoKind) { document.body.classList.add('demo'); runDemo(demoKind); }
else { render(); if (settings.intro && settings.look === 'arena' && role === 'main') playIntro(false, matchMedia('(prefers-reduced-motion: reduce)').matches); }
