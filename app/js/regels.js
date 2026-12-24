// De rekenregels: wat is welke oefening, wanneer loopt je tijd en wanneer telt een keer. Kent geen scherm en geen camera.
import { tt, klok, getal } from './taal.js';

export const Nr = { SCHOUDER: 11, ELLEBOOG: 13, POLS: 15, HEUP: 23, KNIE: 25, ENKEL: 27 };
const { abs, max, min, hypot, atan2, sign, PI, round, floor } = Math;

/** De hoek in graden bij b, tussen de lijnen naar a en c. */
export function hoek(a, b, c) { const h = abs((atan2(a.y - b.y, a.x - b.x) - atan2(c.y - b.y, c.x - b.x)) * 180 / PI); return h > 180 ? 360 - h : h; }

/** Een lijf uit de 33 punten van het model, in beeldpunten. y loopt naar beneden. */
export class Lichaam {
  constructor(p) {
    const midden = (i) => ({ x: (p[i].x + p[i + 1].x) / 2, y: (p[i].y + p[i + 1].y) / 2 });
    this.schouder = midden(Nr.SCHOUDER); this.heup = midden(Nr.HEUP); this.pols = midden(Nr.POLS); this.enkel = midden(Nr.ENKEL); this.knie = midden(Nr.KNIE);
    this.laagsteHand = max(p[15].y, p[16].y); this.laagsteEnkel = max(p[27].y, p[28].y);
    this.romp = hypot(this.schouder.x - this.heup.x, this.schouder.y - this.heup.y);
    /** Hoe recht je armen zijn: 180 is gestrekt. */
    this.armhoek = (hoek(p[11], p[13], p[15]) + hoek(p[12], p[14], p[16])) / 2;
    this.polsUiteen = abs(p[15].y - p[16].y) / this.romp; this.enkelsUiteen = abs(p[27].y - p[28].y) / this.romp;
    /** Hoe ver je voet opzij van je heup is, voor het been dat het minst ver komt. */
    this.kortsteBeen = min(abs(p[27].x - p[23].x), abs(p[28].x - p[24].x)) / this.romp;
    /** Hoe ver je laagste voet boven je handen zit. Zo telt het niet met een voet op de grond. */
    this.zweeft = (this.pols.y - this.laagsteEnkel) / this.romp;
    this.zakt = (this.laagsteEnkel - this.heup.y) / this.romp;
    const been = p[27].y >= p[28].y ? 0 : 1; this.staanbeen = (p[25 + been].y - p[23 + been].y) / this.romp;
  }
  /** Lengte van iets gedeeld door je romp, zodat de afstand tot de telefoon niet uitmaakt. Positief is lager in beeld. */
  onder(a, b) { return (a.y - b.y) / this.romp; }
}

const cijfers = (m) => Object.entries(m).map(([n, v]) => `${n} ${v.toFixed(2)}`).join(' ');
const vast = (goed, m) => ({ klopt: () => goed, tekst: () => cijfers(m) });
export const LAAG = 'LAAG', HOOG = 'HOOG';
const herhaling = (bezig, laag, hoog, m) => { const plek = !bezig ? null : hoog ? HOOG : laag ? LAAG : null; return { herhaling: true, plek, klopt: () => bezig, tekst: () => `${cijfers(m)} ${plek ?? '-'}` }; };

// ---- houdingen ----

