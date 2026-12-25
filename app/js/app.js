// Het begin van de app: welk scherm er staat en wat er gebeurt als je ze verlaat of terugkomt.
import { toon, ververs } from './beeld.js';
import { h, K, Terugkop, Scherm, effect } from './stijl.js';
import { tt, leesTaal } from './taal.js';
import { OEF } from './regels.js';
import { nav, luister, vangTerug } from './nav.js';
import { keuze, doelVan, logboek } from './kluis.js';
import { archief } from './archief.js';
import { trainer } from './trainer.js';
import { Stem } from './stem.js';
import { samen, uitCode } from './samen.js';
import { Poort } from './samenstuk.js';
import { stuurBestand, stuurTekst } from './delen.js';
import { Kiezen, Oefeningen, Klaar, Videos } from './lijstscherm.js';
import { Vooruit, Doelkiezer, vorigeBeste, Gehaald } from './vooruitscherm.js';
import { Trainen, Eerste } from './trainscherm.js';
import { Video, Delen } from './videoscherm.js';
import { Welkom, Keuzes, Proef, ProefGelukt, Beginschermuitleg, Beginschermblad, Tipkaart, isIphone, alsApp } from './beginscherm.js';
import { Filmuitleg } from './filmuitleg.js';
import { Foutmelden } from './meldscherm.js';
import { Instellen, Instel, Terugzetten } from './instelscherm.js';
import { Samenscherm, Reacties, Klassement, Plaatsen } from './samenscherm.js';
import { Ik, ProfielBewerken } from './profielscherm.js';
import { Beheer } from './beheer.js';
import { Duels } from './duels.js';
import { Vrienden, Profielscherm, VoegToe } from './vrienden.js';
import { Scannen } from './scanscherm.js';
import { Animatie } from './animatie.js';

const BEGIN = ['Welkom', 'Inloggen', 'Keuzes', 'Proef', 'ProefGelukt'];
/** Wat de app onthoudt zolang ze open is. filter is de oefening die je overal ziet, boven zette je zelf vooraan. */
export const staat = { filter: OEF.HANDSTAND, boven: null, gevierd: 0, animatie: false, eerstZetten: false, doelVoor: 0, later: null, bezig: false, blad: null };
const zet = (w) => { Object.assign(staat, w); ververs(); };
const magFilmen = () => keuze.camera && !trainer.geweigerd;

nav.naGa = () => { const s = nav.hier; if (!nav.pad.some((x) => BEGIN.includes(x.s)) && !staat.eerstZetten && !keuze.begonnen) keuze.begonnen = true; if (s.s === 'Trainen') { trainer.oefening = s.o; trainer.proef = !!s.proef; trainer.laad(); } };
nav.stop = () => { if (nav.hier.s !== 'Trainen' || !trainer.loopt) return false; stop(nav.hier); return true; };

function train(o) {
  staat.doelVoor = doelVan(o, archief.langste(o));
  // de eerste keer toont de app hoe je deze oefening filmt
  const nieuw = !keuze.uitleg[o.id] && !archief.langste(o); keuze.uitleg = { ...keuze.uitleg, [o.id]: true };
  nav.ga(['Kiezen', { s: 'Trainen', o }, ...(nieuw ? [{ s: 'Uitleg', o }] : [])]);
}
function stop(s) {
  trainer.stop(); if (s.proef) return nav.terug();
  staat.filter = s.o; staat.boven = null; staat.bezig = true; trainer.afronden?.finally(() => zet({ bezig: false }));
  return nav.ga(['Kiezen', { s: 'Klaar', sinds: trainer.begonnen, o: s.o, doel: staat.doelVoor }]);
}
const videos = () => nav.ga(['Kiezen', 'Ik', 'Videos']), naarSamen = () => { samen.gezien = null; nav.ga(['Kiezen', 'Samen']); };
const naarTab = (t) => ({ TRAINEN: () => nav.begin(), VOORUITGANG: () => nav.ga(['Kiezen', 'Vooruitgang']), IK: () => nav.ga(['Kiezen', 'Ik']), SAMEN: naarSamen })[t]();
const opnieuwBeginnen = () => { staat.animatie = true; nav.ga(['Kiezen', 'Welkom']); };
const melden = (o) => nav.naar('Melden', { o }), naarVideo = (p) => nav.naar('Video', { id: p.id });
async function nodigUit(naam) {
  const u = await stuurTekst(tt(`Train mee in CaliCam en probeer mijn tijd te kloppen. Mijn naam daar is ${naam}. Je haalt de app op https://r1075032.github.io/calicam/`, `Train with me on CaliCam and try to beat my time. My name there is ${naam}. Get the app at https://r1075032.github.io/calicam/`));
  if (u === 'kopie') samen.zegt(tt('De uitnodiging is gekopieerd. Plak ze in een bericht.', 'Invite copied. Paste it into a message.'));
}
const gescand = (t) => { nav.terug(); const n = uitCode(t); if (n) samen.voegToe(n); else samen.fout(tt('Dit is geen code van CaliCam.', "This isn't a CaliCam code.")); };
const geenScan = () => { nav.terug(); samen.fout(tt('Scannen lukt niet op deze telefoon. Vul de naam in.', "Scanning doesn't work on this phone. Type the name instead.")); };

