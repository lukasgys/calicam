// Een mannetje per oefening, op een vel van 100 bij 100. Elk stuk begint met wat het is: h hoofd, d romp van opzij,
// v romp van voren, a arm, b been, B been dat naar achter staat, s waar je op steunt of aan hangt, p pijltje voor de beweging.
import { h } from './beeld.js';
export const FIGUREN = {
  HANDSTAND: 'h 55.5 77|d 48 66 49 43|b 49 42 49.5 24 50 8 50.6 2|a 48 67 47.4 80 48 92 54 93.5|s 24 96.5 76 96.5',
  HSPU: 'h 57 84|d 48 73 49 50|b 49 49 49.5 31 50 15 50.6 9|a 48 73 35 81 45 92 51 93.5|s 20 96.5 80 96.5|p 84 30 84 60',
  EENARM: 'h 60 77|v 50 66 50 45|b 47 44 38 28 28 13 25 7|b 53 44 62 28 72 13 75 7|a 48 67 48.5 80 49 92 44 93.5|a 58 66 70 61 82 57|s 26 96.5 74 96.5',
  TUCKLEVER: 'h 17 39|d 29 42 53 46|b 53 46 46 27 64 36 69 38|a 29 42 35 27 40 13|s 6 11 94 11',
  BACKLEVER: 'h 83 37|d 71 41 47 43|b 47 43 27 43 10 43 4 47|a 71 41 64 27 58 13|s 6 11 94 11',
  FRONTLEVER: 'h 17 38|d 29 41 53 43|b 53 43 73 43 90 42 95 37|a 29 41 36 27 42 13|s 6 11 94 11',
  HUMANFLAG: 'h 28 48|v 42 48 63 48|b 63 46 80 42 95 37 99 35|b 63 50 80 53 95 56 99 57|a 39 41 26 32 13 22|a 39 55 26 65 13 76|s 10 4 10 96',
  ELBOWLEVER: 'h 16 58|d 28 62 53 64|b 53 64 73 62 91 60 97 58|a 28 63 46 74 43 92 37 93.5|s 14 96.5 86 96.5',
  TUCKPLANCHE: 'h 15 56|d 27 60 51 51|b 51 52 47 71 65 72 70 74|a 27 60 31 76 36 92 30 93.5|s 12 96.5 86 96.5',
  PLANCHE: 'h 15 55|d 27 59 52 58|b 52 58 72 56 90 54 96 52|a 27 59 33 76 40 92 34 93.5|s 14 96.5 86 96.5',
  PLANK: 'h 13 64|d 25 70 50 76|b 50 76 70 81 88 87 89 93|a 25 70 25 91 11 92.5|s 4 96.5 97 96.5',
  LEGRAISE: 'h 51 34|d 42 41 43 66|b 43 67 63 65 81 63 86 58|a 42 41 41 27 42 13|s 12 11 88 11|p 73 94 73 77',
  LSIT: 'h 37 28|d 34 42 39 67|b 39 68 59 67 77 65 82 60|a 34 42 26 56 29 72|s 16 76 42 76|s 21 76 21 96|s 37 76 37 96|s 6 96.5 94 96.5',
  VSIT: 'h 24 33|d 26 46 40 68|b 40 69 55 53 69 38 73 33|a 26 46 20 60 25 72|s 12 76 38 76|s 17 76 17 96|s 33 76 33 96|s 6 96.5 94 96.5',
  CHINUP: 'h 50 14|v 50 36 50 58|b 47 59 46 77 47 92 45 97|b 53 59 54 77 53 92 55 97|a 42 36 37 49 43 27|a 58 36 63 49 57 27|s 8 27 92 27|p 82 82 82 54',
  PULLUP: 'h 50 14|v 50 36 50 58|b 47 59 46 77 47 92 45 97|b 53 59 54 77 53 92 55 97|a 42 35 27 45 19 27|a 58 35 73 45 81 27|s 4 27 96 27|p 82 88 82 60',
  MUSCLEUP: 'h 50 15|v 50 34 50 57|b 47 58 46 77 47 92 45 97|b 53 58 54 77 53 92 55 97|a 42 33 34 46 30 59|a 58 33 66 46 70 59|s 4 61 96 61|p 86 46 86 18',
  PUSHUP: 'h 12 69|d 24 74 49 78|b 49 78 69 82 88 87 89 93|a 24 74 38 69 30 91 24 93.5|s 4 96.5 97 96.5|p 66 34 66 60',
  DIP: 'h 50 20|v 50 40 50 62|b 47 63 46 80 47 92 45 97|b 53 63 54 80 53 92 55 97|a 42 39 27 36 26 55|a 58 39 73 36 74 55|s 15 58 35 58|s 65 58 85 58|s 20 58 20 96|s 80 58 80 96|p 95 26 95 50',
  SQUAT: 'h 53 31|d 47 44 35 68|b 35 69 59 72 47 91 57 93.5|a 47 44 61 48 75 45|s 14 96.5 86 96.5|p 90 58 90 86',
  PISTOL: 'h 53 31|d 47 44 35 68|B 35 69 57 75 46 91 56 93.5|b 35 69 56 65 75 62 79 56|a 47 44 61 48 75 45|s 14 96.5 86 96.5',
};
/** Bij deze oefeningen ga je naar beneden en weer omhoog. Bij de andere telt alleen omhoog. */
const OP_EN_NEER = ['HSPU', 'PUSHUP', 'DIP', 'SQUAT'];
/** Hoe dik een lijf is op elk punt, van schouder tot voet of hand. */
const ROMP = [5.2, 4.3], BEEN = [4.3, 3.2, 2.3, 1.6], ARM = [3.4, 2.6, 2, 1.4];
const n = (x) => +x.toFixed(2), baan = (l, dicht) => 'M' + l.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + (dicht ? 'z' : '');
/** De vier hoeken van een stuk dat smaller of breder wordt, altijd in dezelfde draairichting. */
function vlak([ax, ay], [bx, by], r1, r2) { const l = Math.hypot(bx - ax, by - ay), x = -(by - ay) / l, y = (bx - ax) / l; return [[ax - x * r1, ay - y * r1], [bx - x * r2, by - y * r2], [bx + x * r2, by + y * r2], [ax + x * r1, ay + y * r1]]; }
const rondje = ([x, y], r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0z`;
const lid = (p, dik, extra = 0) => p.slice(1).map((q, i) => baan(vlak(p[i], q, dik[i] + extra, dik[i + 1] + extra), true)).join('') + p.map((q, i) => rondje(q, dik[i] + extra)).join('');
const meng = (a, b) => '#' + [1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
const bewaard = new Map();
/** Rond hoofd en armen loopt een randje in grond, zodat ze los komen van het lijf. */
function teken(id, kleur, grond) {
  const stukken = FIGUREN[id].split('|').map((s) => { const l = s.slice(2).split(' ').map(Number); return [s[0], Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i], l[2 * i + 1]])]; }).sort((a, b) => 'spBdvbah'.indexOf(a[0]) - 'spBdvbah'.indexOf(b[0])); // van achter naar voren
  const vol = (d, k) => h('path', { d, fill: k }), lijn = (d, w, a = 1) => h('path', { d, fill: 'none', stroke: kleur, 'stroke-width': w, 'stroke-opacity': a, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  return stukken.map(([s, p]) => {
    if (s === 'h') return [vol(rondje(p[0], 7.7), grond), vol(rondje(p[0], 6.6), kleur)];
    if (s === 's') return lijn(baan(p), 3, .5);
    if (s === 'p') { const x = p[0][0], b = Math.min(p[0][1], p[1][1]), o = Math.max(p[0][1], p[1][1]); return lijn(baan([[x, b], [x, o]]) + baan([[x - 4.5, b + 5], [x, b], [x + 4.5, b + 5]]) + (OP_EN_NEER.includes(id) ? baan([[x - 4.5, o - 5], [x, o], [x + 4.5, o - 5]]) : ''), 2.6, .6); }
    if (s === 'v') return h('path', { d: baan(vlak(p[0], p[1], 7.5, 3.6), true), fill: kleur, stroke: kleur, 'stroke-width': 6, 'stroke-linejoin': 'round' });
    if (s === 'd') return vol(lid(p, ROMP), kleur);
    if (s === 'a') return [vol(lid(p.slice(1), ARM.slice(1), 1.1), grond), vol(lid(p, ARM), kleur)];
    return vol(lid(p, BEEN), s === 'B' ? meng(grond, kleur) : kleur);
  });
}
export const Figuur = (o, maat, css = '', kleur = '#EFF0EA', grond = '#1D2224') => {
  const s = [o.id, kleur, grond].join(); if (!bewaard.has(s)) bewaard.set(s, () => teken(o.id, kleur, grond));
  return h('svg', { viewBox: '-2 -2 104 104', 'aria-hidden': 'true', style: `width:${maat}px;height:${maat}px;flex:none;${css}` }, bewaard.get(s)());
};
