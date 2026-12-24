// Onthoudt je pogingen. De tijden staan in lijstjes, de video's en foto's in de opslag van de browser. Niets daarvan verlaat je telefoon.
import { ververs } from './beeld.js';
import { OEFENINGEN, OEF } from './regels.js';
import { Kopie, rond } from './vooruitgang.js';
import { lees, schrijf, zoekOefening, logboek } from './kluis.js';
import { fotoOp } from './mp4.js';
export const DAG = 24 * 3600 * 1000;

let open = null;
const opslag = () => (open ??= new Promise((ok, mis) => { const v = indexedDB.open('calicam', 1); v.onupgradeneeded = () => { v.result.createObjectStore('video'); v.result.createObjectStore('foto'); }; v.onsuccess = () => { v.result.onclose = () => { open = null; }; ok(v.result); }; v.onerror = () => { open = null; mis(v.error); }; }));
async function met(lade, hoe, werk) { const db = await opslag(); return new Promise((ok, mis) => { const t = db.transaction(lade, hoe, { durability: 'strict' }), v = werk(t.objectStore(lade)); t.oncomplete = () => ok(v?.result); t.onerror = t.onabort = () => mis(t.error ?? new Error('opslag')); }); }
// Safari bewaart losse bytes betrouwbaarder dan een Blob.
const zetIn = async (lade, id, blob) => { const data = await blob.arrayBuffer(); return met(lade, 'readwrite', (s) => s.put({ data, soort: blob.type }, id)); };
const haalUit = async (lade, id) => { const r = await met(lade, 'readonly', (s) => s.get(id)); return r ? new Blob([r.data], { type: r.soort }) : null; };

const uitRegel = (l) => l.filter((p) => zoekOefening(p.oefening)).map((p) => ({ ...p, oefening: OEF[p.oefening] })), naarRegel = (l) => l.map((p) => ({ ...p, oefening: p.oefening.id }));
const urls = new Map(); // foto's die al getoond zijn
let rij = Promise.resolve();
const doe = (wat, werk) => (rij = rij.then(werk).catch((e) => logboek.schrijf(`FOUT ${wat}: ${e?.name ?? ''} ${e?.message ?? e}`)));
let klok = 0; const nieuwId = () => (klok = Math.max(Date.now(), klok + 1));