function handstand(l) {
  const handen = (l.laagsteHand - l.schouder.y) / l.romp, rechtop = (l.schouder.y - l.heup.y) / l.romp, voeten = (l.heup.y - l.laagsteEnkel) / l.romp;
  // wie al staat, mag even door zijn armen zakken
  return { handen, rechtop, voeten, klopt: (loopt) => handen > (loopt ? 0 : 0.5) && rechtop > 0.8 && voeten > 0.5, tekst: () => cijfers({ handen, rechtop, voeten }) };
}
function vlak(l) {
  const kant = sign(l.heup.x - l.schouder.x), helling = abs(l.onder(l.heup, l.schouder)), benen = (l.enkel.x - l.heup.x) * kant / l.romp, doorhang = abs(l.onder(l.enkel, l.heup));
  return { helling, benen, doorhang, recht: helling < .45 && benen > 1 && doorhang < .45 * benen };
}
function frontLever(l) { const hangt = l.onder(l.schouder, l.pols), { helling, benen, doorhang } = vlak(l); return vast(hangt > .4 && helling < .45 && benen > 1.1 && doorhang < .4 * benen, { hangt, helling, benen, doorhang }); }
function tuckLever(l) { const v = vlak(l), hangt = l.onder(l.schouder, l.pols); return vast(hangt > .5 && v.helling < .45 && v.benen < 1 && l.zakt < .6, { hangt, helling: v.helling, benen: v.benen }); }
/** Zittend op de grond met je handen ernaast lijkt sterk op een L-sit. Alleen als je heupen duidelijk boven je handen komen, telt het. */
function lSit(l) {
  const steun = l.onder(l.pols, l.heup), benen = abs(l.enkel.x - l.heup.x) / l.romp, hoogte = l.onder(l.heup, l.enkel);
  return vast(l.onder(l.heup, l.schouder) > .75 && steun > .15 && l.armhoek > 140 && benen > 1 && hoogte > -.35 && hoogte < .6 * benen && l.kortsteBeen > .8 && l.zweeft > .07 && l.enkelsUiteen < .25, { zweef: l.zweeft, kort: l.kortsteBeen, uiteen: l.enkelsUiteen, steun, benen, hoogte, arm: l.armhoek });
}
function vSit(l) {
  const steun = l.onder(l.pols, l.heup), hoogte = l.onder(l.heup, l.enkel), benen = abs(l.enkel.x - l.heup.x) / l.romp;
  return vast(l.onder(l.heup, l.schouder) > .5 && steun > .1 && l.armhoek > 135 && hoogte > .6 * benen && hoogte > .5 && l.zakt < -.25, { zakt: l.zakt, steun, benen, hoogte, arm: l.armhoek });
}
const steunen = (test) => (l) => { const v = vlak(l), steun = l.onder(l.pols, l.schouder), zweef = l.onder(l.pols, l.enkel); return vast(test(l, v, steun, zweef), { steun, zweef, helling: v.helling, benen: v.benen, arm: l.armhoek }); };
/** In een gewone plank staan je voeten even laag als je handen. Bij een planche zweven ze erboven. */
const planche = steunen((l, v, steun, zweef) => steun > .6 && zweef > .55 && l.zweeft > .4 && v.recht && l.armhoek > 140);
const tuckPlanche = steunen((l, v, steun) => steun > .6 && l.zweeft > .15 && v.helling < .55 && v.benen < 1 && l.armhoek > 140);
const elbowLever = steunen((l, v, steun) => steun > .2 && l.zweeft > .1 && v.recht && l.armhoek < 125);
function plank(l) {
  const steun = l.onder(l.pols, l.schouder), zweef = abs(l.onder(l.pols, l.enkel)), lijn = hoek(l.schouder, l.heup, l.enkel), schuin = abs(l.enkel.y - l.schouder.y) / max(1, abs(l.enkel.x - l.schouder.x));
  return vast(steun > .2 && zweef < .45 && lijn > 155 && schuin < .7, { steun, zweef, lijn, vlak: schuin });
}
function humanFlag(l) { const v = vlak(l), greep = l.polsUiteen, midden = abs(l.onder(l.pols, l.schouder)); return vast(greep > .9 && midden < .7 && v.recht, { greep, midden, helling: v.helling, benen: v.benen }); }
function eenArm(l) { const h = handstand(l); return vast(h.klopt(false) && l.polsUiteen > .5, { handen: h.handen, rechtop: h.rechtop, voeten: h.voeten, vrij: l.polsUiteen }); }

// ---- herhalingen: een herhaling telt als je bovenaan komt nadat je onderaan was ----

