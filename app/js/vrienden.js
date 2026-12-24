// Nieuws van je vrienden, hoe je er tegen hen voor staat, iemand zijn profiel, en vrienden zoeken.
import { h, K, T, Kop, Knop, Stil, Kortknop, Kopknop, Icoon, Naar, Lijn, Terugkop, Scherm, Rol, Blad, Bladregel, Veld, Ruimte, effect, lokaal } from './stijl.js';
import { tt, midden } from './taal.js';
import { OEFENINGEN } from './regels.js';
import { samen, nettenaam, vriendcode } from './samen.js';
import { dagnaam, duelstand, gewonnen } from './stand.js';
import { dag } from './vooruitgang.js';
import { Figuur } from './figuur.js';
import { Gezicht, Melding, Naam, Persoon, Groot, Klop, REDENEN, RAND, Vensterlijst, profiel } from './samenstuk.js';
import { qr } from './qr.js';

const dagvan = (t) => dagnaam(dag(t));
const Vak = (inhoud, doe) => h(doe ? 'button' : 'div', { onClick: doe, style: `display:block;width:100%;margin-bottom:10px;border-radius:4px;background:${K.vlak};padding:16px` }, inhoud);
const kopje = (t, boven) => Kop(t, `padding:${boven}px 0 4px`, { m: 24, 'aria-level': '2' });

