// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Ablauf, Eingabe, Kamera, Oberfläche
import * as THREE from 'three';
import { FIGHTERS, STAGES, byId } from './data.js';
import { Unicorn, buildBody, loadRig, getUnicorn, freeUnicorn, opt } from './unicorn.js';
import { Stage, loadBackdrop, BACKDROPS } from './stage.js';
import { FX } from './fx.js';
import { Fight, Fighter, ai, warmEffects } from './fight.js';
import { POSE } from './anim.js';
import * as au from './audio.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], Q = new URLSearchParams(location.search);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wait = ms => new Promise(r => setTimeout(r, ms)), shuf = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const touch = matchMedia('(pointer:coarse)').matches;
// Gespeichertes wird geprueft: Alle Seiten eines github.io-Kontos teilen sich diesen Speicher, und ein kaputter Wert darf das Spiel nicht lahmlegen
const save = (() => {
  let s; try { s = JSON.parse(localStorage.getItem('hornzorn')); } catch { } s ??= {}; const regler = (k, v) => typeof s[k] === 'number' && s[k] >= 0 && s[k] <= 1 ? s[k] : v, wahl = (k, L, v) => L.includes(s[k]) ? s[k] : v, ja = (k, v) => wahl(k, [true, false], v), stand = k => Number.isSafeInteger(s[k]) && s[k] > 0 ? s[k] : 0;
  return { music: regler('music', .5), fx: regler('fx', .9), speech: ja('speech', true), q: wahl('q', ['auto', '0', '1', '2'], 'auto'), lvl: wahl('lvl', [0, 1, 2], 1), tempo: wahl('tempo', [0, 1, 2], 1), perf: ja('perf', false), voll: ja('voll', false), calm: ja('calm', matchMedia('(prefers-reduced-motion: reduce)').matches), hugs: stand('hugs'), wins: stand('wins') };
})(), adresse = ['0', '1', '2'].includes(Q.get('q')) ? +Q.get('q') : null; // ?q=0 bis 2 legt die Grafikstufe fest
const store = () => { try { localStorage.setItem('hornzorn', JSON.stringify(save)); } catch { } au.S.music = save.music; au.S.fx = save.fx; au.S.speech = save.speech; au.levels(); }; store(); if (touch) au.S.vorrat = 2;

// ---------- Renderer ----------
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { window.__ok = 1; $('#lt').textContent = 'Dieser Browser zeigt gerade kein WebGL 2, und ohne das bleiben die Einhörner unsichtbar. Meist hilft es, in seinen Einstellungen die Hardwarebeschleunigung einzuschalten und ihn neu zu starten. Sonst einen anderen Browser nehmen.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor('#120b1c');
// Welche Grafikkarte zeichnet wirklich? Ohne Beschleunigung rechnet der Prozessor, dann gibt es eine leichte Fassung.
const GL = renderer.getContext(), GPU = (() => { const e = GL.getExtension('WEBGL_debug_renderer_info'), n = String(GL.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : GL.RENDERER)); const m = n.match(/^ANGLE \([^,]+, (.+?)(?: \(0x[0-9a-f]+\))?(?: Direct3D.*| OpenGL.*|, .*)?\)?$/i); return (m ? m[1] : n).replace(/, or similar$/, ''); })(), SOFT = /basic render|swiftshader|llvmpipe|softpipe|software/i.test(GPU);
opt.lite = SOFT && adresse === null || Q.has('lite'); opt.light = touch; if (opt.lite) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(33, 1, .1, 200), fx = new FX(scene, cam, renderer, opt.lite ? 1 : 3); cam.layers.enable(1);
let stage = null, G = null, screen = 'load', mode = null, q = 2, qk = 1, paused = false, ready = false, still = 0, weg = false; const cp = { x: 0, y: 1.3, d: 7.5, sw: 0 };
// Bildpunkte je CSS-Pixel. Handys haben sehr feine Displays, dort zaehlen Werte ueber 1 direkt
const punkte = (n, k = 1) => Math.max(.25, Math.min(devicePixelRatio || 1, touch && k > 1 ? k : [1, 1, 1.6][n], Math.sqrt([.62e6, touch ? 2.2e6 : 1.6e6, 5.2e6][n] / (innerWidth * innerHeight))) * Math.min(k, 1));
function setQ(n, k = 1) { if (opt.lite) n = 0; q = n; qk = k; still = 2; const w = innerWidth, h = innerHeight, pr = punkte(n, k); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.initPost(w, h, pr, n, touch && n > 0); if (stage?.refl) stage.refl.visible = n >= 1; }
// Stufen fuer die Automatik: [Qualitaet, Aufloesung]
const LV = opt.lite ? [[0, 1], [0, .84], [0, .7], [0, .58], [0, .48]] : touch ? [[1, 1.75], [1, 1.45], [1, 1.2], [1, 1], [1, .8], [0, 1], [0, .75]].filter(([n, k], i, L) => !i || n !== L[i - 1][0] || punkte(n, k) < punkte(...L[i - 1]) * .95) : [[2, 1], [2, .8], [1, 1], [1, .8], [0, 1], [0, .75]]; let lv = 0, grenze = 0, sauber = 0; const auto = () => save.q === 'auto' && adresse === null, setLv = i => { lv = Math.min(LV.length - 1, i); setQ(...LV[lv]); };
const FEST = touch ? [[0, 1], [1, 1.2], [1, 2]] : [[0, 1], [1, 1], [2, 1]], baseQ = () => auto() ? setLv(lv) : setQ(...FEST[adresse ?? +save.q]);
// Misst, wie lange die Grafikkarte fuer ein Bild braucht, und sucht die schaerfste Stufe, die noch Luft fuer Effekte laesst
const ZIEL = opt.lite ? 20 : touch ? 9 : 10.5, px1 = new Uint8Array(4), probe = (n = 4) => { const t = performance.now(); for (let i = 0; i < n; i++) fx.render(); GL.readPixels(0, 0, 1, 1, GL.RGBA, GL.UNSIGNED_BYTE, px1); return (performance.now() - t) / n; };
function miss() { probe(2); let ms = probe(); if (ms >= ZIEL && !opt.lite) { const t = performance.now(); while (performance.now() - t < 120) probe(2); ms = Math.min(probe(), probe()); } return ms; } // Handys takten erst unter Last hoch
const wird = (ms, i) => ms * (punkte(...LV[i]) / punkte(...LV[lv])) ** 2, tiefer = (ms, ziel) => { let i = lv + (ms > 40 ? 2 : 1); while (i < LV.length - 1 && LV[i][0] === LV[lv][0] && wird(ms, i) > ziel) i++; setLv(i); };
async function einmessen() { for (;;) { const ms = miss(); if (ms < ZIEL || lv >= LV.length - 1) return ms; tiefer(ms, ZIEL); await wait(0); } }
// Vor jedem Kampf auf dem Handy: andere Arena, waermeres oder abgekuehltes Geraet. Hoch geht es um eine Stufe; dorthin, wo es im Kampf schon geruckelt hat, erst wieder nach zwei sauberen Kaempfen
async function nachmessen() { if (++sauber > 2) { sauber = 0; grenze = Math.max(0, grenze - 1); } const ms = await einmessen(); if (lv <= grenze || LV[lv - 1][0] !== LV[lv][0] || wird(ms, lv - 1) > ZIEL * .9) return; setLv(lv - 1); if (miss() >= ZIEL) setLv(lv + 1); }
addEventListener('resize', () => setQ(q, qk));
// Grafikkarte weg (Treiber stolpert, Handy war lange im Hintergrund): laesst sich nicht sauber flicken, also ehrlich neu starten
$('#c').addEventListener('webglcontextlost', () => { if (screen === 'load') { $('#lt').textContent = 'Die Grafikkarte hatte einen Aussetzer. Bitte die Seite neu laden.'; return; } weg = paused = true; au.muffle(true); dlg('Kurzer Blackout', 'Die Grafikkarte hatte einen Aussetzer. Siege und Einstellungen sind gespeichert, der laufende Kampf leider nicht.', [['Neu starten', () => location.reload()]]); });
// Im Hintergrund: Kampf anhalten und Ton aus, sonst spielt das Handy in der Hosentasche weiter
document.addEventListener('visibilitychange', () => { au.ruhe(document.hidden); still = 2; if (document.hidden) pause(); });
// Arenen bleiben nach dem Bau im Speicher (nur nicht auf dem Handy), der Wechsel kostet dann nichts mehr
const SC = new Map(), getStage = id => { let s = SC.get(id); if (!s) { s = new Stage(scene, renderer, id, touch ? 1 : 2); SC.set(id, s); s.show(false); stage?.show(true); } return s; };
function setStage(id) { if (stage?.id === id) return; const o = stage, s = getStage(id); if (o) { o.show(false); if (touch) { SC.delete(o.id); o.dispose(); } } stage = s; s.show(true); if (s.refl) s.refl.visible = q >= 1; if (G) G.stage = s; }
// Einmal uebersetzte Shader behalten: three.js wirft sie sonst weg, sobald kurz kein Effekt sie braucht, und uebersetzt sie beim naechsten Schlag neu
let kept = 0; const keep = () => { const L = renderer.info.programs; if (L.length === kept) return; for (const p of L) if (!p.kept) { p.kept = 1; p.usedTimes += 1e6; } kept = L.length; };
async function compile(max = 9000) { const t = renderer.getRenderTarget(); let p; renderer.setRenderTarget(fx.rt); try { p = renderer.compileAsync(scene, cam); } catch (e) { console.warn(e); } renderer.setRenderTarget(t); keep(); await Promise.race([p, wait(max)]); keep(); }

