// Een training: krijgt per beeld de lichaamspunten en regelt geluid en opname.
import { telwerk, InBeeld, NA } from './regels.js';
import { getal } from './taal.js';
/** Vanaf dit doel hoor je dat het er bijna is. Bij een korter doel komt dat te snel na de start. */
const LANG = 15;

/** Wat de stem zegt nu je bij s bent. vorige is het laatste getal: op een trage telefoon slaat ze er soms een over. */
export function telzin(r, vorige, s) {
  if (r.stem === 0) return null;
  if (r.doel > vorige && r.doel <= s) return 'doel';
  if (!r.oefening.telt && r.doel >= LANG && s === r.doel - 5) return 'nog5';
  return s % r.stem !== 0 || (r.oefening.telt && s > 100) ? null : `${s}`; // vanaf 120 zijn het minuten
}

/**
 * regels: { oefening, vanaf, kickup, stem, piep, kort, doel, beste, proef }. Een proef bewaart geen video.
 * scherm: { gezien, draai, telt, klaar, video, zonderVideo }.
 */
export class Sessie {
  constructor(regels, opname, stem, log, scherm) {
    Object.assign(this, { regels, opname, stem, log, scherm, teller: telwerk(regels.oefening), clip: null, gezegd: 0, beste: regels.beste, compleetSinds: NaN, ooitGezien: false, laatsteTip: NaN, verkeerdSinds: NaN, verkeerd: false, laatsteDraai: -Infinity, begonnen: false, beelden: 0, eraf: 0 });
  }
  stap(punten, t, breed, hoog) {
    const { regels: r, teller } = this;
    this.log.meting(r.oefening, t, punten, teller.loopt);
    const m = teller.stap(punten, t);
    if (m?.soort === 'start') {
      this.clip = this.opname.begin(m.begin - r.kickup); this.gezegd = 0; this.ooitGezien = this.begonnen = true; this.beelden = this.eraf = 0;
      if (r.piep && !r.oefening.telt) this.stem.start(); // bij herhalingen hoor je meteen de eerste
      this.log.schrijf(`START begin ${getal(m.begin)}`);
    } else if (m) this.stop(m, m.einde + NA);
    if (teller.loopt && punten) { this.beelden++; if (InBeeld.valtEraf(punten, breed, hoog)) this.eraf++; }
    if (teller.loopt) { this.tel(); this.scherm.telt(teller.score()); } else if (!this.begonnen && !this.draai(punten, t) && !this.ooitGezien) this.kijk(punten, t, breed, hoog);
  }
  tel() { const s = Math.floor(this.teller.score()); if (s <= this.gezegd) return; const zin = telzin(this.regels, this.gezegd, s); this.gezegd = s; if (zin) this.stem.zeg(zin); }
  /** Voor je eerste poging: sta je een seconde lang met je borst naar de camera, dan zeggen we dat. Zodra je draait, gaat het gewoon verder. */
  draai(p, t) {
    if (!this.regels.oefening.enkelOpzij || !p) return this.verkeerd;
    if (!InBeeld.vanVoren(p, this.verkeerd)) { this.verkeerdSinds = NaN; if (this.verkeerd) { this.verkeerd = this.ooitGezien = false; this.compleetSinds = NaN; } return false; }
    if (isNaN(this.verkeerdSinds)) this.verkeerdSinds = t;
    if (t - this.verkeerdSinds < 1) return this.verkeerd;
    if (!this.verkeerd) { this.verkeerd = true; this.log.schrijf('tip: draai opzij'); this.scherm.draai(); }
    if (t - this.laatsteDraai > 6) { this.laatsteDraai = t; this.stem.zeg('draai'); }
    return true;
  }
  /** Zegt of je helemaal in beeld staat, want met de camera achteraan zie je het scherm niet. */
  kijk(p, t, breed, hoog) {
    if (isNaN(this.laatsteTip)) this.laatsteTip = t;
    if (!p || !InBeeld.past(this.regels.oefening, p, breed, hoog)) {
      this.compleetSinds = NaN;
      if (t - this.laatsteTip > 12) { this.laatsteTip = t; this.stem.zeg('ver'); this.log.schrijf('tip: niet helemaal in beeld'); }
      return;
    }
    if (isNaN(this.compleetSinds)) this.compleetSinds = t;
    if (t - this.compleetSinds > .8) { this.ooitGezien = true; this.stem.zeg('klaar'); this.log.schrijf('helemaal in beeld'); this.scherm.gezien(); }
  }
  stop(m, tot) {
    const r = this.regels, o = r.oefening, score = o.score(m), goed = score >= r.vanaf;
    // je allereerste keer is geen nieuw record
    const record = goed && this.beste > 0 && Math.round(score * 10) > Math.round(this.beste * 10);
    if (goed) this.beste = Math.max(this.beste, score);
    if (this.clip) {
      const bewaar = !r.proef && (goed || r.kort);
      this.opname.einde(this.clip, tot, bewaar ? (video, eerste) => { if (video) this.scherm.video(o, video, m, Math.max(0, m.begin - eerste), goed); else { this.log.schrijf('geen video gekregen'); this.scherm.zonderVideo(o, score); } } : null);
    }
    this.clip = null;
    if (r.piep) this.stem.stop();
    if (r.stem > 0) { if (goed) { if (!r.proef) this.stem.zeg(record ? 'record' : 'bewaard', r.piep ? 450 : 0); } else if (!o.telt) this.stem.zeg('kort', r.piep ? 450 : 0); }
    const heel = this.eraf <= this.beelden * .15;
    if (!heel) this.stem.zeg('ver', r.stem > 0 ? 2600 : 900);
    this.log.schrijf(`STOP ${o.kort(score)} in ${getal(m.duur)} s, ${goed ? 'bewaren' : 'te kort'}, ${this.eraf} van ${this.beelden} beelden niet volledig`);
    this.scherm.klaar(o, score, goed, heel);
  }
  /** Je stopt zelf: een lopende poging telt nog mee. */
  sluit() { const m = this.teller.stop(); if (m) this.stop(m, m.einde); }
}