export function Vrienden({ terug, voegToe, videos, train }) {
  const s = lokaal({ daag: null }), ik = samen.ik, nu = Date.now();
  effect(() => { samen.ververs()?.then(() => samen.haalGeblokkeerd()); return () => { samen.nieuweVriend = null; }; });
  effect(() => { samen.nieuwsGelezen(); }, [samen.standen, samen.vrienden]);
  if (!ik) return Scherm(Terugkop(tt('Vrienden', 'Friends'), terug));
  const vragen = samen.vragen(), vrienden = samen.vriendjes(), wacht = samen.vrienden.filter((v) => !v.aanvaard && v.vraagVanMij), n = samen.nieuweVriend;
  return Scherm(Terugkop(tt('Vrienden', 'Friends'), terug, Kopknop(tt('Voeg toe', 'Add'), null, null, voegToe, Icoon('plus', 28))), Rol(RAND, Melding(),
    n && vrienden.some((p) => p.id === n.id) ? Vak([h('div', { class: 'r', style: 'gap:12px;margin-bottom:14px' }, Gezicht(n), h('div', {}, T(tt(`Jij en ${n.naam} zijn nu vrienden`, `You and ${n.naam} are now friends`), { d: 600, r: 1.2 }), T(tt('Wie houdt het langst vol?', 'Who holds longer?'), { m: 15, k: K.stof }))), Kortknop(tt(`Daag ${n.naam} uit`, `Challenge ${n.naam}`), () => { s.daag = n; }, 'width:100%', { licht: true })]) : null,
    vragen.length ? Kop(vragen.length === 1 ? tt('1 verzoek', '1 request') : tt(`${vragen.length} verzoeken`, `${vragen.length} requests`), 'padding:4px 0 10px', { m: 24, 'aria-level': '2' }) : null,
    vragen.map((v) => Vak([h('button', { onClick: () => profiel(v.wie), class: 'r', style: 'width:100%;gap:12px;margin-bottom:14px;display:flex' }, Gezicht(v.wie), h('div', { class: 'g' }, T(tt(`${v.wie.naam} wil je vriend worden`, `${v.wie.naam} wants to be friends`), { d: 600, r: 1.2 }), v.sinds ? T(dagvan(v.sinds), { m: 15, k: K.stof }) : null), Naar()),
      h('div', { style: 'display:flex;gap:10px' }, Kortknop(tt('Aanvaarden', 'Accept'), () => samen.aanvaard(v), 'flex:1 1 0', { licht: true, aan: !samen.bezig }), Kortknop(tt('Weigeren', 'Decline'), () => samen.ontvriend(v), 'flex:1 1 0', { aan: !samen.bezig }))])),
    samen.nieuws().slice(0, 5).map(({ wie, wat, mijn }) => { const o = wat.oefening; return mijn !== null
      ? Vak([h('button', { onClick: () => profiel(wie), class: 'r', style: 'width:100%;gap:12px;display:flex' }, Gezicht(wie), h('div', { class: 'g' }, T(tt(`${wie.naam} klopte jouw ${o.klein}`, `${wie.naam} beat your ${o.klein}`), { d: 600, r: 1.2 }), T(dagvan(wat.dag), { m: 15, k: K.stof })), Naar()), h('div', { style: 'display:flex;gap:36px;padding:10px 0 14px' }, Groot(o.cijfer(wat.score), wie.naam, K.geel), Groot(o.cijfer(mijn), tt('jij', 'you'), K.krijt)), Klop(tt('Klop terug', 'Beat them back'), () => { samen.neemOp(wat.bericht); train(o); })])
      : Vak(h('div', { class: 'r', style: 'gap:12px' }, Gezicht(wie), h('div', { class: 'g' }, T(tt(`${wie.naam} heeft een nieuw record`, `${wie.naam} set a new PR`), { d: 600, r: 1.2 }), T(`${o.naam} ${o.kort(wat.score)}, ${midden(dagvan(wat.dag))}`, { m: 15, k: K.stof })), Naar()), () => profiel(wie)); }),
    vrienden.length ? kopje(tt('Jouw stand', 'Head to head'), 14) : [Kop(tt('Nog geen vrienden', 'No friends yet'), 'padding-top:12px', { m: 30 }), T(tt('Voeg iemand toe. Dan zie je hier wie jouw tijd klopt en hoe jullie duels ervoor staan.', "Add someone. Then you'll see here who beats your time and how your duels stand."), { k: K.stof }, 'padding:6px 0 16px'), Knop(tt('Voeg een vriend toe', 'Add a friend'), voegToe)],
    vrienden.map((p) => { const [won, verloor] = gewonnen(samen.duels, ik.id, p.id, nu); return h('div', { key: p.id }, h('div', { class: 'r', style: 'min-height:68px;gap:12px' }, h('button', { onClick: () => profiel(p), class: 'r g', style: 'gap:12px;min-height:60px;display:flex' }, Gezicht(p), h('div', { class: 'g' }, Naam(p.naam), T(won + verloor === 0 ? tt('Nog geen duels', 'No duels yet') : won > verloor ? tt('Jij wint', "You're winning") : won < verloor ? tt(`${p.naam} wint`, `${p.naam} is winning`) : tt('Gelijk', 'Tied'), { m: 15, k: K.stof, een: true })), won + verloor ? T(`${won} – ${verloor}`, { m: 24, d: 800, b: 70, r: 1, vast: true }, 'white-space:nowrap') : null), Kortknop(tt('Daag uit', 'Challenge'), () => { s.daag = p; })), Lijn()); }),
    wacht.length ? kopje(tt('Gevraagd', 'Sent'), 24) : null, wacht.map((v) => Persoon(v.wie, tt('Moet nog aanvaarden', 'Waiting for a reply'), tt('Intrekken', 'Cancel'), () => samen.ontvriend(v))),
    samen.geblokkeerd.length ? kopje(tt('Geblokkeerd', 'Blocked'), 24) : null, samen.geblokkeerd.map((p) => Persoon(p, null, tt('Opheffen', 'Unblock'), () => samen.deblokkeer(p))), Ruimte(24)),
  s.daag ? h(Waarmee, { wie: s.daag, videos, sluit: () => { s.daag = null; samen.nieuweVriend = null; } }) : null);
}

/** Kies met welke oefening je iemand uitdaagt. Dat kan enkel met een video die al in Samen staat. */
function Waarmee({ wie, videos, sluit }) {
  const mij = samen.ik?.id, nu = Date.now(), alle = samen.standen.filter((p) => p.wie === mij).sort((a, b) => OEFENINGEN.indexOf(a.oefening) - OEFENINGEN.indexOf(b.oefening)), vrij = alle.filter((p) => !samen.duels.some((d) => d.bericht === p.bericht && d.aan.id === wie.id && duelstand(d, mij, nu) !== 'VERVALLEN')), n = wie.naam;
  return h(Blad, { titel: tt(`Waarmee daag je ${n} uit?`, `What will you challenge ${n} with?`), sluit, uitleg: vrij.length ? tt(`${n} krijgt drie dagen om jouw beste te kloppen.`, `${n} gets three days to beat your best.`) : !alle.length ? tt(`Plaats eerst een video in Samen. Daarmee kun je ${n} uitdagen.`, `Post a video to Feed first. Then you can challenge ${n} with it.`) : tt(`Je daagde ${n} al uit met al je beste video's. Zet een nieuw record en plaats het in Samen.`, `You've already challenged ${n} with all your best videos. Set a new PR and post it to Feed.`) },
    !vrij.length ? Bladregel(tt("Naar mijn video's", 'Go to my videos'), () => { sluit(); videos(); }) : null,
    vrij.map((p) => h('button', { onClick: () => { samen.daagUit(p.bericht, wie); sluit(); }, class: 'r', style: `width:100%;min-height:64px;border-radius:3px;background:${K.vlak};padding:6px 12px;gap:14px;display:flex;flex:none` }, Figuur(p.oefening, 48, '', K.krijt, K.vlak), T(p.oefening.naam, { d: 600 }, 'flex:1'), T(p.oefening.kort(p.score), { m: 24, d: 800, b: 70, vast: true }))));
}

