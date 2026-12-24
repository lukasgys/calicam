// Stukjes die op meer schermen van Samen terugkomen: gezichten, meldingen, namen, inloggen en de afspraken.
import { GOOGLE_AAN } from './versie.js';
import { h, K, T, Kop, Knop, Stil, Kortknop, Openrij, Naar, Veld, Terugkop, Scherm, Rol, Onderbalk, Blad, Bladregel, lokaal, effect } from './stijl.js';
import { tt, Taal } from './taal.js';
import { samen, nettenaam, mailKlopt } from './samen.js';
import { server } from './server.js';
import { nav, vangTerug } from './nav.js';
import { ververs } from './beeld.js';

const KLEUREN = ['#8A4B3A', '#3D6B57', '#41608F', '#6A5488', '#7B6427', '#2F6F78'];
const kleurVan = (naam) => { let c = 0; for (const t of naam) c = (Math.imul(31, c) + t.charCodeAt(0)) | 0; return KLEUREN[((c % 6) + 6) % 6]; };
const fotos = new Map();
/** Een foto van de server, of niets zolang ze er niet is. */
export function serverfoto(pad) { if (!pad) return null; if (!fotos.has(pad)) { fotos.set(pad, null); server.foto(pad).then((b) => { fotos.set(pad, URL.createObjectURL(b)); ververs(); }, () => setTimeout(() => fotos.delete(pad), 30000)); } return fotos.get(pad); }
/** Een foto, of anders de eerste letter van een naam, altijd in dezelfde kleur. */
export function Gezicht(p, maat = 40, foto = true) {
  const u = foto ? serverfoto(samen.extra[p.id]?.foto) : null, rond = `width:${maat}px;height:${maat}px;border-radius:50%;flex:none;`;
  return u ? h('img', { src: u, alt: '', style: rond + 'object-fit:cover' }) : h('div', { style: `${rond}background:${kleurVan(p.naam)};display:flex;align-items:center;justify-content:center` }, T(p.naam.slice(0, 1).toUpperCase(), { m: Math.floor(maat * 9 / 20), d: 700, vast: true, r: 1 }));
}
export const profiel = (p) => (p.id === samen.ik?.id ? nav.naar('Ik') : nav.naar('Profiel', { wie: p }));
/** Een naam waar je op kunt tikken om iemand zijn profiel te zien. */
export const Naam = (naam, dik = 600, kleur = K.stof) => h('div', { class: 'r', style: 'gap:5px;min-width:0' }, T(naam, { d: dik, r: 1.2, een: true }), Naar(15, kleur));
export const Persoon = (p, onder, knop, doe) => h('div', { class: 'r', style: 'padding:4px 0;gap:12px' }, h('button', { class: 'r g', style: 'gap:12px;min-height:48px;display:flex', onClick: () => profiel(p) }, Gezicht(p), h('div', { class: 'g' }, Naam(p.naam), onder ? T(onder, { m: 15, k: K.stof }) : null)), Kortknop(knop, doe));
export const balk = (hier, naar) => Onderbalk(hier, naar, { gezicht: samen.ik ? Gezicht(samen.ik, 28) : null, stip: { IK: samen.teBekijken() > 0, SAMEN: samen.vragen().length > 0 } });

/** Een korte zin over wat er lukte of misliep. */
export const Melding = (css = '') => (samen.melding ? h('div', { class: 'r', style: `flex:none;margin:6px 0;${css}` }, h('div', { class: 'r', style: `flex:1;min-width:0;border-radius:3px;background:${K.vlak};padding-left:14px` },
  T(samen.melding, { m: 15, k: samen.mis ? K.rood : K.krijt, role: 'status' }, 'flex:1;padding:12px 0'), h('button', { onClick: () => samen.zegt(null), 'aria-label': tt('Bericht weghalen', 'Dismiss message'), style: 'width:48px;height:48px;display:flex;align-items:center;justify-content:center;flex:none' }, h('svg', { viewBox: '0 0 14 14', style: 'width:14px;height:14px' }, h('path', { d: 'M0 0L14 14M0 14L14 0', stroke: K.krijt, 'stroke-width': 2 }))))) : null);
