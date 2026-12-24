// Maakt een QR-code van een korte tekst, en leest er een uit een beeld. Safari kan dat zelf niet.
// Enkel versie 1 en 2 met de laagste foutcorrectie: daar past calicam:naam altijd in.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const maal = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0), deel = (a, b) => (a ? EXP[(LOG[a] + 255 - LOG[b]) % 255] : 0);
const DATA = { 21: [19, 7], 25: [34, 10] };
const MASKER = [(y, x) => (y + x) % 2 === 0, (y) => y % 2 === 0, (y, x) => x % 3 === 0, (y, x) => (y + x) % 3 === 0, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2 === 0, (y, x) => (y * x) % 2 + (y * x) % 3 === 0, (y, x) => ((y * x) % 2 + (y * x) % 3) % 2 === 0, (y, x) => ((y + x) % 2 + (y * x) % 3) % 2 === 0];
function vorm(m) { let d = (1 << 3 | m) << 10, r = d; for (let i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0x537 << (i - 10); return (d | r) ^ 0x5412; }
/** Waar de vaste patronen staan. */
function vast(n) {
  const f = Array.from({ length: n }, () => Array(n).fill(null)), zet = (y, x, w) => { if (y >= 0 && x >= 0 && y < n && x < n) f[y][x] = w; };
  for (const [by, bx] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const r = Math.max(Math.abs(y - 3), Math.abs(x - 3)); zet(by + y, bx + x, r !== 2 && r < 4); }
  if (n === 25) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) f[18 + y][18 + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1;
  for (let i = 8; i < n - 8; i++) f[6][i] = f[i][6] = i % 2 === 0;
  return f;
}
const VORMPLEK = (n) => [Array.from({ length: 15 }, (_, i) => (i < 6 ? [8, i] : i === 6 ? [8, 7] : i === 7 ? [8, 8] : i === 8 ? [7, 8] : [14 - i, 8])), Array.from({ length: 15 }, (_, i) => (i < 7 ? [n - 1 - i, 8] : [8, n - 15 + i]))];
/** De vakjes met gegevens, in de volgorde waarin ze gelezen worden. */
function* route(n) { const f = vast(n), bezet = new Set(VORMPLEK(n).flat().map(([y, x]) => y * n + x)); bezet.add((n - 8) * n + 8); let op = true; for (let r = n - 1; r > 0; r -= 2) { if (r === 6) r = 5; for (let i = 0; i < n; i++) for (const x of [r, r - 1]) { const y = op ? n - 1 - i : i; if (f[y][x] === null && !bezet.has(y * n + x)) yield [y, x]; } op = !op; } }
function streng(m) { // hoe rommelig het patroon is: lager leest beter
  const n = m.length; let s = 0, zwart = 0;
  for (const r of [m, m.map((_, i) => m.map((q) => q[i]))]) for (const rij of r) { let l = 0; for (let i = 0; i < n; i++) { l = i && rij[i] === rij[i - 1] ? l + 1 : 1; if (l === 5) s += 3; else if (l > 5) s++; } const t = rij.map((b) => (b ? 1 : 0)).join(''); s += 40 * ((t.match(/(?=10111010000|00001011101)/g) ?? []).length); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { zwart += m[y][x] ? 1 : 0; if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; }
  return s + 10 * Math.floor(Math.abs(zwart / n / n * 20 - 10));
}
/** De code als rijen van zwart (waar) en wit. */
export function qr(tekst) {
  const b = new TextEncoder().encode(tekst), n = b.length <= 17 ? 21 : 25, [d, e] = DATA[n]; if (b.length > d - 2) throw new Error('te lang');
  let bits = '0100' + b.length.toString(2).padStart(8, '0') + [...b].map((x) => x.toString(2).padStart(8, '0')).join('') + '0000'; bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const w = bits.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; w.length < d; i++) w.push(i % 2 ? 0x11 : 0xec);
  let g = [1]; for (let i = 0; i < e; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= maal(c, EXP[i]); }); g = h; }
  const r = [...w, ...Array(e).fill(0)]; for (let i = 0; i < d; i++) { const c = r[i]; if (c) g.forEach((x, j) => { r[i + j] ^= maal(x, c); }); }
  const alles = [...w, ...r.slice(d)].map((x) => x.toString(2).padStart(8, '0')).join('');
  return MASKER.map((f, m) => { const u = vast(n); let i = 0; for (const [y, x] of route(n)) u[y][x] = (alles[i++] === '1') !== f(y, x); const v = vorm(m); for (const p of VORMPLEK(n)) p.forEach(([y, x], j) => { u[y][x] = !!(v >> (14 - j) & 1); }); u[n - 8][8] = true; return u; }).map((u) => [streng(u), u]).reduce((a, b2) => (b2[0] < a[0] ? b2 : a))[1];
}

