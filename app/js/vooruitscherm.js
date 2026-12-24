// Vooruitgang per week, je doel, en het gele scherm als je iets haalde.
import { h, K, T, Kop, Knop, Stil, Kortknop, Openrij, Icoon, Lijn, Kopregel, Terugkop, Scherm, Rol, Wissel, Beeld, Ruimte, lokaal } from './stijl.js';
import { tt, Taal } from './taal.js';
import { Vooruitgang, dag, maandag } from './vooruitgang.js';
import { archief } from './archief.js';
import { keuze, doelVan, zetDoel } from './kluis.js';
import { Oefeningkeuze, datum, nog } from './lijstscherm.js';
import { balk } from './samenstuk.js';
const DM = { day: 'numeric', month: 'long' };

export function Vooruit({ oefening: o, kies, train, doel: naarDoel, open, meld, naar }) {
  const langste = archief.langste(o), doel = doelVan(o, langste), vandaag = dag(Date.now()), weken = Vooruitgang.weken(archief.metingen, o, vandaag), s = lokaal({ kies: null, bij: '' });
  const laatste = weken.findLastIndex((w) => w.beste > 0), gekozen = s.bij === o.id && s.kies !== null ? s.kies : laatste < 0 ? weken.length - 1 : laatste, keer = Vooruitgang.trainingen(archief.metingen, vandaag), som = Math.round(Vooruitgang.samen(archief.metingen, o, vandaag));
  const dagtekst = (d) => datum(d, d.getFullYear() === vandaag.getFullYear() ? DM : { ...DM, year: 'numeric' });
  return Scherm(Kopregel(tt('Vooruitgang', 'Progress')), h(Oefeningkeuze, { gekozen: o, kies }),
    !langste ? h('div', { class: 'g k', style: 'padding:0 20px;justify-content:center' }, Kop(tt(`Nog geen ${o.klein}`, `No ${o.klein} yet`)), T(tt(`Na je eerste training zie je hier ${o.telt ? 'hoeveel keer je haalt' : 'je tijd'}. Vanaf de tweede week zie je of je vooruitgaat.`, `After your first workout you'll see ${o.telt ? 'your reps' : 'your time'} here. From the second week on you'll see your progress.`), { k: K.stof }, 'padding:8px 0 18px'), Knop(tt(`${o.naam} trainen`, `Train ${o.klein}`), () => train(o)))
      : Rol('padding:0 20px',
        h('div', { style: 'display:flex;align-items:flex-end;gap:8px;padding-top:16px' }, T(o.cijfer(langste), { m: o.cijfer(langste).length < 5 ? 112 : 92, d: 850, b: 62, r: .95, vast: true }), T(o.eenheid(langste), { m: 36, d: 850, b: 62, r: 1, vast: true }, 'padding-bottom:11px')),
        T(Vooruitgang.zin(weken, langste, o), {}, 'padding-top:4px'),
        // met een enkele week valt er nog niets te vergelijken
        weken.filter((w) => w.beste > 0).length < 2 ? Doelrij(o, doel, naarDoel, 'margin-top:10px') : Grafiek(weken, doel, o, gekozen, (i) => { s.kies = i; s.bij = o.id; }, naarDoel),
        Weekvak(weken[gekozen], o, open),
        h('div', { style: 'display:flex;gap:12px;padding:18px 0 8px' }, [[`${keer}`, keer === 1 ? tt('training deze week', 'workout this week') : tt('trainingen deze week', 'workouts this week')], [o.kortHeel(som), tt(`${o.klein} deze week`, `${o.klein} this week`)]].map(([groot, klein]) => h('div', { class: 'g' }, T(groot, { m: 36, d: 800, b: 70, r: 1.1, vast: true }), T(klein, { m: 15, k: K.stof, r: 1.2 })))),
        Vooruitgang.mijlpalen(archief.metingen, o, langste, doel).map((m) => [h('div', { class: 'r', style: 'min-height:48px;justify-content:space-between;gap:12px' }, T(o.kortHeel(m.waarde), { m: 24, d: 750, b: 75 }), T(m.gehaald ? (m.dag ? tt(`Gehaald op ${dagtekst(m.dag)}`, `Reached on ${dagtekst(m.dag)}`) : tt('Gehaald', 'Reached')) : tt(`Je volgende, nog ${nog(o, langste, m.waarde)}`, `Up next, ${nog(o, langste, m.waarde)} to go`), { m: 15, k: m.gehaald ? K.stof : K.krijt })), Lijn()]),
        Openrij(tt('Klopt er iets niet?', 'Something wrong?'), tt('Meld een fout', 'Report a problem'), meld), Ruimte(16)),
    balk('VOORUITGANG', naar));
}
/** Je doel met de knop om het te wijzigen. */
const Doelrij = (o, doel, wijzig, css = '') => h('div', { class: 'r', style: `justify-content:space-between;position:relative;${css}` }, T(tt(`Doel ${o.kortHeel(doel)}`, `Goal ${o.kortHeel(doel)}`), { d: 600 }), Kortknop(tt('Wijzigen', 'Change'), wijzig));