export const RAND = 'padding:0 20px';

const PAPIER = { voorwaarden: ['Voorwaarden', 'Terms'], privacy: ['Privacy', 'Privacy'] };
/** Een tekst om te lezen, over het hele scherm. Wat eronder al ingevuld was, blijft staan. */
function Lezen({ naam, dicht }) {
  const s = lokaal({ tekst: null }); vangTerug(true, dicht);
  effect(() => { fetch(new URL(`../teksten/${naam}${Taal.engels ? '-en' : ''}.txt`, import.meta.url)).then((r) => r.text()).then((t) => { s.tekst = t; }, () => { s.tekst = tt('Deze tekst laden lukte niet.', "This text didn't load."); }); }, [naam, Taal.engels]);
  return h('div', { class: 'scherm', style: `position:fixed;z-index:15;background:${K.beton}` }, Scherm(Terugkop(tt(...PAPIER[naam]), dicht), Rol('padding:0 20px 32px', (s.tekst ?? '').split('\n').map((r) => r.trim()).filter((r) => r && !r.startsWith('# ')).map((r) => (r.startsWith('## ') ? Kop(r.slice(3), 'padding:24px 0 6px', { m: 24, 'aria-level': '2' })
    : r.startsWith('- ') ? h('div', { style: 'display:flex;gap:12px;padding:3px 0' }, h('div', { style: `width:5px;height:5px;border-radius:50%;background:${K.stof};margin-top:10px;flex:none` }), T(r.slice(2), {}, 'flex:1;min-width:0')) : T(r, {}, 'padding:5px 0'))))));
}
/** De twee teksten om te openen: naast elkaar, of met rijen onder elkaar in een lijst. */
export function Papieren({ rijen }) {
  const s = lokaal({ open: null }), l = Object.keys(PAPIER);
  return h('div', {}, rijen ? l.map((n) => Openrij(tt(...PAPIER[n]), null, () => { s.open = n; })) : h('div', { style: 'display:flex;gap:10px' }, l.map((n) => Kortknop(tt(...PAPIER[n]), () => { s.open = n; }))), s.open ? h(Lezen, { naam: s.open, dicht: () => { s.open = null; } }) : null);
}

/** Alles wat voor Samen komt: inloggen, laden en een naam kiezen. */
export const Poort = () => (samen.stand === 'UIT' ? h(Inloggen, { key: 'in' }) : samen.stand === 'NAAM' ? h(Naamkiezer, { key: 'naam' }) : samen.stand === 'REGELS' ? h(Afspraken, { key: 'regels' })
  : h('div', { key: 'laden', class: 'g k', style: `${RAND};justify-content:center` }, samen.bezig || samen.kijkt ? T(tt('Even laden', 'Loading'), { k: K.stof }) : [Melding(), Knop(tt('Opnieuw proberen', 'Try again'), () => samen.ververs())]));