function optrekken(l) { const hangt = l.onder(l.schouder, l.pols); return herhaling(hangt > -.2 && l.onder(l.heup, l.schouder) > .5, hangt > .8 && l.armhoek > 140, hangt < .38, { hangt, arm: l.armhoek }); }
function muscleUp(l) { const steun = l.onder(l.pols, l.schouder); return herhaling(l.onder(l.heup, l.schouder) > .4, steun < -.6, steun > .6 && l.armhoek > 140, { steun, arm: l.armhoek }); }
function beenheffen(l) { const hangt = l.onder(l.schouder, l.pols), voet = l.onder(l.enkel, l.heup); return herhaling(hangt > .5 && l.onder(l.heup, l.schouder) > .4, voet > 1.1, voet < .2, { hangt, voet }); }
function dip(l) { const steun = l.onder(l.pols, l.schouder); return herhaling(steun > .1 && l.onder(l.heup, l.schouder) > .5 && l.onder(l.pols, l.heup) < .5, l.armhoek < 105, l.armhoek > 150 && steun > .7, { steun, arm: l.armhoek }); }
function opdrukken(l) {
  const steun = l.onder(l.pols, l.schouder), schuin = abs(l.enkel.y - l.schouder.y) / max(1, abs(l.enkel.x - l.schouder.x)), zweef = abs(l.onder(l.pols, l.enkel));
  return herhaling(steun > 0 && schuin < .7 && zweef < .6, l.armhoek < 105, l.armhoek > 150, { steun, vlak: schuin, zweef, arm: l.armhoek });
}
function squat(l) { const dij = l.onder(l.knie, l.heup); return herhaling(l.onder(l.heup, l.schouder) > .4 && l.onder(l.enkel, l.knie) > .3, dij < .25, dij > .6, { dij }); }
/** Het been waar je op staat, is dat met de laagste voet. Beneden moet het andere been vrij zijn. */
function pistol(l) { const dij = l.staanbeen, vrij = l.enkelsUiteen; return herhaling(l.onder(l.heup, l.schouder) > .4, dij < .25 && vrij > .25, dij > .6, { dij, vrij }); }
function handstandPushUp(l) { const h = handstand(l); return herhaling(h.rechtop > .7 && h.voeten > .5, h.handen < .72, h.handen > .92, { handen: h.handen, rechtop: h.rechtop, voeten: h.voeten }); }

// ---- de lijst ----