export const archief = {
  /** Nieuwste eerst: { id, oefening, duur, voor, tikken, bewaard }. Niet bewaard is te kort: dat verdwijnt na een dag. */
  pogingen: uitRegel(lees('pogingen', [])),
  /** Al je pogingen, ook die waarvan de video weg is: { id, oefening, score }. */
  metingen: uitRegel(lees('metingen', [])),
  records: lees('records', {}), gewist: lees('gewist', []), nul: lees('nul', 0),
  /** Opslaan mislukte, meestal omdat de telefoon vol is. */
  nietBewaard: false,
  score: (p) => (p.oefening.telt ? p.tikken.length : p.duur),
  record(o) { return this.records[o.id] ?? 0; },
  /** Je beste ooit, in seconden of keren, ook als je er geen video van bewaarde. */
  langste(o) { return this.metingen.reduce((b, m) => (m.oefening === o ? Math.max(b, m.score) : b), this.record(o)); },
  gedaan() { return [...new Set(this.metingen.map((m) => m.oefening))]; },
  laatste() { return this.metingen[0]?.oefening ?? OEF.HANDSTAND; },
  beste(o) { return this.pogingen.filter((p) => p.bewaard && p.oefening === o).reduce((b, p) => (!b || this.score(p) > this.score(b) ? p : b), null); },
  isRecord(p) { return p.bewaard && this.score(p) >= this.record(p.oefening) - .001; },

  zetPogingen(l) { this.pogingen = l; schrijf('pogingen', naarRegel(l)); ververs(); },
  zetMetingen(l) { this.metingen = l; schrijf('metingen', naarRegel(l)); this.gewijzigd?.(); ververs(); },
  zetRecords(r) { this.records = r; schrijf('records', r); },
  onthoudRecord(o, s) { if (s > this.record(o)) this.zetRecords({ ...this.records, [o.id]: s }); },
  /** Telt een poging mee waarvan geen video bijgehouden wordt. */
  tel(o, score) { this.zetMetingen([{ id: nieuwId(), oefening: o, score }, ...this.metingen]); },

  /** Verwerkt een nieuwe video. voor is hoeveel seconden er voor de start op staan. */
  nieuw(video, o, m, voor, goed) {
    const p = { id: nieuwId(), oefening: o, duur: m.duur, voor, tikken: m.tikken, bewaard: goed };
    return doe('bewaren', async () => {
      // eerst de video: die mag nooit verloren gaan omdat de foto niet lukt
      let ok = true; try { await zetIn('video', p.id, video); } catch (e) { ok = false; logboek.schrijf(`FOUT opslag: ${e?.name} ${e?.message}`); }
      try { await zetIn('foto', p.id, await fotoOp(video, voor + m.duur / 2, 1200, (r) => logboek.schrijf(r))); } catch (e) { logboek.schrijf(`geen foto: ${e}`); }
      logboek.schrijf(`${ok ? (goed ? 'BEWAARD' : 'KORT') : 'NIET BEWAARD'} ${o.naam} ${o.kort(this.score(p))}, ${(video.size / 1e6).toFixed(1)} MB`);
      if (goed || !ok) this.nietBewaard = !ok;
      if (ok) this.zetPogingen([p, ...this.pogingen]); this.zetMetingen([{ id: p.id, oefening: o, score: this.score(p) }, ...this.metingen]);
    });
  },
  video: (p) => haalUit('video', p.id),
  /** Een adres voor de foto van een poging, of niets als er geen is. */
  async foto(p) { if (!urls.has(p.id)) { const b = await haalUit('foto', p.id).catch(() => null); if (!b) return null; if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(b)); } return urls.get(p.id); },
  fotoUrl: (p) => urls.get(p.id),
  tochBewaren(p) { this.onthoudRecord(p.oefening, this.score(p)); this.zetPogingen(this.pogingen.map((x) => (x.id === p.id ? { ...x, bewaard: true } : x))); },
  ruim(p) { const u = urls.get(p.id); if (u) { URL.revokeObjectURL(u); urls.delete(p.id); } return doe('wissen', async () => { await met('video', 'readwrite', (s) => s.delete(p.id)); await met('foto', 'readwrite', (s) => s.delete(p.id)); }); },
  /** Wist een video. Je tijd en je record blijven staan, behalve met ookTijd, want soms was de meting fout. */
  wis(p, ookTijd) {
    const was = this.isRecord(p); this.zetPogingen(this.pogingen.filter((x) => x.id !== p.id));
    if (ookTijd) {
      this.gewist = [...new Set([...this.gewist, p.id])]; schrijf('gewist', this.gewist);
      if (was) { const r = { ...this.records }; const b = Math.max(0, ...this.metingen.filter((m) => m.oefening === p.oefening && m.id !== p.id).map((m) => m.score)); if (b > 0) r[p.oefening.id] = b; else delete r[p.oefening.id]; this.zetRecords(r); }
      this.zetMetingen(this.metingen.filter((m) => m.id !== p.id));
    }
    this.ruim(p);
  },
  /** Gooit oude korte pogingen weg. */
  ruimOp(nu = Date.now()) { const weg = this.pogingen.filter((p) => !p.bewaard && nu - p.id > DAG); if (weg.length) { this.zetPogingen(this.pogingen.filter((p) => !weg.includes(p))); weg.forEach((p) => this.ruim(p)); } },
  /** Vergeet al je tijden, records en video's. */
  vanafNul() { const weg = this.pogingen; this.nul = Date.now(); schrijf('nul', this.nul); this.gewist = []; schrijf('gewist', []); this.zetRecords({}); this.nietBewaard = false; this.zetPogingen([]); this.zetMetingen([]); weg.forEach((p) => this.ruim(p)); },

  kopie(doelen) {
    const gezien = new Set(), m = this.metingen.filter((x) => !gezien.has(x.id) && gezien.add(x.id)).map((x) => ({ ...x, score: rond(x.score) })).sort((a, b) => b.id - a.id);
    return Kopie.maak(m, Object.fromEntries(OEFENINGEN.map((o) => [o.id, rond(this.langste(o))]).filter(([, s]) => s > 0)), { ...doelen }, this.gewist, this.nul);
  },
  /** Zet terug wat in je account staat, samen met wat je hier al had. */
  zetTerug(k) { this.gewist = k.gewist; schrijf('gewist', k.gewist); this.nul = k.nul; schrijf('nul', k.nul); this.zetRecords({ ...k.records }); this.zetMetingen(k.metingen); },
  wachtOpOpslag: () => rij,
};