// ---------- Vollbild ----------
// Nur auf Wunsch, siehe Einstellungen. Der Browser erlaubt es allein nach einem Tipp oder Klick, nach dem Laden also erst mit dem ersten Knopf. Die installierte App ist auf dem Handy schon Vollbild
const VOLL = document.fullscreenEnabled && !matchMedia('(display-mode: fullscreen)').matches;
async function voll() { if (!VOLL || !save.voll || document.fullscreenElement) return; await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); navigator.keyboard?.lock?.(['Escape']).catch(() => { }); } // Esc bleibt die Pause-Taste, lange gedrueckt beendet es das Vollbild
const vollWennErlaubt = () => voll().catch(() => { });
addEventListener('fullscreenchange', () => { if (document.fullscreenElement) return; navigator.keyboard?.unlock?.(); if (save.voll) pause(); }); // mitten im Kampf herausgerutscht: erst mal anhalten

// ---------- Eingabe ----------
const keys = {}, SOLO = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyJ: 'P', KeyK: 'K', KeyL: 'H', KeyU: 'S', KeyI: 'X', Space: 'B', ShiftLeft: 'B' };
const TWO = [{ KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyF: 'P', KeyG: 'K', KeyH: 'H', KeyR: 'S', KeyT: 'X', Space: 'B' }, { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Numpad1: 'P', Numpad2: 'K', Numpad3: 'H', Numpad4: 'S', Numpad5: 'X', Numpad0: 'B', Comma: 'P', Period: 'K', Slash: 'H', KeyL: 'S', Semicolon: 'X', KeyM: 'B' }];
const blank = () => ({ l: 0, r: 0, u: 0, d: 0, B: 0, P: 0, K: 0, H: 0, S: 0, X: 0 }), held = [blank(), blank()], prev = [blank(), blank()], edge = [{}, {}], tch = blank();
const menue = () => screen !== 'fight' || !$('#dlg').hidden; // steuern Pfeile und Gamepad gerade ein Menue?
addEventListener('keydown', e => { au.init(); const t = e.target, feld = t.tagName === 'SELECT' || t.type === 'range'; if (feld && e.code !== 'Escape') return; if (!menue() && /Arrow|Space|Numpad|Slash/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; if (e.code === 'Escape' || e.code === 'KeyP' && screen === 'fight') zurueck(); else if (menue()) nav(e); });
const loslassen = () => { for (const k in keys) keys[k] = 0; for (const k in tch) tch[k] = 0; for (const b of $$('#touch .on')) b.classList.remove('on'); };
addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { loslassen(); if (!Q.has('test')) pause(); }); addEventListener('pointerdown', () => { au.init(); document.documentElement.classList.remove('fokus'); });
// Esc und der B-Knopf: eine Ebene zurueck
function zurueck() { if (weg) return; if (screen === 'fight') paused ? resume() : pause(); else if (!$('#dlg').hidden) closeDlg(); else if (screen === 'sel') back(); }
function pads(i) { let L = []; try { L = navigator.getGamepads?.() || []; } catch { } const p = [...L].filter(Boolean)[i]; if (!p) return null; const b = n => p.buttons[n]?.pressed ? 1 : 0, x = p.axes[0] || 0, y = p.axes[1] || 0; return { l: b(14) || +(x < -.45), r: b(15) || +(x > .45), u: b(12) || +(y < -.6), d: b(13) || +(y > .55), P: b(2), K: b(0), H: b(3), S: b(1), X: b(5) || b(7), B: b(4) || b(6), start: b(9) }; }
const pnav = {}; let seit = 0; // seit: wann der Dialog aufging
function poll() {
  const maps = mode === 'two' ? TWO : [SOLO], P = [pads(0), pads(1)]; held.forEach((h, i) => { Object.assign(h, blank()); const m = maps[i]; if (m) for (const c in m) if (keys[c]) h[m[c]] = 1; const p = P[i]; if (p) for (const k in h) h[k] = h[k] || p[k]; if (!i) for (const k in h) h[k] = h[k] || tch[k]; for (const k in h) if (h[k] && !prev[i][k]) edge[i][k + '_'] = 1; Object.assign(prev[i], h); });
  // Menues bedienen darf jedes Gamepad: A waehlt, B geht zurueck, Start haelt an. Geht gerade ein Dialog auf, zaehlt kurz noch nichts, da haut oft noch jemand auf die Knoepfe
  const frei = menue() && performance.now() - seit > 350; for (const [k, f] of PADNAV) { const an = P[0]?.[k] || P[1]?.[k]; if (an && !pnav[k] && (k === 'start' ? screen === 'fight' : frei)) f(); pnav[k] = an; }
}
const PADNAV = [...[['l', 'ArrowLeft'], ['r', 'ArrowRight'], ['u', 'ArrowUp'], ['d', 'ArrowDown'], ['K', 'Enter']].map(([k, code]) => [k, () => nav({ code, preventDefault() { } }, true)]), ['S', zurueck], ['start', zurueck]];
function nav(e, pad) { // räumliche Fokus-Navigation
  const root = !$('#dlg').hidden ? $('#dlg') : screen === 'title' ? $('#title') : screen === 'sel' ? $('#sel') : null; if (!root) return; const M = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code], a = document.activeElement; if (!M && !pad) return; e.preventDefault(); document.documentElement.classList.add('fokus'); const L = [...root.querySelectorAll('button,input,select,a[href]')].filter(b => b.offsetParent); if (!L.includes(a)) { L[0]?.focus(); return; }
  if (!M) { // A-Knopf: Auswahlfelder und Regler weiterdrehen, alles andere anklicken
    if (a.tagName === 'SELECT') a.selectedIndex = (a.selectedIndex + 1) % a.length; else if (a.type === 'range') a.value = +a.value > .99 ? 0 : +a.value + .1; else return a.click();
    a.dispatchEvent(new Event('input')); a.dispatchEvent(new Event('change')); return;
  }
  const r = a.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best, bs = 1e9; for (const b of L) if (b !== a) { const s = b.getBoundingClientRect(), dx = s.x + s.width / 2 - cx, dy = s.y + s.height / 2 - cy, al = dx * M[0] + dy * M[1], ac = Math.abs(dx * M[1]) + Math.abs(dy * M[0]); if (al > 6 && al + ac * 2 < bs) { bs = al + ac * 2; best = b; } } if (best) { best.focus(); au.fx.ui(); }
}
if (touch) {
  document.body.classList.add('tch'); const T = $('#touch'), kreuz = {}, setze = (b, k, v) => { tch[k] = +v; b.classList.toggle('on', !!v); };
  for (const [k, t, x, y, s] of [['l', '◄', 8, 72, 'left'], ['r', '►', 118, 72, 'left'], ['u', '▲', 63, 122, 'left'], ['d', '▼', 63, 22, 'left'], ['P', 'Schlag', 140, 84, 'right'], ['K', 'Tritt', 75, 50, 'right'], ['H', 'Horn', 10, 34, 'right'], ['S', 'Spezial', 75, 118, 'right'], ['X', 'Super', 10, 102, 'right'], ['B', 'Block', 140, 16, 'right']]) { const b = document.createElement('button'); b.textContent = t; b.style.cssText = `${s}:calc(${x}px + env(safe-area-inset-${s},0px));bottom:calc(${y}px + env(safe-area-inset-bottom,0px))`; T.append(b); if (s === 'left') { kreuz[k] = b; continue; } const on = v => e => { e.preventDefault(); setze(b, k, v); }; b.onpointerdown = on(1); b.onpointerup = b.onpointercancel = b.onpointerleave = on(0); }
  // Das Steuerkreuz ist eine einzige Flaeche ueber seinen vier Knoepfen: Der Daumen darf rutschen, und schraeg heisst beides, also zum Beispiel laufen und springen
  const F = document.createElement('div'); F.id = 'kreuz'; T.append(F); let finger = null;
  const zeigt = e => { e.preventDefault(); const r = F.getBoundingClientRect(), x = e.clientX - r.left - 94, y = r.bottom - e.clientY - 103, n = Math.hypot(x, y) || 1, da = n > 12; for (const [k, v] of [['l', x / n < -.38], ['r', x / n > .38], ['u', y / n > .57], ['d', y / n < -.57]]) setze(kreuz[k], k, da && v); };
  F.onpointerdown = e => { finger = e.pointerId; try { F.setPointerCapture(finger); } catch { } zeigt(e); }; F.onpointermove = e => { if (e.pointerId === finger) zeigt(e); }; F.onpointerup = F.onpointercancel = e => { if (e.pointerId !== finger) return; finger = null; for (const k in kreuz) setze(kreuz[k], k, 0); };
}

