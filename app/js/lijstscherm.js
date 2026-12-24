// Het beginscherm, de lijst met oefeningen, het overzicht na je training en je video's.
import { h, K, T, Kop, Knop, Stil, Kortknop, Openrij, Icoon, Naar, Lijn, Kopregel, Terugkop, Scherm, Rol, Onderbalk, Beeld, Filmpje, Ruimte, effect, lokaal } from './stijl.js';
import { tt, klok } from './taal.js';
import { OEFENINGEN, OEF } from './regels.js';
import { Vooruitgang, dag, plusDagen } from './vooruitgang.js';
import { archief } from './archief.js';
import { keuze, doelVan } from './kluis.js';
import { Figuur } from './figuur.js';
import { samen } from './samen.js';
import { duelregel, koploper, dagnaam, datum, uur } from './stand.js';
import { Duelbalk } from './duels.js';
import { balk } from './samenstuk.js';
export { datum };

/** Hoeveel je nog tekortkomt, gerekend met de tijd die op het scherm staat: 14,4 van 15 is nog 0,6. */
export const nog = (o, beste, doel) => o.kort(Math.max(o.telt ? 1 : .1, doel - Math.round(beste * 10) / 10));

/** Elke rij gaat van makkelijk naar moeilijk. */
export const soorten = () => [['Handstand', 'HANDSTAND HSPU EENARM'], ['Levers', 'TUCKLEVER BACKLEVER HUMANFLAG FRONTLEVER'], ['Planche', 'ELBOWLEVER TUCKPLANCHE PLANCHE'], [tt('Buik', 'Core'), 'PLANK LEGRAISE LSIT VSIT'], [tt('Trekken', 'Pull'), 'CHINUP PULLUP MUSCLEUP'], [tt('Duwen', 'Push'), 'PUSHUP DIP'], [tt('Benen', 'Legs'), 'SQUAT PISTOL']].map(([n, r]) => [n, r.split(' ').map((id) => OEF[id])]);
const uniek = (l) => [...new Set(l)];
export function oefenrij(gekozen, gedaan, alles) { const rij = uniek([...gedaan, OEF.HANDSTAND]); return alles ? uniek([...(gekozen ? [gekozen] : []), ...rij, ...soorten().flatMap((s) => s[1])]) : !gekozen || rij.includes(gekozen) ? rij : [gekozen, ...rij]; }

/** Een rij oefeningen om door te vegen: wat je al trainde, het laatste eerst, en altijd de handstand. Met alles komt de rest erachter. */
export function Oefeningkeuze({ gekozen, alles = false, meer, kies }) {
  const s = lokaal({ rij: oefenrij(gekozen, archief.gedaan(), alles), n: null }), n = archief.metingen.length; if (s.n !== n) { s.rij = oefenrij(gekozen, archief.gedaan(), alles); s.n = n; }
  const anders = meer ? h('button', { onClick: meer, style: `min-height:48px;border-radius:3px;border:1.5px solid ${K.rand};padding:0 16px;flex:none` }, T(tt(`Alle ${OEFENINGEN.length}`, `All ${OEFENINGEN.length}`), { d: 600, een: true })) : null;
  const vakjes = s.rij.map((o) => { const aan = o === gekozen; return h('button', { role: 'radio', 'aria-checked': String(aan), ref: aan && !alles ? (n) => { const v = n.parentNode; v.scrollLeft = n.offsetLeft - v.clientWidth / 2 + n.offsetWidth / 2; } : null, onClick: () => kies(o), style: `min-height:48px;border-radius:3px;background:${aan ? K.krijt : K.vlak};padding:0 16px;flex:none` }, T(o.naam, { k: aan ? K.inkt : K.krijt, d: 600 }, 'white-space:nowrap')); });
  return h('div', { class: 'veeg', role: 'radiogroup', style: 'padding:0 20px;gap:8px;position:relative' }, vakjes[0], anders, vakjes.slice(1));
}
/** Vier oefeningen naast elkaar. Wit heb je al gedaan, grijs nog niet. */
export const Vakken = (rij, kies) => h('div', { style: 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:0 20px;flex:none' }, rij.map((o) => {
  const beste = archief.langste(o);
  return h('button', { onClick: () => kies(o), class: 'k', style: `min-height:126px;border-radius:4px;background:${K.vlak};padding:6px 4px 9px 7px;display:flex;align-items:stretch;justify-content:flex-start` },
    Figuur(o, 66, 'margin:0 auto 6px', beste > 0 ? K.krijt : K.grijzer, K.vlak), T(o.naam, { m: 14, d: 600, b: 92, r: 1.15 }), beste > 0 ? T(o.kort(beste), { m: 20, d: 800, b: 70, r: 1.1, vast: true, een: true }, 'margin-top:3px') : null);
}));
export const Oefeningen = ({ terug, kies, titel }) => Scherm(Terugkop(titel ?? tt('Oefeningen', 'Exercises'), terug), T(tt('Elke rij gaat van makkelijk naar moeilijk.', 'Each row goes from easy to hard.'), { m: 15, k: K.stof }, 'padding:0 20px 8px'),
  Rol('padding-bottom:24px', soorten().map(([naam, rij]) => [T(naam, { d: 600 }, 'padding:12px 20px 6px'), Vakken(rij, kies)])));

