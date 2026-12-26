// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Musik aus Dateien (faellt eine aus, spielt ein kleiner Sequencer), erzeugte Geraeusche, Ansager
let A, master, mus, sfx, rev, nb, cur = null, timer = 0;
export const S = { music: .5, fx: .9, speech: true, vorrat: 3 }; // vorrat: so viele Stuecke bleiben entpackt im Speicher, je etwa 50 MB
export function init() {
  if (A) { A.resume?.(); return; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; master = A.createGain(); master.gain.value = .8; master.connect(c).connect(A.destination);
  mus = A.createGain(); sfx = A.createGain(); mus.connect(master); sfx.connect(master); levels();
  nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = A.createBuffer(2, A.sampleRate * 1.8, A.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
  rev = A.createConvolver(); rev.buffer = ir; const rg = A.createGain(); rg.gain.value = .32; rev.connect(rg).connect(master); if (want) start(want);
}
// Seite im Hintergrund: Ruhe. Beim Zurueckkommen geht es an derselben Stelle weiter
export function ruhe(an) { if (!an) { A?.resume(); return; } A?.suspend(); try { speechSynthesis.cancel(); } catch { } }
export function levels() { if (!A) return; mus.gain.value = S.music * .55; sfx.gain.value = S.fx; }
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, p), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function osc(type, f0, f1, dur, vol, o = {}) { if (!A) return; const t = (o.t ?? A.currentTime) + (o.dl || 0), q = A.createOscillator(), g = A.createGain(); q.type = type; q.frequency.setValueAtTime(f0, t); if (f1) q.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, o.a || .004, vol, dur); let n = q; if (o.lp) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t + dur); f.Q.value = o.q || 1; n.connect(f); n = f; } n.connect(g); g.connect(o.out || sfx); if (o.rv) g.connect(rev); q.start(t); q.stop(t + dur + .1); }
function noise(dur, vol, type, f0, f1, o = {}) { if (!A) return; const t = (o.t ?? A.currentTime) + (o.dl || 0), s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; f.type = type; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = o.q || 1; env(g, t, o.a || .003, vol, dur); s.connect(f).connect(g).connect(o.out || sfx); if (o.rv) g.connect(rev); s.start(t, Math.random()); s.stop(t + dur + .1); }
const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
export const fx = {
  whoosh(h) { noise(h ? .24 : .15, h ? .32 : .2, 'bandpass', h ? 420 : 800, h ? 1500 : 2300, { q: 1.6, a: .04 }); },
  hit(h) { osc('sine', h ? 170 : 230, 42, h ? .32 : .18, h ? .95 : .7); noise(h ? .16 : .09, h ? .75 : .5, 'lowpass', h ? 3600 : 4800, 300); osc('square', h ? 120 : 190, 55, .09, .16); for (let i = 0; i < (h ? 5 : 2); i++) osc('sine', PENTA[Math.random() * 9 | 0] * 2, 0, .3, .05, { dl: .03 + i * .035, rv: 1 }); },
  block() { osc('triangle', 980, 520, .12, .25); noise(.06, .3, 'highpass', 2400); },
  jump() { osc('sine', 210, 420, .13, .14); }, land() { osc('sine', 110, 45, .14, .4); noise(.09, .15, 'lowpass', 700); }, step() { noise(.03, .07, 'bandpass', 1500, 700, { q: 3 }); },
  fall() { osc('sine', 95, 32, .4, .9); noise(.25, .4, 'lowpass', 900, 120); },
  sparkle(n = 8, up = 1) { for (let i = 0; i < n; i++) osc('sine', PENTA[(up ? i : n - i) % 9] * (i > 8 ? 2 : 1), 0, .28, .085, { dl: i * .045, rv: 1 }); },
  beam(d = .9) { osc('sawtooth', 170, 340, d, .22, { lp: 900, lp1: 4200, q: 6, rv: 1 }); osc('sawtooth', 172.5, 338, d, .2, { lp: 1200, lp1: 3200, q: 4 }); noise(d, .16, 'bandpass', 1800, 5200, { q: 2 }); },
  zap() { osc('sawtooth', 1900, 90, .22, .26, { lp: 5000 }); osc('square', 950, 60, .2, .12); }, boom() { osc('sine', 120, 26, .95, 1); noise(.8, .75, 'lowpass', 2600, 70, { rv: 1 }); },
  charge() { osc('sawtooth', 70, 640, .8, .2, { lp: 300, lp1: 5200, q: 8, rv: 1 }); noise(.8, .16, 'bandpass', 280, 4200, { q: 4, a: .5 }); },
  freeze() { for (let i = 0; i < 9; i++) osc('triangle', 2600 + Math.random() * 2600, 0, .24, .07, { dl: i * .028, rv: 1 }); }, error() { osc('square', 330, 0, .14, .16); osc('square', 247, 0, .24, .16, { dl: .15 }); }, coin() { osc('square', 988, 0, .07, .07); osc('square', 1319, 0, .26, .07, { dl: .07 }); }, rewind() { osc('sawtooth', 200, 1700, .45, .16, { lp: 2600, q: 5 }); osc('sine', 1500, 180, .45, .12); },
  grow() { osc('triangle', 60, 230, .7, .35); noise(.7, .22, 'bandpass', 220, 900, { q: 5 }); }, ui() { osc('triangle', 660, 880, .06, .12); }, ok() { osc('triangle', 520, 0, .08, .16); osc('triangle', 1040, 0, .2, .14, { dl: .07, rv: 1 }); },
  bell() { for (const [f, v] of [[220, .4], [553, .25], [884, .16], [1330, .1]]) osc('sine', f, 0, 1.7, v, { rv: 1 }); },
  neigh(p = 1, v = .26) { if (!A) return; const t = A.currentTime, q = A.createOscillator(), l = A.createOscillator(), lg = A.createGain(), g = A.createGain(), f = A.createBiquadFilter(), f2 = A.createBiquadFilter(); q.type = 'sawtooth'; const b = 760 * p; q.frequency.setValueAtTime(b * .8, t); q.frequency.linearRampToValueAtTime(b * 1.5, t + .13); q.frequency.linearRampToValueAtTime(b * .5, t + .95); l.frequency.setValueAtTime(17, t); l.frequency.linearRampToValueAtTime(9, t + .95); lg.gain.setValueAtTime(15, t); lg.gain.linearRampToValueAtTime(150 * p, t + .4); l.connect(lg).connect(q.frequency); f.type = 'bandpass'; f.frequency.value = 1500 * p; f.Q.value = 1.4; f2.type = 'peaking'; f2.frequency.value = 2700; f2.gain.value = 9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 1); q.connect(f).connect(f2).connect(g); g.connect(sfx); g.connect(rev); q.start(t); l.start(t); q.stop(t + 1.05); l.stop(t + 1.05); noise(.35, .09, 'bandpass', 900, 380, { dl: .75, q: 2 }); },
};
// ---- Musik: 16tel-Sequencer ----
const SONGS = {
  menu: { bpm: 96, root: 45, ch: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], arp: 1, dr: .55, w: 'triangle' },
  klippe: { bpm: 128, root: 45, ch: [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]], arp: 1, dr: 1, w: 'sawtooth' },
  strasse: { bpm: 150, root: 40, ch: [[0, 7, 12], [0, 7, 12], [3, 10, 15], [5, 12, 17]], arp: 0, dr: 1.2, w: 'sawtooth', gt: 1 },
  wald: { bpm: 112, root: 43, ch: [[0, 3, 7], [5, 8, 12], [-2, 2, 5], [3, 7, 10]], arp: 1, dr: .9, w: 'triangle', trib: 1 },
  server: { bpm: 138, root: 41, ch: [[0, 3, 7], [0, 3, 8], [1, 5, 8], [-2, 1, 5]], arp: 1, dr: 1.1, w: 'square', ac: 1 },
  vorstand: { bpm: 132, root: 38, ch: [[0, 3, 7], [1, 5, 8], [-1, 2, 5], [0, 3, 6]], arp: 1, dr: 1.2, w: 'sawtooth', gt: 1 },
};
const hz = m => 440 * 2 ** ((m - 69) / 12);
// Aufgenommene Stücke (music/<id>.mp3) mit Schleifenpunkten in Sekunden; der Sequencer springt nur ein, wenn eine Datei nicht lädt
const LOOPS = {"menu": [0.04048, 117.99898], "klippe": [0.0, 119.66093], "strasse": [18.381, 72.66567], "wald": [17.87957, 80.28363], "server": [15.08431, 62.07732], "vorstand": [20.97304, 75.82399]};
const bufs = new Map(); let want = null, play = null, lowF = null, dim = false;
function load(id) {
  if (bufs.has(id)) { const p = bufs.get(id); bufs.delete(id); bufs.set(id, p); return p; }
  const p = fetch(`music/${id}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => A.decodeAudioData(b)); p.catch(() => bufs.delete(id)); bufs.set(id, p);
  while (bufs.size > S.vorrat) bufs.delete(bufs.keys().next().value); return p;
}
function fade(T = .9) { if (!play) return; const { s, g } = play, t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + T); s.stop(t + T + .05); play = null; }
export function music(id) { want = id; if (!A) return; if (play?.id === id || cur?.id === id) return; start(id); }
async function start(id) {
  fade(); cur = null; if (!id) return; let b; try { b = await load(id); } catch { if (want === id && !play) { cur = { id, s: SONGS[id], i: 0, t: A.currentTime + .1 }; if (!timer) timer = setInterval(step, 40); } return; }
  if (want !== id || play?.id === id) return; const s = A.createBufferSource(), g = A.createGain(), t = A.currentTime + .03;
  if (!lowF) { lowF = A.createBiquadFilter(); lowF.type = 'lowpass'; lowF.frequency.value = dim ? 420 : 20000; lowF.connect(mus); }
  s.buffer = b; s.loop = true; [s.loopStart, s.loopEnd] = LOOPS[id]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.95, t + .12); s.connect(g).connect(lowF); s.start(t); play = { id, s, g };
}
export function muffle(on) { dim = on; if (lowF) lowF.frequency.setTargetAtTime(on ? 420 : 20000, A.currentTime, .09); }
export const nowPlaying = () => ({ want, file: play?.id || null, synth: cur?.id || null, state: A?.state });
export let intensity = { v: 0 };
function step() {
  if (!A || !cur || A.state !== 'running') return; if (cur.t < A.currentTime - .3 || !cur.t) cur.t = A.currentTime + .05;
  while (cur.t < A.currentTime + .16) {
    const { s, i, t } = cur, b = i % 16, bar = i / 16 | 0, c = s.ch[bar % 4], o = { t, out: mus }, sec = 60 / s.bpm / 4, full = (bar % 16) > 1, bk = bar % 16 === 15;
    if (full && !bk && (s.trib ? [0, 3, 6, 8, 11, 14].includes(b) : b % 4 === 0)) { osc('sine', 150, 42, .2, .85 * s.dr, o); noise(.02, .18, 'highpass', 3000, 0, o); }
    if (full && (b === 4 || b === 12 || (bk && b > 8))) { noise(.16, .36 * s.dr, 'bandpass', 1900, 900, { ...o, q: .7, rv: 1 }); osc('triangle', 210, 120, .09, .26, o); }
    if (b % 2 === 0 || s.bpm > 135) noise(b % 4 === 2 ? .09 : .028, .10 * s.dr, 'highpass', 8200, 0, o);
    const bn = s.root + c[0] + (s.ac ? [0, 0, 12, 0, 3, 0, 12, 10, 0, 0, 7, 0, 12, 0, 1, 3][b] : (b % 4 === 3 ? 12 : 0)); if (b % 2 === 0 || s.ac || s.gt) osc('sawtooth', hz(bn - 12 + (s.root < 41 ? 12 : 0)), 0, sec * (s.ac ? .9 : 1.5), .33, { ...o, lp: 260 + 900 * (.5 + .5 * Math.sin(i * .07)) + intensity.v * 700, lp1: 180, q: s.ac ? 9 : 4 });
    if (s.gt && [0, 3, 6, 10, 12].includes(b) && bar % 8 > 3) for (const n of [0, 7, 12]) osc('sawtooth', hz(s.root + 12 + c[0] + n) * (1 + n * .0004), 0, sec * 2.2, .085, { ...o, lp: 2400, q: 1 });
    if (s.arp) { const n = [0, 1, 2, 1, 0, 2, 1, 2][i % 8]; osc(s.w, hz(s.root + 24 + c[n] + (i % 16 > 11 ? 12 : 0)), 0, .17, .085, { ...o, lp: 2600 + intensity.v * 2500, rv: 1 }); }
    if (b === 0) for (const n of c) osc('sawtooth', hz(s.root + 12 + n), 0, sec * 15, .034, { ...o, a: .3, lp: 1100, rv: 1 });
    if (bar % 8 > 3 && (s.arp || s.gt)) { const L = [7, 0, 0, 10, 0, 0, 12, 0, 10, 0, 7, 0, 3, 0, 5, 0][b]; if (L) osc('square', hz(s.root + 24 + L + (bar % 2 ? 0 : c[0] % 12)), 0, sec * 2.4, .042, { ...o, lp: 3000, rv: 1 }); }
    cur.i++; cur.t += sec;
  }
}
// ---- Ansager ----
// Nur Stimmen, die auf dem Geraet liegen: Manche Browser schicken den Text sonst an fremde Server. Gibt es keine deutsche, bleibt der Ansager stumm
let voice = null; const TTS = 'speechSynthesis' in window ? speechSynthesis : null;
const suche = () => { const v = TTS.getVoices().filter(v => v.localService && /^de([-_]|$)/i.test(v.lang)); voice = v.find(x => /\bmale|hans|stefan|conrad|markus|yannick/i.test(x.name)) || v[0] || null; };
if (TTS) { suche(); TTS.addEventListener?.('voiceschanged', suche); }
export function say(t, rate = .92, pitch = .25) {
  if (!S.speech || !TTS) return; try { if (!voice) suche(); if (!voice) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.voice = voice; u.rate = rate; u.pitch = pitch; u.volume = Math.min(1, S.fx); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { }
}
