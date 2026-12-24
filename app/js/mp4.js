// Leest een video die we zelf maakten: waar elk beeld staat en hoe het gecodeerd is.
import { S } from './opname.js';
/** Wacht niet eeuwig: Safari laat soms niets meer horen. */
export const binnen = (werk, ms, wat) => { let k; return Promise.race([werk, new Promise((_, mis) => { k = setTimeout(() => mis(new Error(`${wat} duurt te lang`)), ms); })]).finally(() => clearTimeout(k)); };
const naam = (v, i) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3));
function* dozen(v, van, tot) { for (let i = van; i + 8 <= tot;) { let n = v.getUint32(i), k = 8; if (n === 1) { n = Number(v.getBigUint64(i + 8)); k = 16; } if (n < 8) return; yield { naam: naam(v, i + 4), in: i + k, uit: i + n }; i += n; } }
const zoek = (v, van, tot, ...pad) => { for (const d of dozen(v, van, tot)) if (d.naam === pad[0]) return pad.length === 1 ? d : zoek(v, d.in, d.uit, ...pad.slice(1)); return null; };

export async function leesVideo(blob) {
  let moov = null;
  for (let i = 0; i + 16 <= blob.size;) { const k = new DataView(await blob.slice(i, i + 16).arrayBuffer()); let n = k.getUint32(0); if (n === 1) n = Number(k.getBigUint64(8)); if (n < 8) break; if (naam(k, 4) === 'moov') { moov = new DataView(await blob.slice(i, i + n).arrayBuffer()); break; } i += n; }
  if (!moov) throw new Error('geen video');
  const mdia = zoek(moov, 8, moov.byteLength, 'trak', 'mdia'), mdhd = zoek(moov, mdia.in, mdia.uit, 'mdhd'), stbl = zoek(moov, mdia.in, mdia.uit, 'minf', 'stbl'), t = (x) => zoek(moov, stbl.in, stbl.uit, x);
  const schaal = moov.getUint32(mdhd.in + (moov.getUint8(mdhd.in) === 1 ? 20 : 12)), u = (i) => moov.getUint32(i);
  const stsd = t('stsd'), entry = stsd.in + 8, breed = moov.getUint16(entry + 32), hoog = moov.getUint16(entry + 34), avcC = zoek(moov, entry + 86, entry + u(entry), 'avcC');
  const description = new Uint8Array(moov.buffer.slice(avcC.in, avcC.uit)), codec = 'avc1.' + [1, 2, 3].map((i) => description[i].toString(16).padStart(2, '0')).join('');
  const stsz = t('stsz'), vast = u(stsz.in + 4), n = u(stsz.in + 8), maat = (i) => vast || u(stsz.in + 12 + 4 * i);
  const tijden = []; { const d = t('stts'); let nu = 0; for (let e = 0; e < u(d.in + 4); e++) for (let k = u(d.in + 8 + 8 * e), l = u(d.in + 12 + 8 * e); k-- > 0; nu += l) tijden.push(nu / schaal); }
  const sleutels = new Set(); { const d = t('stss'); if (d) for (let e = 0; e < u(d.in + 4); e++) sleutels.add(u(d.in + 8 + 4 * e) - 1); else for (let i = 0; i < n; i++) sleutels.add(i); }
  const co = t('stco') ?? t('co64'), groot = co.naam === 'co64', plek = (i) => (groot ? Number(moov.getBigUint64(co.in + 8 + 8 * i)) : u(co.in + 8 + 4 * i)), aantal = u(co.in + 4), sc = t('stsc'), beelden = [];
  for (let c = 0, e = 0, i = 0; c < aantal; c++) { while (e + 1 < u(sc.in + 4) && u(sc.in + 8 + 12 * (e + 1)) <= c + 1) e++; let p = plek(c); for (let k = u(sc.in + 12 + 12 * e); k-- > 0 && i < n; i++) { beelden.push({ plek: p, maat: maat(i), t: tijden[i], sleutel: sleutels.has(i) }); p += maat(i); } }
  return { breed, hoog, beelden, duur: beelden.at(-1)?.t ?? 0, config: { codec, codedWidth: breed, codedHeight: hoog, description }, stuk: async (b) => new EncodedVideoChunk({ type: b.sleutel ? 'key' : 'delta', timestamp: Math.round(b.t * S), data: await blob.slice(b.plek, b.plek + b.maat).arrayBuffer() }) };
}

