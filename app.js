'use strict';
/* MUSCLE BAR ブラウザ版
   ・曲（MP3）と映像は iPad のブラウザの中（IndexedDB）に保存する
   ・音量は Web Audio の GainNode で動かす（iPad はタグの音量を無視するため）
   ・モニターは iPad の画面がそのまま映るので、「モニター」で映像だけの全画面に切り替える */

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const C = { green: '#2ECC71', blue: '#4C8DFF', orange: '#FF7A1A', gold: '#FFC83D', purple: '#A98BFF', red: '#E5262B' };
const STEPS = [
  { id: 'eigyo', name: '営業中', color: C.green },
  { id: 'att', name: 'アトラクション', color: C.blue },
  { id: 'shibori', name: '生絞り', color: C.orange },
  { id: 'shanko', name: 'シャンコ', color: C.gold },
];
const MUSIC_CATS = [
  { id: 'eigyo', name: '営業中', color: C.green },
  { id: 'att', name: 'アトラクション', color: C.blue },
  { id: 'shibori', name: '生絞り', color: C.orange },
  { id: 'intro', name: 'シャンコ導入曲', color: C.gold },
  { id: 'dance', name: 'シャンコダンス', color: C.gold },
];
const VIDEO_CATS = [
  { id: 'mv', name: 'モニター映像', color: C.purple },
  { id: 'sv', name: 'シャンコ映像', color: C.gold },
];
const SES = [
  { id: 'airhorn', name: 'エアホーン', color: C.red, icon: 'horn' },
  { id: 'cheer', name: '歓声', color: C.green, icon: 'clap' },
  { id: 'drumroll', name: 'ドラムロール', color: C.blue, icon: 'drum' },
  { id: 'cymbal', name: 'シンバル', color: C.gold, icon: 'spark' },
];

/* ---------- アイコン ---------- */
const svg = (d, f) => `<svg class="i${f ? ' f' : ''}" viewBox="0 0 24 24">${d}</svg>`;
const I = {
  tv: svg('<rect x="2.5" y="5" width="19" height="13" rx="2"/><path d="M8 21h8"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>', 1),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="1.5"/>', 1),
  repeat: svg('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>'),
  shuffle: svg('<path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>'),
  speaker: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  music: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/>'),
  film: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>'),
  all: svg('<rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/><path d="M8.5 9.5v5l4-2.5z" fill="currentColor"/>'),
  warn: svg('<path d="M12 3l10 18H2z" fill="currentColor"/><path d="M12 10v5M12 18h.01" stroke="#111"/>'),
  check: svg('<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.5l3 3 6-6" stroke="#111"/>'),
  tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  ccw: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  unlock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1.2"/>'),
  mic: svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'),
  micOn: svg('<rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  up: svg('<path d="M6 15l6-6 6 6"/>'),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
  horn: svg('<path d="M3 10v4h3l9 5V5L6 10z" fill="currentColor"/><path d="M18 9v6M21 7v10"/>'),
  clap: svg('<path d="M7 11l4-6a1.6 1.6 0 0 1 2.7 1.7L11 11l5-6.5a1.6 1.6 0 0 1 2.6 1.9L14 13l4.5-4a1.6 1.6 0 0 1 2.1 2.4L14 18a6 6 0 0 1-9-1l-1.5-2.5A1.6 1.6 0 0 1 6 13z" fill="currentColor"/>'),
  drum: svg('<ellipse cx="12" cy="9" rx="9" ry="4" fill="currentColor"/><path d="M3 9v6c0 2.2 4 4 9 4s9-1.8 9-4V9"/>'),
  spark: svg('<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" fill="currentColor"/><path d="M19 2v4M17 4h4"/>'),
};

/* ---------- 保存（IndexedDB） ---------- */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('musclebar', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  req(mode, fn) {
    return new Promise((res, rej) => {
      const tx = this.db.transaction('files', mode);
      const r = fn(tx.objectStore('files'));
      tx.oncomplete = () => res(r && r.result);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error);
    });
  },
  all() { return this.req('readonly', s => s.getAll()); },
  put(o) { return this.req('readwrite', s => s.put(o)); },
  putMany(list) { return this.req('readwrite', s => { list.forEach(o => s.put(o)); }); },
  del(id) { return this.req('readwrite', s => s.delete(id)); },
};

const urls = new WeakMap();
function blobURL(b) {
  if (!b) return '';
  let u = urls.get(b);
  if (!u) { u = URL.createObjectURL(b); urls.set(b, u); }
  return u;
}