// ---------- Oberfläche im Kampf ----------
const hudS = s => ({ el: $(`.bars .${s}`), hp: $(`.bars .${s} .hp`), r: $(`.bars .${s} .r`), g: $(`.bars .${s} .g`), nm: $(`.bars .${s} .nm span`), w: $(`.bars .${s} .nm em`), mt: $(`.mt.${s}`), mi: $(`.mt.${s} i`), ms: $(`.mt.${s} span`), call: $(`.call.${s}`), cmb: $(`.cmb.${s}`) }), HS = [hudS('L'), hudS('R')];
const re = (e, c = 'go') => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
const SHOE = on => `<svg viewBox="0 0 32 32" class="${on ? 'on' : ''}"><path d="M8 27C0 14 7 5 16 5s16 9 8 22"/></svg>`;
const ui = {
  big(t, s = '', f = 80) { const b = $('#big'); b.children[0].textContent = t; b.children[1].textContent = s; b.style.setProperty('--d', f / 60 + 's'); re(b); }, say: t => au.say(t),
  call(i, t) { HS[i].call.textContent = t; re(HS[i].call); }, tag(i, t) { ui.call(i, t); }, super(i, t) { ui.big(t, '', 90); au.say(t, 1); },
  hit(a) { const c = HS[a.i].cmb; if (a.combo > 1) { c.innerHTML = `<b>${a.combo}</b><span>Treffer, ${Math.round(a.comboDmg)} Schaden</span>`; c.style.opacity = 1; c.dataset.t = performance.now(); } },
  round(n) { const t = G.train ? 'Training' : G.f[0].wins === 1 && G.f[1].wins === 1 ? 'Letzte Runde' : `Runde ${n}`; ui.big(t, '', 90); au.say(t); au.fx.bell(); }, fight() { ui.big('Galopp!', '', 55); au.say('Galopp!', 1.1); au.fx.neigh(1, .25); },
  ko() { ui.big('Ausgehornt!', '', 85); au.say('Ausgehornt!'); }, timeout(w) { ui.big('Zeit!', w ? `${w.f.name} hat mehr Puste.` : 'Unentschieden. Das gibt es auch.', 180); au.say('Zeit!'); au.fx.bell(); },
  finish(w) { const cpu = w.i === 1 && mode !== 'two'; ui.big('Und jetzt?', '', 80); if (cpu) return; au.say('Und jetzt?'); const k = mode === 'two' ? [['R', '4'][w.i], ['Leertaste', '0'][w.i]] : ['U', 'Leertaste']; $('#fF').innerHTML = `${touch ? '' : `<kbd>${k[0]}</kbd> `}`; $('#fF').append(w.f.fin); $('#fH').innerHTML = `${touch ? '' : `<kbd>${k[1]}</kbd> `}Umarmen`; $('#fin').hidden = false; }, finishOver() { $('#fin').hidden = true; },
};
for (const [q, k] of [['#fF', 'fin'], ['#fH', 'hug']]) $(q).onclick = () => { if (G?.phase === 'finish') G.finKey = k; };
const put = (h, k, el, v) => { v = Math.round(v * 1000) / 1000; if (h[k] !== v) { h[k] = v; el.style.transform = `scaleX(${v})`; } };
function hud() {
  G.f.forEach((f, i) => { const h = HS[i], v = f.hp / f.f.hp; put(h, 'a', h.g, v); put(h, 'b', h.r, f.red / f.f.hp); if (h.lo !== v < .22) h.hp.classList.toggle('low', h.lo = v < .22); put(h, 'c', h.mi, f.meter / 100); const full = f.meter >= 100; if (h.full !== full) { h.full = full; h.mt.classList.toggle('full', full); h.ms.textContent = full ? (f.i === 0 || mode === 'two' ? `Super bereit: ${f.f.sup}` : 'Super bereit') : 'Zorn'; } if (h.wn !== f.wins) { h.wn = f.wins; h.w.innerHTML = SHOE(f.wins > 0) + SHOE(f.wins > 1); } if (h.cmb.dataset.t && performance.now() - h.cmb.dataset.t > 1300) { h.cmb.style.opacity = 0; h.cmb.dataset.t = ''; } });
  const c = $('#clk'), s = G.train ? '∞' : Math.max(0, Math.ceil(G.timer / 60)); if (c.textContent !== String(s)) { c.textContent = s; c.classList.toggle('hot', s < 11); if (s < 11 && s > 0 && G.phase === 'fight') au.fx.ui(); }
}