/** Speelt een video beeld per beeld af, zo snel als het kan. doe krijgt elk beeld; daarna wordt het opgeruimd. */
export async function elkBeeld(v, van, tot, doe, stop = () => false) {
  let fout = null, rij = Promise.resolve(), open = 0, klaar = 0, sinds = performance.now();
  const dec = new VideoDecoder({ output: (f) => { open++; rij = rij.then(async () => { try { if (!fout) await doe(f); } catch (e) { fout ??= e; } finally { f.close(); open--; klaar++; sinds = performance.now(); } }); }, error: (e) => { fout ??= e; } });
  try {
    dec.configure(v.config);
    for (let i = van; i < tot; i++) {
      if (fout) throw fout; if (stop()) throw new Error('gestopt');
      dec.decode(await v.stuk(v.beelden[i])); while ((dec.decodeQueueSize > 4 || open > 3) && !fout) { if (performance.now() - sinds > 6000) throw new Error(`beeld ${klaar} van ${tot - van} komt niet`); await new Promise((r) => setTimeout(r, 2)); }
    }
    await binnen(dec.flush(), 6000, `laatste beelden (${klaar} van ${tot - van})`); await rij; if (fout) throw fout;
  } finally { if (dec.state !== 'closed') dec.close(); }
}

/** Het beeld op een bepaalde seconde, als kleine foto. */
export async function fotoOp(blob, t, groot = 1200, log) {
  try { return await fotoUit(blob, t, groot); } catch (e) { log?.(`foto via omweg: ${e?.message}`); return binnen(fotoSpeler(blob, t, groot), 8000, 'foto'); }
}
/** De omweg: de gewone videospeler van de telefoon naar die seconde sturen. */
async function fotoSpeler(blob, t, groot) {
  const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(blob) }), tot = (n) => new Promise((ok, mis) => { v.addEventListener(n, ok, { once: true }); v.addEventListener('error', () => mis(new Error(v.error?.message || 'video opent niet')), { once: true }); });
  try {
    const open = tot('loadeddata'); v.load(); await open; const daar = tot('seeked'); v.currentTime = Math.min(Math.max(t, .01), Math.max(.01, v.duration - .05)); await daar;
    const s = Math.min(1, groot / Math.max(v.videoWidth, v.videoHeight)), d = Object.assign(document.createElement('canvas'), { width: Math.round(v.videoWidth * s), height: Math.round(v.videoHeight * s) }); d.getContext('2d').drawImage(v, 0, 0, d.width, d.height); return await jpeg(d);
  } finally { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); }
}
const jpeg = (d) => new Promise((ok, mis) => d.toBlob((b) => (b ? ok(b) : mis(new Error('geen foto'))), 'image/jpeg', .85));
async function fotoUit(blob, t, groot) {
  const v = await leesVideo(blob); let i = v.beelden.findLastIndex((b) => b.t <= t); if (i < 0) i = 0;
  const van = v.beelden.slice(0, i + 1).findLastIndex((b) => b.sleutel), s = Math.min(1, groot / Math.max(v.breed, v.hoog)), d = Object.assign(document.createElement('canvas'), { width: Math.round(v.breed * s), height: Math.round(v.hoog * s) }), c = d.getContext('2d'), doel = Math.round(v.beelden[i].t * S);
  await elkBeeld(v, Math.max(0, van), i + 1, (f) => { if (f.timestamp >= doel - 2) c.drawImage(f, 0, 0, d.width, d.height); });
  return jpeg(d);
}