/** Jij tegen een vriend. Van iemand die geen vriend is, zie je enkel de naam. */
export function Profielscherm({ p, videos, terug }) {
  const s = lokaal({ stap: null }), ik = samen.ik; effect(() => { samen.ververs(); }, [p.id]);
  if (!ik) return Scherm(Terugkop(p.naam, terug));
  const vriend = samen.vrienden.find((v) => v.wie.id === p.id && v.aanvaard), vraag = samen.vragen().find((v) => v.wie.id === p.id), sluit = () => { s.stap = null; }, n = p.naam;
  const venster = { daag: () => h(Waarmee, { wie: p, videos, sluit }),
    meer: () => Vensterlijst(n, null, sluit, [[tt('Profiel melden', 'Report profile'), () => { s.stap = 'meld'; }], ...(vriend ? [[tt('Verwijderen als vriend', 'Remove friend'), () => { s.stap = 'weg'; }, K.rood]] : []), [tt(`${n} blokkeren`, `Block ${n}`), () => { s.stap = 'blok'; }, K.rood]]),
    weg: () => Vensterlijst(tt(`${n} verwijderen als vriend?`, `Remove ${n} as a friend?`), tt("Jullie zien elkaars video's dan niet meer.", "You won't see each other's videos anymore."), sluit, [[tt('Verwijderen', 'Delete'), () => { sluit(); if (vriend) samen.ontvriend(vriend); terug(); }, K.rood]]),
    meld: () => Vensterlijst(tt('Waarom meld je dit?', 'Why are you reporting this?'), tt(`${n} krijgt niet te zien wie iets meldt.`, `${n} won't see who reported it.`), sluit, REDENEN.map(([r, en]) => [tt(r, en), () => { sluit(); samen.meldProfiel(p, r); }])),
    blok: () => Vensterlijst(tt(`${n} blokkeren?`, `Block ${n}?`), tt('Jullie zien niets meer van elkaar. Opheffen kan bij Vrienden.', "You won't see anything from each other. You can unblock under Friends."), sluit, [[tt('Blokkeren', 'Block'), () => { sluit(); samen.blokkeer(p); terug(); }, K.rood]]) }[s.stap];
  const kop = [Terugkop(n, terug, h('button', { onClick: () => { s.stap = 'meer'; }, 'aria-label': tt('Meer', 'More'), style: 'width:48px;height:48px;display:flex;align-items:center;justify-content:center;flex:none;margin-right:-12px' }, Icoon('meer'))), Melding(RAND)];
  if (vraag) return Scherm(kop, Rol(RAND, Ruimte(16), Gezicht(p, 96), Kop(tt(`${n} wil je vriend worden`, `${n} wants to be friends`), 'padding-top:14px'), T(tt("Aanvaard alleen wie je kent. Vrienden zien elkaars foto, records en de video's die jullie in Samen plaatsen.", "Only accept people you know. Friends see each other's photo, PRs and the videos you post to Feed."), { k: K.stof }, 'padding:6px 0 24px'),
    Knop(tt('Aanvaarden', 'Accept'), () => { samen.aanvaard(vraag); terug(); }, '', { aan: !samen.bezig }), Stil(tt('Weigeren', 'Decline'), () => { if (!samen.bezig) { samen.ontvriend(vraag); terug(); } }, 'margin-top:10px;width:100%'), T(tt(`Weiger je, dan krijgt ${n} daar geen bericht van.`, `If you decline, ${n} won't be told.`), { m: 15, k: K.stof }, 'padding-top:14px')), venster?.());
  if (!vriend) return Scherm(kop, Rol(RAND, Gezicht(p, 76), T(tt('Jullie zijn geen vrienden in CaliCam.', "You aren't friends on CaliCam."), { k: K.stof }, 'padding-top:14px')), venster?.());
  const e = samen.extra[p.id], [won, verloor] = gewonnen(samen.duels, ik.id, p.id, Date.now()), van = (id) => Object.fromEntries(samen.standen.filter((x) => x.wie === id).map((x) => [x.oefening.id, x.score])), mijn = van(ik.id), hun = van(p.id);
  const alle = OEFENINGEN.filter((o) => o.id in mijn || o.id in hun).sort((a, b) => (b.id in mijn && b.id in hun) - (a.id in mijn && a.id in hun)), leid = alle.filter((o) => (mijn[o.id] ?? 0) > (hun[o.id] ?? 0)).length;
  const kant = (w, naam) => h('div', { class: 'k', style: 'width:96px;align-items:center' }, Gezicht(w, 76), T(naam, { mid: true, een: true }, 'padding-top:6px;max-width:100%')), cel = (a, b, plek) => T(a === undefined ? '–' : a.t, { m: 30, k: (a?.s ?? 0) > (b?.s ?? 0) ? K.geel : K.krijt, d: 850, b: 65, r: 1, vast: true }, `width:92px;text-align:${plek}`), w = (m, o) => (o.id in m ? { t: o.cijfer(m[o.id]), s: m[o.id] } : undefined);
  return Scherm(kop, Rol(RAND, e ? [e.bio ? T(e.bio) : null, e.favoriet ? T(tt(`Favoriet: ${e.favoriet.klein}`, `Favourite: ${e.favoriet.klein}`), { m: 15, k: K.stof }, 'padding-top:2px') : null, e.bio || e.favoriet ? Ruimte(16) : null] : null,
    h('div', { class: 'r', style: 'justify-content:space-between;padding:4px 0 16px' }, kant(ik, tt('Jij', 'You')), h('div', {}, T(`${won} – ${verloor}`, { m: 62, d: 850, b: 64, r: 1, vast: true, mid: true }), T('duels', { m: 15, k: K.stof, mid: true })), kant(p, n)),
    alle.map((o) => [Lijn(), h('div', { class: 'r', style: 'min-height:56px' }, cel(w(mijn, o), w(hun, o), 'left'), T(o.naam, { mid: true }, 'flex:1'), cel(w(hun, o), w(mijn, o), 'right'))]),
    alle.length ? T(tt(`Jij leidt bij ${leid} van de ${alle.length} ${alle.length === 1 ? 'oefening' : 'oefeningen'}.`, `You lead in ${leid} of ${alle.length} ${alle.length === 1 ? 'exercise' : 'exercises'}.`), { d: 600 }, 'padding-top:14px') : T(tt('Jullie plaatsten allebei nog niets in Samen.', 'Neither of you has posted to Feed yet.'), { k: K.stof }, 'padding:10px 0'),
    Knop(tt(`Daag ${n} uit`, `Challenge ${n}`), () => { s.stap = 'daag'; }, 'margin:18px 0 14px')), venster?.());
}

