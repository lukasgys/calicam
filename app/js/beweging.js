// Het mannetje van de beginanimatie: sprong, tuck, front lever. De baar ligt op hoogte 0 en de grond op 105.
const { sin, cos, exp, sqrt, max, min, hypot, atan2, PI, floor } = Math;
/** Van 0 naar 1 terwijl t van a naar b gaat. */
export const deel = (t, a, b) => min(1, max(0, (t - a) / (b - a)));
/** Zacht vertrekken en zacht aankomen. */
export const zacht = (t) => t * t * t * (t * (6 * t - 15) + 10);
export const tussen = (a, b, t) => a + (b - a) * t;
export const Pt = (x, y) => ({ x, y });
const GRAAD = PI / 180, EIND = 6;

/** Tijd, heup x, heup y, romp in graden, armhoek (0 hangt, 180 is boven het hoofd), voet y, voet x, hiel plat. */
const HOUDINGEN = [
  [-.4, -14, 65.9, 3, 8, 102.5, -13.5, 1], [0, -14, 65.9, 3, 8, 102.5, -13.5, 1], [.5, -22, 81.5, 41, -52, 102.5, -13.5, 1], [.62, -18, 76, 31, 10, 102.5, -13.5, 1],
  [.78, -9.6, 62.5, 7, 138, 99.4, -13, .45], [1.02, -3.2, 50.2, 1, 178, 86.6, -9.5, 0], [1.3, -1, 49.4, 0, 180, 86, -8, 0],
];
function spoor(t) {
  let i = 1; while (i < HOUDINGEN.length - 3 && t >= HOUDINGEN[i + 1][0]) i++;
  const [o, a, b, c] = HOUDINGEN.slice(i - 1, i + 3), h = b[0] - a[0], u = deel(t, a[0], b[0]);
  const helling = (p, q, r, j) => { const d1 = (q[j] - p[j]) / (q[0] - p[0]), d2 = (r[j] - q[j]) / (r[0] - q[0]); return d1 * d2 <= 0 ? 0 : (d1 * (r[0] - q[0]) + d2 * (q[0] - p[0])) / (r[0] - p[0]); };
  return Array.from({ length: 7 }, (_, k) => { const j = k + 1; return a[j] * (1 + 2 * u) * (1 - u) * (1 - u) + helling(o, a, b, j) * h * u * (1 - u) * (1 - u) + b[j] * u * u * (3 - 2 * u) + helling(a, b, c, j) * h * u * u * (u - 1); });
}
/** Heup, romp, hand, voet, andere voet, nek, plat, hand om de baar. */
function ruw(t) {
  const [x, y, romp0, arm0, voetY, voetX, plat] = spoor(t), r = romp0 * GRAAD, a = arm0 * GRAAD, pak = zacht(deel(t, .84, 1.02));
  const losX = x + sin(r) * 24 + sin(a) * 24.8, losY = y - cos(r) * 24 + cos(a) * 24.8;
  const q1 = [x, y, romp0, tussen(losX, 0, pak), tussen(losY, 1, pak), voetX + .5, voetY, voetX - 2.5, voetY - .4 * (1 - plat), 1.5, plat, pak];
  const w = zacht(deel(t, .92, 1.16)); if (w === 0) return q1;
  const romp = tussen(1, -90, zacht(deel(t, 1.06, 2.06))), arm = tussen(-2, -21, zacht(deel(t, 1.02, 2.1))) * GRAAD;
  const hx = sin(arm) * 25.1 - sin(romp * GRAAD) * 24, hy = 1 + cos(arm) * 25.1 + cos(romp * GRAAD) * 24;
  // eerst de knieën naar de borst, en zonder stop de benen strekken
  const voet = (later, uit) => { const strek = zacht(deel(t - later, 1.78, 2.42)), b = tussen(tussen(-9 + uit, 130, zacht(deel(t - later, 1.02, 1.86))), 90, strek) * GRAAD, l = tussen(tussen(37, 15.5, zacht(deel(t - later, 1.02, 1.72))), 37, strek); return [hx + sin(b) * l, hy + cos(b) * l]; };
  const q2 = [hx, hy, romp, 0, 1, ...voet(0, 0), ...voet(.03, -4), .9, 0, 1];
  return q1.map((v, i) => tussen(v, q2[i], w));
}
let tabel = null;
/** Alles een keer uitgerekend, honderd keer per seconde, zodat het tekenen vlot gaat. Een fijn filter strijkt de overgangen glad. */
export function bereid() {
  if (tabel) return tabel;
  const rand = 6, n = EIND * 100, los = Array.from({ length: n + 1 + 2 * rand }, (_, i) => ruw((i - rand) / 100)), zeef = Array.from({ length: 7 }, (_, i) => exp(-((i - 3) ** 2) / 4.5)), som = zeef.reduce((a, b) => a + b);
  return tabel = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: 12 }, (_, k) => zeef.reduce((s, z, j) => s + los[i + rand + (j - 3) * 2][k] * z, 0) / som));
}
function knik(a, b, l1, l2, kant) {
  const d = hypot(b.x - a.x, b.y - a.y) || 1, lang = l1 + l2, vrij = lang * .93;
  const m = d < vrij ? d : vrij + (lang - vrij) * (1 - exp(-(d - vrij) / (lang - vrij))) * .995; // nooit helemaal op slot, dan verspringt er niets
  const dx = (b.x - a.x) / d, dy = (b.y - a.y) / d, x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), y = sqrt(max(0, l1 * l1 - x * x)) * kant;
  return [Pt(a.x + dx * x - dy * y, a.y + dy * x + dx * y), Pt(a.x + dx * m, a.y + dy * m)];
}
const richting = (a, b) => atan2(b.y - a.y, b.x - a.x), stap = (p, h, l) => Pt(p.x + cos(h) * l, p.y + sin(h) * l);
export function lijf(t) {
  const tab = bereid(), plaats = min(EIND - .02, max(0, t)) * 100, i = floor(plaats), rest = plaats - i, q = tab[i].map((v, k) => tussen(v, tab[i + 1][k], rest));
  const r = q[2] * GRAAD, heup = Pt(q[0], q[1]), omX = sin(r), omY = -cos(r), adem = sin(t * 5) * .22 * zacht(deel(t, 2.5, 3.1)), schouder = Pt(q[0] + omX * 24, q[1] + omY * 24 + adem);
  const [elleboog, pols] = knik(schouder, Pt(q[3], q[4]), 12.6, 12.6, 1);
  const been = (v) => { const [knie, enkel] = knik(heup, v, 18.8, 18.4, -1 + .98 * zacht(deel(t, 1.95, 2.45))), lucht = richting(knie, enkel); let d = -lucht; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return [heup, knie, enkel, stap(enkel, lucht + (d + .18) * q[10], 6.6)]; };
  return { hoofd: Pt(schouder.x + omX * 11.2 + cos(r) * q[9], schouder.y + omY * 11.2 + sin(r) * q[9]), romp: [schouder, Pt((schouder.x + q[0]) / 2, (schouder.y + q[1]) / 2), heup], achter: been(Pt(q[5], q[6])), voor: been(Pt(q[7], q[8])), arm: [schouder, elleboog, pols, stap(pols, richting(elleboog, pols), tussen(5.5, 2.4, q[11]))] };
}