const ls = (k, d) => { try { const v = localStorage.getItem('mb.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('mb.' + k, JSON.stringify(v)); } catch { } };

/* ---------- 状態 ---------- */
const S = {
  screen: 'main', step: 'eigyo',
  loop: ls('loop', true), shuffle: ls('shuffle', true), volume: 1, mic: false,
  phase: 0, cast: null, dance: null, shiboriPhase: 0, free: false,
  casts: ls('casts', 'キャストA\nキャストB\nキャストC'),
  queue: [], qBase: [], qi: -1, qLoop: true, qShuffle: false, cur: null, playing: false,
  mon: { mode: 'now', vid: null, list: [], idx: 0 }, monOpen: false, overlay: false,
  shankoVid: ls('shankoVid', null),
  lib: { eigyo: [], att: [], shibori: [], intro: [], dance: [], mv: [], sv: [], se: [] },
  busy: '', storage: '',
};
const find = id => { for (const k in S.lib) { const r = S.lib[k].find(x => x.id === id); if (r) return r; } return null; };
const castNames = () => ['未選択（キャスト追加）', ...S.casts.split('\n').map(s => s.trim()).filter(Boolean)];
// 縦長でせまいときだけ縦積み。iPhone横向き（横長・高さが低い）は横並びのまま詰める
const isNarrow = () => innerWidth < 700 && innerWidth <= innerHeight * 1.1;
const stepColor = () => STEPS.find(s => s.id === S.step).color;

async function loadLib() {
  const all = await DB.all();
  for (const k in S.lib) S.lib[k] = [];
  for (const r of all) if (S.lib[r.cat]) S.lib[r.cat].push(r);
  for (const k in S.lib) S.lib[k].sort((a, b) => a.order - b.order);
}

/* ---------- 音 ---------- */
const audio = new Audio();
audio.preload = 'auto';
audio.setAttribute('playsinline', '');
let ctx = null, musicGain = null, sfxGain = null;

function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const src = ctx.createMediaElementSource(audio);
    musicGain = ctx.createGain();
    musicGain.gain.value = S.volume;
    src.connect(musicGain).connect(ctx.destination);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.9;
    sfxGain.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => { });
}

function setVolume(v) {
  S.volume = clamp(v, 0, 1);
  if (musicGain) musicGain.gain.setTargetAtTime(S.volume, ctx.currentTime, 0.02);
  updateVolumeUI();
}

function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function playList(ids, startId, loop = S.loop, shuffle = S.shuffle) {
  if (!ids.length) return;
  if (!ids.includes(startId)) startId = ids[0];
  S.qBase = [...ids];
  S.qLoop = loop; S.qShuffle = shuffle;
  S.queue = shuffle ? [startId, ...shuffleArr(ids.filter(i => i !== startId))] : [...ids];
  S.qi = S.queue.indexOf(startId);
  startCurrent();
}
const playOne = rec => { if (rec) playList([rec.id], rec.id, S.loop, false); };

function startCurrent() {
  const rec = find(S.queue[S.qi]);
  if (!rec) { S.cur = null; audio.pause(); render(); return; }
  initAudio();
  S.cur = rec;
  audio.src = blobURL(rec.blob);
  audio.currentTime = 0;
  audio.play().catch(() => { });
  setMediaSession();
  render();
  updateMonitor();
}

audio.addEventListener('ended', () => {
  if (S.qi + 1 < S.queue.length) { S.qi++; startCurrent(); return; }
  if (S.qLoop && S.queue.length) {
    if (S.qShuffle && S.queue.length > 2) {
      const last = S.queue[S.qi];
      const q = shuffleArr([...S.queue]);
      if (q[0] === last) q.push(q.shift());
      S.queue = q;
    }
    S.qi = 0; startCurrent();
  } else { S.playing = false; render(); }
});
audio.addEventListener('play', () => { S.playing = true; render(); });
audio.addEventListener('pause', () => { S.playing = false; render(); });
audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('loadedmetadata', updateProgress);

const T = {
  resume() { if (!S.cur) return; initAudio(); audio.play().catch(() => { }); },
  pause() { audio.pause(); },
  toggle() { if (S.playing) T.pause(); else T.resume(); },
};

function setModes() {
  S.qLoop = S.loop;
  if (S.qBase.length > 1 && S.cur) {
    S.qShuffle = S.shuffle;
    const cur = S.cur.id;
    S.queue = S.shuffle ? [cur, ...shuffleArr(S.qBase.filter(i => i !== cur))] : [...S.qBase];
    S.qi = S.queue.indexOf(cur);
  }
}

function setMediaSession() {
  if (!('mediaSession' in navigator) || !S.cur) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: S.cur.title, artist: S.cur.artist || 'MUSCLE BAR',
      artwork: S.cur.art ? [{ src: blobURL(S.cur.art), sizes: '512x512' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', T.resume);
    navigator.mediaSession.setActionHandler('pause', T.pause);
  } catch { }
}

/* ---------- 効果音（ファイルがなければ合成音） ---------- */
let noiseBuf = null;
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s;
}
function env(g, t, a, peak, hold, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
}
const SYNTH = {
  airhorn() {
    const t0 = ctx.currentTime + 0.02;
    [[0, .16], [.22, .16], [.44, .16], [.66, 1.0]].forEach(([o, len]) => {
      const t = t0 + o;
      const g = ctx.createGain(); env(g, t, .015, .32, len, .06);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
      lp.connect(g).connect(sfxGain);
      [440, 443.5, 660, 880].forEach((f, k) => {
        const osc = ctx.createOscillator(); osc.type = k === 2 ? 'square' : 'sawtooth';
        osc.frequency.setValueAtTime(f * .88, t); osc.frequency.exponentialRampToValueAtTime(f, t + .05);
        const og = ctx.createGain(); og.gain.value = k === 3 ? .25 : .5;
        osc.connect(og).connect(lp); osc.start(t); osc.stop(t + len + .1);
      });
    });
  },
  cymbal(t = ctx.currentTime + 0.02, level = 1) {
    const n = noise();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000;
    const g = ctx.createGain(); g.gain.setValueAtTime(.55 * level, t); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6);
    n.connect(hp).connect(g).connect(sfxGain); n.start(t); n.stop(t + 2.7);
    const mg = ctx.createGain(); mg.gain.setValueAtTime(.05 * level, t); mg.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
    const mhp = ctx.createBiquadFilter(); mhp.type = 'highpass'; mhp.frequency.value = 7000;
    mhp.connect(mg).connect(sfxGain);
    [3150, 4170, 5480, 6930, 8120].forEach(f => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(mhp); o.start(t); o.stop(t + 1.7); });
  },
  drumroll() {
    const t0 = ctx.currentTime + 0.02, dur = 2.2, rate = 26;
    for (let i = 0; i < dur * rate; i++) {
      const t = t0 + i / rate + (Math.random() - .5) * .006;
      const lv = .12 + .5 * (i / (dur * rate));
      const n = noise();
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = .8;
      const g = ctx.createGain(); g.gain.setValueAtTime(lv, t); g.gain.exponentialRampToValueAtTime(.0001, t + .07);
      n.connect(bp).connect(g).connect(sfxGain); n.start(t, Math.random() * 2); n.stop(t + .08);
    }
    const te = t0 + dur + .05;
    const k = ctx.createOscillator(); k.type = 'sine';
    k.frequency.setValueAtTime(150, te); k.frequency.exponentialRampToValueAtTime(50, te + .3);
    const kg = ctx.createGain(); kg.gain.setValueAtTime(.9, te); kg.gain.exponentialRampToValueAtTime(.0001, te + .5);
    k.connect(kg).connect(sfxGain); k.start(te); k.stop(te + .55);
    SYNTH.cymbal(te, 1.2);
  },
  cheer() {
    const t0 = ctx.currentTime + 0.02, dur = 3.2;
    const n = noise();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = .6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.35, t0 + .35);
    g.gain.setValueAtTime(.35, t0 + dur - 1); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    n.connect(bp).connect(g).connect(sfxGain); n.start(t0); n.stop(t0 + dur);
    for (let v = 0; v < 7; v++) {
      const o = ctx.createOscillator(); o.type = 'triangle';
      const f = 260 + Math.random() * 260, st = t0 + Math.random() * .6;
      o.frequency.setValueAtTime(f, st); o.frequency.exponentialRampToValueAtTime(f * 1.6, st + .5);
      o.frequency.exponentialRampToValueAtTime(f * 1.3, st + 1.6);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5 + Math.random() * 3;
      const lg = ctx.createGain(); lg.gain.value = f * .03; lfo.connect(lg).connect(o.frequency);
      const og = ctx.createGain(); env(og, st, .2, .035, 1.2, .8);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      o.connect(lp).connect(og).connect(sfxGain);
      o.start(st); lfo.start(st); o.stop(st + 2.3); lfo.stop(st + 2.3);
    }
    for (let i = 0; i < 70; i++) {
      const t = t0 + Math.random() * (dur - .6);
      const c = noise();
      const cb = ctx.createBiquadFilter(); cb.type = 'bandpass'; cb.frequency.value = 1200 + Math.random() * 1400; cb.Q.value = 1.2;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(.18 + Math.random() * .2, t); cg.gain.exponentialRampToValueAtTime(.0001, t + .05);
      c.connect(cb).connect(cg).connect(sfxGain); c.start(t, Math.random() * 2); c.stop(t + .06);
    }
  },
};
const seBuffers = new Map();
async function playSE(id) {
  initAudio();
  const ov = S.lib.se.find(r => r.id === 'se_' + id);
  if (!ov) { SYNTH[id](); return; }
  let buf = seBuffers.get(ov.blob);
  if (!buf) {
    try { buf = await ctx.decodeAudioData(await ov.blob.arrayBuffer()); seBuffers.set(ov.blob, buf); }
    catch { SYNTH[id](); return; }
  }
  const s = ctx.createBufferSource(); s.buffer = buf; s.connect(sfxGain); s.start();
}

