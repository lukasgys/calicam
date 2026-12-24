// De taal van de app. Zonder eigen keuze volgt ze de telefoon: Nederlands als die Nederlands is, anders Engels.
import { ververs } from './beeld.js';
const SLEUTEL = 'cc.taal';
export const Taal = { engels: false, get streek() { return this.engels ? 'en-GB' : 'nl-BE'; } };
const geheugen = globalThis.localStorage;
export const isEngels = (gekozen, telefoon) => (gekozen != null ? gekozen === 'en' : telefoon !== 'nl');
export function leesTaal() { Taal.engels = isEngels(geheugen?.getItem(SLEUTEL) ?? null, (navigator.language || 'nl').slice(0, 2)); zetPagina(); }
export function kiesTaal(en) { geheugen?.setItem(SLEUTEL, en ? 'en' : 'nl'); Taal.engels = en; zetPagina(); ververs(); }
function zetPagina() { if (globalThis.document) document.documentElement.lang = Taal.engels ? 'en' : 'nl'; }

/** Dezelfde zin in de twee talen. */
export const tt = (nl, en) => (Taal.engels ? en : nl);
/** Een datum of duur midden in een zin. In het Engels houden dagen en maanden hun hoofdletter. */
export const midden = (s) => (Taal.engels && !['Today', 'Yesterday', 'Just now'].includes(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** Berichten van de server zijn in het Nederlands geschreven. De paar vaste zinnen tonen we ook in het Engels. */
export function mededeling(s) {
  if (!Taal.engels) return s;
  const stop = s.toLowerCase().includes('je kunt voorlopig ook niets meer plaatsen');
  const slot = (stop ? " You also can't post for now." : '') + ' If you disagree, email calicam12379@gmail.com.';
  const m = /^Je (video|reactie) van (\S.*?) is verwijderd/.exec(s);
  if (m) return `Your ${m[1] === 'video' ? 'video' : 'comment'} from ${m[2]} was deleted after a report, because it breaks the terms.${slot}`;
  return s.startsWith('Je foto en bio zijn verwijderd') ? `Your photo and bio were deleted after a report, because they break the terms.${slot}` : s;
}

const KLEIN = 'nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien'.split(' ');
const TIENEN = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** Een getal in woorden, zoals het op het scherm staat. */
export function woord(n) {
  const t = Math.floor(n / 10);
  if (n < 100 && Taal.engels) return n < 20 ? ONES[n] : TENS[t] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 20) return KLEIN[n];
  if (n >= 100) return `${n}`;
  if (n % 10 === 0) return TIENEN[t];
  const e = KLEIN[n % 10]; return e + (e.endsWith('e') ? 'ën' : 'en') + TIENEN[t];
}

export const getal = (s) => { const g = (Math.round(s * 10 + 1e-9) / 10).toFixed(1); return Taal.engels ? g : g.replace('.', ','); };
/** Een tijd om te lezen: 14,4 en vanaf een minuut 2:05. */
export const klok = (s) => { const it = Math.round(s * 10); return it < 600 ? getal(s) : `${Math.floor(it / 600)}:${String(Math.floor((it % 600) / 10)).padStart(2, '0')}`; };
