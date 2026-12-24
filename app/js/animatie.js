// De beginanimatie: een sprong naar de baar, een tuck, een front lever tot 10,0 seconden, en de stopwatch wordt de C van het logo.
import { h, T, effect, lokaal, onthoud } from './stijl.js';
import { tt, getal } from './taal.js';
import { deel, zacht, tussen, Pt, bereid, lijf } from './beweging.js';
import { vangTerug } from './nav.js';
const { sin, cos, exp, max, min, hypot, atan2, acos, PI, abs } = Math;
/** VOL is het moment van 10,0 seconden. Vanaf VERDER staat het logo er en mag je verder, eerder tikken doet niets. */
export const Film = { VOL: 3.7, DUUR: 5.45, VERDER: 5.15, stil: null };

/** Speelt een keer helemaal. Daarna blijft het logo staan tot je tikt. */
export function Animatie({ verder }) {
  const s = lokaal({ kan: false }), r = onthoud(() => ({ doek: null, zin: null, wortel: null, weg: 0 })), door = () => { if (s.kan && !r.weg) r.weg = performance.now(); };
  vangTerug(true, door);
  effect(() => {
    let id = 0, stopt = false, t = 0, vorig = 0;
    (async () => {
      try { await Promise.race([document.fonts.load('700 condensed 128px Archivo', 'CaliCam 0,9'), new Promise((k) => setTimeout(k, 2500))]); } catch { /* dan met een ander lettertype */ }
      bereid(); if (stopt) return; const d = new Doek(r.doek);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) t = Film.DUUR + .6;
      const beeld = (nu) => {
        if (stopt) return;
        // hapert de telefoon even, dan slaan we niets over
        if (vorig) t += min(.05, (nu - vorig) / 1000); vorig = nu; const u = Film.stil ?? t; d.teken(u); if (u >= Film.VERDER && !s.kan) s.kan = true;
        // verschijnt zodra het logo er staat, en ademt daarna heel licht
        if (r.zin) r.zin.style.opacity = zacht(deel(u, Film.VERDER, Film.VERDER + .4)) * (.8 + .2 * cos(max(0, u - Film.DUUR) * 2.4));
        if (r.weg) { const o = 1 - deel((nu - r.weg) / 1000, 0, .28); r.wortel.style.opacity = o; if (o <= 0) return verder(); }
        id = requestAnimationFrame(beeld);
      };
      id = requestAnimationFrame(beeld);
    })();
    return () => { stopt = true; cancelAnimationFrame(id); };
  });
  return h('div', { ref: (n) => { r.wortel = n; }, onClick: door, role: 'button', 'aria-label': tt('Verder', 'Continue'), style: 'position:absolute;inset:0;background:#1D2224;z-index:20;cursor:pointer' }, h('canvas', { ref: (n) => { r.doek = n; }, style: 'position:absolute;inset:0;width:100%;height:100%' }),
    h('div', { ref: (n) => { r.zin = n; }, style: 'position:absolute;left:0;right:0;bottom:calc(56px + env(safe-area-inset-bottom));opacity:0' }, T(tt('Tik om verder te gaan', 'Tap to continue'), { m: 20, d: 600, mid: true })));
}