/** Je beste per week, met een datum onder elke staaf. De streepjeslijn is je doel. */
function Grafiek(weken, doel, o, gekozen, kies, wijzig) {
  const top = Math.max(doel, ...weken.map((w) => w.beste)), HOOG = 140, BOVEN = 58, y = BOVEN + HOOG * (1 - doel / top), dm = (w) => datum(w.begin, DM);
  return h('div', {}, h('div', { style: `position:relative;height:${HOOG + BOVEN}px` },
    h('div', { style: `position:absolute;left:0;right:0;top:${y - .75}px;height:1.5px;background:repeating-linear-gradient(90deg,${K.stof} 0 6px,transparent 6px 11px)` }),
    h('div', { style: 'position:absolute;inset:0;display:flex' }, weken.map((w, i) => { const aan = i === gekozen; return h('button', { onClick: () => kies(i), 'aria-pressed': String(aan), 'aria-label': tt(`Week van ${dm(w)}: ${w.beste > 0 ? o.voluit(w.beste) : 'niet getraind'}`, `Week of ${dm(w)}: ${w.beste > 0 ? o.voluit(w.beste) : 'no training'}`), style: 'flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center' },
      aan && w.beste > 0 ? T(o.cijfer(w.beste), { d: 800, b: 70, r: 1.1, vast: true }, `background:${K.beton};padding:0 2px;margin-bottom:2px;white-space:nowrap`) : null,
      w.beste > 0 ? h('div', { style: `width:22px;height:${Math.max(3, HOOG * w.beste / top)}px;border-radius:3px 3px 0 0;background:${aan ? K.krijt : K.spoor};flex:none` }) : h('div', { style: `width:14px;height:3px;background:${aan ? K.krijt : K.spoor};flex:none` })); })),
    Doelrij(o, doel, wijzig, 'z-index:1')),
  h('div', { style: 'display:flex;padding:6px 0 5px' }, weken.map((w, i) => T(i === weken.length - 1 ? tt('nu', 'now') : `${w.begin.getDate()}`, { m: 14, k: i === gekozen ? K.krijt : K.stof, d: i === gekozen ? 700 : 400, r: 1.2, vast: true, mid: true }, 'flex:1 1 0'))),
  h('div', { style: 'display:flex' }, Vooruitgang.maanden(weken).map(({ maand, weken: n }) => h('div', { style: `flex:${n} 1 0;min-width:0;padding:0 3px` }, h('div', { style: `height:1px;background:${K.spoor}` }), T(maand.toLocaleDateString(Taal.streek, { month: n > 1 ? 'long' : 'short' }).replace('.', ''), { m: 14, k: K.stof, r: 1.2, vast: true, mid: true, een: true }, 'padding-top:4px')))));
}
/** De week die je aantikte, met je beste video van toen als je die nog hebt. */
function Weekvak(w, o, open) {
  const v = archief.pogingen.filter((p) => p.bewaard && p.oefening === o && +maandag(dag(p.id)) === +w.begin).reduce((b, p) => (!b || archief.score(p) > archief.score(b) ? p : b), null), video = v && archief.score(v) >= w.beste - .05 ? v : null;
  return h(video ? 'button' : 'div', { onClick: video ? () => open(video) : null, 'aria-label': video ? tt('Video bekijken', 'Watch video') : null, class: 'r', style: `width:100%;margin-top:16px;border-radius:4px;background:${K.vlak};min-height:72px;padding:8px;gap:14px;display:flex` }, video ? h(Beeld, { poging: video, key: video.id, css: 'width:64px;height:76px;border-radius:3px;flex:none' }) : null,
    h('div', { class: 'g', style: video ? '' : 'padding-left:8px' }, T(tt(`Week van ${datum(w.begin, DM)}`, `Week of ${datum(w.begin, DM)}`), { m: 15, k: K.stof, r: 1.2 }), T(w.beste > 0 ? tt(`Beste ${o.kort(w.beste)}`, `Best ${o.kort(w.beste)}`) : tt('Niet getraind', 'No training'), { m: 24, d: 850, b: 70, r: 1.2 })),
    video ? h('div', { style: `width:46px;height:46px;border-radius:50%;background:${K.spoor};margin-right:6px;display:flex;align-items:center;justify-content:center;flex:none` }, Icoon('speel', 24)) : null);
}

