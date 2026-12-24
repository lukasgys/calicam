// Instellingen, in vier delen, en je tijden terugzetten op een nieuwe telefoon.
import { h, K, T, Kop, Knop, Stil, Kortknop, Kopregel, Terugkop, Openrij, Schuif, Wissel, Lijn, Ruimte, Scherm, Rol, Blad, Bladregel, effect, lokaal } from './stijl.js';
import { tt, midden } from './taal.js';
import { OEF } from './regels.js';
import { samen } from './samen.js';
import { keuze } from './kluis.js';
import { dag } from './vooruitgang.js';
import { dagnaam, uur } from './stand.js';
import { Melding, Papieren, RAND } from './samenstuk.js';
import { Taalkeuze, isIphone, alsApp } from './beginscherm.js';
import { Figuur } from './figuur.js';
import { VERSIE } from './versie.js';

const DEEL = { VIDEOS: ["Video's", 'Videos'], GELUID: ['Stem en geluid', 'Voice and sound'], ACCOUNT: ['Account', 'Account'], HULP: ['Hulp', 'Help'] };
/** Wat er nu gekozen is, in een korte zin. */
const samengevat = (d) => ({ VIDEOS: () => tt(`Bewaard vanaf ${keuze.vanaf} s`, `Saved from ${keuze.vanaf} s`), GELUID: () => (!keuze.stem ? tt('Telt niet mee', 'No counting') : keuze.stem === 1 ? tt('Telt elke seconde', 'Counts every second') : tt(`Telt elke ${keuze.stem} s`, `Counts every ${keuze.stem} s`)) + (keuze.piep ? tt(', geluid aan', ', sound on') : tt(', geluid uit', ', sound off')),
  ACCOUNT: () => (samen.stand !== 'IN' ? tt('Nog niet ingelogd', 'Not logged in') : samen.kopieAan ? tt('Tijden bewaard', 'Times backed up') : tt('Tijden niet bewaard', 'Times not backed up')), HULP: () => tt('Uitleg, fout melden, privacy', 'Guide, report a problem, privacy') }[d]());
const vraagje = (naam, inhoud) => [T(naam, { d: 600 }, 'padding:12px 0 8px'), inhoud], klein = (t, css = 'padding-top:2px') => T(t, { m: 15, k: K.stof }, css), kopje = (t, boven) => Kop(t, `padding:${boven}px 0 4px`, { m: 24, 'aria-level': '2' });
export const Instellen = ({ terug, open }) => Scherm(Terugkop(tt('Instellingen', 'Settings'), terug), Rol(RAND, Object.keys(DEEL).map((d) => Openrij(tt(...DEEL[d]), samengevat(d), () => open(d))), vraagje(tt('Taal', 'Language'), Taalkeuze()), T(tt(`Versie ${VERSIE}`, `Version ${VERSIE}`), { m: 15, k: K.stof }, 'padding:18px 0')));

