// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Haelt das Spiel im Browser vor, damit es ohne Netz startet. Jede Datei liegt unter ihrer Pruefsumme im Vorrat:
// Nach einem Update wird nur geholt, was sich geaendert hat, und alte und neue Dateien mischen sich nicht.
// Die Liste schreibt tools/sw.py. Wer Dateien in site/ aendert, ruft das danach einmal auf.
const FILES = {"fonts/chakra-petch-500.woff2":"36ad966cb653de70","fonts/chakra-petch-600.woff2":"a5888696e9eb1b4b","fonts/chakra-petch-700.woff2":"ce5095dc1cb200aa","fonts/dela-gothic-one-400.woff2":"00ffa61fea9edb12","icons/apple-touch-icon.png":"ea49989c7acce236","icons/favicon-48.png":"2ce4e805f1fd2466","icons/icon-192.png":"4dfebf33c0ab5eb9","icons/icon-512.png":"b0e62e0cc1ec0ee6","icons/icon-maskable-512.png":"336f096fce60f565","img/arena-klippe.jpg":"c68a1616029d8c30","img/arena-server.jpg":"67ca2d56fa9fd21b","img/arena-strasse.jpg":"424bf7cb411a1a3e","img/arena-wald.jpg":"e9e2c107cc339bb5","img/portraet-fabulosa.jpg":"f8040953b616c8fb","img/portraet-foucorn.jpg":"e1d024ee90c66393","img/portraet-huf9000.jpg":"fda6d19f6a3c54f1","img/portraet-kropotkina.jpg":"2ff358a295d8eece","img/portraet-mooswilda.jpg":"b101df6cf4ef61ac","img/portraet-ruediger.jpg":"460e60d0dcd86477","img/skyline.jpg":"440282175c740286","img/titel.jpg":"4ad75abd3b08b7e0","index.html":"fb444bb786712978","js/anim.js":"0669e251c998afd6","js/audio.js":"241964e0d465d548","js/crowd.js":"8318b4b4c41bb000","js/data.js":"2131d3db595d7beb","js/fight.js":"46f385b4eedb7fb3","js/fx.js":"7db74ef97d59a826","js/main.js":"3b4fe996b6353308","js/stage.js":"271761996fd6f549","js/unicorn.js":"dc4bae2e9fdcb65b","lib/three/addons/libs/meshopt_decoder.module.js":"784315b6959c8545","lib/three/addons/loaders/GLTFLoader.js":"67ac5551fdafa6e3","lib/three/addons/objects/Reflector.js":"0908d87a7251268d","lib/three/addons/utils/BufferGeometryUtils.js":"fda7e946b8e0b5ab","lib/three/build/three.core.min.js":"61ba0df005b05991","lib/three/build/three.module.min.js":"e2b5ee6bccd38fd6","manifest.webmanifest":"97322d8b98060fc4","models/fabulosa.glb":"9364d42fb56390b6","models/foucorn.glb":"fc73e17a32b46fbe","models/huf9000.glb":"b92210d777e89783","models/kropotkina.glb":"3ccd9829e564cb78","models/mooswilda.glb":"ca8747bbfba13727","models/ruediger.glb":"368b952fd02091c0","music/klippe.mp3":"4bad052047f5760d","music/menu.mp3":"8fb6c238c5b275ab","music/server.mp3":"115a9f191322951c","music/strasse.mp3":"061270d86aec3faa","music/vorstand.mp3":"1d6ded130bfcfce4","music/wald.mp3":"69d2d85c57039217"};
const VORRAT = 'horn-und-zorn', SPAETER = /^music\/(?!menu)/, BASIS = new URL('./', self.location).pathname;
const key = p => new Request(new URL(`__vorrat/${FILES[p]}/${p}`, self.location).href);
const summe = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');

// Holt eine Datei frisch vom Server und legt sie ab, wenn die Pruefsumme stimmt
async function hole(p, streng) {
  const r = await fetch(new URL(p, self.location), { cache: 'no-cache' }); if (!r.ok) throw Error(`${r.status} ${p}`);
  const b = await r.arrayBuffer(), ok = await summe(b) === FILES[p]; if (!ok && streng) throw Error(`andere Fassung: ${p}`);
  const neu = () => new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }); if (ok) await (await caches.open(VORRAT)).put(key(p), neu());
  return neu(); // nie r selbst: Leitet der Server /index.html um, lehnt der Browser die umgeleitete Antwort als Seite ab
}
async function vorrat(liste) {
  const c = await caches.open(VORRAT), fehlt = []; for (const p of liste) if (!await c.match(key(p))) fehlt.push(p);
  await Promise.all([0, 1, 2, 3].map(async () => { for (let p; (p = fehlt.shift());) await hole(p, true); }));
}
self.addEventListener('install', e => e.waitUntil(vorrat(Object.keys(FILES).filter(p => !SPAETER.test(p)))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(VORRAT), gut = new Set(Object.keys(FILES).map(p => key(p).url)); for (const k of await c.keys()) if (!gut.has(k.url)) await c.delete(k); await self.clients.claim();
})()));
// Die Seite meldet sich: "los" = fertig geladen, die neue Fassung darf uebernehmen. "alles" = auch die Musik aller Arenen vorhalten.
self.addEventListener('message', e => { if (e.data === 'los') self.skipWaiting(); if (e.data === 'alles') e.waitUntil(vorrat(Object.keys(FILES)).catch(() => { })); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(BASIS)) return;
  const p = u.pathname.slice(BASIS.length) || 'index.html'; if (!Object.hasOwn(FILES, p)) return;
  e.respondWith((async () => await (await caches.open(VORRAT)).match(key(p)) || hole(p))());
});