const ENKEL_OPZIJ = ['LSIT', 'PUSHUP', 'PLANK', 'FRONTLEVER', 'BACKLEVER', 'PLANCHE', 'ELBOWLEVER'], VAN_BOVEN = ['DIP', 'PUSHUP', 'SQUAT', 'HSPU', 'PISTOL'];
export class Oefening {
  /** stap: waarmee je je doel hoger of lager zet. opzij: je filmt jezelf best van opzij. id staat ook op de server en verandert nooit. */
  constructor(id, naam, meet, mijlpalen, stap, { telt = false, ruimte = 'GEWOON', hangend = false, opzij = true } = {}) { Object.assign(this, { id, naam, meet, mijlpalen, stap, telt, ruimte, hangend, opzij, enkelOpzij: ENKEL_OPZIJ.includes(id), vanBoven: VAN_BOVEN.includes(id) }); }
  get groep() { return this.telt ? tt('Herhalen', 'Reps') : tt('Vasthouden', 'Holds'); }
  /** De naam midden in een zin. L-sit en V-sit houden hun hoofdletter, want die toont de vorm. */
  get klein() { return this.naam[1] === '-' ? this.naam : this.naam.toLowerCase(); }
  score(m) { return this.telt ? m.tikken.length : m.duur; }
  /** Alleen het getal: 14,4 of 2:05 of 8. */
  cijfer(s) { return this.telt ? `${round(s)}` : klok(s); }
  /** Kort, met de eenheid erbij: 14,4 s of 8 keer. */
  kort(s) { return this.telt ? tt(`${round(s)} keer`, `${round(s)} ${round(s) === 1 ? 'rep' : 'reps'}`) : `${klok(s)} ${this.eenheid(s)}`; }
  /** Voor een heel getal, zoals een doel: 15 s. */
  kortHeel(n) { return this.telt || n >= 60 ? this.kort(n) : `${n} s`; }
  eenheid(s) { return this.telt ? tt('keer', 'reps') : round(s * 10) < 600 ? 's' : 'min'; }
  /** Voluit: 14,4 seconden of 8 keer. */
  voluit(s) {
    if (this.telt) return this.kort(s);
    const it = round(s * 10); if (it < 600) return tt(`${getal(s)} seconden`, `${getal(s)} seconds`);
    const m = floor(it / 600), r = floor(it % 600 / 10); return tt(`${m} ${it < 1200 ? 'minuut' : 'minuten'} en ${r} seconden`, `${m} ${it < 1200 ? 'minute' : 'minutes'} and ${r} seconds`);
  }
}
const O = (...a) => new Oefening(...a);
const HERHAAL = { telt: true };
export const OEFENINGEN = [
  O('HANDSTAND', 'Handstand', handstand, [5, 10, 15, 30, 45, 60, 90, 120], 5, { ruimte: 'HOOGTE', opzij: false }),
  O('FRONTLEVER', 'Front lever', frontLever, [1, 3, 5, 10, 15, 20, 30], 1, { ruimte: 'BREEDTE', hangend: true }),
  O('TUCKLEVER', 'Tuck front lever', tuckLever, [5, 10, 15, 20, 30, 45], 5, { hangend: true }),
  O('BACKLEVER', 'Back lever', frontLever, [1, 3, 5, 10, 15, 20, 30], 1, { ruimte: 'BREEDTE', hangend: true }),
  O('LSIT', 'L-sit', lSit, [3, 5, 10, 15, 20, 30, 45, 60], 5),
  O('VSIT', 'V-sit', vSit, [1, 3, 5, 10, 15, 20], 1),
  O('TUCKPLANCHE', 'Tuck planche', tuckPlanche, [3, 5, 10, 15, 20, 30], 1),
  O('PLANCHE', 'Planche', planche, [1, 3, 5, 10, 15, 20], 1, { ruimte: 'BREEDTE' }),
  O('ELBOWLEVER', 'Elbow lever', elbowLever, [3, 5, 10, 15, 20, 30], 5, { ruimte: 'BREEDTE' }),
  O('PLANK', 'Plank', plank, [30, 60, 90, 120, 180, 240, 300], 15, { ruimte: 'BREEDTE' }),
  O('HUMANFLAG', 'Human flag', humanFlag, [1, 3, 5, 10, 15, 20], 1, { ruimte: 'BREEDTE', hangend: true, opzij: false }),
  O('EENARM', 'One-arm handstand', eenArm, [1, 3, 5, 10, 15, 20], 1, { ruimte: 'HOOGTE', opzij: false }),
  O('PULLUP', 'Pull-up', optrekken, [1, 5, 10, 15, 20, 25, 30], 1, { ...HERHAAL, hangend: true }),
  O('CHINUP', 'Chin-up', optrekken, [1, 5, 10, 15, 20, 25, 30], 1, { ...HERHAAL, hangend: true }),
  O('DIP', 'Dip', dip, [1, 5, 10, 15, 20, 30, 40], 1, HERHAAL),
  O('PUSHUP', 'Push-up', opdrukken, [5, 10, 20, 30, 40, 50, 75, 100], 5, { ...HERHAAL, ruimte: 'BREEDTE' }),
  O('SQUAT', 'Squat', squat, [10, 20, 30, 50, 75, 100], 5, HERHAAL),
  O('LEGRAISE', 'Leg raise', beenheffen, [5, 10, 15, 20, 25, 30], 1, { ...HERHAAL, hangend: true }),
  O('MUSCLEUP', 'Muscle-up', muscleUp, [1, 3, 5, 8, 10, 15], 1, { ...HERHAAL, hangend: true }),
  O('HSPU', 'Handstand push-up', handstandPushUp, [1, 3, 5, 8, 10, 15, 20], 1, { ...HERHAAL, ruimte: 'HOOGTE', opzij: false }),
  O('PISTOL', 'Pistol squat', pistol, [1, 3, 5, 8, 10, 15, 20], 1, HERHAAL),
];
/** Per naam: OEF.HANDSTAND. */
export const OEF = Object.fromEntries(OEFENINGEN.map((o) => [o.id, o]));