/* ---------- MP3 の曲名・ジャケット（ID3タグ） ---------- */
function decodeBytes(bytes, enc) {
  try {
    if (enc === 1) {
      if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes.subarray(2));
      if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes.subarray(2));
      return new TextDecoder('utf-16le').decode(bytes);
    }
    if (enc === 2) return new TextDecoder('utf-16be').decode(bytes);
    if (enc === 3) return new TextDecoder('utf-8').decode(bytes);
    if (bytes.some(b => b >= 0x80)) {
      try { return new TextDecoder('shift_jis', { fatal: true }).decode(bytes); } catch { }
    }
    return new TextDecoder('latin1').decode(bytes);
  } catch { return ''; }
}
function termIndex(b, start, enc) {
  if (enc === 1 || enc === 2) {
    for (let i = start; i + 1 < b.length; i += 2) if (b[i] === 0 && b[i + 1] === 0) return i;
    return b.length;
  }
  const i = b.indexOf(0, start); return i < 0 ? b.length : i;
}
function textFrame(b) {
  if (!b.length) return '';
  const enc = b[0];
  const end = termIndex(b, 1, enc);
  return decodeBytes(b.subarray(1, end), enc).replace(/\0/g, '').trim();
}
function picFrame(b, v22) {
  const enc = b[0];
  let p, mime;
  if (v22) { const fmt = String.fromCharCode(b[1], b[2], b[3]).toLowerCase(); mime = fmt === 'png' ? 'image/png' : 'image/jpeg'; p = 4; }
  else { const e = b.indexOf(0, 1); mime = new TextDecoder('latin1').decode(b.subarray(1, e)) || 'image/jpeg'; p = e + 1; }
  p += 1; // 画像の種類
  p = termIndex(b, p, enc) + ((enc === 1 || enc === 2) ? 2 : 1);
  if (!mime.includes('/')) mime = 'image/' + mime.toLowerCase();
  return p < b.length ? new Blob([b.slice(p)], { type: mime }) : null;
}
async function readTags(file) {
  const out = { title: '', artist: '', art: null };
  try {
    const h = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (h[0] !== 0x49 || h[1] !== 0x44 || h[2] !== 0x33) return out;
    const ver = h[3], flags = h[5];
    const ss = (a, i) => ((a[i] & 0x7f) << 21) | ((a[i + 1] & 0x7f) << 14) | ((a[i + 2] & 0x7f) << 7) | (a[i + 3] & 0x7f);
    const be = (a, i) => ((a[i] << 24) >>> 0) + (a[i + 1] << 16) + (a[i + 2] << 8) + a[i + 3];
    const size = ss(h, 6);
    let b = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer());
    if ((flags & 0x80) && ver < 4) { // 非同期化を戻す
      const o = []; for (let i = 0; i < b.length; i++) { o.push(b[i]); if (b[i] === 0xFF && b[i + 1] === 0) i++; }
      b = new Uint8Array(o);
    }
    let p = 0;
    if (ver >= 3 && (flags & 0x40)) p = ver === 4 ? ss(b, 0) : be(b, 0) + 4;
    const v22 = ver === 2, hl = v22 ? 6 : 10, il = v22 ? 3 : 4;
    while (p + hl <= b.length) {
      const id = String.fromCharCode(...b.subarray(p, p + il));
      if (!/^[A-Z0-9]+$/.test(id)) break;
      const fs = v22 ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5] : ver === 4 ? ss(b, p + 4) : be(b, p + 4);
      if (fs <= 0 || p + hl + fs > b.length) break;
      const body = b.subarray(p + hl, p + hl + fs);
      if (id === 'TIT2' || id === 'TT2') out.title = textFrame(body);
      else if (id === 'TPE1' || id === 'TP1') out.artist = textFrame(body);
      else if ((id === 'APIC' || id === 'PIC') && !out.art) out.art = picFrame(body, v22);
      p += hl + fs;
    }
  } catch { }
  return out;
}

function makeThumb(file) {
  return new Promise(res => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    const u = URL.createObjectURL(file);
    let done = false;
    const finish = b => { if (done) return; done = true; v.pause(); URL.revokeObjectURL(u); v.removeAttribute('src'); v.load(); res(b); };
    setTimeout(() => finish(null), 8000);
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 3) / 3); };
    v.onseeked = () => {
      try {
        const c = document.createElement('canvas'); c.width = 320;
        c.height = Math.round(320 * (v.videoHeight || 9) / (v.videoWidth || 16));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        c.toBlob(b => finish(b), 'image/jpeg', .75);
      } catch { finish(null); }
    };
    v.onerror = () => finish(null);
    v.src = u;
    v.play().then(() => v.pause()).catch(() => { });
  });
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const baseName = n => n.replace(/\.[^.]+$/, '');

