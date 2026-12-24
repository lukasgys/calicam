// Zoekt de 33 lichaamspunten in een beeld. Alles gebeurt op de telefoon zelf.
import { FilesetResolver, PoseLandmarker } from '../lib/vision_bundle.mjs';
import { Kant, ondersteboven } from './regels.js';
const LIB = new URL('../lib', import.meta.url).href, PROEF = new URL('../beeld/proef.jpg', import.meta.url).href;
/** Waar schouder, heup en enkel op de proeffoto staan. Klopt de grafische chip daar niet mee, dan rekenen we op de gewone processor. */
const MOET = [[.534, .26], [.493, .385], [.59, .552]];
const alsDoek = (b, h) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(b, h) : Object.assign(document.createElement('canvas'), { width: b, height: h }));

export class Houding {
  static async maak(module, log) {
    const w = new Houding(); w.module = module; w.set = await FilesetResolver.forVisionTasks(LIB, module);
    w.model = new Uint8Array(await (await fetch(`${LIB}/pose.task`)).arrayBuffer());
    for (const hoe of ['GPU', 'CPU']) {
      try {
        w.hoe = hoe; w.zoeker = await w.een('VIDEO'); w.vorige = 0;
        const { goed, ms } = await w.proef(); log(`herkenning op ${hoe}: ${goed ? 'goed' : 'klopt niet'}, ${ms.toFixed(0)} ms per beeld`);
        if (goed || hoe === 'CPU') { w.kant = new Kant(); return w; }
      } catch (e) { log(`herkenning op ${hoe} lukt niet: ${e?.message ?? e}`); if (hoe === 'CPU') throw e; }
      try { w.zoeker?.close(); } catch { /* al dicht */ }
    }
  }
  /** De bibliotheek gebruikt haar fabriek maar een keer. Voor een tweede poging, op de processor, geven we ze terug. */
  async een(soort) {
    if (this.module) { const f = (await import(this.set.wasmLoaderPath)).default; if (f) self.ModuleFactory = f; }
    return PoseLandmarker.createFromOptions(this.set, { baseOptions: { modelAssetBuffer: this.model, delegate: this.hoe }, runningMode: soort, numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .6 });
  }
  async proef() {
    const b = await createImageBitmap(await (await fetch(PROEF)).blob()); let p = null, t0 = 0;
    for (let i = 0; i < 4; i++) { if (i === 1) t0 = performance.now(); p = this.punten(this.volg(b, i * .03), b, false); }
    const ms = (performance.now() - t0) / 3; this.vergeetWie(b, .2);
    this.gemeten = p && [11, 23, 27].map((i) => [+(p[i].x / b.width).toFixed(3), +(p[i].y / b.height).toFixed(3)]);
    const goed = !!p && (!MOET || MOET.every(([x, y], k) => Math.hypot(this.gemeten[k][0] - x, this.gemeten[k][1] - y) < .06));
    b.close?.(); return { goed, ms };
  }
  /** Het model wil oplopende tijden. */
  volg(b, t) { this.vorige = Math.max(this.vorige + 1, Math.trunc(t * 1000)); return this.zoeker.detectForVideo(b, this.vorige); }
  /** De punten op hun plaats in het gewone beeld, ook als we in het omgedraaide zochten. */
  punten(r, b, om) { return r.landmarks[0]?.map((q) => ({ x: (om ? 1 - q.x : q.x) * b.width, y: (om ? 1 - q.y : q.y) * b.height, zichtbaar: q.visibility ?? 0 })) ?? null; }
  draaiOm(b) {
    if (this.om?.width !== b.width || this.om?.height !== b.height) { this.om = alsDoek(b.width, b.height); this.omPen = this.om.getContext('2d'); }
    const c = this.omPen; c.setTransform(-1, 0, 0, -1, b.width, b.height); c.drawImage(b, 0, 0); return this.om;
  }
  /** Een zwart beeld: het model vergeet wie het volgde en zoekt opnieuw. */
  vergeetWie(b, t) { const z = alsDoek(b.width, b.height), c = z.getContext('2d'); c.fillRect(0, 0, b.width, b.height); this.volg(z, t); }
  /** Een tweede model voor losse blikken bij de handstand. Lukt dat niet, dan doet het eerste ook dat werk, maar trager. */
  async tweede(log) { try { this.los = await this.een('IMAGE'); } catch (e) { this.los = null; log?.(`tweede herkenning lukt niet: ${e?.message ?? e}`); } }
  /** Een losse blik, zonder te onthouden wie er net stond. */
  blik(b, t, om) {
    const d = om ? this.draaiOm(b) : b; if (!this.los) this.vergeetWie(b, t);
    const p = this.punten(this.los ? this.los.detect(d) : this.volg(d, t), b, om); if (!p) return null;
    const onder = ondersteboven(p); return onder === null ? null : { onder, zeker: [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].reduce((s, i) => s + p[i].zichtbaar, 0) / 12 };
  }
  /** Bij een handstand kijken we ook met het beeld omgedraaid, zodat je recht voor de camera mag staan. */
  async zoek(b, t, handstand) {
    if (!handstand) { if (this.kant.onder) this.vergeetWie(b, t); this.kant = new Kant(); return this.punten(this.volg(b, t), b, false); }
    const nu = () => { const o = this.kant.onder; return this.punten(this.volg(o ? this.draaiOm(b) : b, t), b, o); };
    let p = nu(), ligt = p && ondersteboven(p);
    if (this.kant.moet(t, ligt)) {
      if (this.los === undefined) await this.tweede();
      const eerst = this.kant.onder;
      this.kant.kies(this.blik(b, t, false), this.blik(b, t, true), t);
      if (!this.los || this.kant.onder !== eerst || (ligt !== null && ligt !== this.kant.onder)) { this.vergeetWie(b, t); p = nu(); ligt = p && ondersteboven(p); }
    }
    return p && (ligt === null || ligt === this.kant.onder) ? p : null;
  }
}
