// Neemt de hele tijd op, maar houdt alleen de laatste seconden bij. Pas als een poging begint, wordt het een video, met de seconden ervoor erbij.
import { Muxer, StreamTarget } from '../lib/mp4-muxer.mjs';
export const S = 1e6;
/** Tijd om een poging te herkennen, plus een sleutelbeeld extra. */
const SPELING = 4;
const HOOG = ['avc1.640028', 'avc1.4d0028'], BASIS = ['avc1.42e028', 'avc1.42e01f'];
// Safari zegt soms dat het de betere soort aankan, maar geeft dan geen enkel beeld. Daar proberen we de basissoort eerst.
const CODECS = /AppleWebKit(?!.*Chrom)/.test(globalThis.navigator?.userAgent ?? '') ? [...BASIS, ...HOOG] : [...HOOG, ...BASIS], gelukt = new Map();

/** Codeert echt enkele beelden en kijkt of er iets uitkomt. */
async function proef(c, ms) {
  let enc = null, klok; const doek = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), pen = doek.getContext('2d', { alpha: false });
  try {
    return await new Promise((ok) => {
      klok = setTimeout(() => ok(false), ms); enc = new VideoEncoder({ output: () => ok(true), error: () => ok(false) }); enc.configure(c);
      for (let i = 0; i < 6; i++) { pen.fillStyle = i % 2 ? '#456' : '#654'; pen.fillRect(0, 0, c.width, c.height); const f = new VideoFrame(doek, { timestamp: i * 33333 }); enc.encode(f, { keyFrame: !i }); f.close(); }
      enc.flush().catch(() => ok(false));
    });
  } catch { return false; } finally { clearTimeout(klok); try { enc?.close(); } catch { /* al dicht */ } }
}
/** Zoekt instellingen die deze telefoon echt aankan. */
export async function kanCoderen(b, h, bits, fps = 30, live = true) {
  if (typeof VideoEncoder !== 'function') return null;
  const sleutel = `${b}x${h} ${live}`; if (gelukt.has(sleutel)) return { ...gelukt.get(sleutel), bitrate: bits, framerate: fps };
  for (const ms of [2000, 6000]) for (const codec of CODECS) { // de eerste keer kan het starten langer duren
    const c = { codec, width: b, height: h, bitrate: bits, framerate: fps, latencyMode: live ? 'realtime' : 'quality', avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported && await proef(c, ms)) { gelukt.set(sleutel, c); return c; } } catch { /* volgende */ }
  }
  return null;
}

/** Vangt een video op in stukken, zodat een lange poging het geheugen niet vult. */
function opvang() {
  const eerste = []; let delen = [], groot = 0, eind = 0, kop = null; // de eerste bytes worden op het einde nog aangepast
  return {
    schrijf(data, plek) {
      const d = data.slice();
      if (plek < eind) { if (plek + d.length > kop.length) throw new Error('video sluit niet af'); kop.set(d, plek); return; }
      if (!kop) { eerste.push(d); groot += d.length; if (groot >= 64) { kop = samen(eerste, groot); groot = 0; } } else { delen.push(d); groot += d.length; if (groot > 4e6) { delen = [new Blob(delen)]; groot = 0; } }
      eind = plek + d.length;
    },
    klaar: () => new Blob([kop ?? samen(eerste, groot), ...delen], { type: 'video/mp4' }),
  };
}
const samen = (l, n) => { const u = new Uint8Array(n); let i = 0; for (const x of l) { u.set(x, i); i += x.length; } return u; };