/** Herstelt fouten in de woorden. Niets als het er te veel zijn. */
function herstel(w, e) {
  const syn = Array.from({ length: e }, (_, i) => w.reduce((a, c) => maal(a, EXP[i]) ^ c, 0)); if (syn.every((x) => !x)) return w;
  let c = [1], b = [1], l = 0, m = 1, bb = 1;
  for (let k = 0; k < e; k++) { let d = syn[k]; for (let i = 1; i <= l; i++) d ^= maal(c[i] ?? 0, syn[k - i]); if (!d) { m++; continue; } const t = [...c], f = deel(d, bb); b.forEach((x, i) => { c[i + m] = (c[i + m] ?? 0) ^ maal(f, x); }); for (let i = 0; i < c.length; i++) c[i] ??= 0; if (2 * l <= k) { l = k + 1 - l; b = t; bb = d; m = 1; } else m++; }
  if (l > e / 2) return null; const n = w.length, uit = [...w], omega = Array.from({ length: e }, (_, i) => { let s = 0; for (let j = 0; j <= i; j++) s ^= maal(c[j] ?? 0, syn[i - j]); return s; }), op = (p, x) => p.reduceRight((a, q) => maal(a, x) ^ q, 0); let gevonden = 0;
  for (let i = 0; i < n; i++) { const xi = EXP[(255 - i) % 255]; if (op(c, xi)) continue; gevonden++; let onder = 0; for (let j = 1; j < c.length; j += 2) { let p = c[j]; for (let q = 1; q < j; q++) p = maal(p, xi); onder ^= p; } if (!onder) return null; uit[n - 1 - i] ^= maal(EXP[i % 255], deel(op(omega, xi), onder)); }
  return gevonden === l && Array.from({ length: e }, (_, i) => uit.reduce((a, x) => maal(a, EXP[i]) ^ x, 0)).every((x) => !x) ? uit : null;
}
function ontcijfer(m) {
  const n = m.length, [d, e] = DATA[n], bitjes = (x) => { let s = 0; for (; x; x &= x - 1) s++; return s; }; let beste = [9, 0];
  for (const p of VORMPLEK(n)) { const v = p.reduce((a, [y, x]) => a << 1 | (m[y][x] ? 1 : 0), 0); for (let k = 0; k < 8; k++) { const f = bitjes(v ^ vorm(k)); if (f < beste[0]) beste = [f, k]; } }
  if (beste[0] > 3) return null; let t = ''; for (const [y, x] of route(n)) t += m[y][x] !== MASKER[beste[1]](y, x) ? '1' : '0';
  const w = herstel(t.slice(0, (d + e) * 8).match(/.{8}/g).map((x) => parseInt(x, 2)), e); if (!w) return null;
  const b = w.slice(0, d).map((x) => x.toString(2).padStart(8, '0')).join(''); if (b.slice(0, 4) !== '0100') return null; const lang = parseInt(b.slice(4, 12), 2); if (lang > d - 2) return null;
  return new TextDecoder().decode(Uint8Array.from({ length: lang }, (_, i) => parseInt(b.slice(12 + i * 8, 20 + i * 8), 2)));
}
/** Zoekt een code in een beeld { data, width, height } en geeft de tekst terug, of niets. */
export function leesQr({ data, width: b, height: h }) {
  const grijs = new Uint8Array(b * h); for (let i = 0; i < grijs.length; i++) grijs[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 151 + data[i * 4 + 2] * 28) >> 8;
  const som = new Uint32Array((b + 1) * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < b; x++) { r += grijs[y * b + x]; som[(y + 1) * (b + 1) + x + 1] = som[y * (b + 1) + x + 1] + r; } }
  const R = Math.max(8, Math.round(Math.min(b, h) / 12)), z = new Uint8Array(b * h); // zwart als het donkerder is dan de omgeving
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1); for (let x = 0; x < b; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(b, x + R + 1), s = som[y1 * (b + 1) + x1] - som[y0 * (b + 1) + x1] - som[y1 * (b + 1) + x0] + som[y0 * (b + 1) + x0]; z[y * b + x] = grijs[y * b + x] * (y1 - y0) * (x1 - x0) < s * .9 ? 1 : 0; } }
  const zwart = (x, y) => x >= 0 && y >= 0 && x < b && y < h && z[(y | 0) * b + (x | 0)] === 1;
  const klopt = (l) => { const u = (l[0] + l[1] + l[2] + l[3] + l[4]) / 7; return u >= 1 && Math.abs(l[0] - u) < u * .7 && Math.abs(l[1] - u) < u * .7 && Math.abs(l[2] - 3 * u) < u * 1.7 && Math.abs(l[3] - u) < u * .7 && Math.abs(l[4] - u) < u * .7; };
  /** Loopt door het midden langs een richting en geeft het echte midden en de lengte. */
  const kruis = (cx, cy, dx, dy) => { const l = [0, 0, 0, 0, 0], loop = (s, begin) => { let k = begin, i = 2; for (;;) { const w = zwart(cx + s * k * dx, cy + s * k * dy); if (w !== (i % 2 === 0)) { i += s; if (i < 0 || i > 4) break; if (w !== (i % 2 === 0)) break; } l[i]++; k++; if (k > Math.max(b, h)) break; } return k; }; const a = loop(1, 0), c = loop(-1, 1); if (!klopt(l)) return null; const m = ((a - 1 - l[4] - l[3]) - (c - 1 - l[0] - l[1])) / 2; return { x: cx + m * dx, y: cy + m * dy, u: (a + c - 1) / 7 }; };
  const punten = [];
  for (let y = 0; y < h; y += 2) { let l = [0, 0, 0, 0, 0], kleur = 0; for (let x = 0; x <= b; x++) { const w = x < b ? z[y * b + x] : 2; if (w === kleur) { l[4]++; continue; } if (kleur === 1 && klopt(l)) { const mx = x - l[4] - l[3] - l[2] / 2, v = kruis(Math.floor(mx), y, 0, 1), k = v && kruis(Math.floor(mx), Math.round(v.y), 1, 0); if (k) { const u = (k.u + v.u) / 2, p = punten.find((q) => Math.hypot(q.x - k.x, q.y - v.y) < 3 * u); if (p) p.n++; else punten.push({ x: k.x + .5, y: v.y + .5, u, n: 1 }); } } l = [...l.slice(1), 1]; kleur = w; } }
  const kan = punten.filter((p) => p.n > 1 || p.u < 3).sort((a, c) => c.n - a.n).slice(0, 7), stand = (a, c) => Math.hypot(a.x - c.x, a.y - c.y), drietal = [];
  for (let i = 0; i < kan.length; i++) for (let j = i + 1; j < kan.length; j++) for (let k = j + 1; k < kan.length; k++) { let [a, p, q] = [kan[i], kan[j], kan[k]]; const d = [[stand(p, q), a, p, q], [stand(a, q), p, a, q], [stand(a, p), q, a, p]].sort((x, y) => y[0] - x[0])[0]; [, a, p, q] = d; const r1 = stand(a, p), r2 = stand(a, q), u = (a.u + p.u + q.u) / 3; if (Math.max(r1, r2) / Math.min(r1, r2) > 1.6 || Math.max(a.u, p.u, q.u) / Math.min(a.u, p.u, q.u) > 1.8) continue; if ((p.x - a.x) * (q.y - a.y) - (p.y - a.y) * (q.x - a.x) < 0) [p, q] = [q, p]; drietal.push([Math.abs(d[0] / Math.hypot(r1, r2) - 1), a, p, q, (r1 + r2) / 2 / u + 7]); }
  for (const [fout, a, p, q, schat] of drietal.sort((x, y) => x[0] - y[0]).slice(0, 12)) { if (fout > .3) continue;
    for (const n of schat < 23 ? [21, 25] : [25, 21]) {
      // Kijk je schuin, dan ligt de vierde hoek ergens anders. Zoek de plek waar de vaste patronen het best kloppen.
      const f = vast(n), vaste = f.flatMap((r, y) => r.flatMap((w, x) => (w === null ? [] : [[x + .5, y + .5, w]]))), ex = [(p.x - a.x) / (n - 7), (p.y - a.y) / (n - 7)], ey = [(q.x - a.x) / (n - 7), (q.y - a.y) / (n - 7)], kans = [];
      for (let dy = -7; dy <= 7; dy += .5) for (let dx = -7; dx <= 7; dx += .5) {
        const W = kaart([[3.5, 3.5], [n - 3.5, 3.5], [3.5, n - 3.5], [n - 3.5, n - 3.5]], [a, p, q, { x: p.x + q.x - a.x + dx * ex[0] + dy * ey[0], y: p.y + q.y - a.y + dx * ex[1] + dy * ey[1] }]); if (!W) continue;
        let goed = 0; for (const [x, y, w] of vaste) { const v = W(x, y); if (zwart(v.x, v.y) === w) goed++; } if (goed > vaste.length * .8) kans.push([goed - Math.hypot(dx, dy) * .3, W]);
      }
      for (const [, W] of kans.sort((x, y) => y[0] - x[0]).slice(0, 40)) {
        const t = ontcijfer(f.map((r, y) => r.map((_, x) => { let z2 = 0; for (const [ox, oy] of [[.5, .5], [.3, .5], [.7, .5], [.5, .3], [.5, .7]]) { const v = W(x + ox, y + oy); z2 += zwart(v.x, v.y) ? 1 : 0; } return z2 > 2; }))); if (t !== null) return t;
      }
    } }
  return null;
}
/** Perspectief: vier punten van het ene vlak naar het andere. */
function kaart(van, naar) {
  const m = []; van.forEach(([x, y], i) => { const { x: X, y: Y } = naar[i]; m.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X], [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]); });
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i; r < 8; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]]; if (Math.abs(m[i][i]) < 1e-9) return null; for (let r = 0; r < 8; r++) if (r !== i) { const f = m[r][i] / m[i][i]; for (let k = i; k < 9; k++) m[r][k] -= f * m[i][k]; } }
  const k = m.map((r, i) => r[8] / r[i]); return (x, y) => { const w = k[6] * x + k[7] * y + 1; return { x: (k[0] * x + k[1] * y + k[2]) / w, y: (k[3] * x + k[4] * y + k[5]) / w }; };
}
