// Tekent de tijd en het logo op je video, en maakt video's klein genoeg voor Samen.
import { Muxer, ArrayBufferTarget } from '../lib/mp4-muxer.mjs';
import { kanCoderen, S } from './opname.js';
import { leesVideo, elkBeeld } from './mp4.js';
import { NA } from './regels.js';
import { LOGO } from './symbolen.js';
import { logboek } from './kluis.js';
const LINKS = .03, ONDER = .03;
const boven = (b, h) => (h > b ? .1 : .02); // bij een staande video blijft de bovenrand vrij, want daar zet Instagram je naam
export const LANGST = 100;
/** Zo groot mag een video van zoveel seconden in Samen worden. Klein spaart data, maar een lange video krijgt meer. */
export const grens = (s) => Math.trunc(1.2e6 + 8e5 * Math.min(1, Math.max(0, (s - 30) / (LANGST - 30))));
/** De korte kant van het beeld en de bits per seconde waarmee een video past. */
export function klein(s, deel = 1) { const bits = Math.min(1.5e6, grens(s) * 8 * .85 / Math.max(1, s)) * deel; return [bits > 1.1e6 ? 720 : bits > 2e5 ? 540 : 360, Math.trunc(bits)]; }
/** De teller op de video: 0 tijdens de aanloop, daarna je tijd, en die blijft staan. */
export const stand = (t, voor, duur) => (t - voor >= duur ? duur : Math.trunc(Math.min(duur, Math.max(0, t - voor)) * 10 + 1e-6) / 10);
const standVan = (p, t) => (p.oefening.telt ? p.tikken.filter((x) => x <= t - p.voor + 1e-3).length : stand(t, p.voor, p.duur));

/** Schrijft elk cijfer in een even breed vakje, zodat de tijd niet verspringt. */
function cijfers(c, tekst, x, y) { const b = Math.max(...'0123456789'.split('').map((d) => c.measureText(d).width)); for (const t of tekst) { const w = c.measureText(t).width, v = /\d/.test(t) ? b : w; c.fillText(t, x + (v - w) / 2, y); x += v; } return x; }
function kleineTekst(c, t, x, y, maat) { c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = maat * .4; c.shadowOffsetY = 0; for (let i = 0; i < 3; i++) c.fillText(t, x, y); }
export const lettersKlaar = () => Promise.all(['800 extra-condensed 100px Archivo', '600 30px Archivo', '700 30px Archivo'].map((f) => document.fonts.load(f)));
export function tekenOpdruk(c, b, h, p, score, { tijd, logo }) {
  const smal = Math.min(b, h), rand = smal * .04, o = p.oefening; c.save(); c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
  if (tijd) {
    const g = smal * .25, k = smal * .052, x = smal * LINKS + rand, y = h * boven(b, h) + rand + g * .74;
    c.font = `800 extra-condensed ${g}px Archivo`; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = g * .1; c.shadowOffsetY = g * .02; cijfers(c, o.cijfer(score), x, y);
    c.font = `600 ${k}px Archivo`; kleineTekst(c, o.naam, x, y + g * .15 + k * 1.2, k);
  }
  if (logo) {
    const t = smal * .055, m = smal * .085, r = smal * .025; c.font = `700 ${t}px Archivo`; const lang = c.measureText('CaliCam').width, x = b - smal * LINKS - r - lang - m * 1.2, y = h * (1 - ONDER) - r - m;
    c.save(); c.translate(x, y); c.scale(m / 100, m / 100); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = t * .3; LOGO(c, '#fff'); c.restore(); kleineTekst(c, 'CaliCam', x + m * 1.2, y + m * .5 + t * .35, t);
  }
  c.restore();
}

let nu = 0;
export const stopDeel = () => { nu++; };
async function zetOm(blob, { teken, maat, bits, fps }, vordering) {
  const ik = ++nu, v = await leesVideo(blob), s = maat ? Math.min(1, maat / Math.min(v.breed, v.hoog)) : 1, b = Math.round(v.breed * s / 2) * 2, h = Math.round(v.hoog * s / 2) * 2, live = !bits;
  const conf = await kanCoderen(b, h, bits ?? 8e6, fps ?? 30, live); if (!conf) throw new Error('coderen kan niet');
  const doel = new ArrayBufferTarget(), mux = new Muxer({ target: doel, video: { codec: 'avc', width: b, height: h, frameRate: 600 }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' }); let fout = null, sleutel = -9, vorige = -9, n = 0;
  const enc = new VideoEncoder({ output: (c, m) => { try { const data = new Uint8Array(c.byteLength); c.copyTo(data); mux.addVideoChunkRaw(data, c.type, c.timestamp, c.duration ?? Math.round(S / 30), m); } catch (e) { fout ??= e; } }, error: (e) => { fout ??= e; } }); enc.configure(conf);
  const d = Object.assign(document.createElement('canvas'), { width: b, height: h }), c = d.getContext('2d', { alpha: false });
  try {
    await elkBeeld(v, 0, v.beelden.length, async (f) => {
      if (fout) throw fout; const t = f.timestamp / S; vordering?.(Math.min(99, Math.round(++n / v.beelden.length * 100)));
      if (fps && t - vorige < 1 / fps - .008) return; vorige = t;
      c.drawImage(f, 0, 0, b, h); teken?.(c, b, h, t);
      const u = new VideoFrame(d, { timestamp: f.timestamp }), keyFrame = t - sleutel >= 2; if (keyFrame) sleutel = t; enc.encode(u, { keyFrame }); u.close();
      while (enc.encodeQueueSize > 4 && !fout) await new Promise((r) => setTimeout(r, 2));
    }, () => ik !== nu);
    await enc.flush(); if (fout) throw fout; mux.finalize();
  } finally { if (enc.state !== 'closed') enc.close(); }
  return new Blob([doel.buffer], { type: 'video/mp4' });
}
/** Een kopie van je video met de tijd en het logo erin. */
export async function maakDeelvideo(blob, p, wat, vordering) { await lettersKlaar(); const t0 = performance.now(), u = await zetOm(blob, { teken: (c, b, h, t) => tekenOpdruk(c, b, h, p, standVan(p, t), wat) }, vordering); logboek.schrijf(`DEELVIDEO klaar na ${((performance.now() - t0) / 1000).toFixed(1)} s, ${(u.size / 1e6).toFixed(1)} MB`); return u; }
/** Maakt je video klein genoeg voor Samen. De tijd staat er niet in, die toont de app er zelf bij. */
export async function verklein(blob, p, vordering) {
  const lang = p.voor + p.duur + NA;
  for (const deel of [1, .5, .25]) { const [maat, bits] = klein(lang, deel), u = await zetOm(blob, { maat, bits, fps: lang > 30 ? 15 : null }, vordering); if (u.size <= grens(lang)) return u; logboek.schrijf(`video nog te groot: ${u.size}`); }
  throw new Error('video blijft te groot');
}
/** Het voorbeeld: de foto met alles erop. */
export async function voorbeeld(url, p, wat) { await lettersKlaar(); const i = new Image(); i.src = url; await i.decode(); const d = Object.assign(document.createElement('canvas'), { width: i.naturalWidth, height: i.naturalHeight }), c = d.getContext('2d'); c.drawImage(i, 0, 0); tekenOpdruk(c, d.width, d.height, p, p.oefening.telt ? p.tikken.length : p.duur, wat); return d.toDataURL('image/jpeg', .9); }