// ---- tellen ----

const maat = (o, p) => { if (!p) return null; const l = new Lichaam(p); return l.romp > 0 ? o.meet(l) : null; };
const stopmoment = (begin, einde, tikken = []) => ({ soort: 'stop', begin, einde, tikken, duur: einde - begin });
export const telwerk = (o) => (o.telt ? new Herhaalteller(o) : new Teller(o));

/** Meet hoe lang je een houding vasthoudt. Tijden in seconden. */
export class Teller {
  constructor(o = OEF.HANDSTAND, zeker = .4, kwijt = .5) { Object.assign(this, { o, zeker, kwijt, begin: NaN, laatst: 0, loopt: false }); }
  stap(punten, t) {
    const h = maat(this.o, punten);
    if (h?.klopt(this.loopt)) {
      if (isNaN(this.begin)) this.begin = t;
      this.laatst = t;
      if (!this.loopt && t - this.begin >= this.zeker) { this.loopt = true; return { soort: 'start', begin: this.begin }; }
      return null;
    }
    if (isNaN(this.begin)) return null;
    if (!this.loopt) { if (t - this.laatst > .2) this.begin = NaN; return null; }
    return t - this.laatst < this.kwijt ? null : this.stop(); // een paar gemiste beelden is nog geen val
  }
  stop() { const uit = this.loopt ? stopmoment(this.begin, this.laatst) : null; this.begin = NaN; this.loopt = false; return uit; }
  score() { return this.loopt ? this.laatst - this.begin : 0; }
}

/** Zo lang loopt een video door na je poging. */
export const NA = 2;
/** Zo ver kijkt de video hoogstens terug: de opname houdt niet meer bij. */
const VOORAF = 3.5;

/** Telt herhalingen. Een reeks is gedaan als je `weg` seconden uit de houding bent of `rust` seconden niets doet. */
export class Herhaalteller {
  constructor(o, weg = 1.5, rust = 6) { Object.assign(this, { o, weg, rust, begin: 0, vertrek: NaN, gezien: -Infinity, nu: 0, plek: null, nieuw: null, wasBoven: false, tikken: [] }); }
  get loopt() { return this.tikken.length > 0; }
  stap(punten, t) {
    this.nu = t;
    const h = maat(this.o, punten), laatste = this.tikken.at(-1);
    if (!h || !h.klopt()) {
      if (t - this.gezien < this.weg) return null;
      this.plek = this.nieuw = null; this.wasBoven = false; this.vertrek = NaN;
      return this.loopt ? this.sluit(max(laatste, this.gezien)) : null;
    }
    this.gezien = t;
    if (h.plek === (this.o.vanBoven ? HOOG : LAAG) && (this.plek === h.plek || this.plek === null)) this.vertrek = t;
    // twee beelden na elkaar, want een enkel beeld kan mis zijn
    const zeker = h.plek !== null && h.plek === this.nieuw;
    this.nieuw = h.plek;
    if (zeker && h.plek !== this.plek) {
      const vorige = this.plek; this.plek = h.plek;
      if (this.plek === HOOG) {
        const telt = vorige === LAAG && (!this.o.vanBoven || this.wasBoven);
        this.wasBoven = true;
        if (telt) {
          const eerste = !this.loopt; this.tikken.push(t);
          if (eerste) { this.begin = min(t, max(t - VOORAF, isNaN(this.vertrek) ? t : this.vertrek)); return { soort: 'start', begin: this.begin }; }
        }
      }
    }
    return this.loopt && t - this.tikken.at(-1) > this.rust ? this.sluit(max(this.tikken.at(-1), t - NA)) : null;
  }
  sluit(einde) { const m = stopmoment(this.begin, einde, this.tikken.map((x) => x - this.begin)); this.tikken = []; return m; }
  stop() { return this.loopt ? this.sluit(this.nu) : null; }
  score() { return this.tikken.length; }
}

