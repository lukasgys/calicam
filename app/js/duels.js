// Duels: wie wie uitdaagt, en hoe het afloopt.
import { h, K, T, Kop, Knop, Stil, Terugkop, Scherm, Rol, Lijn, Naar, Blad, Bladregel, effect } from './stijl.js';
import { tt, midden } from './taal.js';
import { samen } from './samen.js';
import { duelstand, duelregel, nogOver, ander } from './stand.js';
import { Gezicht, Melding, Groot, RAND } from './samenstuk.js';

export function Duels({ terug, vrienden, train }) {
  effect(() => { samen.haalDuels(); });
  const ik = samen.ik?.id ?? '', nu = Date.now(), van = (...st) => st.flatMap((x) => samen.duels.filter((d) => duelstand(d, ik, nu) === x)), klaar = samen.duels.filter((d) => ['GEWONNEN', 'VERLOREN'].includes(duelstand(d, ik, nu)));
  return Scherm(Terugkop('Duels', terug), Melding(RAND), Rol(RAND,
    klaar.length ? h('div', { style: 'display:flex;gap:36px;padding:4px 0 14px' }, Groot(van('GEWONNEN').length, tt('gewonnen', 'won'), K.geel), Groot(van('VERLOREN').length, tt('verloren', 'lost'), K.krijt)) : null,
    !samen.duels.length && !samen.bezig ? [Kop(tt('Nog geen duels', 'No duels yet'), 'padding-top:12px', { m: 30 }), T(tt('Tik bij een video van een vriend op Klop, of daag zelf iemand uit met je beste video.', "Tap Beat on a friend's video, or challenge someone with your best one."), { k: K.stof }, 'padding:6px 0 16px'), Knop(samen.vriendjes().length ? tt('Daag een vriend uit', 'Challenge a friend') : tt('Voeg een vriend toe', 'Add a friend'), vrienden)] : null,
    van('VRAAG', 'BEZIG', 'WACHT').map((d) => {
      const st = duelstand(d, ik, nu), aanMij = d.aan.id === ik, o = d.oefening;
      return h('div', { key: d.id }, Lijn(), h('div', { style: 'padding:14px 0' }, h('div', { class: 'r', style: 'gap:12px' }, Gezicht(ander(d, ik)), h('div', { class: 'g' }, T(aanMij ? tt(`Klop ${d.van.naam}`, `Beat ${d.van.naam}`) : tt(`${d.aan.naam} tegen jou`, `${d.aan.naam} vs you`), { d: 700 }),
        T(`${o.naam}, ${st === 'WACHT' ? tt('nog niet aangenomen', 'not accepted yet') : midden(nogOver(nu, d.tot))}`, { m: 15, k: K.stof }), d.beste !== null ? T(tt(`${aanMij ? 'Jij' : d.aan.naam} tot nu: ${o.kort(d.beste)}`, `${aanMij ? 'You' : d.aan.naam} so far: ${o.kort(d.beste)}`), { m: 15, k: K.stof }) : null), T(o.cijfer(d.doel), { m: 46, k: K.geel, d: 850, b: 62, r: 1, vast: true })),
      st === 'VRAAG' ? h('div', { style: 'display:flex;gap:10px;margin-top:12px' }, Knop(tt('Aannemen', 'Accept'), () => samen.neemOp(d.bericht), 'flex:1 1 0;width:auto'), Stil(tt('Liever niet', 'No thanks'), () => samen.weiger(d), 'flex:1 1 0')) : aanMij ? Knop(tt(`Train je ${o.klein}`, `Train your ${o.klein}`), () => train(o), 'margin-top:12px') : null));
    }),
    klaar.length ? T(tt('Gespeeld', 'Finished'), { d: 600 }, 'padding:18px 0 8px') : null,
    klaar.map((d) => {
      const won = duelstand(d, ik, nu) === 'GEWONNEN', aanMij = d.aan.id === ik, c = (x) => (x === null ? tt('geen', 'none') : d.oefening.cijfer(x)), mij = c(aanMij ? d.beste : d.doel), hen = c(aanMij ? d.doel : d.beste), a = ander(d, ik);
      return h('div', { key: 'k' + d.id }, Lijn(), h('div', { class: 'r', style: 'gap:12px;padding:12px 0' }, Gezicht(a), h('div', { class: 'g' }, T(tt(`${won ? 'Gewonnen van' : 'Verloren van'} ${a.naam}`, `${won ? 'Won against' : 'Lost to'} ${a.naam}`), { d: 600 }), T(d.oefening.naam, { m: 15, k: K.stof })), T(tt(`${mij} tegen ${hen}`, `${mij} vs ${hen}`), { d: 700, k: won ? K.geel : K.krijt, vast: true })));
    })),
  T(tt('Wie een duel aanneemt, heeft drie dagen. Plaats je video in Samen, dan telt hij vanzelf. Gelijk is niet geklopt.', "Once a duel is accepted, there are three days to win it. Post your video to Feed and it counts automatically. A tie doesn't beat it."), { m: 15, k: K.stof }, 'padding:12px 20px 22px'));
}