async function addFiles(cat, files) {
  files = [...files];
  if (!files.length) return;
  navigator.storage?.persist?.().catch(() => { });
  const isVideo = cat === 'mv' || cat === 'sv';
  let order = Math.max(0, ...S.lib[cat].map(r => r.order + 1));
  try {
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      S.busy = `追加中 ${i + 1}/${files.length}`; renderBusy();
      const rec = { id: uid(), cat, name: f.name, title: baseName(f.name), artist: '', order: order++, blob: f, art: null, thumb: null };
      if (isVideo) rec.thumb = await makeThumb(f);
      else { const t = await readTags(f); if (t.title) rec.title = t.title; rec.artist = t.artist; rec.art = t.art; }
      await DB.put(rec);
      S.lib[cat].push(rec);
    }
  } catch (e) {
    alert('保存できませんでした（iPad の空き容量を確認してください）');
  }
  S.busy = ''; renderBusy();
  updateStorage();
  render();
}

async function setSE(id, file) {
  if (!file) return;
  const rec = { id: 'se_' + id, cat: 'se', name: file.name, title: baseName(file.name), order: 0, blob: file };
  await DB.put(rec);
  S.lib.se = S.lib.se.filter(r => r.id !== rec.id).concat(rec);
  render();
}

async function removeRec(id) {
  const r = find(id); if (!r) return;
  await DB.del(id);
  S.lib[r.cat] = S.lib[r.cat].filter(x => x.id !== id);
  if (S.cur && S.cur.id === id) { audio.pause(); audio.removeAttribute('src'); S.cur = null; S.queue = []; S.qBase = []; }
  S.qBase = S.qBase.filter(x => x !== id);
  const qi = S.queue.indexOf(id);
  if (qi >= 0) { S.queue.splice(qi, 1); if (qi < S.qi) S.qi--; }
  if (S.shankoVid === id) { S.shankoVid = null; save('shankoVid', null); }
  if (S.mon.vid === id || S.mon.list.includes(id)) S.mon = { mode: 'now', vid: null, list: [], idx: 0 };
  updateStorage();
  render(); updateMonitor();
}

async function moveRec(id, dir) {
  const r = find(id); if (!r) return;
  const list = S.lib[r.cat];
  const i = list.indexOf(r), j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((x, k) => x.order = k);
  await DB.putMany(list);
  render();
}

async function updateStorage() {
  try {
    const e = await navigator.storage.estimate();
    const gb = n => (n / 1024 / 1024 / 1024).toFixed(n > 1e10 ? 0 : 1) + 'GB';
    const mb = n => n < 1024 * 1024 * 1024 ? Math.round(n / 1024 / 1024) + 'MB' : gb(n);
    S.storage = `使用中 ${mb(e.usage || 0)} ／ 上限 ${gb(e.quota || 0)}`;
  } catch { S.storage = ''; }
  if (S.screen === 'settings') render();
}

/* ---------- 流れ ---------- */
function resetFlow() {
  if (S.step === 'shibori') S.shiboriPhase = 0;
  else { S.phase = 0; S.mic = false; S.cast = null; S.dance = null; setVolume(1); }
  render();
}
const preparing = () => S.free || S.phase <= 1;
function pickCast(i) { S.cast = i; if (S.phase === 0 && S.dance != null) S.phase = 1; render(); }
function pickDance(i) { S.dance = i; if (S.phase === 0 && S.cast != null) S.phase = 1; render(); }
function introTrack(i) { const l = S.lib.intro; i = i ?? 0; return l[i] || l[0] || null; }
function startIntro() {
  setVolume(1);
  playOne(introTrack(S.cast));
  S.phase = Math.max(S.phase, 2);
  render();
}
function toggleMic() {
  S.mic = !S.mic;
  setVolume(S.mic ? .2 : 1);
  if (S.phase >= 2 && S.phase <= 5) S.phase++;
  render();
}
function preOpen() { setVolume(0); S.phase = 7; render(); }
function champagne() {
  const l = S.lib.dance;
  setVolume(1);
  playOne(l[S.dance ?? 0] || l[0]);
  S.mic = false; S.phase = 8;
  render();
}
function shiboriStart() { playOne(S.lib.shibori[0]); S.shiboriPhase = 1; render(); }
function shiboriSwitch() { const l = S.lib.shibori; playOne(l[1] || l[0]); S.shiboriPhase = 2; render(); }

/* ---------- 画面 ---------- */
const jacket = (rec, size) =>
  `<div class="jk" style="width:${size}px;height:${size}px">${rec && rec.art ? `<img src="${blobURL(rec.art)}" alt="">` : I.music}</div>`;

function renderHeader() {
  const set = S.screen === 'settings';
  return `<header class="hdr">
    ${isNarrow() ? '<div class="logo">MUSCLE BAR</div><div class="sp"></div>' : renderSteps()}
    <button class="hbtn" style="--c:${C.purple}" data-act="openMonitor">${I.tv}<span class="tl">モニター</span></button>
    <button class="hbtn ${set ? 'on' : ''}" data-act="toggleSettings">${set ? I.x + '<span class="tl">閉じる</span>' : I.gear + '<span class="tl">設定</span>'}</button>
  </header>`;
}

function renderSteps() {
  return `<div class="steps">${STEPS.map(s =>
    `<button class="step ${S.step === s.id ? 'on' : ''}" style="--c:${s.color}" data-act="step" data-id="${s.id}">${s.name}</button>`).join('')}</div>`;
}

function emptyList(catId) {
  const c = MUSIC_CATS.find(x => x.id === catId);
  return `<div class="empty"><div class="warn">${I.warn}</div><div>「${c.name}」の曲がありません</div>
    <button class="pill" style="--c:${c.color}" data-act="openSettings">${I.plus}曲を追加</button></div>`;
}

function renderSongs(cat, color) {
  const list = S.lib[cat];
  if (!list.length) return emptyList(cat);
  const c = MUSIC_CATS.find(x => x.id === cat);
  const rows = list.map((r, i) => {
    const on = S.cur && S.cur.id === r.id;
    return `<button class="tr ${on ? 'on' : ''}" data-act="playCat" data-cat="${cat}" data-id="${r.id}">
      <span class="no">${on ? I.speaker : i + 1}</span>${jacket(r, 34)}<span class="t">${esc(r.title)}</span><span class="ar">${esc(r.artist || 'MUSCLE BAR')}</span></button>`;
  }).join('');
  return `<div class="pl" data-scroll="songs-${cat}">
    <div class="pl-head"><div class="pl-art">${I.music}</div>
      <div class="pl-hx"><div class="pl-h1">${c.name}</div><div class="pl-h2">MUSCLE BAR</div><div class="pl-h3">${list.length}曲</div>${modesHTML()}</div></div>
    <div class="pl-list">${rows}</div></div>`;
}

