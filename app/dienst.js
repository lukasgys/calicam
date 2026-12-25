// Houdt de app op je telefoon, zodat ze ook zonder internet opent. zet-online.py vult de lijsten in.
const KLEIN = 'cc-cf6a641788', LIJST = ["index.html", "manifest.webmanifest", "stijl.css", "js/animatie.js", "js/app.js", "js/archief.js", "js/beeld.js", "js/beginscherm.js", "js/beheer.js", "js/beweging.js", "js/deelvideo.js", "js/delen.js", "js/duels.js", "js/figuur.js", "js/filmuitleg.js", "js/houding-werker.js", "js/houding.js", "js/instelscherm.js", "js/kijker.js", "js/kluis.js", "js/lijstscherm.js", "js/meldscherm.js", "js/mp4.js", "js/nav.js", "js/opname.js", "js/profielscherm.js", "js/qr.js", "js/regels.js", "js/samen.js", "js/samenscherm.js", "js/samenstuk.js", "js/scanscherm.js", "js/server.js", "js/sessie.js", "js/stand.js", "js/stem.js", "js/stijl.js", "js/symbolen.js", "js/taal.js", "js/trainer.js", "js/trainscherm.js", "js/versie.js", "js/videoscherm.js", "js/vooruitgang.js", "js/vooruitscherm.js", "js/vrienden.js", "lib/archivo-ext.woff2", "lib/archivo.woff2", "lib/mp4-muxer.mjs", "lib/vision_bundle.mjs", "beeld/handstand.jpg", "beeld/icoon-180.png", "beeld/icoon-192.png", "beeld/icoon-32.png", "beeld/icoon-512.png", "beeld/proef.jpg", "teksten/privacy-en.txt", "teksten/privacy.txt", "teksten/voorwaarden-en.txt", "teksten/voorwaarden.txt"];
// Grote bestanden komen pas binnen als je ze nodig hebt. Het kenmerk erachter verandert enkel als het bestand verandert.
const GROOT = 'cc-groot', KENMERK = {"lib/pose.task": "5134a3aad27a", "lib/vision_wasm_internal.js": "67b4ad679449", "lib/vision_wasm_internal.wasm": "19a52123f130", "lib/vision_wasm_module_internal.js": "359a23ccd39f", "lib/vision_wasm_module_internal.wasm": "9551169cf8ba", "stem/stem-en.bin": "d41a35d8e254", "stem/stem.bin": "16492b01205b"};
const thuis = new URL('./', self.location.href).href;
self.addEventListener('install', (e) => e.waitUntil(caches.open(KLEIN).then((c) => c.addAll(LIJST.map((p) => new Request(thuis + p, { cache: 'reload' }))))));
self.addEventListener('message', (e) => { if (e.data === 'neem') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('cc-') && n !== KLEIN && n !== GROOT) await caches.delete(n);
  const c = await caches.open(GROOT), nog = new Set(Object.entries(KENMERK).map(([p, k]) => `${thuis}${p}?${k}`));
  for (const r of await c.keys()) if (!nog.has(r.url)) await c.delete(r);
  await self.clients.claim();
})()));
async function groot(p, verzoek) {
  const sleutel = `${thuis}${p}?${KENMERK[p]}`, c = await caches.open(GROOT), oud = await c.match(sleutel); if (oud) return oud;
  const r = await fetch(sleutel, { signal: verzoek.signal });
  // te weinig plaats op je telefoon mag de app niet tegenhouden
  if (r.status === 200) { try { await c.put(sleutel, r.clone()); } catch { /* dan halen we het de volgende keer opnieuw */ } }
  return r;
}
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(thuis)) return;
  const p = r.url.slice(thuis.length).replace(/[?#].*$/, '');
  if (KENMERK[p]) return e.respondWith(groot(p, r));
  if (r.mode === 'navigate' && p !== '' && p !== 'index.html') return;
  const naam = r.mode === 'navigate' || p === '' ? 'index.html' : p;
  if (LIJST.includes(naam)) e.respondWith(caches.open(KLEIN).then((c) => c.match(thuis + naam)).then((oud) => oud ?? fetch(r)));
});
