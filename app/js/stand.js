// Rekent uit hoe duels en vrienden ervoor staan. Alles in milliseconden, zonder scherm, zodat het te testen is.
import { tt, midden, Taal } from './taal.js';
import { dag, plusDagen } from './vooruitgang.js';
const hoofdletter = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const datum = (d, o) => d.toLocaleDateString(Taal.streek, o).replace(',', '');
export const uur = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export function dagnaam(d, vandaag = dag(Date.now())) {
  if (+d === +vandaag) return tt('Vandaag', 'Today'); if (+d === +plusDagen(vandaag, -1)) return tt('Gisteren', 'Yesterday');
  return hoofdletter(datum(d, d.getFullYear() === vandaag.getFullYear() ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' }));
}
export function geleden(toen, nu = Date.now()) {
  const m = Math.floor((nu - toen) / 60000);
  return m < 1 ? tt('Net', 'Just now') : m < 60 ? `${m} min` : m < 1440 && +dag(toen) === +dag(nu) ? tt(`${Math.floor(m / 60)} uur`, `${Math.floor(m / 60)} h`) : dagnaam(dag(toen), dag(nu));
}

export const ander = (d, ik) => (d.van.id === ik ? d.aan : d.van);
/** VRAAG, WACHT, BEZIG, GEWONNEN, VERLOREN of VERVALLEN, bekeken door ik. Gelijk is niet geklopt. */
export function duelstand(d, ik, nu) {
  if (d.beste !== null && d.beste > d.doel) return d.aan.id === ik ? 'GEWONNEN' : 'VERLOREN';
  if (nu >= d.tot) return !d.aangenomen ? 'VERVALLEN' : d.van.id === ik ? 'GEWONNEN' : 'VERLOREN';
  return d.aangenomen ? 'BEZIG' : d.aan.id === ik ? 'VRAAG' : 'WACHT';
}
/** Hoeveel duels je tegen iemand won en verloor. Zonder wie tegen iedereen. */
export function gewonnen(duels, ik, wie, nu) { const s = duels.filter((d) => !wie || ander(d, ik).id === wie).map((d) => duelstand(d, ik, nu)); return [s.filter((x) => x === 'GEWONNEN').length, s.filter((x) => x === 'VERLOREN').length]; }
/** Hoe lang nog, naar boven afgerond zodat het nooit 0 is. */
export function nogOver(nu, tot) {
  const m = Math.floor((tot - nu) / 60000);
  if (m >= 1440) { const n = Math.floor((m + 1439) / 1440); return n === 1 ? tt('Nog 1 dag', '1 day left') : tt(`Nog ${n} dagen`, `${n} days left`); }
  return m >= 60 ? tt(`Nog ${Math.floor((m + 59) / 60)} uur`, `${Math.floor((m + 59) / 60)} h left`) : tt(`Nog ${Math.max(1, m)} min`, `${Math.max(1, m)} min left`);
}
/** Wat er bij Trainen bovenaan staat zolang er een vraag op jou wacht. */
export function duelregel(duels, ik, nu) { const v = duels.filter((d) => duelstand(d, ik, nu) === 'VRAAG'); return !v.length ? null : v.length === 1 ? tt(`${v[0].van.naam} daagt je uit`, `${v[0].van.naam} challenged you`) : tt(`${v.length} uitdagingen voor jou`, `${v.length} challenges for you`); }

/** Wat je vrienden de laatste twee weken deden, het nieuwste eerst: { wie, wat, mijn }. Met mijn erbij klopte die jouw beste, zonder is het een eigen record. */
export function nieuwtjes(standen, ik, vrienden, nu) {
  return standen.filter((p) => p.wie !== ik && p.dag > nu - 14 * 864e5).map((p) => {
    const wie = vrienden.find((v) => v.id === p.wie), m = standen.find((x) => x.wie === ik && x.oefening === p.oefening); if (!wie) return null;
    return m && p.score > m.score && p.dag > m.dag ? { wie, wat: p, mijn: m.score } : p.vorige !== null ? { wie, wat: p, mijn: null } : null;
  }).filter(Boolean).sort((a, b) => b.wat.dag - a.wat.dag);
}
/** Wie deze week voorop loopt, vergeleken met beste, het getal op je scherm. Niets als er niets te vergelijken valt. */
export function koploper(standen, ik, vrienden, o, beste) {
  const week = standen.filter((p) => p.oefening === o && p.week !== null), eerste = week.filter((p) => vrienden.some((v) => v.id === p.wie)).reduce((a, b) => (!a || b.week > a.week ? b : a), null); if (!eerste) return null;
  const meer = eerste.week - Math.round(beste * 10) / 10;
  if (meer > .05) return [vrienden.find((v) => v.id === eerste.wie).naam, o.telt ? tt(`doet er ${Math.round(meer)} meer`, `does ${Math.round(meer)} more`) : tt(`staat ${o.kort(meer)} voor`, `is ${o.kort(meer)} ahead`)];
  return (week.find((p) => p.wie === ik)?.week ?? 0) >= eerste.week ? [tt('Jij', 'You'), tt('staat eerste bij je vrienden', 'lead your friends')] : null;
}
/** Elke reactie met haar antwoorden eronder. Is de bovenste er niet meer voor jou, dan staat het antwoord los. */
export function onderElkaar(lijst) { const boven = new Set(lijst.map((r) => r.id)); return lijst.filter((r) => !boven.has(r.op)).flatMap((r) => [r, ...lijst.filter((x) => x.op === r.id)]); }
export { midden };