export class Opname {
  /** terug: hoeveel seconden voor de start mee mogen. */
  static async maak(breed, hoog, terug, fout) {
    const o = new Opname(); Object.assign(o, { terug, fout, clips: new Set(), dicht: false, gemist: 0, wisselt: false }); await o.richt(breed, hoog); return o;
  }
  /** Zet alles klaar voor beelden van deze maat. */
  async richt(breed, hoog) {
    const o = this, s = Math.min(1, 1280 / Math.max(breed, hoog)), b = Math.round(breed * s / 2) * 2, h = Math.round(hoog * s / 2) * 2, { fout } = o;
    const c = await kanCoderen(b, h, 6e6); if (!c) throw new Error('deze browser kan geen video opnemen');
    if (o.dicht) return; const oud = o.enc; if (oud && oud.state !== 'closed') oud.close();
    Object.assign(o, { b, h, buffer: [], sleutel: -Infinity, meta: null, doek: Object.assign(document.createElement('canvas'), { width: b, height: h }) });
    o.pen = o.doek.getContext('2d', { alpha: false });
    const enc = o.enc = new VideoEncoder({ output: (stuk, meta) => { if (o.enc !== enc) return; if (meta?.decoderConfig) o.meta = { decoderConfig: { ...meta.decoderConfig } }; const data = new Uint8Array(stuk.byteLength); stuk.copyTo(data); try { o.nieuw({ data, t: stuk.timestamp / S, soort: stuk.type }); } catch (e) { fout(e); } }, error: (e) => { if (!o.dicht && o.enc === enc) fout(e); } });
    enc.configure(c);
  }
  /** Een beeld van de camera, met de tijd in seconden. */
  beeld(bron, t) {
    if (this.dicht || this.wisselt || this.enc.state !== 'configured') return;
    if (this.enc.encodeQueueSize > 6) { this.gemist++; return; }
    // draai je je telefoon, dan draait de video mee. Loopt er al een poging, dan komen er zwarte randen bij.
    const x = bron.videoWidth ?? bron.width, y = bron.videoHeight ?? bron.height, past = Math.abs(x / y - this.b / this.h) < .02;
    if (!past && !this.clips.size) { if (!this.wisselt) { this.wisselt = true; this.richt(x, y).catch(this.fout).finally(() => { this.wisselt = false; }); } return; }
    if (past) this.pen.drawImage(bron, 0, 0, this.b, this.h);
    else { const s = Math.min(this.b / x, this.h / y), w = x * s, k = y * s; this.pen.fillStyle = '#000'; this.pen.fillRect(0, 0, this.b, this.h); this.pen.drawImage(bron, (this.b - w) / 2, (this.h - k) / 2, w, k); }
    const f = new VideoFrame(this.doek, { timestamp: Math.round(t * S) }), keyFrame = t - this.sleutel >= .9;
    if (keyFrame) this.sleutel = t;
    this.enc.encode(f, { keyFrame }); f.close();
  }
  nieuw(s) {
    this.buffer.push(s);
    let n = 0; while (this.buffer[n].t < s.t - this.terug - SPELING) n++; if (n) this.buffer.splice(0, n);
    for (const c of [...this.clips]) { this.schrijf(c, s); if (s.t >= c.tot) this.rond(c); }
  }
  /** Begint een video die terugkijkt tot van. */
  begin(van) {
    const c = { tot: Infinity, klaar: null, mux: null, eerste: 0 }; if (this.dicht) return c;
    this.clips.add(c);
    let i = this.buffer.findLastIndex((s) => s.soort === 'key' && s.t <= van); if (i < 0) i = this.buffer.findIndex((s) => s.soort === 'key');
    if (i >= 0) for (const s of this.buffer.slice(i)) this.schrijf(c, s);
    return c;
  }
  /** Laat de video doorlopen tot tot. klaar krijgt de video en de tijd van het eerste beeld. Zonder klaar wordt ze weggegooid. */
  einde(c, tot, klaar) { c.tot = tot; c.klaar = klaar; if (this.clips.has(c) && (this.buffer.at(-1)?.t ?? 0) >= tot) this.rond(c); }
  schrijf(c, s) {
    if (s.t > c.tot || !this.meta) return;
    if (!c.mux) {
      if (s.soort !== 'key') return;
      c.vang = opvang(); c.eerste = s.t;
      c.mux = new Muxer({ target: new StreamTarget({ onData: (d, p) => c.vang.schrijf(d, p) }), video: { codec: 'avc', width: this.b, height: this.h, frameRate: 600 }, fastStart: false, firstTimestampBehavior: 'offset' });
    }
    c.mux.addVideoChunkRaw(s.data, s.soort, Math.round(s.t * S), Math.round(S / 30), this.meta);
  }
  rond(c) {
    this.clips.delete(c); let video = null;
    try { if (c.mux) { c.mux.finalize(); video = c.vang.klaar(); } } catch (e) { this.fout(e); }
    c.klaar?.(video, c.eerste);
  }
  /** Rondt lopende video's af en geeft alles vrij. */
  async sluit() {
    if (this.dicht) return; const dicht = async () => { try { if (this.enc.state === 'configured') await Promise.race([this.enc.flush(), new Promise((k) => setTimeout(k, 3000))]); } catch { /* al gestopt */ } };
    await dicht(); this.dicht = true;
    for (const c of [...this.clips]) this.rond(c);
    if (this.enc.state !== 'closed') this.enc.close(); this.buffer = [];
  }
}