export function Instel({ deel, bewaar, inloggen, weg, wis, fout, begin, beginscherm, terug }) {
  const inhoud = {
    VIDEOS: () => [kopje(tt('Pogingen', 'Attempts'), 4), vraagje(tt('Bewaar een video vanaf', 'Minimum hold to save'), Wissel([1, 3, 5, 10].map((n) => [n, `${n} s`]), keuze.vanaf, (n) => { keuze.vanaf = n; })), vraagje(tt('Bewaar een reeks vanaf', 'Minimum reps to save'), Wissel([1, 3, 5, 10].map((n) => [n, tt(`${n} keer`, `${n} ${n === 1 ? 'rep' : 'reps'}`)]), keuze.keren, (n) => { keuze.keren = n; })),
      vraagje(tt('Seconden voor je start', 'Seconds before your start'), Wissel([[0, tt('Geen', 'None')], [3, '3 s'], [5, '5 s']], keuze.kickup, (n) => { keuze.kickup = n; })), Schuif(tt('Te korte pogingen een dag bijhouden', 'Keep short attempts for a day'), keuze.kort, (j) => { keuze.kort = j; }, 'margin-top:14px'),
      kopje(tt("Waar je video's staan", 'Where your videos are'), 26), klein(tt("Je video's staan in deze app. Wil je er een zeker houden, open ze dan en tik op Zet in Foto's. Haal je de app van je telefoon, dan ben je de video's kwijt die niet in Foto's staan.", "Your videos are in this app. To make sure you keep one, open it and tap Save to Photos. If you remove the app from your phone, you lose the videos that aren't in Photos."))],
    GELUID: () => [vraagje(tt('Stem telt mee', 'Voice counts along'), Wissel([[0, tt('Nee', 'No'), .7], [5, tt('Elke 5 s', 'Every 5 s'), 1], [1, tt('Elke seconde', 'Every second'), 1.35]], keuze.stem, (n) => { keuze.stem = n; })), Schuif(tt('Geluid bij start en einde', 'Sound at start and finish'), keuze.piep, (j) => { keuze.piep = j; }, 'margin-top:26px')],
    ACCOUNT: () => h(Account, { bewaar, inloggen, weg, wis }),
    HULP: () => [Openrij(tt('Meld een fout', 'Report a problem'), tt('Telt de app verkeerd of loopt er iets vast?', 'Is the app counting wrong or getting stuck?'), fout), Openrij(tt('Bekijk de start opnieuw', 'Watch the intro again'), tt('De animatie en de uitleg', 'The animation and the guide'), begin), isIphone() && !alsApp() ? Openrij(tt('Zet CaliCam op je beginscherm', 'Put CaliCam on your Home Screen'), null, beginscherm) : null, h(Papieren, { rijen: true })],
  }[deel];
  return Scherm(Terugkop(tt(...DEEL[deel]), terug), Melding(RAND), Rol(RAND, inhoud(), Ruimte(20)));
}
function Account({ bewaar, inloggen, weg, wis }) {
  const s = lokaal({ nul: false, ook: false, klaar: false, acc: false }), inn = samen.stand === 'IN', v = samen.vindbaar, doe = () => { wis(); s.klaar = true; }; effect(() => { if (inn && v === null) samen.haalVindbaar(); }, [inn]);
  return h('div', {}, inn ? [Schuif(tt('Bewaar mijn tijden in mijn account', 'Back up my times to my account'), samen.kopieAan === true, (j) => { if (!samen.bezig) samen.zetKopie(j); }), klein(tt("Nieuwe telefoon of app verwijderd? Log in en je tijden, records en doelen staan er weer. Je video's zitten er niet bij.", "New phone or reinstalled the app? Log in and your times, PRs and goals are back. Videos aren't included.")),
      samen.kopieToen ? klein(((t) => tt(`Laatst bewaard ${t(' om ')}`, `Last backup ${t(' at ')}`))((om) => { const d = new Date(samen.kopieToen); return midden(dagnaam(dag(+d))) + om + uur(d); }), 'padding-top:6px') : null, samen.terug ? Kortknop(tt('Zet mijn tijden terug', 'Restore my times'), () => samen.kies(true), 'margin-top:10px') : null,
      v !== null ? [Schuif(tt('Toon mijn naam als iemand zoekt', 'Show my name in search'), v, (j) => { if (!samen.bezig) samen.zetVindbaar(j); }, 'margin-top:16px'), klein(v ? tt('Wie de eerste letters van je naam typt, kan je een verzoek sturen.', 'Anyone who types the first letters of your name can send you a request.') : tt('Alleen wie je volledige naam of je code heeft, vindt je.', 'Only people with your full name or your code can find you.'))] : null,
      h('div', { class: 'k', style: 'padding:20px 0;gap:10px;align-items:flex-start' }, Kortknop(tt('Mijn gegevens downloaden', 'Download my data'), () => samen.gegevens(bewaar)), Kortknop(tt('Uitloggen', 'Log out'), () => { samen.uitloggen(); weg(); }))]
    : [T(tt("Met een account deel je video's met vrienden en kun je je tijden bewaren.", 'With an account you can share videos with friends and back up your times.'), { k: K.stof }, 'padding-bottom:14px'), Knop(tt('Account maken of inloggen', 'Sign up or log in'), inloggen), Ruimte(16)],
  // wat je niet kunt terugdraaien, staat apart
  Lijn(), h('div', { class: 'k', style: 'padding-top:20px;gap:10px;align-items:flex-start' }, Kortknop(tt('Begin vanaf nul', 'Start from zero'), () => { s.ook = false; s.klaar = false; s.nul = true; }, '', { kleur: K.rood }), s.klaar ? klein(tt('Klaar. Je begint vanaf nul.', "Done. You're starting from zero."), '') : null, inn ? Kortknop(tt('Account verwijderen', 'Delete account'), () => { s.acc = true; }, '', { kleur: K.rood }) : null),
  s.nul ? h(Blad, { titel: tt('Vanaf nul beginnen?', 'Start from zero?'), uitleg: tt(`Al je tijden, records, doelen en video's in de app verdwijnen${inn ? '. De tijden verdwijnen ook uit je account' : ''}. Je kunt dit niet terugdraaien. ${inn ? 'Je account, je vrienden en wat' : 'Wat'} je in Foto's zette, blijft.`, `All your times, PRs, goals and videos in the app are deleted${inn ? '. The times are deleted from your account too' : ''}. You can't undo this. ${inn ? 'Your account, your friends and anything' : 'Anything'} you saved to Photos will stay.`), sluit: () => { s.nul = false; } },
    inn ? Schuif(tt("Wis ook mijn video's en scores in Samen", 'Also delete my videos and scores in Feed'), s.ook, (j) => { s.ook = j; }) : null, Bladregel(tt('Alles wissen', 'Delete everything'), () => { s.nul = false; if (s.ook) samen.wisAlles(doe); else doe(); }, K.rood)) : null,
  s.acc ? h(Blad, { titel: tt('Je account verwijderen?', 'Delete your account?'), uitleg: tt("Je naam, profiel, vrienden, reacties en geplaatste video's verdwijnen meteen en voorgoed. Je kunt dit niet terugdraaien. De video's op je telefoon blijven staan.", "Your name, profile, friends, comments and posted videos are deleted right away, for good. You can't undo this. The videos on your phone stay."), sluit: () => { s.acc = false; } }, Bladregel(tt('Verwijderen', 'Delete'), () => { s.acc = false; samen.verwijderAccount(weg); }, K.rood)) : null);
}