// ---------- Bildschirme ----------
function show(n) { screen = n; calm(); for (const s of ['load', 'title', 'sel', 'vs']) $('#' + s).hidden = s !== n; $('#hud').hidden = n !== 'fight'; if (n !== 'title') $('#hint').hidden = true; $('#touch').hidden = !(touch && n === 'fight'); }
const TEMPO = [.92, 1.1, 1.3];
function mkFight(a, b, o = {}) { G?.dispose(); $('#fin').hidden = true; G = new Fight({ scene, fx, stage, ui: o.attract ? null : ui, tempo: o.attract ? 1 : TEMPO[save.tempo] || 1.1, ...o }); G.f = [new Fighter(G, a, 0, false), new Fighter(G, b, 1, a === b)]; G.round = 1; G.startRound(); cp.x = 0; if (!o.attract) HS.forEach((h, i) => { const f = G.f[i].f; for (const e of [h.el, h.mt, h.call, h.cmb]) e.style.setProperty('--ac', f.accent); h.nm.textContent = f.name; h.full = h.wn = null; h.cmb.style.opacity = 0; }); return G; }
function title() { mode = null; paused = false; closeDlg(); show('title'); $('#ft').textContent = `${save.wins ? `Turniersiege: ${save.wins}. ` : ''}${save.hugs ? `Umarmungen: ${save.hugs}. ` : ''}Kein Einhorn kam zu Schaden, höchstens die Besitzverhältnisse.${save.calm ? '' : ' Im Kampf blitzt und wackelt es ordentlich. Dagegen hilft der ruhige Modus in den Einstellungen.'}`; au.music('menu'); attract(); $('#mm button').focus({ preventScroll: true }); }
function attract() { const [a, b] = shuf(FIGHTERS); setStage(shuf([...SC.keys()])[0] || 'klippe'); mkFight(a, b, { attract: true, noFin: true, onDone: () => setTimeout(() => screen === 'title' && attract(), 0) }); G.phase = 'fight'; G.f.forEach(f => f.meter = 60); }
const sel = { step: 0, a: 0, b: 1, st: 0 };
$('#mm').onclick = e => { const m = e.target.dataset?.m; if (!m) return; au.init(); au.fx.ok(); if (m === 'help') return help(); if (m === 'opts') return opts(); if (m === 'inst') return installieren(); if (m === 'neu') return location.reload(); vollWennErlaubt(); mode = m; openSel(); };
const PT = {}, PP = {}, PAINTED = ['kropotkina', 'fabulosa', 'foucorn', 'mooswilda', 'huf9000', 'ruediger']; // gemalte Porträts: img/portraet-<id>.jpg
const loadPaint = id => new Promise(r => { const i = new Image(); i.onload = () => { PP[id] = i; r(); }; i.onerror = r; i.src = `img/portraet-${id}.jpg`; });
function openSel() { closeDlg(); show('sel'); sel.step = 0; setStage('klippe'); sel.a = sel.a ?? 0; preview(); drawSel(); $$('#grid button')[sel.a].focus({ preventScroll: true }); }
function preview() { const a = FIGHTERS[sel.a], b = FIGHTERS[mode === 'arcade' ? (sel.a + 1) % 6 : sel.b]; if (G?.pv && G.f[0].f === a && G.f[1].f === b) return; mkFight(a, b, { attract: true, noFin: true, pv: true }); G.phase = 'show'; G.f[0].x = -.95; G.f[1].x = .95; if (mode === 'arcade') G.f[1].u.show(false); }
function card(el, f) { el.style.setProperty('--ac', f.accent); el.innerHTML = `<h3></h3><p></p><dl>${Object.entries(f.stats).map(([k, v]) => `<dt>${k}</dt><dd><i style="width:${v * 10}%"></i></dd>`).join('')}</dl><ul>${[['', f.specials.n], ['Vor + ', f.specials.f], ['Runter + ', f.specials.d]].map(([k, s]) => `<li><b>${k}Spezial:</b> ${s.name}</li>`).join('')}<li><b>Super:</b> ${f.sup}</li></ul>`; el.children[0].textContent = f.name; el.children[1].textContent = f.role; }
function drawSel() { const two = mode === 'two', arc = mode === 'arcade'; $('#sh').textContent = sel.step === 2 ? 'Wo wird gehufelt?' : sel.step ? (two ? 'Zweites Einhorn wählen' : 'Gegen wen?') : two ? 'Erstes Einhorn wählen' : 'Wer zieht in den Kampf?'; card($('#cA'), FIGHTERS[sel.a]); $('#cB').hidden = arc || !sel.step; if (!arc) card($('#cB'), FIGHTERS[sel.b]); $$('#grid button').forEach((b, i) => { b.classList.toggle('a', i === sel.a); b.classList.toggle('b', !arc && sel.step > 0 && i === sel.b); }); $('#grid').hidden = sel.step === 2; const s = $('#stg'); s.hidden = sel.step !== 2; if (sel.step === 2) { s.innerHTML = STAGES.map((x, i) => `<button class="chipb ${i === sel.st ? 'on' : ''}" data-s="${i}">${x.name}</button>`).join('') + '<button class="chipb" id="go" style="background:var(--pink);color:#17040c">Los geht\'s</button>'; $('#go').focus({ preventScroll: true }); } }
$('#stg').onclick = e => { if (e.target.id === 'go') { au.fx.ok(); return startMatch(FIGHTERS[sel.a], FIGHTERS[sel.b], STAGES[sel.st].id); } if (e.target.dataset.s) { sel.st = +e.target.dataset.s; setStage(STAGES[sel.st].id); au.fx.ui(); drawSel(); } };
function pick(i) { au.fx.ok(); au.fx.neigh([1.05, 1.25, .9, .65, .55, .75][i], .2); if (sel.step === 0) { sel.a = i; if (mode === 'arcade') { preview(); return startArcade(); } sel.step = 1; } else { sel.b = i; sel.step = 2; setStage(STAGES[sel.st].id); } preview(); drawSel(); }
let hv = 0; function hover(i) { if (screen !== 'sel' || sel.step > 1) return; const k = sel.step ? 'b' : 'a'; if (sel[k] === i) return; sel[k] = i; drawSel(); clearTimeout(hv); hv = setTimeout(() => screen === 'sel' && preview(), 130); }
function back() { au.fx.ui(); if (sel.step) { sel.step--; drawSel(); } else title(); } $('#sback').onclick = back;
const HOME = { kropotkina: 'strasse', fabulosa: 'klippe', foucorn: 'klippe', mooswilda: 'wald', huf9000: 'server', ruediger: 'vorstand' }; let arc = null;
function startArcade() { const me = FIGHTERS[sel.a], boss = me.boss ? byId('kropotkina') : byId('ruediger'); arc = { me, i: 0, list: [...shuf(FIGHTERS.filter(f => f !== me && f !== boss)), boss] }; nextArc(); }
function nextArc() { const o = arc.list[arc.i]; startMatch(arc.me, o, HOME[o.id]); }
async function startMatch(a, b, st) {
  vollWennErlaubt(); clearTimeout(hv); closeDlg(); const v = $('#vs'); v.innerHTML = [a, b].map(f => `<div style="--bg:${f.accent}33;--ac:${f.accent}"><h2></h2><p></p></div>`).join('<b>vs.</b>'); [...v.querySelectorAll('div')].forEach((d, i) => { const f = [a, b][i], c = document.createElement('canvas'); c.width = c.height = 720; const g = c.getContext('2d'); if (i) { g.translate(720, 0); g.scale(-1, 1); } g.imageSmoothingQuality = 'high'; g.drawImage(PP[f.id] || PT[f.id], 0, 0, 720, 720); d.prepend(c); d.children[1].textContent = f.name; d.children[2].textContent = f.role; });
  show('vs'); au.music(st); const sName = STAGES.find(s => s.id === st), T0 = performance.now(); await wait(Q.has('test') ? 50 : 500); ready = false; setStage(st); const lvl = mode === 'arcade' ? clamp(save.lvl + (arc.i >= 4 ? 1 : 0) - (arc.i < 1 ? 1 : 0), 0, 2) : save.lvl;
  mkFight(a, b, { train: mode === 'train', lvl, onDone: roundDone }); G.phase = 'hold'; await compile(); if (touch && auto() && !window.__man) await nachmessen(); ready = true; if (!window.__man) await wait(Math.max(250, 2000 - (performance.now() - T0))); if (screen !== 'vs') return; G.startRound(); show('fight'); document.activeElement?.blur(); ui.call(0, sName.name); ui.call(1, sName.sub); if (document.hidden) pause();
}
function roundDone(g) {
  const [a, b] = g.f; if (a.wins < 2 && b.wins < 2 || a.wins === b.wins) { g.round++; g.startRound(); return; } const w = a.wins > b.wins ? a : b, me = w.i === 0; if (g.hugged) { save.hugs++; store(); }
  if (mode === 'arcade' && me && arc.i === arc.list.length - 1) { save.wins++; store(); au.music('menu'); return dlg('Turnier gewonnen', a.f.end, [['Zurück zum Stall', title]], a.f.accent, `Längste Combo im Finale: ${a.maxCombo} Treffer.`, '', a.f); }
  const qt = g.hugged ? 'Beide liegen sich in den Hufen. Die Jury ist ratlos und weint.' : `„${w.f.win[Math.random() * 3 | 0]}“`; const acts = mode === 'arcade' ? me ? [[`Weiter zu Kampf ${arc.i + 2} von ${arc.list.length}`, () => { arc.i++; nextArc(); }], ['Aufhören', title]] : [['Noch mal versuchen', nextArc], ['Aufhören', title]] : [['Revanche', () => startMatch(a.f, b.f, stage.id)], ['Andere Einhörner', openSel], ['Hauptmenü', title]];
  dlg(g.hugged ? 'Friede im Stall' : `${w.f.name} gewinnt`, qt, acts, w.f.accent, `Längste Combo: ${a.f.name} ${a.maxCombo}, ${b.f.name} ${b.maxCombo}.`, '', w.f);
}
function dlg(h, t, acts, ac = '#ff3d8b', sub = '', html = '', who = null) { const b = $('#box'); b.style.setProperty('--ac', ac); b.innerHTML = `<h2 id="dh"></h2><p class="q"></p>${html}<p class="s" style="color:var(--dim)"></p><div class="act"></div>`; b.querySelector('h2').textContent = h; const qe = b.querySelector('.q'); qe.textContent = t; qe.hidden = !t; b.querySelector('.s').textContent = sub; for (const [l, f] of acts) { const x = document.createElement('button'); x.textContent = l; x.onclick = () => { au.fx.ok(); f(); }; b.querySelector('.act').append(x); } if (who) { const p = document.createElement('div'); p.className = 'pic'; p.style.setProperty('--bg', who.accent + '55'); const c = document.createElement('canvas'); c.width = c.height = 720; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(PP[who.id] || PT[who.id], 0, 0, 720, 720); p.append(c); b.prepend(p); } b.classList.toggle('wp', !!who); offen(true); seit = performance.now(); b.scrollTop = 0; b.querySelector('.act button')?.focus({ preventScroll: true }); }
// Solange ein Dialog offen ist, sind die Bildschirme dahinter fuer Tab, Tipp und Klick gesperrt
const offen = an => { $('#dlg').hidden = !an; for (const q of ['title', 'sel', 'hud', 'touch']) $('#' + q).inert = an; };
function closeDlg() { paused = false; au.muffle(false); offen(false); if (screen === 'title') $('#mm button').focus({ preventScroll: true }); }
function pause() { if (menue()) return; paused = true; still = 2; loslassen(); au.muffle(true); dlg('Pause', '', [['Weiter', resume], ['Steuerung', () => help(pauseAgain)], ['Einstellungen', () => opts(pauseAgain)], ['Kampf verlassen', title]]); } const pauseAgain = () => { offen(false); pause(); };
function resume() { vollWennErlaubt(); paused = false; au.muffle(false); edge[0] = {}; edge[1] = {}; offen(false); document.activeElement?.blur(); } $('#pbt').onclick = $('#clk').onclick = pause;
function help(ret) {
  const K = (a, b) => `<p>${a}<span>${b}</span></p>`, k = s => s.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ');
  dlg('Steuerung', '', [['Verstanden', ret || closeDlg]], '#ffe27a', 'Gamepads funktionieren auch: Taste drücken, loslegen. Kämpfe lassen sich mit Esc oder einem Tipp auf die Uhr anhalten.', `<div class="cols"><div><h3>Allein</h3>${K('Bewegen, springen, ducken', k('W A S D'))}${K('Schlag', k('J'))}${K('Tritt', k('K'))}${K('Hornstoß', k('L'))}${K('Blocken (halten)', k('Leertaste'))}${K('Spezial', k('U'))}${K('Super bei vollem Zorn', k('I'))}</div><div><h3>Zu zweit</h3>${K('Links: bewegen', k('W A S D'))}${K('Schlag, Tritt, Horn', k('F G H'))}${K('Spezial, Super, Block', k('R T Leertaste'))}${K('Rechts: bewegen', k('← ↑ ↓ →'))}${K('Schlag, Tritt, Horn', k('1 2 3') + ' oder ' + k(', . -'))}${K('Spezial, Super, Block', k('4 5 0') + ' oder ' + k('L Ö M'))}</div><div><h3>Angriffe</h3>${K('Drei Spezialangriffe', 'Spezial, Vor + Spezial, Runter + Spezial')}${K('Abwechslung lohnt sich', 'Wiederholte Spezialangriffe werden schwächer')}${K('Sprint, Rückzug', '2× Richtung tippen')}${K('Werfen (geht durch Block)', 'Block + Schlag')}${K('Fußfeger (geduckt blocken)', 'Runter + Tritt')}${K('Aufwärtshaken mit Horn', 'Runter + Horn')}${K('Sturzflug', 'Springen, dann Horn')}</div><div><h3>Combos für den Anfang</h3>${K('Klassiker', 'Schlag, Schlag, Tritt, Tritt')}${K('Hufgewitter', 'Schlag, Schlag, Schlag, Horn')}${K('Luftpost', 'Runter + Horn, hoch, Tritt')}${K('Stil', 'Schlag, Schlag, Horn, Vor + Spezial')}</div></div>`);
}
const SOFTTXT = 'Hier zeichnet gerade der Prozessor statt der Grafikkarte, deshalb läuft die Sparfassung. Öffne das Spiel in Chrome, Edge oder Firefox oder schalte in der App die Hardwarebeschleunigung ein. Dann gibt es Schatten, Spiegelungen und volle Schärfe.';
// Ruhiger Modus: auf dem Titelbild immer an, damit niemand erst durch ein Gewitter zu den Einstellungen muss
const calm = () => { fx.calm = save.calm || screen === 'title' || screen === 'load'; document.documentElement.classList.toggle('calm', save.calm); };
function opts(ret) {
  dlg('Einstellungen', '', [['Fertig', ret || closeDlg]], '#4dffd2', `Fassung ${$('meta[name=version]')?.content || 'unbekannt'}`, `<div class="set"><label for="o1">Musik</label><input id="o1" type="range" min="0" max="1" step=".05"><label for="o2">Effekte</label><input id="o2" type="range" min="0" max="1" step=".05"><label for="o3">Ansager</label><input id="o3" type="checkbox"><label for="o4">KI-Stärke</label><select id="o4"><option value="0">Fohlen</option><option value="1">Einhorn</option><option value="2">Nachtmahr</option></select><label for="o5">Grafik</label><select id="o5"><option value="auto">Automatisch</option><option value="2">Hoch</option><option value="1">Mittel</option><option value="0">Sparsam</option></select>${VOLL ? '<label for="o9">Vollbild<small>ohne Browserleisten</small></label><input id="o9" type="checkbox">' : ''}<label for="o6">Spieltempo</label><select id="o6"><option value="0">Gemütlich</option><option value="1">Flott</option><option value="2">Turbo</option></select><label for="o8">Ruhiger Modus<small>ohne Blitze und Wackeln</small></label><input id="o8" type="checkbox"><label for="o7">Leistung anzeigen</label><input id="o7" type="checkbox"></div>${SOFT ? `<p style="margin-top:14px;font-size:15px">${SOFTTXT}</p>` : ''}`);
  $('#box .s').insertAdjacentHTML('beforeend', '. Freie Software: <a href="https://github.com/kolkrabeofdoom/Horn-und-Zorn" target="_blank" rel="noopener noreferrer">Quellcode und Lizenzen</a>');
  const vb = $('#o9'); if (vb) { vb.checked = save.voll; vb.onchange = async () => { save.voll = vb.checked; store(); if (!save.voll) return document.fullscreenElement && document.exitFullscreen(); try { await voll(); } catch { save.voll = vb.checked = false; store(); } }; }
  const cl = $('#o8'); cl.checked = save.calm; cl.onchange = () => { save.calm = cl.checked; store(); calm(); };
  const tp = $('#o6'), pf = $('#o7'); tp.value = save.tempo; pf.checked = save.perf; tp.onchange = () => { save.tempo = +tp.value; store(); if (G && !G.attract) G.tempo = TEMPO[save.tempo]; }; pf.onchange = () => { save.perf = pf.checked; store(); $('#perf').hidden = !save.perf; };
  const [a, b, c, d, e] = ['o1', 'o2', 'o3', 'o4', 'o5'].map(i => $('#' + i)); a.value = save.music; b.value = save.fx; c.checked = save.speech; d.value = save.lvl; e.value = save.q; a.oninput = () => { save.music = +a.value; store(); }; b.oninput = () => { save.fx = +b.value; store(); }; b.onchange = () => au.fx.hit(1); c.onchange = () => { save.speech = c.checked; store(); }; d.onchange = () => { save.lvl = +d.value; store(); if (G) G.lvl = save.lvl; }; e.onchange = () => { save.q = e.value; store(); lv = grenze = 0; baseQ(); };
}