const wacht = (tekst) => (samen.bezig ? tt('Even wachten', 'One moment') : tekst);
function Inloggen() {
  const s = lokaal({ metMail: false, mail: '', code: '' }), voor = samen.codeVoor;
  const log = () => { if (s.code.length >= 6 && !samen.bezig) samen.metCode(s.code); }, stuur = () => { if (mailKlopt(s.mail) && !samen.bezig) samen.stuurCode(s.mail.trim()); };
  const anders = () => { samen.codeVoor = null; samen.zegt(null); s.code = ''; }, dicht = () => { s.metMail = false; samen.zegt(null); };
  vangTerug(s.metMail || voor, () => (samen.codeVoor ? anders() : dicht()));
  return h('div', { class: 'g k', style: 'min-height:0;overflow-y:auto' }, !s.metMail && !voor ? h('div', { style: 'flex:1 1 0;min-height:120px;background:url(beeld/handstand.jpg) 50% 80%/cover' }) : h('div', { style: 'flex:1' }),
    h('div', { class: 'k', style: 'padding:20px 20px 16px;gap:10px;flex:none' }, voor ? [Kop(tt('Vul je code in', 'Enter your code')), T(tt(`We stuurden een code naar ${voor}. Zie je niets, kijk dan bij ongewenste mail.`, `We sent a code to ${voor}. Can't find it? Check your spam folder.`), { k: K.stof }),
      Veld(s.code, tt('Code uit de mail', 'Code from the email'), (t) => { s.code = t.replace(/\D/g, '').slice(0, 10); }, { inputmode: 'numeric', autocomplete: 'one-time-code', klaar: log }), Melding(), Knop(wacht(tt('Inloggen', 'Log in')), log, '', { aan: s.code.length >= 6 && !samen.bezig }), Stil(tt('Ander adres gebruiken', 'Use another address'), anders)]
    : s.metMail ? [Kop(tt('Inloggen met e-mail', 'Log in with email')), T(tt('Je krijgt een code in je mail. Een wachtwoord is niet nodig.', "We'll email you a code. You don't need a password."), { k: K.stof }),
      Veld(s.mail, tt('Je e-mailadres', 'Your email address'), (t) => { s.mail = t.trim(); }, { type: 'email', inputmode: 'email', autocomplete: 'email', klaar: stuur }), Melding(), Knop(wacht(tt('Stuur de code', 'Send the code')), stuur, '', { aan: mailKlopt(s.mail) && !samen.bezig }), Stil(tt('Terug', 'Back'), dicht)]
    : [Kop(tt('Train samen met je vrienden', 'Train with your friends')), T(tt("Bekijk elkaars video's en probeer elkaars tijd te kloppen. Ook als jullie elk ergens anders trainen.", "Watch each other's videos and try to beat each other's times, even when you train in different places."), { k: K.stof }, 'padding-bottom:6px'), Melding(),
      GOOGLE_AAN ? Knop(wacht(tt('Verder met Google', 'Continue with Google')), () => samen.metGoogle(), '', { aan: !samen.bezig }) : null, (GOOGLE_AAN ? Stil : Knop)(tt('Verder met e-mail', 'Continue with email'), () => { s.metMail = true; samen.zegt(null); }),
      T(tt('Je moet minstens 13 jaar zijn. Trainen kan ook zonder account.', 'You must be at least 13. You can also train without an account.'), { m: 15, k: K.stof }, 'padding-top:4px'), h(Papieren)]));
}

/** Kijkt even nadat je stopt met typen of de naam nog vrij is. Zolang we niets weten mag je het proberen. */
export function naamkeur(naam) {
  const s = lokaal({ keur: null }), eigen = naam === samen.ik?.naam;
  effect(() => { if (naam.length < 3 || eigen) return undefined; let leeft = true; const t = setTimeout(async () => { const k = await samen.bekijkNaam(naam); if (leeft) s.keur = k; }, 400); return () => { leeft = false; clearTimeout(t); }; }, [naam]);
  const k = s.keur?.naam === naam && !eigen ? s.keur : null; return { ...k, kan: !k || k.stand === 'VRIJ' };
}
export const Naamuitslag = (k, kies) => (!k.stand ? null : [T(k.stand === 'VRIJ' ? tt('Deze naam is vrij.', 'This name is available.') : k.stand === 'KAN_NIET' ? tt('Deze naam is tegen onze richtlijnen.', 'This name goes against our guidelines.') : tt('Deze naam is al gekozen.', 'This name is taken.'), { m: 15, k: k.kan ? K.groen : K.rood, role: 'status' }),
  k.ideeen.length ? [T(tt('Deze zijn nog vrij:', 'These are available:'), { m: 15 }), h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, k.ideeen.map((n) => Kortknop(n, () => kies(n))))] : null]);
