// Alleen voor de beheerder: wat gemeld is, een voor een. De server controleert zelf of je dit mag.
import { h, K, T, Knop, Terugkop, Scherm, Blad, Bladregel, effect, lokaal } from './stijl.js';
import { tt } from './taal.js';
import { samen } from './samen.js';
import { Melding, serverfoto, RAND } from './samenstuk.js';
import { Clip } from './samenscherm.js';

export function Beheer({ terug }) {
  const s = lokaal({ vraag: null }); effect(() => { samen.haalGemeld(); }); const n = samen.teBekijken(), g = samen.gemeld?.[0], q = samen.gemeldProfiel[0], v = s.vraag, vraag = (...a) => { s.vraag = a; };
  return Scherm(Terugkop(n ? tt(`Meldingen (${n})`, `Reports (${n})`) : tt('Meldingen', 'Reports'), terug), Melding(RAND), g ? Bericht(g, vraag) : q ? Profiel(q, vraag) : T(samen.bezig ? tt('Even laden', 'Loading') : tt('Niets te bekijken.', 'Nothing to review.'), { k: K.stof }, 'padding:20px'),
    v ? h(Blad, { titel: v[0], uitleg: v[1], sluit: () => { s.vraag = null; } }, Bladregel(v[2], () => { s.vraag = null; v[3](); }, K.rood)) : null);
}
const redenen = (g) => T(g.redenen.join('. ') + (g.verborgen ? tt('. Nu verborgen voor iedereen.', '. Hidden from everyone for now.') : '.'), { m: 15, k: K.stof }), onder = (...k) => h('div', { class: 'k', style: 'padding:14px 20px 12px;gap:8px;flex:none' }, ...k);
const uitleg = (n) => tt(`${n} krijgt een bericht met de uitleg. Je kunt dit niet terugdraaien.`, `${n} gets a message explaining why. You can't undo this.`), stop = (n) => tt(`${n} laten stoppen?`, `Stop ${n} from posting?`), weg = () => tt('Verwijderen', 'Delete'), beide = () => tt('Verwijderen en stoppen', 'Delete and stop'), lang = () => tt('Verwijderen en plaatsen stoppen', 'Delete and stop posting');
function Bericht(g, vraag) {
  const b = g.bericht, n = b.van.naam, Wat = g.reactie ? tt('Reactie', 'Comment') : 'Video', wat = Wat.toLowerCase();
  return h('div', { key: `${b.id}${g.reactie}`, class: 'g k', style: 'min-height:0' }, h('div', { style: 'flex:1;min-height:0;position:relative;background:#000' }, h(Clip, { b, actief: true })), onder(T(g.reactie ? tt(`Reactie van ${n}`, `Comment by ${n}`) : tt(`Video van ${n}`, `Video by ${n}`), { d: 700 }), b.tekst ? T(b.tekst) : null, redenen(g),
    Knop(tt('Terugzetten', 'Restore'), () => samen.beslis(g, false, false), 'margin-top:10px', { aan: !samen.bezig }), Bladregel(tt(`${Wat} verwijderen`, `Delete ${wat}`), () => vraag(tt(`${Wat} verwijderen?`, `Delete ${wat}?`), uitleg(n), weg(), () => samen.beslis(g, true, false)), K.rood),
    Bladregel(lang(), () => vraag(stop(n), tt(`De ${wat} verdwijnt en ${n} kan niets meer plaatsen.`, `The ${wat} is deleted and ${n} can no longer post.`), beide(), () => samen.beslis(g, true, true)), K.rood)));
}
function Profiel(g, vraag) {
  const n = g.wie.naam, u = serverfoto(g.foto);
  return h('div', { key: g.wie.id, class: 'g k', style: 'min-height:0' }, h('div', { style: 'flex:1;min-height:0;display:flex;align-items:center;justify-content:center' }, u ? h('img', { src: u, alt: tt(`Foto van ${n}`, `Photo of ${n}`), style: 'width:260px;height:260px;border-radius:50%;object-fit:cover' }) : T(tt('Geen foto', 'No photo'), { k: K.stof })), onder(T(tt(`Profiel van ${n}`, `Profile of ${n}`), { d: 700 }), g.bio ? T(g.bio) : null, redenen(g),
    Knop(tt('Terugzetten', 'Restore'), () => samen.beslisProfiel(g, false, false), 'margin-top:10px', { aan: !samen.bezig }), Bladregel(tt('Foto en bio verwijderen', 'Delete photo and bio'), () => vraag(tt('Foto en bio verwijderen?', 'Delete photo and bio?'), uitleg(n), weg(), () => samen.beslisProfiel(g, true, false)), K.rood),
    Bladregel(lang(), () => vraag(stop(n), tt(`De foto en bio verdwijnen en ${n} kan niets meer plaatsen.`, `The photo and bio are deleted and ${n} can no longer post.`), beide(), () => samen.beslisProfiel(g, true, true)), K.rood)));
}