/** Wat hier hoorde te staan is intussen gewist. */
function Weg() { effect(() => { nav.terug(); }); return Scherm(); }
const poging = (id, f) => { const p = archief.pogingen.find((x) => x.id === id); return p ? f(p) : h(Weg, {}); };
const { terug, naar } = nav;

/** Van elke naam het scherm. */
const SCHERM = {
  Kiezen: () => h(Kiezen, { boven: staat.boven, zetBoven: (o) => zet({ boven: o }), klassement: (o) => { staat.filter = o; naar('Klassement'); }, kies: train, alle: () => naar('Oefeningen'), duels: () => naar('Duels'), doel: () => naar('Doel', { o: staat.boven ?? archief.laatste() }), naar: naarTab,
    tip: isIphone() && !alsApp() && !keuze.tipWeg ? Tipkaart(() => zet({ blad: 'begin' }), () => { keuze.tipWeg = true; }) : null }),
  Oefeningen: () => Oefeningen({ terug, kies: train }),
  Trainen: (s) => (!magFilmen() ? Eerste(trainer.geweigerd, terug, () => { trainer.geweigerd = false; keuze.camera = true; }) : Trainen({ terug, meld: () => melden(s.o), uitleg: () => naar('Uitleg', { o: s.o }), stop: () => stop(s) })),
  Welkom: () => Welkom({ ingelogd: samen.stand === 'IN', verder: () => naar('Keuzes'), inloggen: () => naar('Inloggen') }),
  Inloggen: () => h(Inloggen, {}), Keuzes: () => Keuzes({ verder: () => naar('Proef') }),
  Proef: () => Proef({ magFilmen: magFilmen(), begin: () => { keuze.camera = true; naar('Trainen', { o: OEF.PLANK, proef: true }); }, over: () => nav.begin() }),
  ProefGelukt: (s) => h(ProefGelukt, { score: s.score, verder: () => nav.ga(['Kiezen', 'Oefeningen']) }),
  Uitleg: (s) => Filmuitleg({ oefening: s.o, terug }), Klaar: (s) => h(NaTraining, { s }),
  Vooruitgang: () => h(Vooruit, { oefening: staat.filter, kies: (o) => zet({ filter: o }), train, doel: () => naar('Doel', { o: staat.filter }), open: naarVideo, meld: () => melden(staat.filter), naar: naarTab }),
  Doel: (s) => h(Doelkiezer, { begin: s.o, terug }), Video: (s) => poging(s.id, (p) => h(Video, { p, terug, deel: () => naar('Delen', { id: p.id }) })),
  Delen: (s) => poging(s.id, (p) => h(Delen, { p, terug, plaats: () => naar('Plaatsen', { id: p.id }) })), Plaatsen: (s) => poging(s.id, (p) => h(Plaatsen, { p, terug, gelukt: naarSamen })),
  Ik: () => h(Ik, { instellen: () => naar('Instellen'), bewerk: () => naar('Bewerken'), beheer: () => naar('Beheer'), account: naarSamen, videos: () => { const p = archief.pogingen.find((x) => x.bewaard); if (p) staat.filter = p.oefening; naar('Videos'); }, open: naarVideo, naar: naarTab }),
  Videos: () => h(Videos, { oefening: staat.filter, terug, kies: (o) => zet({ filter: o }), open: naarVideo, train, naar: naarTab }),
  Samen: () => { const o = archief.laatste(), b = archief.langste(o); return h(Samenscherm, { reacties: (x) => naar('Reacties', { id: x.id }), klassement: () => naar('Klassement'), vrienden: () => naar('Vrienden'), voegToe: () => naar('VoegToe'), duels: () => naar('Duels'), train, naar: naarTab, nodigUit, beste: b > 0 ? o.cijfer(b) : null }); },
  Reacties: (s) => { const b = samen.berichten?.find((x) => x.id === s.id); return b ? h(Reacties, { b, terug }) : h(Weg, {}); }, Klassement: () => h(Klassement, { begin: staat.filter, terug }), Profiel: (s) => h(Profielscherm, { p: s.wie, videos, terug }), Bewerken: () => h(ProfielBewerken, { terug }),
  Duels: () => h(Duels, { terug, vrienden: () => naar(samen.vriendjes().length ? 'Vrienden' : 'VoegToe'), train }), Vrienden: () => h(Vrienden, { terug, voegToe: () => naar('VoegToe'), videos, train }), VoegToe: () => h(VoegToe, { terug, scan: () => naar('Scannen'), nodigUit, videos }), Scannen: () => h(Scannen, { terug, gelezen: gescand, mis: geenScan }),
  Beheer: () => h(Beheer, { terug }), Instellen: () => Instellen({ terug, open: (d) => { samen.zegt(null); naar('Instel', { deel: d }); } }),
  Instel: (s) => Instel({ deel: s.deel, bewaar: (t) => stuurBestand(new Blob([t], { type: 'text/plain' }), 'CaliCam mijn gegevens.txt', 'text/plain'), inloggen: naarSamen, weg: () => naarTab('IK'), wis: () => { archief.vanafNul(); keuze.doelen = {}; zet({ boven: null, filter: archief.laatste() }); }, fout: () => melden(null), begin: opnieuwBeginnen, beginscherm: () => zet({ blad: 'begin' }), terug }),
  Melden: (s) => h(Foutmelden, { eerst: s.o, terug }),
};
function Inloggen() { effect(() => { if (samen.stand === 'IN') nav.ga([...nav.pad.slice(0, -1), 'Keuzes']); }, [samen.stand]); return Scherm(Terugkop(tt('Inloggen', 'Log in'), terug), Poort()); }
/** Eerst vieren als je je doel haalde of je beste verbeterde, dan het overzicht. */
function NaTraining({ s }) {
  const o = s.o, metingen = archief.metingen.filter((m) => m.id >= s.sinds && m.oefening === o), beste = metingen.reduce((a, m) => (!a || m.score > a.score ? m : a), null), pogingen = archief.pogingen.filter((p) => p.id >= s.sinds), vorige = vorigeBeste(archief.metingen, o, s.sinds), doel = beste && beste.score >= s.doel ? s.doel : null;
  const vier = !!beste && (doel !== null || (vorige > 0 && Math.round(beste.score * 10) > Math.round(vorige * 10))) && staat.gevierd !== s.sinds, klaar = () => zet({ gevierd: s.sinds }); vangTerug(vier, klaar);
  if (!vier) return h(Klaar, { key: 'klaar', oefening: o, pogingen, metingen, bezig: staat.bezig, open: naarVideo, sluit: videos, vooruitgang: () => { staat.filter = o; naarTab('VOORUITGANG'); }, verder: () => train(o), fout: () => melden(o) });
  const v = pogingen.filter((p) => p.bewaard).reduce((a, p) => (!a || archief.score(p) > archief.score(a) ? p : a), null);
  return h(Gehaald, { key: 'gehaald', oefening: o, doel, score: beste.score, vorige, poging: v, deel: v ? () => { klaar(); naar('Delen', { id: v.id }); } : null, nieuwDoel: () => { klaar(); naar('Doel', { o }); }, verder: () => { klaar(); train(o); }, sluit: klaar });
}