/** Na inloggen op een nieuwe telefoon: je tijden staan nog in je account. */
export function Terugzetten({ k }) {
  const s = lokaal({ zeker: false }), tel = new Map(), best = new Map(); for (const [o, r] of Object.entries(k.records)) best.set(o, r); for (const m of k.metingen) { const id = m.oefening.id; tel.set(id, (tel.get(id) ?? 0) + 1); best.set(id, Math.max(best.get(id) ?? 0, m.score)); }
  const n = k.metingen.length, a = best.size, rij = [...best].sort((x, y) => (tel.get(y[0]) ?? 0) - (tel.get(x[0]) ?? 0)).slice(0, 5);
  return Scherm(Kopregel(tt('Welkom terug', 'Welcome back')), Rol(RAND, Kop(tt('Je tijden zijn er nog', 'Your times are still here'), '', { m: 30 }), T(tt(`We vonden ${n} ${n === 1 ? 'poging' : 'pogingen'} van ${a} ${a === 1 ? 'oefening' : 'oefeningen'}. Wil je ze op deze telefoon zetten?`, `We found ${n} ${n === 1 ? 'attempt' : 'attempts'} for ${a} ${a === 1 ? 'exercise' : 'exercises'}. Do you want them on this phone?`), { k: K.stof }, 'padding:6px 0 16px'),
    rij.map(([id, score]) => { const o = OEF[id]; return [Lijn(), h('div', { class: 'r', style: 'padding:8px 0;gap:14px' }, Figuur(o, 44), T(o.naam, { d: 600 }, 'flex:1'), T(o.kort(score), { m: 24, d: 800, b: 70, r: 1.1, vast: true }))]; }), Lijn(), klein(tt("Je video's zitten er niet bij.", "Videos aren't included."), 'padding-top:12px'), Melding()),
  h('div', { class: 'k', style: 'padding:12px 20px 16px;gap:10px;flex:none' }, Knop(samen.bezig ? tt('Even wachten', 'One moment') : tt('Zet ze terug', 'Restore them'), () => samen.kies(true), '', { aan: !samen.bezig }), Stil(tt('Begin opnieuw', 'Start over'), () => { s.zeker = true; })),
  s.zeker ? h(Blad, { titel: tt('Opnieuw beginnen?', 'Start over?'), uitleg: tt('Je oude tijden en records verdwijnen dan uit je account. Je kunt dit niet terugdraaien.', "Your old times and PRs will be deleted from your account. You can't undo this."), sluit: () => { s.zeker = false; } }, Bladregel(tt('Oude tijden wissen', 'Delete old times'), () => { s.zeker = false; samen.kies(false); }, K.rood)) : null);
}