export function Doelkiezer({ begin, terug }) {
  const s = lokaal({ o: begin, doel: doelVan(begin, archief.langste(begin)) }), { o, doel } = s, langste = archief.langste(o), laagste = Math.floor(langste / o.stap) * o.stap + o.stap;
  const Stap = (teken, naam, aan, doe) => h('button', { onClick: doe, disabled: !aan, 'aria-label': naam, style: `width:64px;height:64px;border-radius:50%;border:1.5px solid ${aan ? K.rand : K.staal};flex:none` }, T(teken, { m: 30, k: aan ? K.krijt : K.stof, r: 1, vast: true, mid: true }));
  return Scherm(Terugkop(tt('Je doel', 'Your goal'), terug), h(Oefeningkeuze, { gekozen: o, kies: (x) => { s.o = x; s.doel = doelVan(x, archief.langste(x)); } }),
    Rol('padding:0 20px;display:flex;flex-direction:column', h('div', { class: 'k', style: 'margin:auto 0;align-items:center;padding:12px 0' },
      h('div', { class: 'r', style: 'width:100%;justify-content:space-between' }, Stap('−', tt('Lager doel', 'Lower goal'), doel > laagste, () => { s.doel = Math.max(laagste, Math.floor((doel - 1) / o.stap) * o.stap); }), T(o.telt || doel >= 60 ? o.cijfer(doel) : `${doel}`, { m: doel >= 600 ? 92 : 112, d: 800, b: 66, r: 1, vast: true }), Stap('+', tt('Hoger doel', 'Higher goal'), doel < 600, () => { s.doel = (Math.floor(doel / o.stap) + 1) * o.stap; })),
      T(o.telt ? tt('keer na elkaar', 'reps in a row') : doel < 60 ? tt('seconden vasthouden', 'seconds to hold') : tt('minuten vasthouden', 'minutes to hold'), { k: K.stof }), langste > 0 ? T(tt(`Je beste is ${o.cijfer(langste)}`, `Your best is ${o.cijfer(langste)}`), { m: 15, k: K.stof }, 'padding-top:4px') : null)),
    h('div', { style: 'padding:0 20px 24px;flex:none' }, T(tt('Trainingen per week', 'Workouts per week'), { d: 600 }, 'padding-bottom:10px'), Wissel([1, 2, 3, 4, 5].map((n) => [n, `${n}`]), keuze.week, (n) => { keuze.week = n; }),
      T(tt('Je weekdoel telt trainingen, geen dagen op rij. Rustdagen kosten je dus niets.', 'Your weekly goal counts workouts, not days in a row. Rest days cost you nothing.'), { m: 15, k: K.stof }, 'padding:14px 0 18px'), Knop(tt('Bewaar je doel', 'Save your goal'), () => { zetDoel(o, doel); terug(); })));
}

/** Je vorige beste van voor deze training, of 0. */
export const vorigeBeste = (metingen, o, sinds) => metingen.filter((m) => m.oefening === o && m.id < sinds).reduce((b, m) => Math.max(b, m.score), 0);

/** Na een training waarin je je doel haalde of je record brak. doel is er alleen als je dat haalde. */
export function Gehaald({ oefening: o, doel, score, vorige, poging, deel, nieuwDoel, verder, sluit }) {
  const meer = o.kort(score - vorige), I = K.inkt;
  return h('div', { class: 'binnen geel', style: 'padding:0 20px 16px' }, h('div', { style: 'min-height:64px;display:flex;align-items:center;justify-content:flex-end;flex:none' }, Kortknop(tt('Sluiten', 'Close'), sluit, '', { kleur: I })),
    // heel in beeld, dus ook een liggende video wordt niet afgesneden
    h('div', { style: `flex:1;min-height:0;border-radius:4px;overflow:hidden;background:${poging ? I : K.geel}` }, poging ? h(Beeld, { poging, heel: true, css: `width:100%;height:100%;background:${I}` }) : null),
    T(doel ? tt('Doel gehaald', 'Goal reached') : tt('Nieuw record', 'New PR'), { m: 46, k: I, d: 850, b: 70, r: 1.05 }, 'padding-top:18px'),
    h('div', { style: 'display:flex;align-items:flex-end;gap:8px' }, T(o.cijfer(score), { m: o.cijfer(score).length < 5 ? 112 : 92, k: I, d: 850, b: 62, r: 1, vast: true }), T(o.eenheid(score), { m: 36, k: I, d: 850, b: 62, r: 1, vast: true }, 'padding-bottom:14px')),
    T(vorige > 0 && score > vorige ? tt(`${o.naam}, ${meer} ${o.telt ? 'meer' : 'langer'} dan je vorige beste.`, `${o.naam}, ${meer} ${o.telt ? 'more' : 'longer'} than your previous best.`) : doel ? tt(`${o.naam}, je doel was ${o.kortHeel(doel)}.`, `${o.naam}, your goal was ${o.kortHeel(doel)}.`) : o.naam, { k: I }, 'padding-bottom:18px'),
    deel ? Knop(tt('Deel je video', 'Share your video'), deel, 'margin-bottom:10px', { donker: true }) : null,
    h('div', { style: 'display:flex;gap:10px;flex:none' }, deel ? Stil(tt('Verder trainen', 'Keep training'), verder, 'flex:1 1 0', I) : Knop(tt('Verder trainen', 'Keep training'), verder, 'flex:1 1 0;width:auto', { donker: true }), doel ? Stil(tt('Nieuw doel', 'New goal'), nieuwDoel, 'flex:1 1 0', I) : null));
}
