// Het camerascherm: klaarzetten, en tijdens je training wat je van ver moet kunnen lezen.
import { h, K, T, Kop, Knop, Kortknop, Rond, Pil, Icoon, effect, lokaal } from './stijl.js';
import { tt, klok, woord } from './taal.js';
import { trainer as t } from './trainer.js';
import { keuze } from './kluis.js';

/** Vult het vak met beeld. Past dat niet zonder veel weg te snijden, dan tonen we alles met een rand. */
export function vulmaat(b, h2, v) {
  const [x, y] = b / h2 > v ? [b, b / v] : [h2 * v, h2]; if (x <= b * 1.25 && y <= h2 * 1.25) return [x, y];
  return b / h2 > v ? [h2 * v, h2] : [b, b / v];
}
/** Meet hoe groot een vak is, ook als je de telefoon draait. */
export function meet(s) { return (n) => { const f = () => { s.b = n.clientWidth; s.h = n.clientHeight; }; f(); new ResizeObserver(f).observe(n); }; }
export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 17;

export function Trainen({ terug, meld, uitleg, stop }) {
  const wijd = innerWidth > innerHeight, loopt = t.loopt, groot = keuze.voorkant && loopt, [achter, letters] = t.fase === 'TELT' ? [K.mat, '#fff'] : t.fase === 'BEWAARD' ? [K.krijt, K.inkt] : [K.beton, K.krijt], zin = 12 + 17 * 1.25 * 3 * rem();
  const maat = (graag, hoog) => Math.max(56, Math.min(graag, Math.floor((hoog - zin) / .92)));
  let onder;
  if (!loopt) onder = h('div', { key: 'v', class: wijd ? 'k' : null, style: wijd ? `width:300px;flex:none;overflow-y:auto;background:${achter};padding:20px 24px` : `flex:none;background:${achter};padding:16px 20px 4px;max-height:62%;overflow-y:auto` }, h('div', { style: wijd ? 'margin:auto 0' : '' }, Voorbereiding(wijd, meld, uitleg)));
  else if (wijd) onder = h('div', { key: 's', class: 'k', style: `width:${groot ? 340 : 262}px;flex:none;background:${achter};padding:20px 24px;justify-content:space-between` }, h('div', { style: 'min-height:0;overflow:hidden' }, Stand(letters, maat(groot ? 170 : 104, innerHeight - 40 - 92 - 40), groot)), StopKnop(stop));
  else if (groot) onder = h('div', { key: 'g', style: `height:42%;flex:none;background:${achter};padding:12px;display:flex;align-items:center;justify-content:center;overflow:hidden` }, Stand(letters, maat(230, innerHeight * .42 - 24), true, true));
  else onder = h('div', { key: 's', class: 'r', style: `min-height:150px;flex:none;background:${achter};padding:14px 20px 18px;gap:16px` }, h('div', { class: 'g' }, Stand(letters, 104, false)), StopKnop(stop));
  return h('div', { style: `position:absolute;inset:0;display:flex;flex-direction:${wijd ? 'row' : 'column'};background:${achter};padding:${wijd ? '0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' : 'env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'}` }, h(Camerabeeld, { key: 'camera', wijd, terug, stop: groot && !wijd ? stop : null }), onder);
}
const StopKnop = (doe) => { const d = t.fase === 'BEWAARD'; return h('button', { onClick: doe, style: `width:92px;height:92px;border-radius:50%;background:${d ? K.beton : K.krijt};display:flex;align-items:center;justify-content:center;flex:none` }, T('Stop', { m: 20, k: d ? K.krijt : K.inkt, d: 700, vast: true })); };
function Camerabeeld({ wijd, terug, stop }) {
  const s = lokaal({ b: 0, h: 0 }), [x, y] = vulmaat(s.b || 1, s.h || 1, t.breed / t.hoog); effect(() => () => { t.sluit(); t.toonIn(null); });
  const hoek = (l, o) => h('div', { style: `position:absolute;width:34px;height:34px;${l ? 'left' : 'right'}:0;${o ? 'top' : 'bottom'}:0;border-${l ? 'left' : 'right'}:4px solid ${K.krijt};border-${o ? 'top' : 'bottom'}:4px solid ${K.krijt}` });
  return h('div', { ref: meet(s), style: 'flex:1;min-width:0;min-height:0;position:relative;overflow:hidden;background:#000' },
    // onderaan uitlijnen: daar staan je handen
    h('video', { ref: (n) => t.toonIn(n), muted: true, playsinline: true, autoplay: true, style: `position:absolute;left:${(s.b - x) / 2}px;${y > s.h ? 'bottom:0' : `top:${(s.h - y) / 2}px`};width:${x}px;height:${y}px;max-width:none;object-fit:fill;${keuze.voorkant ? 'transform:scaleX(-1)' : ''}` }),
    !t.loopt ? [h('div', { style: `position:absolute;inset:78px 20px 20px;pointer-events:none` }, hoek(1, 1), hoek(0, 1), hoek(1, 0), hoek(0, 0)), Rond('terug', tt('Terug', 'Back'), terug, 'position:absolute;top:12px;left:12px'), Rond('wissel', keuze.voorkant ? tt('Camera achteraan', 'Back camera') : tt('Selfiecamera', 'Selfie camera'), () => t.wissel(), 'position:absolute;top:12px;right:12px')]
      : stop ? Pil('Stop', stop, 'position:absolute;top:12px;right:12px') : null);
}
function Voorbereiding(wijd, meld, film) {
  const o = t.oefening, plat = o.ruimte === 'BREEDTE' && !wijd, f = t.fout, hoor = tt('Je hoort het als je er helemaal op staat.', "You'll hear it when you're fully in the frame.");
  const [kop, uitleg] = f ? [f, tt('Probeer opnieuw. Lukt het niet, meld het dan hieronder.', "Try again. If it still doesn't work, report it below.")]
    : plat ? [tt('Leg je telefoon op zijn kant', 'Turn your phone on its side'), tt('Zo sta je groter in beeld. Draait je scherm niet mee, zet dan de draaivergrendeling van je telefoon uit.', "You'll be larger in the frame. If your screen doesn't turn, switch off your phone's rotation lock.")]
    : o.opzij ? [tt('Film jezelf van opzij', 'Film yourself from the side'), hoor] : [o.hangend ? tt('Ga in beeld hangen', 'Hang in the frame') : tt('Ga in beeld staan', 'Step into the frame'), hoor];
  const klaar = t.modelKlaar && t.cameraKlaar;
  return h('div', {}, T(o.naam, { k: K.stof, d: 600 }, 'padding-bottom:2px'), Kop(kop, '', { m: 30 }), T(uitleg, { k: K.stof }, 'padding:4px 0 12px'),
    Knop(f ? tt('Opnieuw proberen', 'Try again') : !klaar ? tt('Even laden', 'Loading') : plat ? tt('Toch rechtop filmen', 'Film upright anyway') : 'Start', () => (f ? t.opnieuw() : t.start()), '', { aan: !!f || klaar }),
    // de herkenning is groot: de eerste keer duurt het laden even
    !f && !t.modelKlaar && !keuze.geladen ? T(tt('De eerste keer haalt de app 25 MB op. Daarna start ze veel sneller.', 'The first time, the app downloads 25 MB. After that it starts much faster.'), { m: 15, k: K.stof }, 'padding-top:8px') : null,
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 10px;padding:10px 0 4px' }, !f ? Kortknop(tt('Zo film je dit', 'How to film this'), film) : null, Kortknop(tt('Meld een fout', 'Report a problem'), meld)));
}
/** Wat er nu gebeurt. De cijfers staan altijd recht. */
function Stand(kleur, maat, groot, midden) {
  const f = t.fase, o = t.oefening, k = f === 'BEWAARD' ? K.inkt : f === 'TELT' ? '#fff' : K.stof, hoor = (tekst, klank = true) => h('div', { class: 'r', style: 'padding-top:8px;gap:8px' }, klank ? Icoon('klank', 22, k) : null, T(tekst, { k, r: 1.25 })), zeg = (s) => T(s, { m: 46, d: 800, b: 80, r: 1.05, vast: true });
  const wat = () => {
    if (f === 'ZOEKT' || f === 'KLAARZETTEN') return [zeg(tt('Ik zoek je', 'Looking for you')), hoor(o.ruimte === 'HOOGTE' ? tt('Zet je telefoon ver genoeg voor je handstand', 'Put your phone far enough away for your handstand') : o.hangend ? tt('Ga helemaal in beeld hangen', 'Hang fully in the frame') : tt('Ga helemaal in beeld staan', 'Get fully in the frame'), false)];
    if (f === 'GEZIEN') return [zeg(tt('Ga maar', 'Go')), hoor(tt('Ik zie je. Begin maar.', 'I see you. Go ahead.'))];
    if (f === 'DRAAI') return [zeg(tt('Draai opzij', 'Turn sideways')), hoor(tt('Zo kan ik niet tellen.', "I can't count like this."))];
    // van ver leesbaar is belangrijker dan tienden
    const s = t.tijd, tekst = o.telt || (f === 'TELT' && s >= 10 && s < 60) ? String(Math.floor(s)) : klok(f === 'TELT' && s >= 60 ? Math.floor(s) : s), n = woord(Math.floor(s));
    return [T(tekst, { m: tekst.length > 4 ? maat * .75 : tekst.length > 3 && groot ? maat * 6 / 7 : maat, k: kleur, d: 800, b: 66, r: .92, vast: true }, 'white-space:nowrap'),
      f === 'TELT' ? hoor(n.charAt(0).toUpperCase() + n.slice(1)) : f === 'BEWAARD' ? hoor(!t.heel ? tt('Bewaard, maar je viel deels buiten beeld', 'Saved, but you were partly out of frame') : t.record ? tt('Bewaard, dit is je record', 'Saved, new PR') : tt('Bewaard. Begin maar opnieuw.', 'Saved. Go again.'), false) : hoor(o.telt ? tt('Te weinig. Begin maar opnieuw.', 'Too few. Go again.') : tt('Te kort. Begin maar opnieuw.', 'Too short. Go again.'), false)];
  };
  return h('div', { class: 'k', style: `align-items:${midden ? 'center' : 'flex-start'}` }, wat());
}

/** Zonder toestemming voor de camera. */
export const Eerste = (geweigerd, terug, vraag) => h('div', { class: 'scherm', style: 'padding-top:0' }, h('div', { class: 'binnen' }, h('div', { style: 'flex:1;min-height:0;position:relative;background:url(beeld/handstand.jpg) 50% 73%/cover' }, Rond('terug', tt('Terug', 'Back'), terug, 'position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px')),
  h('div', { style: 'padding:22px 20px 24px;flex:none' }, Kop(tt('De app heeft je camera nodig', 'The app needs your camera')), T(geweigerd ? tt('Zonder camera kan de app je niet zien. Tik op Opnieuw vragen en kies Sta toe. Komt er geen vraag, open dan Instellingen op je telefoon, kies Apps, Safari en Camera, en zet die op Sta toe.', "Without the camera the app can't see you. Tap Ask again and choose Allow. If nothing pops up, open Settings on your phone, go to Apps, Safari and Camera, and set it to Allow.")
    : tt("Zo ziet ze wanneer je begint en stopt. Je video's blijven op je telefoon. Alleen jij kiest wie ze ziet.", "That's how it sees when you start and stop. Your videos stay on your phone. Only you decide who sees them."), { k: K.stof }, 'padding:6px 0 18px'), Knop(geweigerd ? tt('Opnieuw vragen', 'Ask again') : tt('Camera toestaan', 'Allow camera'), vraag))));