// ---------- Kamera ----------
function camera(dt) {
  const P = f => ({ x: f.rx ?? f.x, y: f.ry ?? f.y }), a = P(G.f[0]), b = P(G.f[1]), tn = Math.tan(cam.fov * Math.PI / 360); let x, y, d, k = 4.5;
  if (screen === 'title') { const t = fx.time; x = (a.x + b.x) / 2 - (cam.aspect > 1.1 ? 1.5 : 0); y = cam.aspect > 1.1 ? 1.35 : 2.0; d = Math.max(6.2, 4.6 / (tn * cam.aspect)); cp.sw += (Math.sin(t * .13) * .22 - cp.sw) * dt; k = 2; }
  else if (screen === 'sel' || G.pv) { x = mode === 'arcade' ? -1 : 0; y = cam.aspect > 1.2 ? .95 : .35; d = Math.max(5.6, (mode === 'arcade' ? 1.5 : 1.9) / (tn * cam.aspect)); cp.sw *= .95; }
  else if (G.freeze > 0) { const w = G.cineWho; x = w.rx + w.face * .35; y = 1.5; d = 3.7; k = 11; cp.sw += (w.face * -.32 - cp.sw) * dt * 6; }
  else if (G.cam) { ({ x, y, d } = G.cam); d = Math.max(d, 1.9 / (tn * cam.aspect)); k = 3.2; cp.sw += (Math.sin(G.time * .4) * .2 - cp.sw) * dt; }
  else { const s = Math.abs(a.x - b.x), my = Math.max(a.y, b.y); x = (a.x + b.x) / 2; d = Math.max(5.9, (s / 2 + 1.25) / (tn * cam.aspect)) + my * .55; if (G.phase === 'ko' && G.slow < .7) { d *= .74; k = 6; } if (G.phase === 'intro') { const q = clamp(1 - G.pt / 110, 0, 1); d *= 1 - .28 * q * q; cp.sw += (q * .55 - cp.sw) * dt * 5; } else cp.sw += (-x * .012 - cp.sw) * dt * 3; y = 1.32 + my * .42 + (d - 5.9) * .07; }
  const e = 1 - Math.exp(-k * dt); cp.x += (x - cp.x) * e; cp.y += (y - cp.y) * e; cp.d += (d - cp.d) * e; const sh = fx.shake * .075, t = fx.time * 47; const sx = Math.sin(t * 1.1) * sh, sy = Math.sin(t * 1.37 + 2) * sh; cam.position.set(cp.x + Math.sin(cp.sw) * cp.d + sx, cp.y + .28 + sy, Math.cos(cp.sw) * cp.d); cam.lookAt(cp.x + sx, cp.y - .08 + sy, 0); cam.rotation.z += Math.sin(t * .9) * sh * .12;
}