function flowTop(labels, cur, color) {
  const chips = labels.map((l, i) => {
    const cls = i < cur ? 'done' : i === cur ? 'now' : '';
    return `<div class="chip ${cls}">${l}</div>${i < labels.length - 1 ? '<span class="chev">›</span>' : ''}`;
  }).join('');
  return `<div class="flowtop" style="--c:${color}">
    <div class="chips" data-scroll="chips">${chips}</div>
    <button class="tool" data-act="resetFlow">${I.ccw}<span class="tl">最初から</span></button>
    <button class="tool free ${S.free ? 'on' : ''}" data-act="toggleFree">${S.free ? I.unlock : I.lock}<span class="tl">全部押せる</span></button>
  </div>`;
}
const guide = (text, color) => `<div class="guide" style="--c:${color}"><span class="tag">今やること</span><span class="gt">${text}</span></div>`;
const fbtn = (title, act, isNext, enabled, extra = '') =>
  `<button class="fbtn ${isNext ? 'next' : ''} ${extra}" data-act="${act}" ${enabled ? '' : 'disabled'}>${title}</button>`;
const micBtn = (isNext, enabled) =>
  `<button class="fbtn mic ${S.mic ? 'live' : isNext ? 'next' : ''}" data-act="toggleMic" ${enabled ? '' : 'disabled'}>${S.mic ? I.micOn : I.mic}<span class="ml">${S.mic ? 'マイクコメント中' : 'マイクコメント'}</span></button>`;

const SHIBORI_GUIDE = ['「1曲目スタート」を押す', '絞るキャストの準備ができたら「曲の切り替え」を押す', '2曲目再生中！'];
function renderShibori() {
  if (!S.lib.shibori.length) return emptyList('shibori');
  const p = S.shiboriPhase, c = C.orange;
  return `${flowTop(['1曲目スタート（導入曲）', '絞るキャスト準備', '2曲目に切り替え'], p, c)}
    ${guide(SHIBORI_GUIDE[Math.min(p, 2)], c)}
    <div class="shibori-btns" style="--c:${c}">
      ${fbtn('1曲目スタート', 'shiboriStart', p === 0, S.free || p === 0)}
      ${fbtn('曲の切り替え', 'shiboriSwitch', p === 1, S.free || p === 1)}
    </div>`;
}

const SHANKO_GUIDE = [
  'キャスト（導入曲）とシャンコダンスを選ぶ', '「導入曲」を押す',
  'お客様マイクが始まったら「マイクコメント」を押す', 'お客様マイクが終わったら「マイクコメント」をもう一度押す',
  '担当マイクが始まったら「マイクコメント」を押す', '担当マイクが終わったら「マイクコメント」をもう一度押す',
  '「素敵なシャンパン開栓まで」と言ったら「開栓前」を押す', 'シャンパンを開けたら「開栓後 曲切り替え」を押す', 'ダンス中！',
];
const FLOW_INDEX = [0, 1, 2, 2, 3, 3, 4, 5, 6];
function shankoButtons() {
  const ph = S.phase, nextMic = ph >= 2 && ph <= 5;
  return {
    intro: fbtn('導入曲', 'startIntro', ph === 1, S.free || ph === 1, 'intro'),
    mic: micBtn(nextMic, S.free || nextMic),
    pre: fbtn('開栓前<br>音量0', 'preOpen', ph === 6, S.free || ph === 6),
    post: fbtn('開栓後<br>曲切り替え', 'champagne', ph === 7, S.free || ph === 7),
  };
}
function renderShanko() {
  const g = C.gold, ph = S.phase, b = shankoButtons();
  const names = castNames();
  const castSel = S.cast != null && names[S.cast];
  const dl = S.lib.dance;
  const danceSel = S.dance != null && dl[S.dance] && dl[S.dance].title;
  const en = preparing(), need = ph === 0;
  const castRows = names.map((n, i) => `<button class="prow ${S.cast === i ? 'on' : ''}" data-act="pickCast" data-i="${i}">
      ${jacket(introTrack(i), 32)}<span class="n">${esc(n)}</span>${S.cast === i ? `<span class="ck">${I.check}</span>` : ''}</button>`).join('');
  const danceRows = dl.map((r, i) => `<button class="prow ${S.dance === i ? 'on' : ''}" data-act="pickDance" data-i="${i}">
      ${jacket(r, 32)}<span class="n">${esc(r.title)}</span>${S.dance === i ? `<span class="ck">${I.check}</span>` : ''}</button>`).join('');
  return `${flowTop(['準備', '導入', 'お客様マイク', '担当マイク', '開栓前', '開栓後', 'ダンス'], FLOW_INDEX[Math.min(ph, 8)], g)}
    ${guide(SHANKO_GUIDE[Math.min(ph, 8)], g)}
    <div class="shanko-btns" style="--c:${g}">${b.intro}<div class="grp">${b.mic}${b.pre}${b.post}</div></div>
    <div class="picks">
      <div class="pick"><div class="pick-h">キャスト（導入曲）：${castSel ? `<b>${esc(castSel)}</b>` : '未選択'}</div>
        <div class="pick-l ${need ? 'need' : ''} ${en ? '' : 'off'}" data-scroll="casts">${castRows}</div></div>
      <div class="pick"><div class="pick-h">シャンコダンス：${danceSel ? `<b>${esc(danceSel)}</b>` : '未選択'}</div>
        <div class="pick-l ${need ? 'need' : ''} ${en ? '' : 'off'}" data-scroll="dances">${danceRows}</div></div>
    </div>`;
}

function renderMain() {
  const color = stepColor();
  let inner;
  switch (S.step) {
    case 'eigyo': inner = renderSongs('eigyo', C.green); break;
    case 'att': inner = renderSongs('att', C.blue); break;
    case 'shibori': inner = renderShibori(); break;
    default: inner = renderShanko();
  }
  const ttl = !isNarrow() && (S.step === 'shanko' || S.step === 'shibori') ? `<h1 class="ttl">${STEPS.find(s => s.id === S.step).name}</h1>` : '';
  return `${ttl}<div class="panel p-${S.step}" style="--c:${color}">${inner}</div>`;
}

const fader = kind => `<div class="fader ${kind}" data-fader="${kind}"><div class="fill"></div><div class="knob"></div>
  <div class="lab"><span class="vic"></span><span class="vpct"></span></div></div>`;
const transport = () => `
  ${S.playing
    ? `<button class="tbtn pp stop" data-act="togglePlay">${I.stop}停止</button>`
    : `<button class="tbtn pp play" data-act="togglePlay" ${S.cur ? '' : 'disabled'}>${I.play}再生</button>`}`;
