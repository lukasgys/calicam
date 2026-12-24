// Bewaart kleine dingen in de browser, zodat ze er nog zijn als je de app sluit. De video's staan in archief.js.
import { ververs } from './beeld.js';
import { OEFENINGEN } from './regels.js';
import { Vooruitgang } from './vooruitgang.js';
import { getal } from './taal.js';
export const lees = (naam, anders) => { try { return JSON.parse(localStorage.getItem('cc.' + naam)) ?? anders; } catch { return anders; } };
export const schrijf = (naam, w) => { try { if (w === null || w === undefined) localStorage.removeItem('cc.' + naam); else localStorage.setItem('cc.' + naam, JSON.stringify(w)); return true; } catch { return false; } };

const STANDAARD = {
  vanaf: 3, keren: 3, // vanaf hoeveel seconden of keren een video bewaard wordt
  kickup: 3, // hoeveel seconden voor de start mee op de video staan
  stem: 1, // de stem telt om de zoveel seconden, 0 is nooit
  piep: true, kort: true, begonnen: false, voorkant: false, week: 3, deelTijd: true, deelLogo: true, doelen: {}, uitleg: {}, beginscherm: false,
};
/** De keuzes van de gebruiker. */
export const keuze = new Proxy({ ...STANDAARD, ...lees('keuze', {}) }, { set(d, k, w) { d[k] = w; schrijf('keuze', d); ververs(); return true; } });
/** Bij de zwaarste oefeningen is een keer al genoeg. */
export const vanafVoor = (o) => (!o.telt ? keuze.vanaf : ['MUSCLEUP', 'HSPU', 'PISTOL'].includes(o.id) ? 1 : keuze.keren);
/** Je eigen doel. Is dat gehaald of koos je er geen, dan de volgende mijlpaal. */
export const doelVan = (o, langste) => (keuze.doelen[o.id] > langste ? keuze.doelen[o.id] : Vooruitgang.volgende(o, langste));
export const zetDoel = (o, n) => { keuze.doelen = { ...keuze.doelen, [o.id]: n }; };

/** Schrijft op wat de app zag: tijden en verhoudingen, nooit beelden. Alleen jij kunt het delen. */
let regels = lees('logboek', []);
export const logboek = {
  schrijf(tekst) { const d = new Date(), t = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().replace('T', ' ').slice(0, 23); regels.push(`${t} ${tekst}`); if (regels.length > 24000) regels = regels.slice(-20000); },
  /** Een regel per beeld, zodat de grenzen achteraf bijgesteld kunnen worden. */
  meting(o, t, p, loopt) {
    let m = 'niemand', z = '';
    if (p) { const l = new logboek.Lichaam(p); if (l.romp > 0) m = `${o.meet(l).tekst()} romp ${l.romp.toFixed(0)}`; z = [15, 11, 23, 27].map((i) => Math.min(p[i].zichtbaar, p[i + 1].zichtbaar).toFixed(1)).join(' '); }
    logboek.schrijf(`m ${t.toFixed(2)} ${loopt ? 'ja' : 'nee'} ${m} ${z}`);
  },
  /** Het laatste stuk voor een melding: om de twee beelden een, zonder datum en zonder wat er met je account gebeurde. */
  metingen: () => kort(regels),
  bewaar() { schrijf('logboek', regels.slice(-3000)); },
  heel: () => regels.join('\n'),
};
export function kort(alle, ruimte = 40000) {
  let beeld = 0, lang = 0; const uit = [];
  const over = alle.slice(-20000).map((r) => r.slice(24)).filter((r) => !['SERVER', 'GOOGLE', 'uitloggen', 'kijken', 'oude foto'].some((x) => r.startsWith(x))).filter((r) => !r.startsWith('m ') || beeld++ % 2 === 0);
  for (const r of over.reverse()) { if (lang + r.length + 1 > ruimte) break; uit.unshift(r); lang += r.length + 1; }
  return uit.join('\n');
}
import { Lichaam } from './regels.js'; logboek.Lichaam = Lichaam;
export const zoekOefening = (id) => OEFENINGEN.find((o) => o.id === id);
export { getal };