function Naamkiezer() {
  const s = lokaal({ naam: '' }), keur = naamkeur(s.naam), mag = s.naam.length >= 3 && !samen.bezig && keur.kan, kies = () => { if (mag) samen.kiesNaam(s.naam); }, zet = (t) => { s.naam = nettenaam(t); samen.zegt(null); };
  return Rol('padding:20px;display:flex;flex-direction:column;gap:10px', Kop(tt('Kies je naam', 'Pick your name'), 'padding-top:20px'), T(tt('Zo vinden je vrienden jou. Gebruik 3 tot 20 kleine letters, cijfers of _. Je volledige naam is niet nodig.', "This is how friends find you. Use 3 to 20 lowercase letters, numbers or _. You don't need to use your full name."), { k: K.stof }),
    Veld(s.naam, tt('Je naam', 'Your name'), zet, { klaar: kies }), Naamuitslag(keur, zet), Melding(), Knop(wacht(tt('Deze naam nemen', 'Use this name')), kies, '', { aan: mag }), Stil(tt('Uitloggen', 'Log out'), () => samen.uitloggen()));
}
/** Na je eerste keer inloggen, en opnieuw als er nieuwe voorwaarden zijn. */
function Afspraken() {
  const s = lokaal({ ja: false });
  return Rol('padding:20px;display:flex;flex-direction:column;gap:10px', Kop(tt('Onze afspraken', 'Our agreement'), 'padding-top:20px'), T(tt('Lees wat wel en niet mag, en wat er met je gegevens gebeurt. Daarna kun je verder.', "Read what's allowed, what isn't, and what happens to your data. Then you can continue."), { k: K.stof }),
    h('button', { role: 'checkbox', 'aria-checked': String(s.ja), onClick: () => { s.ja = !s.ja; }, class: 'r', style: 'min-height:56px;gap:14px;display:flex;flex:none' }, h('div', { style: `width:28px;height:28px;border-radius:3px;flex:none;border:2px solid ${s.ja ? K.krijt : K.stof};background:${s.ja ? K.krijt : K.diep}` }, s.ja ? h('svg', { viewBox: '0 0 24 24', style: 'width:24px;height:24px' }, h('path', { d: 'M5 12.5L10 17L19 7', fill: 'none', stroke: K.inkt, 'stroke-width': 3, 'stroke-linecap': 'round' })) : null), T(tt('Ik ben minstens 13 jaar en ga akkoord met de voorwaarden.', "I'm at least 13 and I agree to the terms."), {}, 'flex:1')),
    h(Papieren), Melding(), Knop(wacht(tt('Verder', 'Continue')), () => samen.akkoord(), '', { aan: s.ja && !samen.bezig }), Stil(tt('Uitloggen', 'Log out'), () => samen.uitloggen()));
}
/** Waarom iemand iets meldt. De Nederlandse zin gaat naar de server. */
export const REDENEN = [['Beledigen of pesten', 'Insults or bullying'], ['Naakt of seksueel', 'Nudity or sexual content'], ['Gevaarlijk of geweld', 'Dangerous or violent'], ['Iemand staat er ongevraagd op', 'Shows someone without consent'], ['Iets anders', 'Something else']];
/** Een venster met regels: [tekst, doe, kleur]. */
export const Vensterlijst = (titel, uitleg, sluit, regels) => h(Blad, { titel, uitleg, sluit }, regels.map(([t, doe, kleur]) => Bladregel(t, doe, kleur)));
/** Geel, want dit is wedstrijd. */
export const Klop = (tekst, doe) => h('button', { onClick: doe, style: `width:100%;height:48px;border-radius:3px;background:${K.geel};padding:0 8px;flex:none` }, T(tekst, { m: 20, k: K.inkt, d: 850, b: 70, r: 1, mid: true, een: true }));
/** Een groot cijfer met een naam eronder. */
export const Groot = (cijfer, onder, kleur, m = 62, k = K.stof) => h('div', { style: 'min-width:0' }, T(cijfer, { m, k: kleur, d: 850, b: 62, r: 1, vast: true }), T(onder, { m: 15, k }));
