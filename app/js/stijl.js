// De bouwstenen van elk scherm: tekst, knoppen, rijen. Zelfde maten en kleuren als de Android-app.
import { h, effect, lokaal, onthoud, ververs } from './beeld.js';
import { SYMBOOL } from './symbolen.js';
import { tt } from './taal.js';
import { archief } from './archief.js';
import { vangTerug } from './nav.js';

/** Bijna zwart en krijt als basis. Blauw betekent: de tijd loopt. Geel hoort bij winnen. */
export const K = { beton: '#1D2224', vlak: '#303A3E', diep: '#121516', staal: '#3D484D', spoor: '#56636A', rand: '#7F8B90', krijt: '#EFF0EA', stof: '#BAC2BF', grijzer: '#9AA3A1', mat: '#1F5FE0', rood: '#FF8F80', groen: '#6FCF97', geel: '#F4C430', inkt: '#1B1E20', grijs: '#3D4346', nacht: 'rgba(18,21,22,.8)' };

/**
 * Tekst. m maat, k kleur, d dikte, b breedte, r regelhoogte, mid gecentreerd, ruim letterafstand, een op een regel, voor staat er vet voor.
 * vast: groeit niet mee met de lettergrootte van de telefoon, voor cijfers die al heel groot zijn.
 */
export function T(tekst, { m = 17, k = K.krijt, d = 400, b = 100, r = 1.35, mid, vast, een, ruim, voor, ...p } = {}, css = '') {
  return h('div', { ...p, class: een ? 'een' : null, style: `font-size:${vast ? m + 'px' : (m / 17).toFixed(4) + 'rem'};color:${k};font-weight:${d};font-stretch:${b}%;line-height:${r};${mid ? 'text-align:center;' : ''}${vast ? 'font-variant-numeric:tabular-nums;' : ''}${ruim ? `letter-spacing:${ruim}em;` : ''}overflow-wrap:break-word;${css}` }, voor ? h('b', { style: 'font-weight:700' }, voor + ' ') : null, tekst);
}
export const Kop = (tekst, css = '', o = {}) => T(tekst, { m: 36, d: 850, b: 70, r: 1.05, ruim: .012, role: 'heading', 'aria-level': '1', ...o }, css);