/** Geel, want er wacht een uitdaging op jou. */
export function Duelbalk(open) {
  const ik = samen.ik?.id, nu = Date.now(), tekst = ik && duelregel(samen.duels, ik, nu); if (!tekst) return null;
  const v = samen.duels.filter((d) => duelstand(d, ik, nu) === 'VRAAG'), een = v.length === 1 ? v[0] : null;
  return h('button', { onClick: open, class: 'r', style: `width:100%;background:${K.geel};min-height:64px;padding:6px 20px;display:flex;flex:none;gap:10px` }, h('div', { class: 'g' }, T(tekst, { m: 24, k: K.inkt, d: 850, b: 70, r: 1.1 }), een ? T(`${een.oefening.naam}, ${midden(nogOver(nu, een.tot))}`, { m: 15, k: K.inkt }) : null), een ? T(een.oefening.cijfer(een.doel), { m: 46, k: K.inkt, d: 850, b: 62, r: 1, vast: true }) : null, Naar(22, K.inkt));
}
/** Iemand om aan te tikken in een venster. */
export const Kiesrij = (p, doe) => h('button', { onClick: doe, class: 'r', style: `width:100%;border-radius:3px;background:${K.vlak};padding:10px;gap:12px;display:flex;flex:none` }, Gezicht(p), T(p.naam, { d: 600 }));
/** Kies wie je uitdaagt met deze video. */
export function Uitdagen({ b, vrienden, sluit }) {
  const al = samen.duels.filter((d) => d.bericht === b.id).map((d) => d.aan.id), lijst = samen.vriendjes().filter((v) => !al.includes(v.id)), wat = b.oefening.kort(b.duur);
  return h(Blad, { titel: tt('Wie daag je uit?', 'Who do you challenge?'), sluit, uitleg: lijst.length ? tt(`Je vriend krijgt drie dagen om ${wat} te kloppen.`, `Your friend gets three days to beat ${wat}.`) : al.length ? tt('Je hebt al je vrienden al uitgedaagd met deze video.', "You've already challenged all your friends with this video.") : tt('Je hebt nog geen vrienden toegevoegd.', "You haven't added any friends yet.") },
    !lijst.length && !al.length ? Bladregel(tt('Vriend toevoegen', 'Add friend'), () => { sluit(); vrienden(); }) : null, lijst.map((v) => Kiesrij(v, () => { samen.daagUit(b.id, v); sluit(); })));
}
/** Meteen na het plaatsen: heb je hem geklopt? */
export function Uitslag({ d, sluit }) {
  const won = d.beste !== null && d.beste > d.doel, over = nogOver(Date.now(), d.tot);
  const kant = (wie, score, voor) => h('div', {}, T(d.oefening.cijfer(score), { m: 62, k: voor ? K.geel : K.stof, d: 850, b: 62, r: 1, vast: true }), T(wie, { k: voor ? K.krijt : K.stof, d: 600 }));
  return h(Blad, { titel: won ? tt(`Je klopt ${d.van.naam}`, `You beat ${d.van.naam}`) : tt('Net niet', 'So close'), uitleg: won ? tt('Dit duel is van jou.', 'This duel is yours.') : tt(`${d.van.naam} staat nog voor. ${over} om het opnieuw te proberen.`, `${d.van.naam} is still ahead. ${over} to try again.`), sluit, enkel: true }, h('div', { style: 'display:flex;gap:36px' }, kant(tt('Jij', 'You'), d.beste ?? 0, won), kant(d.van.naam, d.doel, !won)));
}