/** Bekende oefeningen voor wie nog niet veel deed. */
const BEKEND = ['HANDSTAND', 'FRONTLEVER', 'PUSHUP', 'PULLUP', 'PLANK', 'SQUAT'].map((id) => OEF[id]);
const vuller = (deel, hoog, css = '') => h('div', { style: `height:${hoog}px;border-radius:2px;background:${K.spoor};overflow:hidden;${css}` }, h('div', { style: `height:100%;width:${Math.min(1, Math.max(0, deel)) * 100}%;background:${K.geel}` }));

/** Wat je het laatst trainde met een grote startknop, en daaronder je andere oefeningen. Tik je er een aan, dan komt die bovenaan. */
export function Kiezen({ boven, zetBoven, klassement, kies, alle, duels, doel, naar, tip }) {
  effect(() => { samen.kijk(); });
  const eerst = boven ?? archief.laatste(), rest = archief.gedaan().filter((o) => o !== eerst), rol = lokaal({ n: null });
  effect(() => { rol.n?.scrollTo?.({ top: 0, behavior: 'smooth' }); }, [boven?.id]);
  const duel = samen.ik && duelregel(samen.duels, samen.ik.id, Date.now()), beste = archief.langste(eerst), stand = duel || !beste ? null : koploper(samen.standen, samen.ik?.id ?? '', samen.vriendjes(), eerst, beste);
  return Scherm(
    h('div', { class: 'r', style: 'min-height:76px;padding:0 8px 0 20px;justify-content:space-between;flex:none' }, h('div', { class: 'r', style: 'gap:10px' }, Icoon('logo', 36), Kop('CaliCam', '', { vast: true })), Weekdoel(Vooruitgang.trainingen(archief.metingen, dag(Date.now())), keuze.week, doel)),
    h('div', { class: 'rol k', ref: (n) => { rol.n = n; } }, tip, Duelbalk(duels), Hoofdvak(eerst, stand, () => klassement(eerst), () => kies(eerst)),
      rest.length ? [T(tt('Jouw oefeningen', 'Your exercises'), { d: 600 }, 'padding:20px 20px 4px'), rest.map((o, i) => [i ? Lijn('margin:0 20px') : null, Rij(o, () => zetBoven(o))])] : null,
      rest.length < 2 ? [T(tt('Ook leuk om te proberen', 'Also fun to try'), { d: 600 }, 'padding:20px 20px 10px'), Vakken(BEKEND.filter((o) => o !== eerst && !rest.includes(o)).slice(0, 4), kies)] : null,
      h('div', { style: 'flex:1' }),
      h('button', { onClick: alle, class: 'r', style: `margin:16px 20px 14px;min-height:54px;border-radius:3px;background:${K.vlak};padding:0 16px;justify-content:space-between;display:flex;flex:none` }, T(tt(`Alle ${OEFENINGEN.length} oefeningen`, `All ${OEFENINGEN.length} exercises`), { d: 600 }), Naar())),
    balk('TRAINEN', naar));
}
/** Een vakje per dag die je wilt trainen. */
const Weekdoel = (gedaan, doel, wijzig) => h('button', { onClick: wijzig, 'aria-label': tt(`${gedaan} van ${doel} trainingen deze week, doel wijzigen`, `${gedaan} of ${doel} workouts this week, change goal`), class: 'r', style: 'min-height:48px;padding:0 4px 0 8px;gap:6px;border-radius:3px;display:flex' },
  h('div', { class: 'k', style: 'align-items:flex-end' }, h('div', { style: 'width:112px;display:flex;gap:4px;margin-bottom:6px' }, Array.from({ length: doel }, (_, i) => h('div', { style: `flex:1;height:8px;border-radius:2px;background:${i < gedaan ? K.geel : K.spoor}` }))),
    T(gedaan >= doel ? tt('Weekdoel gehaald', 'Weekly goal reached') : tt(`${gedaan} van ${doel} deze week`, `${gedaan} of ${doel} this week`), { m: 14, r: 1.2, vast: true, een: true })), Naar(18));