/** Alles samen. */
function App() {
  const s = nav.hier, score = trainer.geproefd, k = samen.terug, zetten = k && k !== staat.later && ['Kiezen', 'Samen', 'Ik', 'Instel'].includes(s.s);
  effect(() => { if (score === null || !((s.s === 'Trainen' && s.proef) || s.s === 'Proef')) return; trainer.geproefd = null; trainer.stop(); nav.ga([...(s.s === 'Trainen' ? nav.pad.slice(0, -1) : nav.pad), { s: 'ProefGelukt', score }]); }, [score, s.s]);
  effect(() => { if (samen.kopieAan !== true) return undefined; const t = setTimeout(() => samen.bewaarKopie(), 1500); return () => clearTimeout(t); }, [samen.stand, samen.kopieAan, k, archief.metingen, keuze.doelen]);
  effect(() => { if (trainer.modelKlaar && !keuze.geladen) keuze.geladen = true; }, [trainer.modelKlaar]); vangTerug(!!zetten, () => zet({ later: k }));
  if (staat.eerstZetten) return h('div', { class: 'scherm' }, Beginschermuitleg({ verder: () => { staat.eerstZetten = false; ververs(); } }));
  const vol = ['Trainen', 'Scannen'].includes(s.s), sleutel = zetten ? 'terugzetten' : `${nav.pad.length} ${s.s} ${s.id ?? s.o?.id ?? s.wie?.id ?? s.deel ?? ''}`;
  return h('div', {}, h('div', { key: sleutel, class: vol ? 'vol' : 'scherm', style: s.s === 'ProefGelukt' ? `background:${K.geel}` : '' }, zetten ? h(Terugzetten, { k }) : SCHERM[s.s](s)), staat.blad ? h(Beginschermblad, { key: 'blad', sluit: () => zet({ blad: null }) }) : null, staat.animatie ? h(Animatie, { key: 'animatie', verder: () => zet({ animatie: false }) }) : null);
}