// ---------- Schleife ----------
let last = 0, ruf = 0, takt = 16.7, fT = [], fA = 0, bad = 0, blobs = null; const TK = [];
function tick(now) {
  requestAnimationFrame(tick);
  // Handys mit 120 Hz und mehr: gleichmaessig jedes zweite Bild statt mal eins, mal zwei. Das haelt das Geraet kuehl und laesst Luft fuer die Schaerfe
  if (touch) { const d = now - ruf, n = Math.floor(17.3 / takt); ruf = now; if (d > 2 && d < 50 && TK.push(d) > 30) { takt = TK.sort((a, b) => a - b)[8]; TK.length = 0; } if (n > 1 && now - last < (n - .5) * takt) return; }
  const raw = (now - last) / 1000, dt = Math.min(.13, raw || .016); last = now; if (window.__man) return; update(dt, (screen !== 'vs' || ready) && (!paused || still-- > 0)); // in der Pause steht das Bild, neu gezeichnet wird es nur nach Aenderungen
  if (document.hidden || raw > .7) { fT = []; fA = 0; return; }
  // Bilder pro Sekunde im Mittel, einzelne Aussetzer zaehlen nicht mit
  fT.push(raw); fA += raw; if (fA < 1.5) return; const n = Math.max(1, Math.round(fT.length * .94)), f = n / fT.sort((a, b) => a - b).slice(0, n).reduce((a, b) => a + b, 0); fT = []; fA = 0;
  if (!$('#hint').hidden) $('#hint small').textContent = `Gerade: ${Math.round(f)} Bilder pro Sekunde bei ${renderer.domElement.width} × ${renderer.domElement.height}.`;
  if (save.perf) $('#perf').textContent = `${Math.round(f)} Bilder/s, ${renderer.domElement.width} × ${renderer.domElement.height}, ${GPU}`;
  if (auto() && !paused && (screen === 'fight' || screen === 'title') && f < (opt.lite ? 34 : touch ? 54 : 48)) {
    if (++bad < 2 || lv >= LV.length - 1) return; bad = 0; if (!touch) return setLv(lv + (f < 28 ? 2 : 1));
    probe(1); const ms = probe(3); if (ms < 11) bad = -8; else { tiefer(ms, 11); grenze = lv; sauber = 0; } // Bremst der Prozessor und nicht die Grafikkarte, bringt weniger Schaerfe nichts
  } else bad = 0;
}
function update(dt, draw = true) {
  if (!G || !stage) return; poll(); const run = !paused;
  if (run) {
    const ins = [0, 1].map(i => ({ ...held[i], ...edge[i] })); const cpu = i => G.attract || G.auto || (i === 1 && mode !== 'two'); if (G.pv) { ins[0] = blank(); ins[1] = blank(); }
    else { if (G.phase === 'finish' && !cpu(G.winner.i)) { const I = ins[G.winner.i]; if (I.S_) { G.finKey = 'fin'; I.S_ = 0; } else if (I.B_) G.finKey = 'hug'; } for (const i of [0, 1]) if (cpu(i)) { if (G.train) { ins[i] = blank(); if (G.f[i].op.st === 'atk' && G.f[i].st === 'free' && G.time % 14 > 9) ins[i].B = 1; } else ins[i] = { get cpu() { return 1; } }; } }
    const st = G.step0 || (G.step0 = G.step.bind(G)); if (!G.wrap) { G.wrap = 1; G.step = I => { const J = I.map((x, i) => x.cpu ? ai(G.f[i], G.attract ? 1 : G.lvl ?? save.lvl) : x); if (G.f[0].st) st(J); }; }
    const n = G.frame(dt, ins); if (n) edge[0] = {}, edge[1] = {}; const g = dt * (G.freeze > 0 || G.stop > 0 ? .35 : G.slow * G.tempo); stage.update(g, fx, cam); fx.update(g, dt); if (screen === 'fight') hud();
  }
  camera(run ? dt : 0); if (opt.lite) shade(); if (draw) { fx.render(); keep(); }
}
// Weiche Schattenflecken fuer die Sparfassung
function shade() { if (!blobs) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); blobs = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1), m); o.rotation.x = -Math.PI / 2; scene.add(o); return o; }); } G.f.forEach((f, i) => { blobs[i].visible = f.u.group.visible; blobs[i].position.set(f.rx, .012, 0); blobs[i].scale.setScalar(Math.max(.4, 1 - f.ry * .3)); }); }
window.__g = { GPU, opt, compile, get lv() { return lv; }, getUnicorn,  get G() { return G; }, get screen() { return screen; }, get paused() { return paused; }, update, setQ, startMatch, title, openSel, FIGHTERS, STAGES, setMode: m => mode = m, cp, cam, fx, au, get stage() { return stage; }, setStage, pick, sel, renderer, startArcade, get arc() { return arc; } };

