// Rekent uit of je vooruitgaat. Een meting is { id, oefening, score }: id is het moment in milliseconden.
import { OEFENINGEN } from './regels.js';
import { tt, woord } from './taal.js';

/** Middernacht van een dag, in onze eigen tijd. */
export const dag = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
export const plusDagen = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const maandag = (d) => plusDagen(d, -((d.getDay() + 6) % 7));
const hoogste = (l) => l.reduce((a, b) => Math.max(a, b), 0);

export const Vooruitgang = {
  WEKEN: 8,
  /** De beste van elke week. 0 is niet getraind. */
  weken(metingen, o, vandaag) {
    const beste = new Map(); for (const m of metingen) if (m.oefening === o) { const w = +maandag(dag(m.id)); beste.set(w, Math.max(beste.get(w) ?? 0, m.score)); }
    return Array.from({ length: this.WEKEN }, (_, i) => { const begin = plusDagen(maandag(vandaag), -7 * (this.WEKEN - 1 - i)); return { begin, beste: beste.get(+begin) ?? 0 }; });
  },
  /** Op hoeveel dagen je deze week trainde. */
  trainingen: (metingen, vandaag) => new Set(metingen.map((m) => +dag(m.id)).filter((d) => d >= +maandag(vandaag))).size,
  /** Hoeveel seconden of keren je deze week samen haalde. */
  samen: (metingen, o, vandaag) => metingen.filter((m) => m.oefening === o && dag(m.id) >= maandag(vandaag)).reduce((s, m) => s + m.score, 0),
  /** De zin onder je beste: gaat het vooruit? Zegt eerlijk wanneer het deze week minder ging. */
  zin(weken, langste, o) {
    const nu = weken.at(-1).beste, kleinste = o.telt ? .5 : .05;
    if (nu === 0) return tt('Je beste tot nu. Deze week nog niet getraind.', 'Your best so far. No training yet this week.');
    if (nu < langste - kleinste) return tt(`Je beste tot nu. Deze week haalde je ${o.kort(nu)}.`, `Your best so far. This week you got ${o.kort(nu)}.`);
    const vorig = weken.slice(0, -1).findLastIndex((w) => w.beste > 0);
    if (vorig < 0) return tt('Je beste tot nu. Train volgende week opnieuw en je ziet hier of je vooruitgaat.', 'Your best so far. Train again next week to see your progress here.');
    const meer = nu - weken[vorig].beste, n = weken.length - 1 - vorig, wanneer = n === 1 ? tt('vorige week', 'last week') : tt(`${woord(n)} weken geleden`, `${woord(n)} weeks ago`);
    return meer < kleinste ? tt(`Je beste tot nu, evenveel als ${wanneer}.`, `Your best so far, same as ${wanneer}.`)
      : tt(`Je beste tot nu, ${o.kort(meer)} ${o.telt ? 'meer' : 'langer'} dan ${wanneer}.`, `Your best so far, ${o.kort(meer)} ${o.telt ? 'more' : 'longer'} than ${wanneer}.`);
  },
  /** De maanden onder de grafiek, met hoeveel weken er onder elke maand staan. */
  maanden(weken) { const uit = []; for (const { begin } of weken) { const l = uit.at(-1); if (l && l.maand.getMonth() === begin.getMonth()) l.weken++; else uit.push({ maand: new Date(begin.getFullYear(), begin.getMonth(), 1), weken: 1 }); } return uit; },
  /** De eerste mijlpaal boven langste. */
  volgende(o, langste) { const s = o.telt ? 10 : 30; return o.mijlpalen.find((m) => m > langste) ?? (Math.floor(langste / s) + 1) * s; },
  /** De laatste die je haalde en de volgende, met je eigen doel erbij. */
  mijlpalen(metingen, o, langste, doel) {
    const eigen = metingen.filter((m) => m.oefening === o).sort((a, b) => a.id - b.id);
    const alle = [...new Set([...o.mijlpalen, doel])].sort((a, b) => a - b).map((waarde) => { const m = eigen.find((x) => x.score >= waarde); return { waarde, gehaald: langste >= waarde, dag: m ? dag(m.id) : null }; });
    return [...alle.filter((m) => m.gehaald).slice(-1), ...alle.filter((m) => !m.gehaald).slice(0, 1)];
  },
};

/** Op een duizendste: zo blijft een tijd gelijk na bewaren en terughalen. */
export const rond = (s) => Math.round(s * 1000) / 1000;
/**
 * Je tijden, records en doelen, zonder video's: { metingen, records, doelen, gewist, nul }. records en doelen gaan per id van
 * de oefening. gewist zijn tijden die je zelf wegdeed, nul is wanneer je het laatst vanaf nul begon.
 */
export const Kopie = {
  maak: (metingen, records, doelen, gewist = [], nul = 0) => ({ metingen, records, doelen, gewist: [...gewist], nul }),
  /** Hier en uit je account samen. Je doelen van hier gaan voor. */
  met(hier, ander) {
    const weg = new Set([...hier.gewist, ...ander.gewist]), sinds = Math.max(hier.nul, ander.nul), gezien = new Set();
    const metingen = [...hier.metingen, ...ander.metingen].filter((m) => !gezien.has(m.id) && gezien.add(m.id) && !weg.has(m.id) && m.id > sinds).sort((a, b) => b.id - a.id);
    // een record van voor je vanaf nul begon telt niet meer, en ook niet als het bij een tijd hoorde die op de andere telefoon gewist is
    const van = (k, o) => { const r = k.records[o.id] ?? 0; return k.nul !== sinds || k.metingen.some((m) => weg.has(m.id) && m.oefening === o && Math.abs(m.score - r) < .01) ? 0 : r; };
    const records = {}; for (const o of OEFENINGEN) { const b = Math.max(van(hier, o), van(ander, o), hoogste(metingen.filter((m) => m.oefening === o).map((m) => m.score))); if (b > 0) records[o.id] = b; }
    return { metingen, records, doelen: { ...(ander.nul === sinds ? ander.doelen : {}), ...(hier.nul === sinds ? hier.doelen : {}) }, gewist: [...weg], nul: sinds };
  },
  /** Je beste per oefening, ook als alleen het record nog bestaat: [[oefening, score]]. */
  beste: (k) => OEFENINGEN.map((o) => [o, Math.max(k.records[o.id] ?? 0, hoogste(k.metingen.filter((m) => m.oefening === o).map((m) => m.score)))]).filter(([, s]) => s > 0),
  json: (k) => ({ soort: 1, nul: k.nul, tijden: k.metingen.map((m) => [m.id, m.oefening.id, rond(m.score)]), records: Object.fromEntries(Object.entries(k.records).map(([n, s]) => [n, rond(s)])), doelen: { ...k.doelen }, gewist: [...k.gewist] }),
  lees(j) {
    const o = (n) => OEFENINGEN.find((x) => x.id === n), kaart = (k) => Object.fromEntries(Object.entries(k).filter(([n]) => o(n)));
    return { metingen: j.tijden.filter((m) => o(m[1])).map((m) => ({ id: m[0], oefening: o(m[1]), score: m[2] })), records: kaart(j.records), doelen: kaart(j.doelen), gewist: [...j.gewist], nul: j.nul };
  },
  /** Zijn twee kopieën gelijk, los van de volgorde? */
  gelijk(a, b) { const s = (k) => JSON.stringify([k.nul, k.metingen.map((m) => [m.id, m.oefening.id, rond(m.score)]), ...[k.records, k.doelen].map((r) => Object.entries(r).map(([n, w]) => [n, rond(w)]).sort()), [...k.gewist].sort()]); return s(a) === s(b); },
};