// ---- starten ----
leesTaal(); staat.filter = archief.laatste();
samen.mijn = () => archief.kopie(keuze.doelen);
samen.zetTerug = (k) => { archief.zetTerug(k); keuze.doelen = { ...k.doelen }; if (nav.hier.s !== 'Trainen') staat.filter = archief.laatste(); };
if (!keuze.begonnen) {
  staat.animatie = !location.hash.includes('id_token');
  // wie de app al gebruikte, ziet enkel de animatie
  if (!archief.metingen.length) { nav.pad = [{ s: 'Kiezen' }, { s: 'Welkom' }]; staat.eerstZetten = isIphone() && !alsApp() && staat.animatie; }
}
luister(); nav.ga(nav.pad); toon(document.getElementById('app'), App);
samen.naGoogle().then((ja) => { if (ja) { if (keuze.begonnen) naarSamen(); else nav.ga(['Kiezen', 'Welkom', 'Inloggen']); } });
archief.ruimOp(); navigator.storage?.persist?.().catch(() => {});
if (keuze.geladen) setTimeout(() => trainer.laad(), 1200); // de herkenning staat al op je telefoon, dan kan ze alvast klaarstaan
// op een iPhone telt een tik pas als je vinger weer omhoog gaat, dus niet bij pointerdown
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => Stem.wek(), { passive: true, capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Stem.weg(); nav.stop(); trainer.sluit(); logboek.bewaar(); return; } // wie de app verlaat tijdens een training, vindt daarna het overzicht terug
  archief.ruimOp(); if (nav.hier.s === 'Trainen' && magFilmen()) trainer.open(); if (samen.stand === 'IN') samen.kijk(); nieuwer();
});
// het toetsenbord van een iPhone schuift over de app: dan maken we ze even kleiner
const vv = window.visualViewport, app = document.getElementById('app');
if (vv) { const pas = () => { const open = innerHeight - vv.height > 120 && vv.scale === 1; app.style.height = open ? `${vv.height}px` : ''; app.style.top = open ? `${vv.offsetTop}px` : ''; app.classList.toggle('typt', open); }; vv.addEventListener('resize', pas); vv.addEventListener('scroll', pas); }

/** Een nieuwe versie neemt het over als je niet bezig bent. */
let dienst = null, eerder = !!navigator.serviceWorker?.controller;
function nieuwer() { dienst?.update().catch(() => {}); if (dienst?.waiting && ['Kiezen', 'Welkom'].includes(nav.hier.s) && !staat.animatie) dienst.waiting.postMessage('neem'); }
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  navigator.serviceWorker.register('dienst.js').then((d) => { dienst = d; nieuwer(); }, (e) => logboek.schrijf(`dienst: ${e?.message}`));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (eerder && !trainer.loopt) location.reload(); eerder = true; });
}
