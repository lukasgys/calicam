// Vertellen wat er niet werkt. Kan zonder account, en je naam gaat niet mee.
import { h, K, T, Kop, Knop, Schuif, Terugkop, Scherm, Rol, Veld, lokaal } from './stijl.js';
import { tt } from './taal.js';
import { server, ServerFout } from './server.js';
import { logboek } from './kluis.js';
import { Oefeningkeuze } from './lijstscherm.js';
import { VERSIE } from './versie.js';

const WAT = [['Telt niet', "Doesn't count"], ['Telt te veel', 'Counts too much'], ['Stopt te vroeg', 'Stops too early'], ['Iets anders', 'Something else']]; // de Nederlandse woorden gaan naar de server
/** Bijvoorbeeld: iPhone, iOS 26.1, beginscherm. Welk model het is, zegt Safari niet. */
export function toestel(ua = navigator.userAgent, app = navigator.standalone === true) { const m = /(iPhone|iPad).*?OS (\d+)[_.](\d+)/.exec(ua), v = /Version\/([\d.]+)/.exec(ua)?.[1]; return `${m ? `${m[1]}, iOS ${v ?? `${m[2]}.${m[3]}`}` : (/\(([^)]*)\)/.exec(ua)?.[1] ?? 'onbekend')}, ${app ? 'beginscherm' : 'browser'}`.slice(0, 120); }
export function Foutmelden({ eerst, terug }) {
  const s = lokaal({ o: eerst, wat: null, tekst: '', mee: true, bezig: false, klaar: false, mis: null }), kop = Terugkop(tt('Meld een fout', 'Report a problem'), terug);
  if (s.klaar) return Scherm(kop, h('div', { class: 'g k', style: 'padding:20px;justify-content:center' }, Kop(tt('Bedankt, je melding is verstuurd', 'Thanks, your report has been sent')), T(tt('We kijken wat er misging en lossen het op in een volgende versie.', "We'll look into what went wrong and fix it in a later version."), { k: K.stof }, 'padding-top:8px')), Knop(tt('Klaar', 'Done'), terug, 'margin:10px 20px 24px;width:auto'));
  const stuur = async () => {
    s.bezig = true; s.mis = null;
    try { await server.meldFout(s.o, s.wat.toLowerCase(), s.tekst.trim(), VERSIE, toestel(), s.mee ? logboek.metingen() : null); s.klaar = true; }
    catch (e) { s.mis = !(e instanceof ServerFout) ? tt('Geen verbinding. Kijk je internet na en probeer opnieuw.', 'No connection. Check your internet and try again.') : e.soort === 'CC050' ? tt('Er komen nu te veel meldingen binnen. Probeer het morgen opnieuw.', "We're getting too many reports right now. Try again tomorrow.") : tt('De server van CaliCam antwoordt niet. Probeer het over een paar minuten opnieuw.', "The CaliCam server isn't responding. Try again in a few minutes."); }
    s.bezig = false;
  };
  return Scherm(kop, Rol('', T(tt('Bij welke oefening?', 'Which exercise?'), { d: 600 }, 'padding:4px 20px 10px'), h(Oefeningkeuze, { gekozen: s.o, alles: true, kies: (o) => { s.o = s.o === o ? null : o; } }), h('div', { style: 'padding:0 20px' }, T(tt('Wat ging er mis?', 'What went wrong?'), { d: 600 }, 'padding:20px 0 10px'),
    h('div', { role: 'radiogroup', style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-bottom:14px' }, WAT.map(([w, en]) => { const aan = w === s.wat; return h('button', { role: 'radio', 'aria-checked': String(aan), onClick: () => { s.wat = w; }, style: `min-height:50px;border-radius:4px;background:${aan ? K.krijt : K.vlak};padding:0 12px` }, T(tt(w, en), { k: aan ? K.inkt : K.krijt, d: 600 })); })),
    Veld(s.tekst, tt('Vertel kort wat er gebeurde', 'Briefly describe what happened'), (t) => { s.tekst = t.slice(0, 1000); }, { regels: 5, maxlength: '1000' }), T(tt('Zet er geen namen of andere persoonlijke gegevens in.', "Don't include names or other personal details."), { m: 15, k: K.stof }, 'padding:6px 0 10px'),
    Schuif(tt('Stuur mijn metingen mee', 'Include my measurements'), s.mee, (m) => { s.mee = m; }), T(tt('Dat zijn tijden en houdingen in cijfers, zonder beelden. Zo kunnen we zien waar het fout ging. Je type telefoon en de versie van de app gaan altijd mee, je naam niet.', 'These are times and body positions as numbers, with no images. They show us where it went wrong. Your phone model and app version are always included, your name never is.'), { m: 15, k: K.stof }, 'padding:4px 0 12px'))),
  h('div', { style: 'padding:10px 20px 24px;flex:none' }, s.mis ? T(s.mis, { k: K.rood }, 'padding-bottom:10px') : null, Knop(s.bezig ? tt('Even wachten', 'One moment') : tt('Versturen', 'Send'), stuur, '', { aan: !!s.wat && !s.bezig })));
}