const beton = [29, 34, 36], krijt = [239, 240, 234], geel = [244, 196, 48], inkt = [27, 30, 32], schaduw = [146, 155, 154], RONDJE = 2 * PI, BAAR = 214;
const meng = (a, b, t) => a.map((x, i) => tussen(x, b[i], t)), vast = (k, a = 1) => `rgba(${k.map((x) => x | 0).join(',')},${min(1, max(0, a)).toFixed(4)})`, uit = (t) => 1 - (1 - t) ** 3;
const dik = (s) => s.split('|').map((x) => x.split(' ').map(Number)), lijst = (s) => { const n = s.split(' ').map(Number), l = []; for (let i = 0; i < n.length; i += 2) l.push(Pt(n[i], n[i + 1])); return l; };
const dikRomp = dik('0 0 5.1|0 .45 5.7|1 0 4.5|1 .6 4.6|1 1 4.7'), dikBeen = dik('0 0 4.7|0 .3 4.9|0 .75 3.7|1 0 3.25|1 .3 3.6|1 .7 2.4|1 1 1.85|2 .25 2|2 .65 1.7|2 1 1.05'), dikArm = dik('0 0 3.7|0 .25 3.6|0 .6 2.9|1 0 2.35|1 .25 2.7|1 .7 1.95|1 1 1.6|2 .5 1.6|2 1 1.05');
const logoHoofd = lijst('27.5 52'), logoRomp = lijst('43 51.5 52 51.2 60.5 50.9'), logoBeen = lijst('60.5 50.9 72 50.2 84 49.5 94 49'), logoArm = lijst('41.2 49 44.2 34.5 47.2 20 48 16');
const schaal = (t) => tussen(3.2, 3.36, zacht(deel(t, .7, 3.5))), plek = (p, t) => { const s = schaal(t); return Pt(195 + (p.x - tussen(-7, 16.1, zacht(deel(t, .45, 2.25)))) * s, BAAR + p.y * s); };
const bol = (c, x, y, r) => { c.beginPath(); c.arc(x, y, max(0, r), 0, RONDJE); c.fill(); };

/** Een arm, been of romp die onderweg dikker en dunner wordt. */
function lid(c, q, dikte, s, m, eind, extra = 0) {
  let ax = 0, ay = 0, ar = 0;
  dikte.forEach(([b, u, straal], i) => {
    const x = tussen(q[b].x, q[b + 1].x, u), y = tussen(q[b].y, q[b + 1].y, u), r = tussen((straal + extra) * s, eind, m), d = hypot(x - ax, y - ay); bol(c, x, y, r);
    if (i > 0 && d > abs(r - ar) + .01) {
      const g = atan2(y - ay, x - ax), k = acos((ar - r) / d);
      c.beginPath(); c.moveTo(ax + cos(g + k) * ar, ay + sin(g + k) * ar); c.lineTo(x + cos(g + k) * r, y + sin(g + k) * r); c.lineTo(x + cos(g - k) * r, y + sin(g - k) * r); c.lineTo(ax + cos(g - k) * ar, ay + sin(g - k) * ar); c.closePath(); c.fill();
    }
    ax = x; ay = y; ar = r;
  });
}
/** Het mannetje zelf. m is hoe ver het al het logo werd, donker is voor in de gele golf. */
function mens(c, t, m, donker) {
  const l = lijf(t), z = schaal(t), s = tussen(z, 2, m), rij = (q, doel) => q.map((p, i) => { const a = plek(p, t); return Pt(tussen(a.x, 95 + doel[i].x * 2, m), tussen(a.y, 250 + doel[i].y * 2, m)); });
  const romp = rij(l.romp, logoRomp), arm = rij(l.arm, logoArm), hoofd = rij([l.hoofd], logoHoofd)[0], voor = rij(l.voor, logoBeen), wit = donker ? inkt : krijt, ver = donker ? inkt : meng(schaduw, krijt, max(m, zacht(deel(t, 2, 2.45))));
  /** Een randje rond wat vooraan zit, zodat je de armen en benen uit elkaar houdt. */
  const snij = (q, d, rand) => { if (m >= 1) return; c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; lid(c, q, d, s * (1 - m), 0, 0, rand); c.globalCompositeOperation = 'source-over'; };
  c.fillStyle = vast(ver); lid(c, rij(l.achter, logoBeen), dikBeen, s, m, 8); if (t < 2.4) snij(voor, dikBeen.slice(2), .6);
  c.fillStyle = vast(wit); if (m < .5) { c.strokeStyle = vast(wit); c.lineCap = 'round'; c.lineWidth = 5.2 * s * (1 - m * 2); c.beginPath(); c.moveTo(romp[0].x, romp[0].y); c.lineTo(hoofd.x, hoofd.y); c.stroke(); }
  lid(c, voor, dikBeen, s, m, 8); lid(c, romp, dikRomp, s, m, 12); bol(c, hoofd.x, hoofd.y, tussen(6.4 * z, 12.8, m)); snij(arm, dikArm.slice(2), .9); c.fillStyle = vast(wit); lid(c, arm, dikArm, s, m, 7);
}