const seButtons = () => SES.map(s => `<button class="se" style="--c:${s.color}" data-act="se" data-id="${s.id}">${s.name}</button>`).join('');

const modesHTML = () => `<div class="modes">
      <button class="mode ${S.loop ? 'on' : ''}" data-act="toggleLoop">${I.repeat}ループ</button>
      <button class="mode ${S.shuffle ? 'on' : ''}" data-act="toggleShuffle">${I.shuffle}シャッフル</button>
    </div>`;

// 左のサイドバー（純正ミュージック風）：カテゴリ4つ・モニター・設定
const STEP_ICON = { eigyo: 'music', att: 'spark', shibori: 'drum', shanko: 'all' };
function renderSidebar() {
  const set = S.screen === 'settings';
  const row = (on, ic, name, act, id) => `<button class="sb-row ${on ? 'on' : ''}" data-act="${act}"${id ? ` data-id="${id}"` : ''}>${ic}<span>${name}</span></button>`;
  return `<aside class="sb">
    <div class="sb-sec">カテゴリ</div>
    ${STEPS.map(s => row(!set && S.step === s.id, I[STEP_ICON[s.id]], s.name, 'step', s.id)).join('')}
    <div class="sb-sec">映像</div>
    ${row(false, I.tv, 'モニター', 'openMonitor')}
    <div class="sp"></div>
    ${row(set, I.gear, '設定', 'toggleSettings')}
  </aside>`;
}

// 下に浮かぶ再生バー（Apple Music風の1本のバー）：左に再生/停止、中央に曲と再生バー、右に効果音と音量（再生バーと同じ長さ）
function renderMini() {
  const c = S.cur;
  const pp = S.playing
    ? `<button class="mpp stop" data-act="togglePlay">${I.stop}</button>`
    : `<button class="mpp play" data-act="togglePlay" ${c ? '' : 'disabled'}>${I.play}</button>`;
  return `<div class="mini">
    ${pp}${jacket(c, 52)}
    <div class="mt"><span class="npt">${c ? esc(c.title) : '停止中'}</span><span class="npa">${c && c.artist ? esc(c.artist) : 'MUSCLE BAR'}</span></div>
    <div class="ses">${seButtons()}</div>
    <div class="mrow prog"><span id="pos">0:00</span><input type="range" id="seek" min="0" max="1" step="0.1" value="0" ${c ? '' : 'disabled'}><span id="dur">0:00</span></div>
    <div class="mrow mvol"><span class="mvi"></span>${fader('h')}<span class="mvp"></span></div>
  </div>`;
}

// 幅がせまいとき（iPhone・縦長のウィンドウ）：下に再生・音量・効果音をまとめる
function renderDock() {
  const c = S.cur;
  return `<div class="dock">
    <div class="np">${jacket(c, 40)}<div class="tx"><div class="npt">${c ? esc(c.title) : '停止中'}</div></div>
      <button class="icon-t ${S.loop ? 'on' : ''}" data-act="toggleLoop">${I.repeat}</button>
      <button class="icon-t ${S.shuffle ? 'on' : ''}" data-act="toggleShuffle">${I.shuffle}</button></div>
    <div class="prog"><input type="range" id="seek" min="0" max="1" step="0.1" value="0" ${c ? '' : 'disabled'}>
      <div class="times"><span id="pos">0:00</span><span id="dur">0:00</span></div></div>
    <div class="dock-row"><div class="transport">${transport()}</div>${fader('h')}</div>
    <div class="ses">${seButtons()}</div>
  </div>`;
}

function renderSettings() {
  const catBlock = (c, isVideo) => {
    const list = S.lib[c.id];
    const rows = list.map((r, i) => `<div class="row">
      ${isVideo ? (r.thumb ? `<img class="thumb" src="${blobURL(r.thumb)}" alt="">` : `<div class="thumb"></div>`) : jacket(r, 36)}
      <span class="n">${esc(r.title)}</span>
      <button class="ibtn" data-act="move" data-id="${r.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>${I.up}</button>
      <button class="ibtn" data-act="move" data-id="${r.id}" data-dir="1" ${i === list.length - 1 ? 'disabled' : ''}>${I.down}</button>
      <button class="ibtn del" data-act="remove" data-id="${r.id}">${I.trash}</button></div>`).join('');
    return `<div class="cat" style="--c:${c.color}"><div class="cat-h"><span class="nm">${c.name}</span><span class="ct">${list.length}</span><span class="sp"></span>
      <button class="add" data-act="add" data-cat="${c.id}">${I.plus}追加</button></div>${rows ? `<div class="rows">${rows}</div>` : ''}</div>`;
  };
  const seRows = SES.map(s => {
    const ov = S.lib.se.find(r => r.id === 'se_' + s.id);
    return `<div class="serow" style="--c:${s.color}"><span class="nm">${s.name}${ov ? `<span class="ct">${esc(ov.title)}</span>` : ''}</span>
      <button class="sbtn" data-act="se" data-id="${s.id}">${I.play}</button>
      <button class="sbtn" data-act="seFile" data-id="${s.id}">差し替え</button>
      ${ov ? `<button class="sbtn" data-act="seReset" data-id="${s.id}">元に戻す</button>` : ''}</div>`;
  }).join('');
  return `<div class="panel settings" data-scroll="settings">
    <div class="sec"><h2>曲</h2>${MUSIC_CATS.map(c => catBlock(c, false)).join('')}</div>
    <div class="sec"><h2>映像</h2>${VIDEO_CATS.map(c => catBlock(c, true)).join('')}</div>
    <div class="sec"><h2>キャスト</h2><textarea id="castsText">${esc(S.casts)}</textarea></div>
    <div class="sec"><h2>効果音</h2>${seRows}</div>
    <div class="sec"><h2>保存</h2><div class="store">${S.storage}</div></div>
  </div>`;
}

function render() {
  const app = $('#app');
  document.body.classList.toggle('narrow', isNarrow());
  const scroll = {};
  document.querySelectorAll('[data-scroll]').forEach(el => { scroll[el.dataset.scroll] = [el.scrollTop, el.scrollLeft]; });
  const active = document.activeElement && document.activeElement.id === 'castsText';
  if (!active) {
    app.style.setProperty('--ac', S.screen === 'settings' ? '#8E8E93' : stepColor());
    const content = S.screen === 'settings' ? (isNarrow() ? '' : '<h1 class="ttl">設定</h1>') + renderSettings() : (isNarrow() ? renderSteps() : '') + renderMain();
    app.innerHTML = isNarrow()
      ? renderHeader() + `<div class="body"><div class="left">${content}</div></div>${renderDock()}`
      : renderSidebar() + `<main class="main"><div class="left">${content}</div>${renderMini()}</main>`;
  }
  if (S.monOpen && S.overlay) renderOverlay();
  document.querySelectorAll('[data-scroll]').forEach(el => { const s = scroll[el.dataset.scroll]; if (s) { el.scrollTop = s[0]; el.scrollLeft = s[1]; } });
  updateVolumeUI(); updateProgress();
}
function renderBusy() {
  let el = $('#busy');
  if (!S.busy) { el && el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'busy'; el.className = 'busy'; document.body.appendChild(el); }
  el.textContent = S.busy;
}

