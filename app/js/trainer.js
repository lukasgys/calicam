// Verbindt camera, herkenning en opname met het scherm.
import { ververs } from './beeld.js';
import { tt, getal } from './taal.js';
import { keuze, vanafVoor, doelVan, logboek } from './kluis.js';
import { archief } from './archief.js';
import { haalKijker } from './kijker.js';
import { Opname } from './opname.js';
import { Sessie } from './sessie.js';
import { Stem } from './stem.js';
import { OEF } from './regels.js';
/** Zo lang moet een proefpoging duren. */
export const PROEF = 3;
const nu = () => performance.now() / 1000;
let video = null, stroom = null, opent = 0, opname = null, sessie = null, kijker = null, bezig = null, slot = null, beelden = 0, rekentijd = 0, sinds = 0;

const zet = (d) => { Object.assign(trainer, d); ververs(); };
function mis(tekst, e) { logboek.schrijf(`FOUT ${tekst}: ${e?.name ?? ''} ${e?.message ?? e}`); logboek.bewaar(); trainer.sluit(); zet({ fout: tekst }); }

export const trainer = {
  /** KLAARZETTEN, ZOEKT, GEZIEN, DRAAI, TELT, BEWAARD of KORT. */
  fase: 'KLAARZETTEN', tijd: 0, record: false, heel: true, fout: null, modelKlaar: false, cameraKlaar: false, geweigerd: false, breed: 9, hoog: 16,
  oefening: OEF.HANDSTAND, proef: false, geproefd: null, begonnen: 0,
  get loopt() { return this.fase !== 'KLAARZETTEN'; },

  async laad() { if (trainer.modelKlaar || trainer.laadt) return; trainer.laadt = true; const t = nu(); try { kijker = await haalKijker((s) => logboek.schrijf(s)); logboek.schrijf(`model klaar na ${getal(nu() - t)} s`); zet({ modelKlaar: true }); } catch (e) { mis(tt('De herkenning start niet', "Body tracking won't start"), e); } trainer.laadt = false; },
  /** Zet het camerabeeld in dit vak. */
  toonIn(v) { video = v; if (v && stroom) hang(); else if (v) trainer.open(); },
  async open() {
    if (stroom || opent || !video) return; const ik = ++opent; if (trainer.fout) zet({ fout: null });
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('geen camera in deze browser');
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: keuze.voorkant ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } } });
      if (ik !== opent || !video) { s.getTracks().forEach((t) => t.stop()); return; }
      stroom = s; s.getVideoTracks()[0].onended = () => { if (stroom === s) mis(tt('Er is iets met de camera', "Something's wrong with the camera"), 'gestopt'); };
      trainer.geweigerd = false; await hang(); opent = 0;
    } catch (e) { if (ik !== opent) return; opent = 0; if (e?.name === 'NotAllowedError') zet({ geweigerd: true }); else mis(tt('De camera start niet', "The camera won't start"), e); }
  },
  /** Na een fout: laadt ook de herkenning opnieuw als het daar misliep. */
  opnieuw() { zet({ fout: null }); trainer.laad(); trainer.open(); },
  sluit() {
    trainer.stop(); opent = 0; const s = stroom; stroom = null; s?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); if (video) video.srcObject = null;
    if (trainer.cameraKlaar) zet({ cameraKlaar: false });
  },
  wissel() { keuze.voorkant = !keuze.voorkant; trainer.sluit(); trainer.open(); },

  async start() {
    if (trainer.loopt || !trainer.modelKlaar || !trainer.cameraKlaar) return;
    // de camera kan het geluid op een iPhone hebben stilgelegd: Start zet het vers klaar, zodat je nergens anders op moet tikken
    Stem.weg(); Stem.wek(); const o = trainer.oefening, beste = archief.langste(o), p = trainer.proef;
    zet({ begonnen: Date.now(), fase: 'ZOEKT', tijd: 0, geproefd: null, heel: true }); const ik = trainer.begonnen;
    try { slot = await navigator.wakeLock?.request('screen'); } catch { /* het scherm kan dan uitvallen */ }
    if (trainer.begonnen !== ik || !trainer.loopt) return;
    const r = p ? { oefening: o, vanaf: PROEF, kickup: 0, stem: keuze.stem, piep: keuze.piep, kort: false, doel: 0, beste: 0, proef: true } : { oefening: o, vanaf: vanafVoor(o), kickup: keuze.kickup, stem: keuze.stem, piep: keuze.piep, kort: keuze.kort, doel: doelVan(o, beste), beste };
    try {
      const nieuw = await Opname.maak(video.videoWidth, video.videoHeight, r.kickup, (e) => mis(tt('Opnemen lukt niet', "Recording isn't working"), e));
      if (trainer.begonnen !== ik || !trainer.loopt) return void nieuw.sluit();
      opname = nieuw;
    } catch (e) { return mis(tt('Opnemen lukt niet', "Recording isn't working"), e); }
    logboek.schrijf(`TRAINING ${o.naam} vanaf ${r.vanaf}, kick-up ${r.kickup} s, stem ${r.stem}, beeld ${video.videoWidth}x${video.videoHeight}`);
    sessie = new Sessie(r, opname, Stem, logboek, scherm(p)); beelden = 0;
  },
  stop() {
    if (!trainer.loopt) return; const s = sessie, o = opname; sessie = null; opname = null;
    logboek.schrijf('TRAINING gestopt'); slot?.release?.().catch(() => {}); slot = null; scherm.stil = true; s?.sluit(); scherm.stil = false; zet({ fase: 'KLAARZETTEN' });
    trainer.afronden = Promise.resolve(o?.sluit()).then(() => archief.wachtOpOpslag()).then(() => { logboek.bewaar(); ververs(); });
  },
};