export const Code = (tekst, maat) => { const m = qr(tekst), n = m.length; return h('div', { role: 'img', 'aria-label': tt('Je code om te scannen', 'Your code to scan'), style: `width:${maat}px;height:${maat}px;border-radius:6px;background:#fff;padding:16px;flex:none` }, h('svg', { viewBox: `0 0 ${n} ${n}`, 'shape-rendering': 'crispEdges', style: 'width:100%;height:100%' }, h('path', { fill: '#000', d: m.flatMap((r, y) => r.map((z, x) => (z ? `M${x} ${y}h1v1h-1z` : ''))).join('') }))); };

/** Iemand zoeken op naam. Zolang je niets typt, staat hier je code. */
export function VoegToe({ terug, scan, nodigUit, videos }) {
  const s = lokaal({ zoek: '', uitslag: null, daag: null, keer: 0 }), ik = samen.ik, titel = tt('Voeg een vriend toe', 'Add a friend');
  effect(() => { if (s.zoek.length < 3) return undefined; let leeft = true; const z = s.zoek, t = setTimeout(async () => { const l = await samen.zoekVrienden(z); if (leeft) s.uitslag = { z, l }; }, 350); return () => { leeft = false; clearTimeout(t); }; }, [s.zoek, s.keer]);
  if (!ik) return Scherm(Terugkop(titel, terug)); const klaar = s.uitslag?.z === s.zoek ? s.uitslag : null, l = klaar?.l;
  return Scherm(Terugkop(titel, terug), Melding(RAND), Rol(RAND, Veld(s.zoek, tt('Zoek op naam', 'Search by name'), (t) => { s.zoek = nettenaam(t); samen.zegt(null); }, { wis: () => { s.zoek = ''; samen.zegt(null); }, enterkeyhint: 'search' }),
    !s.zoek ? h('div', { class: 'k', style: 'align-items:center;padding-top:20px' }, Code(vriendcode(ik.naam), 210), T(tt('Jouw naam', 'Your name'), { m: 15, k: K.stof }, 'padding-top:14px'), Kop(ik.naam), T(tt('Laat je code scannen door wie naast je staat, of stuur een uitnodiging.', 'Let someone next to you scan your code, or send an invite.'), { k: K.stof, mid: true }, 'padding:6px 0 16px'),
      h('div', { style: 'display:flex;gap:10px;width:100%' }, Knop(tt('Scan een code', 'Scan a code'), scan, 'flex:1 1 0;width:auto'), Stil(tt('Uitnodigen', 'Invite'), () => nodigUit(ik.naam), 'flex:1 1 0')))
    : s.zoek.length < 3 ? T(tt('Typ minstens 3 letters.', 'Type at least 3 letters.'), { m: 15, k: K.stof }, 'padding-top:16px') : !klaar ? null
    : !l ? [T(tt('Zoeken lukt nu niet. Kijk je internet na en probeer opnieuw.', "Search isn't working right now. Check your internet and try again."), { k: K.rood }, 'padding:16px 0 12px'), Kortknop(tt('Opnieuw zoeken', 'Search again'), () => { s.uitslag = null; s.keer++; })]
    : !l.length ? [Kop(tt(`Geen ${s.zoek} gevonden`, `No ${s.zoek} found`), 'padding-top:26px', { m: 30 }), T(tt('Kijk of de naam juist is. Heeft je vriend nog geen CaliCam, stuur dan een uitnodiging.', "Check the spelling. If your friend isn't on CaliCam yet, send an invite."), { k: K.stof }, 'padding:8px 0 20px'), Knop(tt('Uitnodiging sturen', 'Send invite'), () => nodigUit(ik.naam)), Stil(tt('Scan een code', 'Scan a code'), scan, 'margin-top:10px;width:100%')]
    : [Ruimte(8), l.map((p) => { const al = samen.vrienden.find((v) => v.wie.id === p.id), aan = !samen.bezig; return h('div', { key: p.id }, h('div', { class: 'r', style: 'min-height:68px;padding:8px 0;gap:12px' }, Gezicht(p), h('div', { class: 'g' }, T(p.naam, { d: 600, r: 1.2, een: true }), al ? T(al.aanvaard ? tt('Jullie zijn vrienden', "You're friends") : al.vraagVanMij ? tt('Verzoek gestuurd', 'Request sent') : tt('Wil je vriend worden', 'Wants to be friends'), { m: 15, k: K.stof }) : null),
      !al ? Kortknop(tt('Voeg toe', 'Add'), () => samen.voegToe(p), '', { licht: true, aan }) : al.aanvaard ? Kortknop(tt('Daag uit', 'Challenge'), () => { s.daag = p; }) : al.vraagVanMij ? Kortknop(tt('Intrekken', 'Cancel'), () => samen.ontvriend(al), '', { aan }) : Kortknop(tt('Aanvaarden', 'Accept'), () => samen.aanvaard(al), '', { licht: true, aan })), Lijn()); }),
      T(tt("Je ziet hoogstens 5 namen. Foto's en video's zie je pas als jullie vrienden zijn.", "You'll see up to 5 names. Photos and videos only show once you're friends."), { m: 15, k: K.stof }, 'padding:16px 0 20px')]),
  !s.zoek ? T(tt('Vrienden zien enkel wat je in Samen plaatst. Je trainingen zelf blijven op je telefoon.', 'Friends only see what you post to Feed. Your workouts stay on your phone.'), { m: 15, k: K.stof }, 'padding:10px 20px 20px') : null, s.daag ? h(Waarmee, { wie: s.daag, videos, sluit: () => { s.daag = null; } }) : null);
}
