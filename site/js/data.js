// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Kämpfer:innen: Aussehen, Werte, Texte. Bemalung: paint(x,y,z,bone) -> 4 Felder (Meter, >0 = innen)
// Regionen: 0 = helles Fell, 1 = Kleidung A, 2 = Kleidung B, 3 = Leuchten/Akzent
const abs = Math.abs, min = Math.min, max = Math.max;
const torso = b => b === 'hips' || b === 'spine' || b === 'chest';
const leg = b => /^(th|sh|ft)/.test(b);
const arm = b => /^(ua|fa)/.test(b);
const muzzle = (x, y, z, b) => (b === 'head' || b === 'jaw') ? (x - .355) + (1.84 - y) * .25 : -1;
const RB = ['#ff3b5c', '#ff8a2b', '#ffd93b', '#3ddc84', '#2bb8ff', '#8a5bff', '#ff5bd0'];

export const FIGHTERS = [
{
  id: 'kropotkina', name: 'Kropotkina', role: 'Bäckerin, Pogo-Legende, kein Gott, kein Sattel',
  accent: '#ff2e44', accent2: '#ffb199', bulk: 1.0, height: 1.0, speed: 1.07, power: 1.035, hp: 1000,
  fur: '#c9c3d2', light: '#efe3e6', cA: '#17141b', cB: '#a5122a', cG: '#ff2e44', glow: .5,
  patA: 1, patB: 2, hoof: '#2a2530', horn: '#ff6a75', eye: '#ff3b50', mane: 'mohawk', maneC: ['#ff1f3d', '#ff4a2e'], tailC: ['#ff1f3d', '#5a0a18'],
  paint(x, y, z, b) {
    const vest = torso(b) || b === 'neck' ? min(y - 1.12, 1.62 - y, .235 - abs(z), max(.035 - x, abs(z) - .075)) : -1;
    const pants = (b === 'hips' || b === 'spine' || leg(b)) ? min(1.075 - y, y - .47) : -1;
    return [muzzle(x, y, z, b), vest, pants, pants > 0 ? .02 - abs(y - 1.05) : -1];
  },
  stats: { Tempo: 7, Wucht: 7, Chaos: 9 },
  specials: {
    n: { name: 'Eroberung des Brotes', hint: 'Wirft ein Baguette. Knusprig.' },
    f: { name: 'Direkte Aktion', hint: 'Brennender Sturmlauf' },
    d: { name: 'Schwarzer Block', hint: 'Ein schwarzer Block. Von oben.' },
  },
  sup: 'Generalstreik', fin: 'Brot für alle', finLine: 'wurde gebacken und gerecht verteilt.',
  win: ['Ordnung ist, wenn niemand oben liegt. Du liegst übrigens unten. Komm, ich helf dir auf.', 'Gegenseitige Hilfe heißt: Du hältst das Gesicht hin, ich den Huf.', 'Mein Horn ist auch nur ein Werkzeug der Umverteilung.'],
  end: 'Kropotkina verwandelt den Turnierpokal in einen Suppentopf. Er ist nie leer. Niemand weiß, wer ihn füllt, und genau das ist der Punkt.',
},
{
  id: 'fabulosa', name: 'Fabulosa', role: 'Discokönigin im Exil, 140 bpm Ruhepuls',
  accent: '#ff5bd0', accent2: '#7dfff0', bulk: .9, height: 1.0, speed: 1.16, power: 1.151, hp: 1010,
  fur: '#fff4fa', light: '#ffc4dc', cA: '#ff2f9a', cB: '#28e0d0', cG: '#fff27a', glow: 1.2,
  patA: 3, patB: 4, hoof: '#ffd34d', horn: '#ffe9a8', eye: '#19c9ff', mane: 'flow', maneC: RB, tailC: RB,
  paint(x, y, z, b) {
    const leo = (torso(b) || /^th/.test(b)) ? min(1.50 - y + abs(z) * .25, y - (.86 + abs(z) * .75), .23 - abs(z)) : -1;
    const warm = (/^(sh|ft)/.test(b)) ? min(.60 - y, y - .19) : /^fa/.test(b) ? min(1.32 - y, y - 1.13) : -1;
    return [muzzle(x, y, z, b), leo, warm, leo > 0 ? .012 - abs(leo - .012) : -1];
  },
  stats: { Tempo: 9, Wucht: 5, Chaos: 8 },
  specials: {
    n: { name: 'Regenbogenreflux', hint: 'Strahl aus dem Mund. Alles muss raus.' },
    f: { name: 'Glitzerkomet', hint: 'Horn voran, Mehrfachtreffer' },
    d: { name: 'Discokugel des Schicksals', hint: 'Wer getroffen wird, muss tanzen' },
  },
  sup: 'Doppelter Regenbogen', fin: 'Törtchenwerdung', finLine: 'ist jetzt ein Törtchen. Vegan, versteht sich.',
  win: ['Wenn ich nicht tanzen kann, ist es nicht mein Prügelspiel.', 'Du hast Glitzer im Gesicht. Und im Ohr. Der geht nie wieder raus.', 'Nimm es nicht persönlich, Schatz. Nimm es im Viervierteltakt.'],
  end: 'Fabulosa eröffnet einen Club ohne Türsteher. Der Eintritt ist frei, der Glitzer verpflichtend, und um vier Uhr früh weinen alle vor Glück.',
},
{
  id: 'foucorn', name: 'Foucorn', role: 'Philosoph, Rollkragen, trifft dich zwischen den Zeilen',
  accent: '#b58bff', accent2: '#ffffff', bulk: .94, height: 1.03, speed: 1.03, power: 1.152, hp: 1000,
  fur: '#d9b48f', light: '#f3dcc4', cA: '#15151b', cB: '#6b4a34', cG: '#b58bff', glow: 1,
  patA: 5, patB: 6, hoof: '#3a2a22', horn: '#d9c7ff', eye: '#7a4dff', mane: 'bald', maneC: ['#4a372c', '#2c211b'], tailC: ['#5a4334', '#2c211b'],
  paint(x, y, z, b) {
    const n = b === 'neck' ? 1.735 + x * -.25 - y : 1;
    const sw = (torso(b) || arm(b) || b === 'neck') ? min(y - 1.05, n, arm(b) ? y - 1.12 : 1) : -1;
    const pants = (torso(b) || leg(b)) ? min(1.05 - y, y - .30) : -1;
    return [muzzle(x, y, z, b), sw, pants, torso(b) ? .014 - abs(y - 1.05) : -1];
  },
  stats: { Tempo: 6, Wucht: 6, Chaos: 10 },
  specials: {
    n: { name: 'Panoptikum', hint: 'Ein Auge erscheint. Es sieht dich. Es lasert.' },
    f: { name: 'Diskursverschiebung', hint: 'Teleport hinter den Gegner' },
    d: { name: 'Dekonstruktion', hint: 'Vertauscht links und rechts' },
  },
  sup: 'Der Tod des Autors', fin: 'Fußnote', finLine: 'existiert nur noch als Text. (Vgl. ebd.)',
  win: ['Wo es Macht gibt, gibt es Widerstand. Bei dir gab es kurz Widerstand.', 'Der Sieg ist ein Effekt des Diskurses. Der blaue Fleck eher nicht.', 'Du warst nie Subjekt dieser Runde.'],
  end: 'Foucorn weigert sich, den Titel anzunehmen, weil Titel Subjekte produzieren. Er schreibt 600 Seiten darüber. Die Fußnoten gewinnen Preise.',
},
{
  id: 'mooswilda', name: 'Mooswilda', role: 'Ältestes Wesen des Waldes, kompostiert gründlich',
  accent: '#7dff6a', accent2: '#ffe27a', bulk: 1.12, height: 1.04, speed: .92, power: 1.011, hp: 1060,
  fur: '#7a5a44', light: '#c9a27c', cA: '#3f7a2c', cB: '#2b4a26', cG: '#9dff7a', glow: .8,
  patA: 7, patB: 7, hoof: '#2e2a1c', horn: '#c8ff9a', eye: '#ffd84a', mane: 'flow', maneC: ['#3f8f3a', '#79c24a', '#2c6a3a', '#a8d85a'], tailC: ['#2f7a35', '#8fd14f'],
  paint(x, y, z, b) {
    const w = Math.sin(x * 23 + y * 11) * .03 + Math.sin(z * 27 - y * 17) * .03;
    const moss = (torso(b) || /^ua/.test(b) || b === 'neck') ? min(y - 1.30 + w + (x > 0 ? -.10 : .16), 1.75 - y) : -1;
    const skirt = leg(b) || b === 'hips' ? min(1.06 - y + w, y - .74 + w * 1.6) : -1;
    const s = Math.sin(x * 38) * Math.sin(y * 34) * Math.sin(z * 38) - .74;
    return [muzzle(x, y, z, b), moss, skirt, (leg(b) || arm(b) || torso(b)) ? s * .05 : -1];
  },
  stats: { Tempo: 4, Wucht: 9, Chaos: 6 },
  specials: {
    n: { name: 'Sporenwolke', hint: 'Langsam, giftig, biologisch' },
    f: { name: 'Wurzelwerk', hint: 'Wurzeln laufen am Boden und fesseln' },
    d: { name: 'Photosynthese', hint: 'Heilt. Nicht dabei stören lassen.' },
  },
  sup: 'Renaturierung', fin: 'Topfpflanze', finLine: 'braucht jetzt mittleres Licht und einmal pro Woche Wasser.',
  win: ['Alles wird Humus. Du zuerst.', 'Ich habe Gletscher kommen und gehen sehen. Du warst eher ein Schauer.', 'Der Wald nimmt dich auf. Er fragt nie nach Papieren.'],
  end: 'Mooswilda legt sich mitten auf die Autobahn und schläft ein. Nach drei Wochen ist es ein Wald. Es klagt niemand, denn auch die Anwälte haben jetzt Wurzeln.',
},
{
  id: 'huf9000', name: 'HUF-9000', role: 'Selbst gehostet, quelloffen, leicht gereizt',
  accent: '#27e6ff', accent2: '#ff4fd8', bulk: 1.06, height: 1.02, speed: 1.04, power: 1.095, hp: 1020,
  fur: '#dfe6ee', light: '#59636f', cA: '#2a313b', cB: '#39434f', cG: '#27e6ff', glow: 3.0, metal: .85, rough: .3,
  patA: 8, patB: 8, hoof: '#101418', horn: '#6ff4ff', eye: '#27e6ff', visor: true, mane: 'zopf', maneC: ['#f01fae', '#ff3d86'], tailC: ['#f01fae', '#ff3d86'],
  paint(x, y, z, b) {
    const joints = [[0, 1.17, 0, .12]];
    let a = torso(b) ? .075 - abs(y - 1.17) : -1;
    if (b === 'neck') a = .10 - abs(y - 1.70);
    if (/^(ua|fa)/.test(b)) a = max(.045 - abs(y - 1.27), .03 - abs(y - 1.46));
    if (/^(th|sh)/.test(b)) a = .055 - abs(y - .60);
    const core = b === 'chest' && x > .06 ? .042 - Math.hypot(y - 1.45, z) : -1;
    const line = torso(b) ? .006 - abs(abs(z) - .125) : arm(b) ? .006 - abs(y - 1.38) : leg(b) ? max(.006 - abs(y - .78), .006 - abs(y - .40)) : -1;
    return [muzzle(x, y, z, b), a, (/^ft/.test(b)) ? .33 - y : -1, max(core, line)];
  },
  stats: { Tempo: 6, Wucht: 7, Chaos: 7 },
  specials: {
    n: { name: 'Ping of Death', hint: 'Schnelles Paket, Antwort unerwünscht' },
    f: { name: 'Blue Screen', hint: 'Friert den Gegner ein' },
    d: { name: 'Rollback', hint: 'Zurück zum Stand von vor 3 Sekunden' },
  },
  sup: 'sudo rm -rf /', fin: 'Papierkorb', finLine: 'wurde gelöscht. Ein Backup? Welches Backup?',
  win: ['Fehler zwischen Sattel und Zügel.', 'Hast du schon versucht, dich aus- und wieder einzuschalten?', 'Kein Backup, kein Mitleid. Na gut: ein bisschen Mitleid.'],
  end: 'HUF-9000 veröffentlicht seinen Quellcode. Drei Tage später tanzt in jedem Haushalt ein freies Einhorn. Die Cloud regnet ab.',
},
{
  id: 'ruediger', name: 'Rendite-Rüdiger', role: 'Milliarden-Einhorn, vorbörslich, noch nie Gewinn gemacht',
  accent: '#ffc93b', accent2: '#ff4040', bulk: 1.16, height: 1.05, speed: .96, power: 0.968, hp: 1040, boss: true,
  fur: '#ffb92e', light: '#ffe08a', cA: '#1b2338', cB: '#1b2338', cG: '#ffffff', glow: .15, metal: .92, rough: .22,
  patA: 9, patB: 9, hoof: '#120e08', horn: '#fff1b8', eye: '#ff4040', mane: 'slick', maneC: ['#fff3c4', '#ffd766'], tailC: ['#fff3c4', '#ffb92e'],
  paint(x, y, z, b) {
    const v = max(0, x) > .05 ? abs(z) - max(0, (y - 1.24) * .28) : 1;
    const suit = (torso(b) || arm(b) || b === 'neck') ? min(y - 1.04, 1.635 - y, arm(b) ? y - 1.13 : 1, v) : -1;
    const pants = (torso(b) || leg(b)) ? min(1.06 - y, y - .29) : -1;
    const shirt = torso(b) && x > .04 ? min(y - 1.2, 1.63 - y, .13 - abs(z)) : arm(b) ? .014 - abs(y - 1.118) : -1;
    return [muzzle(x, y, z, b), suit, pants, suit > 0 ? -1 : shirt];
  },
  stats: { Tempo: 6, Wucht: 9, Chaos: 5 },
  specials: {
    n: { name: 'Mieterhöhung', hint: 'Der Pfeil zeigt nach oben. Du auch.' },
    f: { name: 'Feindliche Übernahme', hint: 'Greift zu und klaut Lebenskraft' },
    d: { name: 'Trickle-down', hint: 'Es regnet Münzen. Leider auf dich.' },
  },
  sup: 'Börsencrash', fin: 'Tokenisierung', finLine: 'ist jetzt ein digitales Sammelbild. Wert: null.',
  win: ['Ich nenne das nicht Gewalt. Ich nenne das Disruption.', 'Deine Niederlage ist bereits eingepreist.', 'Wir sind hier wie eine Familie. Du bist gekündigt.'],
  end: 'Rüdiger gewinnt, geht an die Börse und ist nach elf Minuten pleite. Seine Villa wird ein Kindergarten. Er macht dort die Garderobe und ist zum ersten Mal glücklich.',
},
];

export const STAGES = [
  { id: 'klippe', name: 'Regenbogenklippe', sub: 'Vollmond, freier Fall, keine Geländer' },
  { id: 'strasse', name: 'Rossa Straße 161', sub: 'Besetzt seit 1987, Küfa ab 19 Uhr' },
  { id: 'wald', name: 'Pilzwald', sub: 'Bitte nichts anlecken' },
  { id: 'server', name: 'Serverraum 404', sub: 'Heißer Gang, kalte Rache' },
  { id: 'vorstand', name: 'Vorstandsetage', sub: '99. Stock, Aufzug nur mit Bonus' },
];
export const byId = id => FIGHTERS.find(f => f.id === id);