async function hang() {
  const v = video; v.srcObject = stroom; v.onresize = () => maat(v);
  try { await v.play(); } catch (e) { if (e?.name !== 'AbortError') logboek.schrijf(`beeld start niet: ${e?.name}`); }
  maat(v); logboek.schrijf(`camera ${keuze.voorkant ? 'voor' : 'achter'} ${v.videoWidth}x${v.videoHeight}`); lus(v, stroom);
}
const maat = (v) => { if (v.videoWidth) zet({ breed: v.videoWidth, hoog: v.videoHeight, cameraKlaar: !!stroom }); };
/** Elk nieuw beeld gaat naar de opname. De herkenning krijgt het ook, behalve als ze nog bezig is. */
function lus(v, s) {
  const per = v.requestVideoFrameCallback ? (f) => v.requestVideoFrameCallback(f) : (f) => requestAnimationFrame(f); let vorige = -1;
  const f = () => {
    if (video !== v || stroom !== s) return; per(f);
    const t = nu(); if (t - vorige < .024) return; vorige = t; // meer dan 30 beelden per seconde is niet nodig
    if (!v.videoWidth) return;
    try { opname?.beeld(v, t); } catch (e) { return mis(tt('Opnemen lukt niet', "Recording isn't working"), e); }
    if (sessie && !bezig) bezig = kijk(v, t, sessie).finally(() => { bezig = null; });
  };
  per(f);
}
async function kijk(v, t, s) {
  try {
    const r = await kijker.zoek(v, t, s.regels.oefening.ruimte === 'HOOGTE'); if (sessie !== s) return;
    if (!beelden) { sinds = t; rekentijd = 0; } rekentijd += r.duur; if (++beelden === 100) { logboek.schrijf(`snelheid ${getal(100 / (nu() - sinds))} per s, ${getal(rekentijd / 100)} ms per beeld, ${opname?.gemist ?? 0} beelden gemist`); beelden = 0; }
    s.stap(trainer.nep ? trainer.nep(t, r) : r.punten, t, r.breed, r.hoog);
  } catch (e) { mis(tt('Herkennen lukt niet', "Body tracking isn't working"), e); }
}
function scherm(proef) {
  const als = (f) => { if (!scherm.stil && trainer.loopt) zet(f()); };
  return {
    gezien: () => als(() => (['ZOEKT', 'DRAAI'].includes(trainer.fase) ? { fase: 'GEZIEN' } : {})),
    draai: () => als(() => (['ZOEKT', 'GEZIEN'].includes(trainer.fase) ? { fase: 'DRAAI' } : {})),
    telt: (s) => als(() => ({ tijd: s, fase: 'TELT' })),
    klaar(o, score, goed, heel) {
      if (proef) { if (goed) zet({ geproefd: score }); else als(() => ({ tijd: score, fase: 'KORT' })); return; }
      const record = goed && score > archief.record(o);
      if (goed) archief.onthoudRecord(o, score); else if (!keuze.kort) archief.tel(o, score);
      als(() => ({ heel, record, tijd: score, fase: goed ? 'BEWAARD' : 'KORT' }));
    },
    video: (o, v, m, voor, goed) => archief.nieuw(v, o, m, voor, goed),
    zonderVideo: (o, score) => { archief.nietBewaard = true; archief.tel(o, score); },
  };
}