export const Icoon = (naam, maat = 26, kleur = K.krijt, css = '') => h('svg', { viewBox: `0 0 ${SYMBOOL[naam].maat} ${SYMBOOL[naam].maat}`, 'aria-hidden': 'true', style: `width:${maat}px;height:${maat}px;flex:none;${css}` },
  SYMBOOL[naam].delen.map(([d, dik, vol]) => h('path', { d, fill: vol ? kleur : 'none', stroke: dik ? kleur : 'none', 'stroke-width': dik || null, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
/** Een pijl naar rechts: hier gaat iets open. */
export const Naar = (maat = 22, kleur = K.stof) => Icoon('terug', maat, kleur, 'transform:scaleX(-1)');

export const Lijn = (css = '') => h('div', { style: `height:1px;background:${K.staal};flex:none;${css}` });
export const Ruimte = (hoog) => h('div', { style: `height:${hoog}px;flex:none` });

export const Knop = (tekst, doe, css = '', { aan = true, donker = false } = {}) => h('button', { onClick: doe, disabled: !aan, style: `width:100%;min-height:58px;border-radius:3px;background:${donker ? K.inkt : aan ? K.krijt : K.staal};padding:8px 12px;flex:none;${css}` },
  T(tekst, { m: 24, k: donker ? K.krijt : aan ? K.inkt : K.stof, d: 850, b: 70, r: 1.1, mid: true, ruim: .012 }));
const randkleur = (k) => (k === K.krijt ? K.rand : k + 'BF');
export const Stil = (tekst, doe, css = '', kleur = K.krijt) => h('button', { onClick: doe, style: `min-height:58px;border-radius:3px;border:1.5px solid ${randkleur(kleur)};padding:7px 10px;flex:none;${css}` }, T(tekst, { k: kleur, d: 600, mid: true }));
/** Een kleine knop, naast een naam of tussen andere tekst. licht is de knop die je het vaakst nodig hebt. */
export const Kortknop = (tekst, doe, css = '', { licht = false, aan = true, kleur = K.krijt } = {}) => h('button', { onClick: doe, disabled: !aan, style: `min-height:48px;border-radius:3px;${licht ? `background:${aan ? K.krijt : K.staal};` : `border:1.5px solid ${aan ? randkleur(kleur) : K.spoor};`}padding:5px 14px;flex:none;${css}` },
  T(tekst, { k: !aan ? K.stof : licht ? K.inkt : kleur, d: 750, b: 82, r: 1.15, mid: true }));
/** Een rij die een ander scherm opent. */
export const Openrij = (tekst, uitleg, doe, css = '') => h('div', { style: css }, h('button', { onClick: doe, class: 'r', style: 'width:100%;min-height:60px;padding:10px 0;gap:12px;display:flex' }, h('div', { class: 'g' }, T(tekst, { d: 600 }), uitleg ? T(uitleg, { m: 15, k: K.stof }) : null), Naar()), Lijn());
export const Rond = (icoon, naam, doe, css = '') => h('button', { onClick: doe, 'aria-label': naam, style: `width:48px;height:48px;border-radius:50%;background:${K.nacht};display:flex;align-items:center;justify-content:center;flex:none;${css}` }, Icoon(icoon));
export const Pil = (tekst, doe, css = '') => h('button', { onClick: doe, style: `height:48px;border-radius:24px;background:${K.nacht};padding:0 18px;${css}` }, T(tekst, { m: 15, d: 600 }));

/** Een rij waarin je een van de keuzes aanduidt: [waarde, naam, breedte]. */
export const Wissel = (keuzes, gekozen, kies, css = '') => h('div', { role: 'radiogroup', style: `display:flex;background:${K.diep};border:1.5px solid ${K.rand};border-radius:3px;padding:3px;${css}` }, keuzes.map(([w, naam, gewicht = 1]) => h('button', { role: 'radio', 'aria-checked': String(w === gekozen), onClick: () => kies(w), style: `flex:${gewicht} 1 0;min-width:0;min-height:46px;border-radius:2px;background:${w === gekozen ? K.krijt : 'transparent'}` }, T(naam, { k: w === gekozen ? K.inkt : K.krijt, d: 600, mid: true }))));
export const Schuif = (naam, aan, zet, css = '') => h('button', { role: 'switch', 'aria-checked': String(!!aan), onClick: () => zet(!aan), class: 'r', style: `width:100%;min-height:48px;gap:16px;display:flex;${css}` }, T(naam, {}, 'flex:1'),
  h('div', { style: `width:56px;height:32px;border-radius:16px;flex:none;position:relative;${aan ? `background:${K.krijt}` : `box-shadow:inset 0 0 0 1.5px ${K.rand}`}` }, h('div', { style: `position:absolute;top:4px;left:4px;width:24px;height:24px;border-radius:50%;transition:transform .15s;${aan ? `transform:translateX(24px);background:${K.inkt}` : `background:${K.stof};background-clip:content-box;padding:2px`}` })));

/** Een symbool bovenaan met een klein woord eronder. bol: leeg voor een stip, of een getal. */
export const Kopknop = (naam, uitleg, bol, doe, beeld) => h('button', { onClick: doe, 'aria-label': uitleg ?? naam, class: 'k', style: 'min-width:48px;min-height:52px;padding:0 4px;align-items:center;justify-content:center;display:flex' },
  h('div', { style: 'width:40px;height:30px;position:relative;display:flex;align-items:center;justify-content:center' }, beeld, Bol(bol)), T(naam, { m: 14, r: 1.2, een: true, vast: true }, 'margin-top:2px'));
const Bol = (b) => (b === null || b === undefined ? null : b === '' ? h('div', { style: `position:absolute;top:0;right:0;width:10px;height:10px;border-radius:50%;background:${K.geel}` }) : h('div', { style: `position:absolute;top:-3px;right:-12px;width:20px;height:20px;border-radius:50%;background:${K.geel};display:flex;align-items:center;justify-content:center` }, T(b, { m: 14, k: K.inkt, d: 750, r: 1, vast: true })));

export const Kopregel = (titel, rechts, doe) => h('div', { class: 'r', style: 'min-height:76px;padding:0 20px;justify-content:space-between;flex:none;gap:12px' }, Kop(titel), rechts ? Kortknop(rechts, doe) : null);
/** Met rechts een knop aan de andere kant. */
export const Terugkop = (titel, terug, rechts) => h('div', { class: 'r', style: 'min-height:76px;padding:0 20px 0 8px;gap:8px;flex:none' }, h('button', { onClick: terug, 'aria-label': tt('Terug', 'Back'), style: 'width:48px;height:48px;display:flex;align-items:center;justify-content:center;flex:none' }, Icoon('terug')), Kop(titel, 'flex:1;min-width:0'), rechts);
/** Een scherm: vaste delen boven en onder, en wat ertussen past. */
export const Scherm = (...k) => h('div', { class: 'binnen' }, ...k);
export const Rol = (css, ...k) => h('div', { class: 'rol', style: css }, ...k);

export const TABS = [['TRAINEN', () => tt('Trainen', 'Train'), 1, 'tab_trainen'], ['VOORUITGANG', () => tt('Vooruitgang', 'Progress'), 1.25, 'tab_vooruitgang'], ['SAMEN', () => tt('Samen', 'Feed'), 1, 'tab_samen'], ['IK', () => tt('Ik', 'Me'), 1, 'tab_ik']];
/** Een symbool met het woord eronder. gezicht is je eigen foto, stip geeft per tab of er iets nieuws is. */
export const Onderbalk = (hier, naar, { gezicht = null, stip = {} } = {}) => h('div', { role: 'tablist', style: `flex:none;border-top:1px solid ${K.staal};display:flex` }, TABS.map(([id, naam, breed, icoon]) => {
  const aan = id === hier, k = aan ? K.krijt : K.stof;
  return h('button', { role: 'tab', 'aria-selected': String(aan), onClick: () => naar(id), style: `flex:${breed} 1 0;min-width:0;height:68px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center` },
    aan ? h('div', { style: `position:absolute;top:0;left:calc(50% - 17px);width:34px;height:3px;background:${K.krijt}` }) : null,
    h('div', { style: 'width:30px;height:30px;position:relative;display:flex;align-items:center;justify-content:center' }, id === 'IK' && gezicht ? gezicht : Icoon(icoon, 28, k), stip[id] ? Bol('') : null), T(naam(), { m: 14, k, d: 600, een: true, vast: true }));
}));

/** Een venster dat van onder komt. Met enkel is Sluiten de enige knop. */
export function Blad({ titel, uitleg, sluit, enkel }, kinderen) {
  vangTerug(true, sluit);
  return h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titel, style: 'position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;justify-content:flex-end' },
    h('div', { onClick: sluit, style: 'position:absolute;inset:0;background:rgba(0,0,0,.6);animation:verschijn .18s' }),
    h('div', { class: 'k', style: `position:relative;background:${K.beton};padding:22px 20px calc(20px + env(safe-area-inset-bottom));animation:opkomen .24s cubic-bezier(.2,.8,.2,1);max-height:92%;width:100%;max-width:560px;margin:0 auto` }, Kop(titel, '', { m: 24 }), uitleg ? T(uitleg, { k: K.stof }, 'margin-top:6px') : null,
      h('div', { class: 'k', style: 'overflow-y:auto;padding:16px 0;gap:8px;min-height:0' }, kinderen), enkel ? Knop(tt('Sluiten', 'Close'), sluit) : Stil(tt('Sluiten', 'Close'), sluit)));
}
export const Bladregel = (tekst, doe, kleur = K.krijt) => h('button', { onClick: doe, style: `width:100%;min-height:56px;border-radius:3px;background:${K.vlak};padding:10px 16px;flex:none` }, T(tekst, { k: kleur, d: 600 }));

/** Een foto van een poging, uit de opslag van de browser. */
export function Beeld({ poging, css = '', heel = false, grijs = false }) {
  const s = lokaal({ url: archief.fotoUrl(poging) });
  effect(() => { let leeft = true; if (!archief.fotoUrl(poging)) archief.foto(poging).then((u) => { if (leeft) s.url = u; }); else s.url = archief.fotoUrl(poging); return () => { leeft = false; }; }, [poging.id]);
  return h('div', { style: `overflow:hidden;background:${heel ? '#000' : K.staal};${css}` }, s.url ? h('img', { src: s.url, alt: '', style: `width:100%;height:100%;object-fit:${heel ? 'contain' : 'cover'};${grijs ? 'filter:saturate(.35)' : ''}` }) : null);
}
/** Een beeld uit een video, met een knopje zodat je ziet dat je ze kunt afspelen. */
export const Filmpje = (poging, css, grijs) => h('div', { style: `position:relative;border-radius:4px;overflow:hidden;flex:none;${css}` }, h(Beeld, { poging, grijs, css: 'width:100%;height:100%' }), h('div', { style: 'position:absolute;inset:0;margin:auto;width:32px;height:32px;border-radius:50%;background:rgba(18,21,22,.7);display:flex;align-items:center;justify-content:center' }, Icoon('speel', 18)));

/** Een tekstveld. wis toont een knop om het leeg te maken, klaar gebeurt bij Enter. */
export const Veld = (tekst, wat, zet, { regels = 1, klaar, wis, css = '', ...p } = {}) => {
  const o = { ...p, value: tekst, placeholder: wat, 'aria-label': wat, onInput: (e) => { zet(e.target.value); ververs(); }, style: `width:100%;background:${K.diep};border:1.5px solid ${K.rand};border-radius:3px;padding:14px 16px;min-height:56px;font-size:max(1rem,16px);line-height:1.35;resize:none;outline-offset:0;${wis && tekst ? 'padding-right:70px;' : ''}` };
  return h('div', { style: `position:relative;flex:none;${css}` }, regels > 1 ? h('textarea', { ...o, rows: String(regels) }) : h('input', { type: 'text', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', ...o, onKeydown: (e) => { if (e.key === 'Enter') { e.target.blur(); klaar?.(); } } }),
    wis && tekst ? h('button', { onClick: wis, 'aria-label': tt('Zoekveld leegmaken', 'Clear search'), style: 'position:absolute;right:0;top:0;bottom:0;padding:0 16px' }, T(tt('Wis', 'Clear'), { d: 700 })) : null);
};
export { h, effect, lokaal, onthoud };