// ---------- Ohne Netz und als App ----------
// Lokal laeuft der Service Worker nur mit ?sw, sonst sieht man beim Basteln alte Dateien
const SW = $('link[rel=manifest]') && (location.protocol === 'https:' || Q.has('sw')) ? navigator.serviceWorker : null;
let frage = null; const knopf = (m, an) => { $(`[data-m=${m}]`).hidden = !an; };
addEventListener('beforeinstallprompt', e => { if (!$('link[rel=manifest]')) return; e.preventDefault(); frage = e; knopf('inst', true); });
addEventListener('appinstalled', () => { frage = null; knopf('inst', false); });
async function installieren() { const f = frage; frage = null; knopf('inst', false); f?.prompt(); if ((await f?.userChoice)?.outcome === 'dismissed') { frage = f; knopf('inst', true); } }
// Gibt es eine neue Fassung? Der Browser fragt von allein erst, wenn die Seite zur Ruhe kommt, und das tut ein Spiel nie. Also fragen wir selbst: beim Start und wenn jemand zurueckkommt.
// Ist die neue Fassung da, bevor das Laden fertig ist, geht es gleich mit ihr weiter. Sonst erscheint auf dem Titelbild ein Knopf.
async function nachsehen() {
  if (!SW?.controller) return; const r = await SW.getRegistration(); if (!r) return; let zuletzt = 0;
  const pruefen = () => { if (Date.now() - zuletzt > 6e5) { zuletzt = Date.now(); r.update().catch(() => { }); } }, los = w => { const f = () => w.state === 'installed' && w.postMessage('los'); f(); w.addEventListener('statechange', f); };
  SW.addEventListener('controllerchange', () => { let eben = true; try { eben = Date.now() - sessionStorage.hzNeu < 6e4; sessionStorage.hzNeu = Date.now(); } catch { } if (screen !== 'load' || eben) return knopf('neu', true); $('#lt').textContent = 'Eine neue Fassung ist da …'; location.reload(); });
  if (r.waiting) los(r.waiting); if (r.installing) los(r.installing); r.addEventListener('updatefound', () => r.installing && los(r.installing));
  pruefen(); document.addEventListener('visibilitychange', () => document.hidden || pruefen());
}
// Erst wenn das Spiel laeuft: Vorrat fuer den Start ohne Netz anlegen, als App auch die Musik aller Arenen
async function vorhalten() {
  if (!SW) return; const alles = async () => { (await SW.ready).active.postMessage('alles'); navigator.storage?.persist?.(); };
  try { if (!SW.controller) await SW.register('sw.js', { updateViaCache: 'none' }); addEventListener('appinstalled', alles); if (Q.has('app') || navigator.standalone) alles(); } catch (e) { console.warn('Kein Offline-Vorrat:', e); }
}
function portraits() { // Köpfe in kleine Bilder rendern
  const s = new THREE.Scene(); s.environment = scene.environment; s.environmentIntensity = .9; const k = new THREE.DirectionalLight('#fff', 2.4); k.position.set(3, 4, 5); const r = new THREE.DirectionalLight('#ff9ad8', 3); r.position.set(-4, 3, -4); s.add(k, r); const n = 320, rt = new THREE.WebGLRenderTarget(n, n, { samples: 4, type: THREE.HalfFloatType }), c = new THREE.PerspectiveCamera(24, 1, .1, 20), px = new Uint16Array(n * n * 4); const H = THREE.DataUtils.fromHalfFloat;
  return f => { const u = new Unicorn(f, s); u.apply({ ...POSE.stand, hr: [-.75, .08, 0], hd: [-.35, .02, .06], jaw: .25 }); for (let i = 0; i < 80; i++) u.hairStep(1, .0002); c.position.set(1.0, 2.0, 3.5); c.lookAt(.13, 1.80, 0); renderer.setRenderTarget(rt); renderer.setClearColor('#000', 0); renderer.clear(); renderer.render(s, c); renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); renderer.setRenderTarget(null); renderer.setClearColor('#120b1c', 1); const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = ((n - 1 - y) * n + x) * 4, b = (y * n + x) * 4; for (let q = 0; q < 3; q++) { const v = H(px[a + q]) * .95; im.data[b + q] = 255 * Math.pow(v * (2.2 * v + .35) / (v * (2.1 * v + .75) + .14), 1 / 2.2); } im.data[b + 3] = Math.min(1, H(px[a + 3])) * 255; } g.putImageData(im, 0, 0); u.dispose(); return cv; };
}
nachsehen().catch(() => { });
(async () => {
  const bar = p => $('#lb').style.width = p + '%', T = ['Einhörner werden gestriegelt …', 'Glitzer wird abgewogen …', 'Theorie wird gelesen …', 'Moos wird gegossen …', 'Firmware wird geflasht …', 'Rendite wird erfunden …'];
  await Promise.race([Promise.all(['400 20px "Dela Gothic One"', '700 20px "Chakra Petch"'].map(f => document.fonts.load(f))).catch(() => { }), wait(2500)]); baseQ();
  let nl = 0; const step = () => bar(4 + ++nl * 3), say = async (t, p) => { $('#lt').textContent = t; if (p) bar(p); await wait(16); };
  $('#lt').textContent = 'Einhörner werden aus dem Stall geholt …'; await Promise.all([...PAINTED.map(id => loadPaint(id).then(step)), ...(touch ? BACKDROPS.slice(0, 1) : BACKDROPS).map(f => loadBackdrop(f).then(step)), ...FIGHTERS.map(f => loadRig(f.id).then(step).catch(e => console.warn('Rig fehlt, nehme einfache Figur:', f.id, e)))]);
  for (let i = 0; i < 6; i++) { await say(T[i], 56 + i * 2); buildBody(FIGHTERS[i]); freeUnicorn(getUnicorn(FIGHTERS[i], scene, false)); }
  await say('Der Mond wird aufgehängt …', 68); setStage('klippe'); await say('Der Boden wird poliert …', 70); const allP = FIGHTERS.every(f => PP[f.id]), P = allP ? null : portraits(); const tile = id => { const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(PP[id], 60, 0, 780, 780, 0, 0, 360, 360); return c; }; const grid = $('#grid');
  for (let i = 0; i < 6; i++) { const f = FIGHTERS[i]; if (P) PT[f.id] = P(f); bar(71 + i); const b = document.createElement('button'); b.style.setProperty('--bg', f.accent + '55'); b.setAttribute('aria-label', f.name); const s = document.createElement('span'); s.textContent = f.name.replace('Rendite-', ''); b.append(allP ? tile(f.id) : PT[f.id], s); b.onclick = () => pick(i); b.onpointerenter = e => e.pointerType === 'mouse' && hover(i); b.onfocus = () => hover(i); grid.append(b); }
  // Alle Effekte einmal ausloesen und ihre Shader jetzt uebersetzen, damit im Kampf nichts stockt
  await say('Spezialattacken werden geprobt …', 78); mkFight(FIGHTERS[0], FIGHTERS[1], { attract: true, pv: true }); G.frame(1 / 60, [blank(), blank()]); const W = warmEffects({ scene, fx, stage }, FIGHTERS); scene.add(W.bag); await say('Glitzer wird vorgeglüht …', 84); await compile(Q.has('test') ? 1 : 14000); bar(94); await wait(16);
  camera(1); fx.render(); keep(); W.done(); if (save.perf) $('#perf').hidden = false;
  // Kurz messen, was diese Grafikkarte schafft, und die passende Stufe waehlen
  if (auto()) await einmessen();
  bar(100); window.__ok = 1; ready = true; title(); requestAnimationFrame(tick); vorhalten();
  if (SOFT && adresse === null) { const h = $('#hint'); h.querySelector('p').textContent = SOFTTXT; h.hidden = false; h.querySelector('button').onclick = () => h.hidden = true; }
  // Die uebrigen Arenen entstehen, solange das Titelbild steht
  if (!touch && !Q.has('test')) for (const st of STAGES) { await wait(1500); while (screen !== 'title') await wait(700); if (!SC.has(st.id)) { getStage(st.id); await compile(); } }
})();