/** Je laatste oefening: je beste, hoe ver je van je doel zit, en Start. */
function Hoofdvak(o, stand, klassement, start) {
  const beste = archief.langste(o), doel = doelVan(o, beste);
  return h('div', { style: `position:relative;background:${K.vlak};padding:18px 20px ${stand ? 4 : 20}px;flex:none` }, Figuur(o, 88, 'position:absolute;top:18px;right:20px', K.krijt, K.vlak), Kop(o.naam, 'padding-right:92px', { m: 30 }),
    beste > 0 ? [h('div', { style: 'display:flex;align-items:flex-end;gap:8px' }, T(o.cijfer(beste), { m: o.cijfer(beste).length < 5 ? 112 : 92, d: 850, b: 62, r: .95, vast: true }), T(o.eenheid(beste), { m: 36, d: 850, b: 62, r: 1, vast: true }, 'padding-bottom:12px')), vuller(beste / doel, 8, 'margin:6px 0 8px'),
      h('div', { class: 'r', style: 'justify-content:space-between' }, T(tt(`Nog ${nog(o, beste, doel)}`, `${nog(o, beste, doel)} to go`)), T(tt(`Doel ${o.kortHeel(doel)}`, `Goal ${o.kortHeel(doel)}`)))]
      : [Kop(o.telt ? tt('Zet je eerste reeks', 'Do your first set') : tt('Zet je eerste tijd', 'Set your first time'), 'padding:26px 92px 8px 0', { 'aria-level': '2' }), T(tt(`Je eerste doel is ${o.kortHeel(doel)}`, `Your first goal is ${o.kortHeel(doel)}`))],
    Knop('Start', start, 'margin-top:16px'),
    stand ? h('button', { onClick: klassement, class: 'r', style: 'width:100%;margin-top:4px;min-height:48px;justify-content:space-between;display:flex' }, T(stand[1], { voor: stand[0] }, 'flex:1'), Naar()) : null);
}
function Rij(o, kies) {
  const beste = archief.langste(o), doel = doelVan(o, beste);
  return h('button', { onClick: kies, class: 'r', style: 'width:100%;min-height:76px;padding:8px 20px;gap:14px;display:flex;flex:none' }, Figuur(o, 52), h('div', { class: 'g' }, T(o.naam, { d: 600, r: 1.2 }), vuller(beste / doel, 5, 'margin:5px 0'), T(tt(`Doel ${o.kortHeel(doel)}`, `Goal ${o.kortHeel(doel)}`), { m: 15, k: K.stof, r: 1.2 })), T(o.kort(beste), { m: 24, d: 800, b: 72, vast: true }, 'white-space:nowrap'), Naar(18));
}