/** Tekent op een vel van 390 bij 844, dat in het midden van het scherm past. */
class Doek {
  constructor(doek) { this.doek = doek; this.c = doek.getContext('2d'); this.lagen = [0, 1, 2].map(() => { const d = document.createElement('canvas'); return { d, c: d.getContext('2d') }; }); }
  /** Een lege laag met dezelfde maten en plaats als het vel. */
  laag(i) { const { d, c } = this.lagen[i]; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, d.width, d.height); c.setTransform(this.maat, 0, 0, this.maat, this.extraX * this.maat, this.extraY * this.maat); return c; }
  leg(c, i, alfa, soort = 'source-over') { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alfa; c.globalCompositeOperation = soort; c.drawImage(this.lagen[i].d, 0, 0); c.restore(); }
  figuur(c, t, m, donker, alfa, veer) {
    if (alfa <= 0) return; const zak = m < 1 ? veer * .8 : 0, a = this.laag(0); a.translate(0, zak); mens(a, t, m, donker);
    // schaduw aan de onderkant: het licht komt van linksboven
    if (m < 1 && !donker) { const b = this.laag(1); b.fillStyle = 'rgb(104,116,120)'; b.fillRect(-this.extraX, -this.extraY, 390 + 2 * this.extraX, 844 + 2 * this.extraY); const d = this.laag(2); d.translate(-3.5, -5.5 + zak); mens(d, t, m, false); this.leg(b, 2, 1, 'destination-out'); this.leg(a, 1, .55 * (1 - m), 'source-atop'); }
    this.leg(c, 0, alfa);
  }
  teken(tijd) {
    const { c, doek } = this, dpr = min(2, devicePixelRatio || 1), W = Math.round(doek.clientWidth * dpr), H = Math.round(doek.clientHeight * dpr); if (!W || !H) return;
    if (doek.width !== W || doek.height !== H) for (const d of [doek, ...this.lagen.map((l) => l.d)]) { d.width = W; d.height = H; }
    const maat = this.maat = min(W / 390, H / 844), eX = this.extraX = (W / maat - 390) / 2, eY = this.extraY = (H / maat - 844) / 2, t = min(tijd, Film.DUUR), va = Film.VOL;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(maat, 0, 0, maat, eX * maat, eY * maat);
    const links = -eX, rechts = 390 + eX, boven = -eY, onder = 844 + eY, lineair = deel(t, 2.4, va), n = 10 * (lineair - .06 * sin(RONDJE * lineair) / PI), m = zacht(deel(t, va + .1, va + 1.2)), inn = uit(deel(t, 0, .3)), z = schaal(t);
    // de baar buigt even door als hij vastpakt
    const pak = t - 1, veer = pak > 0 ? sin(pak * 13) * exp(-pak * 4) * 4 * zacht(deel(pak, 0, .16)) : 0;
    const straling = (x, y, r, ...stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
    const licht = (.45 * inn + .55 * n / 10) * (1 - m * .8), mid = tussen(BAAR + 190, BAAR + 90, zacht(deel(t, .8, 2.2)));
    if (licht > 0) { c.fillStyle = straling(195, mid, 340, [.03, vast([84, 99, 105], .6 * licht)], [.56, vast([60, 71, 76], .27 * licht)], [1, vast(beton, 0)]); c.fillRect(links, boven, rechts - links, onder - boven); }
    // de grond, verdwijnt als hij hangt
    const grond = inn * (1 - zacht(deel(t, 1.2, 2))), gy = plek(Pt(0, 105), t).y;
    if (grond > 0) {
      const k = [122, 134, 138], g = c.createLinearGradient(0, 0, 390, 0); g.addColorStop(0, vast(k, 0)); g.addColorStop(.45, vast(k, .9 * grond)); g.addColorStop(1, vast(k, 0)); c.fillStyle = g; c.fillRect(0, gy - 1, 390, 1.6);
      const op = zacht(deel(t, .74, 1.05)); c.save(); c.translate(plek(Pt(-14, 0), t).x + 4, gy + 5); c.scale(tussen(44, 26, op), 5.5); c.fillStyle = straling(0, 0, 1, [0, vast([8, 10, 11], .7 * grond * (1 - .6 * op))], [1, vast([8, 10, 11], 0)]); c.fillRect(-1, -1, 2, 2); c.restore();
    }
    // stof bij de afzet, en magnesium bij het vastpakken
    for (let i = 0; i < 60; i++) {
      const hand = i >= 22, q = (t - (hand ? .97 : .75)) / (hand ? .75 + .5 * ((i * 31) % 11) / 11 : .4 + .25 * ((i * 37) % 10) / 10); if (q <= 0 || q >= 1) continue;
      const a = ((i * 53) % 17) / 17, k = i % 2 ? 1 : -1, r = ((i * 11) % 7) / 7; c.fillStyle = vast([222, 226, 221], (1 - q) ** 1.5 * .85);
      if (hand) { const b = plek(Pt(0, 0), t); bol(c, b.x + k * (4 + 42 * a) * uit(q), b.y + ((i * 29) % 13 - 9) * 2.2 * uit(q) + 95 * q * q * (.4 + a), .6 + 1.6 * r); }
      else bol(c, plek(Pt(-14, 0), t).x + k * (8 + 66 * a) * uit(q), gy - 1 - (8 + 22 * ((i * 29) % 13) / 13) * 4 * q * (1 - q) * (1 - .5 * a), .7 + 1.3 * r);
    }
    // de baar. Bij het uitzoomen trekt ze zich terug naar de handen en neemt de ring haar plaats in
    const krimp = zacht(deel(t, va + .08, va + .72)), bx = tussen(plek(Pt(0, 0), t).x, 195, m), by = tussen(BAAR - 2.4 * z + veer, 272, m), bd = tussen(8.5, 4, krimp);
    const baar = (k, dikte, lager = 0) => { c.strokeStyle = k; c.lineWidth = dikte; c.lineCap = 'round'; c.beginPath(); c.moveTo(tussen(links - 20, bx, krimp), by + lager - veer); c.quadraticCurveTo(bx, by + lager + veer, tussen(rechts + 20, bx, krimp), by + lager - veer); c.stroke(); };
    if (krimp < 1) { const a = inn * (1 - deel(krimp, .75, 1)); baar(vast([150, 161, 164], a), bd); if (krimp < .02) baar(vast([205, 212, 209], .8 * a), 1.6, -2); }
    // de stopwatch: honderd streepjes. Bij 10,0 groeien ze aan elkaar tot een lijn, en die krimpt en opent tot de C
    const een = zacht(deel(t, va + .04, va + .46)), op = zacht(deel(t, 1.65, 2.45)), ry = tussen(BAAR + 86, 350, m), straal = tussen(172, 78, m) + sin(deel(t, va, va + .3) * PI) * 7, boog = (van, over) => { c.beginPath(); c.arc(195, ry, straal, van, van + over); c.stroke(); };
    if (een >= 1) { const gat = 29 * PI / 180 * zacht(deel(t, va + .46, va + 1.2)); c.strokeStyle = vast(meng(geel, krijt, zacht(deel(t, va + .5, va + 1.15)))); c.lineWidth = tussen(11, 19, m); c.lineCap = gat > 0 ? 'round' : 'butt'; boog(gat, RONDJE - 2 * gat); }
    else if (op > 0) for (let i = 0; i < 100; i++) {
      const g = -PI / 2 + (i + .5 * een) / 100 * RONDJE, groot = i % 10 === 0, aan = n > 0 ? deel(n * 10 - i, 0, 1) : 0, half = tussen((groot ? 1.2 : .75) / 172, PI / 100 + .002, een);
      c.strokeStyle = vast(meng([104, 117, 122], geel, aan), deel(op * 150 - i, 0, 45) * (aan > 0 ? 1 : .7)); c.lineCap = 'butt'; c.lineWidth = tussen((groot ? 13 : 7) + aan * (1 - deel(n * 10 - i, 0, 9)) * 8, 11, een); boog(g - half, half * 2);
    }
    if (n > 0 && n < 10) { const g = -PI / 2 + n / 10 * RONDJE, x = 195 + cos(g) * 172, y = ry + sin(g) * 172; c.fillStyle = straling(x, y, 32, [0, vast(geel, .6)], [1, vast(geel, 0)]); bol(c, x, y, 32); }
    // een lint achter de voeten op weg naar de front lever
    if (t > 1.02 && t < 3) {
      const p = Array.from({ length: 35 }, (_, i) => plek(lijf(max(1.02, t - .5 * i / 34)).voor[3], t)), sterk = (1 - zacht(deel(t, 2.35, 2.9))) * zacht(deel(t, 1.05, 1.4)); c.lineCap = 'butt';
      for (const [dikte, a] of [[17, .15], [7, .95]]) for (let i = 0; i < 34; i++) { const van = p[i], naar = p[i + 1], u = 1 - i / 34, d = hypot(naar.x - van.x, naar.y - van.y); if (d < .25) continue; c.strokeStyle = vast(geel, a * u * u * sterk); c.lineWidth = dikte * u; c.beginPath(); c.moveTo(van.x + (van.x - naar.x) / d * .4, van.y + (van.y - naar.y) / d * .4); c.lineTo(naar.x, naar.y); c.stroke(); }
    }
    // de golf bij 10,0 loopt tot voorbij de verste hoek
    const wy = BAAR + 86, ver = hypot(195 + eX, onder - wy) + 10, buiten = ver * (1 - (1 - deel(t, va, va + .6)) ** 2.4) * zacht(deel(t, va - .02, va + .1)), binnen = ver * zacht(deel(t, va + .08, va + .78)), golf = buiten > binnen, ring = new Path2D();
    if (golf) { ring.arc(195, wy, buiten, 0, RONDJE); if (binnen > 0) { ring.moveTo(195 + binnen, wy); ring.arc(195, wy, binnen, 0, RONDJE); } c.fillStyle = vast(geel); c.fill(ring, 'evenodd'); }
    // het getal staat altijd recht
    const zicht = zacht(deel(t, 2.05, 2.5)) * (1 - zacht(deel(t, va + .34, va + .7))), groei = 1 + .14 * sin(deel(t, va, va + .26) * PI);
    const cijfers = (k) => { if (zicht <= 0) return; c.save(); c.translate(195, 598); c.scale(groei, groei); c.font = '700 condensed 128px Archivo, sans-serif'; c.textAlign = 'center'; c.fillStyle = vast(k, zicht); const s = getal(n), b = 128 * .53, komma = 128 * .25; let x = -((s.length - 1) * b + komma) / 2; for (const l of s) { const w = l === ',' || l === '.' ? komma : b; c.fillText(l, x + w / 2, 0); x += w; } c.restore(); };
    cijfers(krijt); if (golf) { c.save(); c.clip(ring, 'evenodd'); cijfers(inkt); c.restore(); }
    this.figuur(c, t, m, false, inn, veer); if (golf) { c.save(); c.clip(ring, 'evenodd'); if (krimp < .02) baar(vast(inkt), bd); this.figuur(c, t, m, true, 1, veer); c.restore(); }
    const naam = 'CaliCam'; c.font = '700 condensed 62px Archivo, sans-serif'; c.textAlign = 'left'; const lang = c.measureText(naam).width; c.save(); c.beginPath(); c.rect(0, 478, 390, 70); c.clip();
    for (let i = 0; i < naam.length; i++) { const q = uit(deel(t, va + .98 + i * .04, va + 1.5 + i * .04)); if (q <= 0) continue; c.fillStyle = vast(krijt, q); c.fillText(naam[i], 195 - lang / 2 + c.measureText(naam.slice(0, i)).width, 532 + 46 * (1 - q)); }
    c.restore();
  }
}