// ---- sta je goed in beeld? ----

const RAND = .02;
const lengte = (p, ...i) => max(...[0, 1].map((k) => i.slice(1).reduce((s, b, n) => s + hypot(p[i[n] + k].x - p[b + k].x, p[i[n] + k].y - p[b + k].y), 0)));
export const InBeeld = {
  /** Voor de start: zie ik je helemaal, en is er plaats genoeg voor de oefening? */
  past(o, p, breed, hoog) {
    const zichtbaar = [11, 15, 23, 27].every((i) => [i, i + 1].some((k) => (p[k].zichtbaar ?? 1) > .5 && p[k].x >= 0 && p[k].x <= breed && p[k].y >= 0 && p[k].y <= hoog));
    if (!zichtbaar) return false;
    const romp = lengte(p, 11, 23), benen = lengte(p, 23, 25, 27), armen = lengte(p, 11, 13, 15), lijf = new Lichaam(p);
    if (lijf.enkel.y < lijf.schouder.y + romp / 2) return true; // hang of sta je er al in, dan is zichtbaar zijn genoeg
    // ondersteboven ben je langer dan staand, want je armen komen erbij. Je handen staan waar nu je voeten staan.
    if (o.ruimte === 'HOOGTE') return max(p[27].y, p[28].y) - (armen + romp + benen) * 1.08 >= hoog * RAND;
    // je benen gaan naar links of naar rechts: aan een van de twee kanten moet er plaats zijn
    if (o.ruimte === 'BREEDTE') return max(lijf.schouder.x, breed - lijf.schouder.x) >= (romp + benen) * 1.08 + breed * RAND;
    return true;
  },
  /** Sta je met je borst of je rug naar de camera? Wie al verkeerd stond, moet duidelijk draaien. */
  vanVoren(p, was) { const { romp } = new Lichaam(p); return romp > 0 && hypot(p[11].x - p[12].x, p[11].y - p[12].y) / romp > (was ? .5 : .62); },
  /** Tijdens de oefening: valt er een hand of voet buiten beeld? */
  valtEraf: (p, breed, hoog) => [15, 27].some((i) => [i, i + 1].every((k) => p[k].x < 0 || p[k].x > breed || p[k].y < 0 || p[k].y > hoog)),
};

/** Staan je heupen boven je schouders? Null als je zo goed als plat ligt, want dan zegt het niets. */
export function ondersteboven(p) {
  const hoog = p[23].y + p[24].y - p[11].y - p[12].y, breed = p[23].x + p[24].x - p[11].x - p[12].x, lang = hypot(hoog, breed);
  return lang === 0 || abs(hoog / lang) < .5 ? null : hoog < 0;
}
/**
 * Van voren lijkt een handstand voor het model op iemand die rechtop staat met de armen naar beneden. Daarom kijken we
 * geregeld opnieuw, met het beeld gewoon en met het beeld omgedraaid. Een blik is { onder, zeker }.
 */
export class Kant {
  onder = false; twijfel = 0; laatst = -Infinity;
  moet(t, gezien) { return t < this.laatst || t - this.laatst >= .35 || (gezien !== null && gezien !== this.onder); }
  kies(gewoon, gedraaid, t) {
    this.laatst = t;
    const eens = gewoon && gedraaid && gewoon.onder === gedraaid.onder;
    const wil = (!gewoon ? gedraaid : !gedraaid || gewoon.zeker >= gedraaid.zeker ? gewoon : gedraaid)?.onder ?? null;
    if (wil === null || wil === this.onder) this.twijfel = 0; else if (eens || ++this.twijfel > 1) { this.onder = wil; this.twijfel = 0; }
  }
}