const Cijfer = (getal, uitleg) => h('div', {}, T(getal, { m: 46, d: 800, b: 70, r: 1, vast: true }), T(uitleg, { m: 15, k: K.stof }));
export function Klaar({ oefening: o, pogingen, metingen, open, sluit, vooruitgang, verder, fout, bezig }) {
  const goed = pogingen.filter((p) => p.bewaard), kort = pogingen.filter((p) => !p.bewaard), som = metingen.reduce((s, m) => s + m.score, 0), n = metingen.length;
  return Scherm(Kopregel(tt('Je training', 'Your workout'), tt('Sluiten', 'Close'), sluit), Rol('padding:0 20px',
    h('div', { style: 'display:flex;justify-content:space-between;padding-bottom:18px' }, Cijfer(o.cijfer(Math.max(0, ...metingen.map((m) => m.score))), o.telt ? tt('meeste', 'most') : tt('langste', 'longest')), Cijfer(`${n}`, o.telt ? (n === 1 ? tt('reeks', 'set') : tt('reeksen', 'sets')) : n === 1 ? tt('poging', 'attempt') : tt('pogingen', 'attempts')),
      o.telt || Math.round(som * 10) < 600 ? Cijfer(`${Math.round(som)}`, o.telt ? tt('keer samen', 'reps in total') : tt('seconden samen', 'seconds in total')) : Cijfer(klok(som), tt('minuten samen', 'minutes in total'))),
    bezig ? T(tt('Je laatste video wordt bewaard.', 'Saving your last video.'), { k: K.stof }, 'padding-bottom:14px') : null,
    archief.nietBewaard ? T(tt('Je video opslaan lukte niet. Kijk of je telefoon vol is. Je tijd telt wel mee.', "Your video couldn't be saved. Check if your phone is full. Your time still counts."), { k: K.rood }, 'padding-bottom:14px') : null,
    goed.map((p) => h('div', { key: p.id }, Lijn(), h('button', { onClick: () => open(p), class: 'r', style: 'width:100%;padding:8px 0;gap:16px;display:flex' }, Filmpje(p, 'width:72px;height:84px'), T(p.oefening.cijfer(archief.score(p)), { m: 46, d: 700, b: 70, r: 1, vast: true }, 'flex:1'),
      h('div', { class: 'k', style: 'align-items:flex-end;gap:4px' }, T(uur(new Date(p.id)), { m: 15, k: K.stof }), archief.isRecord(p) ? T(tt('Je record', 'Your PR'), { m: 15, k: K.geel, d: 600 }) : null)))),
    kort.length ? [Kop(o.telt ? tt('Te weinig, niet bewaard', 'Too few, not saved') : tt('Te kort, niet bewaard', 'Too short, not saved'), 'padding-top:24px', { m: 24 }), T(tt('Deze verdwijnen morgen vanzelf.', 'These disappear by themselves tomorrow.'), { m: 15, k: K.stof }, 'padding:2px 0 12px')] : null,
    kort.map((p) => h('div', { key: p.id }, Lijn(), h('div', { class: 'r', style: 'padding:8px 0;gap:16px' }, h('button', { onClick: () => open(p), class: 'r g', style: 'gap:16px;display:flex' }, Filmpje(p, 'width:72px;height:56px', true), T(p.oefening.cijfer(archief.score(p)), { m: 30, k: K.stof, d: 700, b: 70, r: 1, vast: true })), Kortknop(tt('Toch bewaren', 'Keep anyway'), () => archief.tochBewaren(p))))),
    Lijn(), Openrij(tt('Klopt er iets niet?', 'Something wrong?'), tt('Meld een fout', 'Report a problem'), fout)),
  h('div', { style: 'display:flex;gap:10px;padding:12px 20px 24px;flex:none' }, Knop(tt('Verder trainen', 'Keep training'), verder, 'flex:1.2 1 0;width:auto'), Stil(tt('Vooruitgang', 'Progress'), vooruitgang, 'flex:1 1 0')));
}

export function Videos({ oefening: o, terug, kies, open, train, naar }) {
  const lijst = archief.pogingen.filter((p) => p.bewaard && p.oefening === o), dagen = new Map(); for (const p of lijst) { const d = +dag(p.id); dagen.set(d, [...(dagen.get(d) ?? []), p]); }
  return Scherm(Terugkop(tt("Video's", 'Videos'), terug), h(Oefeningkeuze, { gekozen: o, kies }),
    !lijst.length ? h('div', { class: 'g k', style: 'padding:0 20px;justify-content:center' }, Kop(tt(`Nog geen ${o.klein}`, `No ${o.klein} yet`)), T(tt(`${o.telt ? 'Doe genoeg keren na elkaar' : `Hou een ${o.klein} lang genoeg vast`} en de video komt hier.`, `${o.telt ? 'Do enough reps in a row' : `Hold a ${o.klein} long enough`} and the video shows up here.`), { k: K.stof }, 'padding:8px 0 18px'), Knop(tt(`${o.naam} trainen`, `Train ${o.klein}`), () => train(o)))
      : Rol('padding:0 20px', [...dagen].map(([d, van]) => h('div', { key: d }, T(dagnaam(new Date(d)), { d: 600 }, 'padding:22px 0 10px'), h('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 8px;padding-bottom:14px' }, van.map((p) => h('button', { key: p.id, onClick: () => open(p), 'aria-label': tt(`${o.naam} van ${o.voluit(archief.score(p))}`, `${o.naam}, ${o.voluit(archief.score(p))}`) }, h(Beeld, { poging: p, css: 'aspect-ratio:9/16;border-radius:4px' }), T(o.cijfer(archief.score(p)), { m: 30, d: 700, b: 72, r: 1, vast: true }, 'padding-top:6px'))))))),
    balk('IK', naar));
}