const fmt = t => { if (!isFinite(t) || t <= 0) return '0:00'; const s = Math.floor(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let seeking = false;
function updateProgress() {
  const seek = $('#seek'); if (!seek) return;
  const d = audio.duration, p = audio.currentTime;
  $('#pos').textContent = fmt(p); $('#dur').textContent = fmt(d);
  if (!seeking) { seek.max = isFinite(d) && d > 0 ? d : 1; seek.value = p || 0; }
}
function updateVolumeUI() {
  const v = S.volume;
  const col = S.mic ? C.red : v <= .001 ? '#333' : '#fff';
  document.querySelectorAll('[data-fader]').forEach(f => {
    f.style.setProperty('--v', v);
    f.style.setProperty('--fc', col);
    f.style.setProperty('--lc', S.mic || v < .12 ? '#fff' : '#000');
    f.querySelector('.vpct').textContent = Math.round(v * 100) + '%';
    f.querySelector('.vic').innerHTML = v <= .001 ? I.mute : I.speaker;
  });
  document.querySelectorAll('.mvol').forEach(m => {
    m.querySelector('.mvi').innerHTML = v <= .001 ? I.mute : I.speaker;
    m.querySelector('.mvp').textContent = Math.round(v * 100) + '%';
    m.classList.toggle('mic', !!S.mic);
  });
}

/* ---------- モニター ---------- */
const monEl = $('#monitor'), monVideo = $('#monVideo'), ovEl = $('#monOverlay');
let ovTimer = null;

function openMonitor(auto) {
  S.monOpen = true;
  monEl.hidden = false;
  if (!auto) showOverlay(); else hideOverlay();
  updateMonitor();
}
function closeMonitor() {
  S.monOpen = false;
  monEl.hidden = true;
  hideOverlay();
  monVideo.pause();
  render();
}
function showOverlay() { S.overlay = true; ovEl.hidden = false; renderOverlay(); bumpOverlay(); }
function hideOverlay() { S.overlay = false; ovEl.hidden = true; clearTimeout(ovTimer); }
function bumpOverlay() { clearTimeout(ovTimer); ovTimer = setTimeout(hideOverlay, 6000); }

function setVideoSrc(rec, loop) {
  const key = rec ? rec.id : '';
  monVideo.loop = loop;
  if (monVideo.dataset.key !== key) {
    monVideo.dataset.key = key;
    if (rec) { monVideo.src = blobURL(rec.blob); } else { monVideo.removeAttribute('src'); monVideo.load(); }
  }
  if (rec && S.monOpen) monVideo.play().catch(() => { });
}

function updateMonitor() {
  const m = S.mon;
  let cls = 'm-now';
  if (m.mode === 'shanko') {
    const rec = find(S.shankoVid) || S.lib.sv[0];
    if (rec) { cls = 'm-video'; setVideoSrc(rec, true); } else { cls = 'm-text'; setVideoSrc(null, false); }
  } else if (m.mode === 'video') {
    const rec = find(m.vid);
    if (rec) { cls = 'm-video'; setVideoSrc(rec, true); } else { m.mode = 'now'; }
  } else if (m.mode === 'all') {
    const rec = find(m.list[m.idx]);
    if (rec) { cls = 'm-video'; setVideoSrc(rec, m.list.length === 1); } else { m.mode = 'now'; }
  }
  if (cls === 'm-now') {
    monVideo.pause();
    const c = S.cur;
    const art = c && c.art ? blobURL(c.art) : '';
    if (art) $('#monBg').src = art; else $('#monBg').removeAttribute('src');
    $('#monJacket').innerHTML = art ? `<img src="${art}" alt="">` : I.music;
    $('#monTitle').textContent = c ? c.title : '';
    $('#monArtist').textContent = c ? c.artist || '' : '';
  }
  monEl.className = cls;
  if (!S.monOpen) monVideo.pause();
  if (S.overlay) renderOverlay();
}
monVideo.addEventListener('ended', () => {
  const m = S.mon;
  if (m.mode === 'all' && m.list.length) { m.idx = (m.idx + 1) % m.list.length; updateMonitor(); }
});

function renderOverlay() {
  if (!S.monOpen) return;
  const m = S.mon;
  const vcell = (r, act, on, color) => `<button class="vc ${on ? 'on' : ''}" style="--c:${color}" data-act="${act}" data-id="${r.id}">
    <div class="th">${r.thumb ? `<img src="${blobURL(r.thumb)}" alt="">` : I.film}</div><div class="vn">${esc(r.title)}</div></button>`;
  const shankoCur = (find(S.shankoVid) || S.lib.sv[0] || {}).id;
  const sv = S.lib.sv.map(r => vcell(r, 'pickShankoVid', m.mode === 'shanko' && r.id === shankoCur, C.gold)).join('');
  const mv = S.lib.mv.map(r => vcell(r, 'monVideo', (m.mode === 'video' && m.vid === r.id) || (m.mode === 'all' && m.list[m.idx] === r.id), C.purple)).join('');
  const addBtn = `<button class="obtn" style="--c:${C.purple}" data-act="openSettingsFromMonitor">${I.plus}映像を追加</button>`;
  let flow = '';
  if (S.step === 'shanko') {
    const b = shankoButtons();
    flow = `<div class="ov-flow" style="--c:${C.gold}">${b.intro}${b.mic}${b.pre}${b.post}</div>`;
  } else if (S.step === 'shibori' && S.lib.shibori.length) {
    const p = S.shiboriPhase;
    flow = `<div class="ov-flow" style="--c:${C.orange}">${fbtn('1曲目スタート', 'shiboriStart', p === 0, S.free || p === 0)}${fbtn('曲の切り替え', 'shiboriSwitch', p === 1, S.free || p === 1)}</div>`;
  }
  const scroll = {};
  ovEl.querySelectorAll('[data-scroll]').forEach(el => { scroll[el.dataset.scroll] = el.scrollLeft; });
  ovEl.innerHTML = `<div class="ovp">
      <div class="ov-top">
        <button class="obtn back" data-act="closeMonitor">${I.back}操作画面</button><span class="sp"></span>
        <button class="obtn ${m.mode === 'now' ? 'on' : ''}" style="--c:${C.green}" data-act="monNow">${I.music}曲名</button>
        <button class="obtn ${m.mode === 'shanko' ? 'on' : ''}" style="--c:${C.gold}" data-act="monShanko">${I.film}シャンコ</button>
        <button class="obtn ${m.mode === 'all' ? 'on' : ''}" style="--c:${C.purple}" data-act="monAll" ${S.lib.mv.length ? '' : 'disabled'}>${I.all}一括再生</button>
      </div>
      <div class="ov-row"><div class="ov-lab" style="--c:${C.gold}">シャンコ映像</div><div class="thumbs" data-scroll="sv">${sv || addBtn}</div></div>
      <div class="ov-row"><div class="ov-lab" style="--c:${C.purple}">映像一覧</div><div class="thumbs" data-scroll="mv">${mv || addBtn}</div></div>
    </div>
    <div class="ovp">
      <div class="ov-line">${transport()}${fader('h')}${seButtons()}</div>
      ${flow}
    </div>`;
  ovEl.querySelectorAll('[data-scroll]').forEach(el => { if (scroll[el.dataset.scroll] != null) el.scrollLeft = scroll[el.dataset.scroll]; });
  updateVolumeUI();
}

monEl.addEventListener('pointerdown', e => {
  if (e.target.closest('.ovp')) { bumpOverlay(); return; }
  if (S.overlay) hideOverlay(); else showOverlay();
});

/* ---------- 操作 ---------- */
const filePick = $('#filePick');
let pickTarget = null;
filePick.addEventListener('change', () => {
  const files = [...filePick.files];
  filePick.value = '';
  if (!pickTarget) return;
  if (pickTarget.startsWith('se:')) setSE(pickTarget.slice(3), files[0]);
  else addFiles(pickTarget, files);
});
function pick(target, accept, multiple) {
  pickTarget = target;
  filePick.accept = accept;
  filePick.multiple = multiple;
  filePick.click();
}

const ACT = {
  step(d) {
    S.step = d.id; S.screen = 'main';
    render();
  },
  toggleSettings() { S.screen = S.screen === 'settings' ? 'main' : 'settings'; if (S.screen === 'settings') updateStorage(); render(); },
  openSettings() { S.screen = 'settings'; updateStorage(); render(); },
  openSettingsFromMonitor() { closeMonitor(); ACT.openSettings(); },
  playCat(d) { playList(S.lib[d.cat].map(r => r.id), d.id); },
  toggleLoop() { S.loop = !S.loop; save('loop', S.loop); setModes(); render(); },
  toggleShuffle() { S.shuffle = !S.shuffle; save('shuffle', S.shuffle); setModes(); render(); },
  togglePlay: T.toggle,
  se(d) { playSE(d.id); },
  resetFlow, toggleFree() { S.free = !S.free; render(); },
  shiboriStart, shiboriSwitch, startIntro, toggleMic, preOpen, champagne,
  pickCast(d) { pickCast(+d.i); }, pickDance(d) { pickDance(+d.i); },
  add(d) {
    const v = d.cat === 'mv' || d.cat === 'sv';
    pick(d.cat, v ? 'video/*,.mp4,.mov,.m4v' : 'audio/*,.mp3,.m4a,.aac,.wav', true);
  },
  move(d) { moveRec(d.id, +d.dir); },
  remove(d) { const r = find(d.id); if (r && confirm(`「${r.title}」を削除しますか？`)) removeRec(d.id); },
  seFile(d) { pick('se:' + d.id, 'audio/*,.mp3,.m4a,.wav', false); },
  seReset(d) { removeRec('se_' + d.id); },
  openMonitor() { openMonitor(false); },
  closeMonitor,
  monNow() { S.mon = { mode: 'now', vid: null, list: [], idx: 0 }; updateMonitor(); },
  monShanko() { S.mon = { mode: 'shanko', vid: null, list: [], idx: 0 }; updateMonitor(); },
  monAll() { if (!S.lib.mv.length) return; S.mon = { mode: 'all', vid: null, list: S.lib.mv.map(r => r.id), idx: 0 }; updateMonitor(); },
  monVideo(d) { S.mon = { mode: 'video', vid: d.id, list: [], idx: 0 }; updateMonitor(); },
  pickShankoVid(d) { S.shankoVid = d.id; save('shankoVid', d.id); S.mon = { mode: 'shanko', vid: null, list: [], idx: 0 }; updateMonitor(); },
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const fn = ACT[b.dataset.act];
  if (fn) fn({ ...b.dataset });
});
document.addEventListener('input', e => {
  if (e.target.id === 'castsText') { S.casts = e.target.value; save('casts', S.casts); }
  if (e.target.id === 'seek') { seeking = true; $('#pos').textContent = fmt(+e.target.value); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'seek') { audio.currentTime = +e.target.value; seeking = false; }
});
document.addEventListener('focusout', e => { if (e.target.id === 'castsText') setTimeout(render, 0); });

// 音量バー（縦・横）
let dragFader = null;
function faderValue(f, e) {
  const r = f.getBoundingClientRect();
  return f.dataset.fader === 'v' ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
}
document.addEventListener('pointerdown', e => {
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { });
  const f = e.target.closest('[data-fader]');
  if (!f) return;
  dragFader = f;
  f.setPointerCapture?.(e.pointerId);
  setVolume(faderValue(f, e));
  e.preventDefault();
});
document.addEventListener('pointermove', e => { if (dragFader) { setVolume(faderValue(dragFader, e)); if (S.overlay) bumpOverlay(); } });
const endDrag = () => { if (dragFader) { dragFader = null; render(); } };
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

// 画面を消さない
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && document.visibilityState === 'visible') wakeLock = await navigator.wakeLock.request('screen'); } catch { }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { keepAwake(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); }
});

$('#startBtn').addEventListener('click', () => {
  initAudio();
  keepAwake();
  $('#start').hidden = true;
});

(async function boot() {
  try { await DB.open(); await loadLib(); } catch (e) { alert('このブラウザでは曲を保存できません'); }
  render();
  updateMonitor();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})();

// ウィンドウの大きさが変わったら並べ直す
let resizeTimer = null;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(render, 80); });

window.MB = { S, addFiles, render, readTags };
