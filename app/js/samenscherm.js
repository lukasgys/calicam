// De feed, reacties, het klassement en een video plaatsen.
import { h, K, T, Kop, Knop, Stil, Kortknop, Kopknop, Icoon, Schuif, Wissel, Terugkop, Scherm, Rol, Blad, Bladregel, Veld, Beeld, effect, lokaal, onthoud } from './stijl.js';
import { tt, midden, mededeling } from './taal.js';
import { NA } from './regels.js';
import { samen } from './samen.js';
import { server } from './server.js';
import { archief } from './archief.js';
import { logboek } from './kluis.js';
import { nav, vangTerug } from './nav.js';
import { verklein, stopDeel, LANGST } from './deelvideo.js';
import { duelstand, geleden, onderElkaar } from './stand.js';
import { Gezicht, Melding, Naam, Poort, Klop, REDENEN, RAND, balk, profiel } from './samenstuk.js';
import { Uitdagen, Uitslag } from './duels.js';
import { Oefeningkeuze, Oefeningen } from './lijstscherm.js';


export function Samenscherm({ reacties, klassement, vrienden, voegToe, duels, train, naar, nodigUit, beste }) {
  effect(() => { samen.ververs(); });
  const l = samen.berichten, ik = samen.ik?.id, m = samen.mededelingen[0]; let deel;
  if (samen.stand !== 'IN') deel = Poort(); else {
    const nieuw = samen.duels.filter((d) => duelstand(d, ik, Date.now()) === 'VRAAG').length, iets = samen.ietsNieuws();
    deel = [h('div', { class: 'r', style: 'min-height:68px;padding:0 12px 0 20px;gap:6px;flex:none' }, Kop(tt('Samen', 'Feed'), 'flex:1;min-width:0;white-space:nowrap;font-size:min(36px, 9.2vw)'), Kopknop(tt('Klassement', 'Leaderboard'), null, null, klassement, Icoon('beker', 28)),
      Kopknop('Duels', nieuw ? tt(`Duels, ${nieuw} nieuw`, `Duels, ${nieuw} new`) : null, nieuw ? String(nieuw) : null, duels, T('VS', { m: 24, d: 850, b: 68, r: 1, vast: true })), Kopknop(tt('Vrienden', 'Friends'), iets ? tt('Vrienden, nieuws', 'Friends, news') : null, iets ? '' : null, vrienden, Icoon('vrienden', 28))),
    Melding(RAND),
    !l ? h('div', { class: 'g k', style: 'padding:20px;justify-content:center' }, samen.bezig || samen.kijkt ? T(tt('Even laden', 'Loading'), { k: K.stof }) : Knop(tt('Opnieuw proberen', 'Try again'), () => samen.ververs()))
      : !l.length && !samen.vriendjes().length ? Alleen(beste, () => samen.ik && nodigUit(samen.ik.naam), vrienden)
      : !l.length ? h('div', { class: 'g k', style: 'padding:20px;justify-content:center' }, Kop(tt("Nog geen video's", 'No videos yet')), T(tt("Open een van je video's, kies Delen en plaats hem in Samen.", 'Open one of your videos, tap Share and post it to Feed.'), { k: K.stof }, 'padding:8px 0 18px'), Knop(tt("Naar mijn video's", 'Go to my videos'), () => naar('IK')))
      : h(Feed, { l, reacties, voegToe, train, film: () => naar('TRAINEN') })];
  }
  return Scherm(deel, balk('SAMEN', naar), samen.uitslag ? h(Uitslag, { d: samen.uitslag, sluit: () => { samen.uitslag = null; samen.zegt(samen.melding); } }) : m ? h(Blad, { titel: tt('Bericht van CaliCam', 'Message from CaliCam'), uitleg: mededeling(m.tekst), sluit: () => samen.gelezen(m), enkel: true }) : null);
}
/** Zonder vrienden is Samen leeg. Dan nodigen we je uit om er een te halen. */
function Alleen(beste, nodigUit, vrienden) {
  const kant = (c, wie, k) => h('div', {}, T(c, { m: 62, k, d: 850, b: 62, r: 1, vast: true }), T(wie, { m: 15, k: K.stof }));
  return Rol('padding:20px;display:flex;flex-direction:column', h('div', { style: 'margin:auto 0;width:100%' }, h('div', { class: 'r', style: `border-radius:4px;background:${K.vlak};padding:20px;justify-content:space-between` }, kant(beste ?? '?', tt('jij', 'you'), K.geel), T('VS', { m: 30, k: K.stof, d: 850, b: 68, r: 1, vast: true }), kant('?', tt('je vriend', 'your friend'), K.krijt)),
    Kop(tt('Wie klopt jouw tijd?', 'Who can beat your time?'), 'padding-top:22px'), T(tt("Nodig een vriend uit. Jullie zien elkaars video's en kunnen elkaar uitdagen, ook als je elk ergens anders traint.", "Invite a friend. You'll see each other's videos and can challenge each other, even when you train in different places."), { k: K.stof }, 'padding:8px 0 18px'),
    Knop(tt('Nodig een vriend uit', 'Invite a friend'), nodigUit), Stil(tt('Naar Vrienden', 'Go to Friends'), vrienden, 'margin-top:10px;width:100%')));
}

const Teller = (icoon, naam, aantal, k, doe) => h('button', { onClick: doe, 'aria-label': `${naam}, ${aantal}`, class: 'r', style: 'min-height:48px;padding:0 10px;gap:6px;display:flex;flex:none' }, Icoon(icoon, 28, k), T(String(aantal), { k, d: 600 }));
/** Een video per scherm. Je veegt van de ene naar de andere. */
function Feed({ l, reacties, voegToe, train, film }) {
  const s = lokaal({ i: Math.max(0, l.findIndex((b) => b.id === samen.gezien)), meer: null, daag: null }), r = onthoud(() => ({ n: null, t: 0, top: l[0].id })), ik = samen.ik?.id;
  const spring = (i) => { if (r.n) r.n.scrollTop = i * r.n.clientHeight; s.i = i; };
  // stond je bovenaan, dan zie je een nieuwe video meteen. Was je verder aan het kijken, dan blijf je daar.
  effect(() => { if (l[0].id === r.top) return; const boven = !samen.gezien || samen.gezien === r.top; r.top = l[0].id; if (boven) { samen.gezien = r.top; spring(0); } else { const i = l.findIndex((b) => b.id === samen.gezien); if (i >= 0) spring(i); } }, [l[0].id]);
  effect(() => { const b = l[s.i]; if (b) samen.gezien = b.id; }, [s.i, l.length]);
  // kijk je even, dan staat de volgende video al klaar. Veeg je snel door, dan laden we niets voor niets.
  effect(() => { const v = l[s.i + 1]; if (!v) return undefined; const t = setTimeout(() => server.video(v).catch(() => {}), 3000); return () => clearTimeout(t); }, [s.i, l.length]);
  effect(() => { const n = r.n, f = () => { n.scrollTop = s.i * n.clientHeight; }; const o = new ResizeObserver(f); o.observe(n); return () => o.disconnect(); });
  const rol = () => { clearTimeout(r.t); r.t = setTimeout(() => { if (r.n?.clientHeight) { const i = Math.round(r.n.scrollTop / r.n.clientHeight); if (i !== s.i) s.i = i; } }, 90); };
  return h('div', { class: 'g', style: 'min-height:0;position:relative' }, h('div', { ref: (n) => { r.n = n; n.scrollTop = s.i * n.clientHeight; }, class: 'rol', onScroll: rol, style: 'position:absolute;inset:0;scroll-snap-type:y mandatory' },
    l.map((b, i) => h('div', { key: b.id, class: 'k', style: 'height:100%;scroll-snap-align:start;scroll-snap-stop:always' }, h('div', { style: 'flex:1;min-height:0;position:relative;overflow:hidden;background:#000' }, Math.abs(i - s.i) < 2 ? h(Clip, { b, actief: i === s.i, key: b.id }) : null,
      h('div', { style: 'position:absolute;top:0;left:0;right:0;pointer-events:none;background:linear-gradient(rgba(0,0,0,.65),rgba(0,0,0,.45) 65%,transparent);padding:12px 16px 44px' }, h('button', { onClick: () => profiel(b.van), class: 'r', style: 'pointer-events:auto;gap:10px;display:flex;max-width:100%' }, Gezicht(b.van), h('div', { style: 'min-width:0' }, Naam(b.van.id === ik ? tt('Jij', 'You') : b.van.naam, 700, K.krijt), T(`${b.oefening.naam}, ${midden(geleden(b.gemaakt))}`, { m: 15, r: 1.2 }))),
        T(b.oefening.cijfer(b.duur), { m: 92, d: 850, b: 62, r: 1, vast: true })), b.tekst ? h('div', { style: 'position:absolute;left:0;right:0;bottom:0;pointer-events:none;background:linear-gradient(transparent,rgba(0,0,0,.7));padding:26px 16px 12px' }, T(b.tekst, {}, 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden')) : null),
    h('div', { class: 'r', style: 'min-height:64px;padding:0 8px;gap:2px;flex:none' }, Teller('vijf', 'High five', b.fives, b.gegeven ? K.geel : K.krijt, () => samen.highFive(b)), Teller('ballon', tt('Reacties', 'Comments'), b.reacties, K.krijt, () => reacties(b)),
      h('div', { class: 'g' }, b.van.id !== ik ? Klop(tt(`Klop ${b.oefening.cijfer(b.duur)}`, `Beat ${b.oefening.cijfer(b.duur)}`), () => { samen.neemOp(b.id); train(b.oefening); }) : Klop(tt('Daag uit', 'Challenge'), () => { s.daag = b; })), h('button', { onClick: () => { s.meer = b; }, 'aria-label': tt('Meer', 'More'), style: 'width:48px;height:48px;display:flex;align-items:center;justify-content:center;flex:none' }, Icoon('meer'))))),
    // na de laatste video eindigt het bewust, zodat je weer gaat trainen
    h('div', { key: 'einde', class: 'k', style: 'height:100%;scroll-snap-align:start;scroll-snap-stop:always;padding:20px;justify-content:center' }, h('div', { style: `width:76px;height:76px;border-radius:50%;background:${K.vlak};display:flex;align-items:center;justify-content:center;margin-bottom:18px;flex:none` }, Icoon('klaar', 40, K.geel)), Kop(tt('Je hebt alles gezien', "You're all caught up")),
      T(tt("Dit waren de video's van je vrienden van de laatste 14 dagen.", "Those were your friends' videos from the last 14 days."), { k: K.stof }, 'padding:8px 0 18px'), Knop(tt('Film je training', 'Film your workout'), film), Stil(tt('Bekijk opnieuw', 'Watch again'), () => spring(0), 'margin-top:10px'))),
  s.meer ? h(Meer, { b: s.meer, sluit: () => { s.meer = null; } }) : null, s.daag ? h(Uitdagen, { b: s.daag, vrienden: voegToe, sluit: () => { s.daag = null; } }) : null);
}

/** Melden, blokkeren of wissen. Eerst nog een keer vragen als het niet terug te draaien is. */
function Meer({ b, r, sluit }) {
  const s = lokaal({ stap: null }), van = r?.van ?? b.van, n = van.naam, vanMij = van.id === samen.ik?.id, wat = r ? tt('reactie', 'comment') : 'video', Wat = wat[0].toUpperCase() + wat.slice(1), wis = () => { if (r) samen.wisReactie(b, r); else samen.wis(b); sluit(); }, stil = tt(`${n} krijgt niet te zien wie iets meldt.`, `${n} won't see who reported it.`);
  if (s.stap === 'meld') return h(Blad, { key: 'm', titel: tt('Waarom meld je dit?', 'Why are you reporting this?'), uitleg: stil, sluit }, REDENEN.map(([d, en]) => Bladregel(tt(d, en), () => { samen.meld(b, r, d); sluit(); })));
  if (s.stap === 'zeker') return h(Blad, { key: 'z', titel: vanMij ? tt(`Deze ${wat} verwijderen?`, `Delete this ${wat}?`) : tt(`${n} blokkeren?`, `Block ${n}?`), sluit, uitleg: !vanMij ? tt('Jullie zien niets meer van elkaar. Opheffen kan bij Vrienden.', "You won't see anything from each other. You can unblock under Friends.") : !r ? tt('Je vrienden zien ze dan niet meer. De video op je telefoon blijft staan.', "Your friends won't see it anymore. The video on your phone stays.") : !r.op ? tt('Antwoorden eronder verdwijnen ook.', 'Replies to it are deleted too.') : tt('Je kunt dit niet terugdraaien.', "You can't undo this.") },
    Bladregel(vanMij ? tt('Verwijderen', 'Delete') : tt('Blokkeren', 'Block'), () => { if (vanMij) wis(); else { samen.blokkeer(van); sluit(); } }, K.rood));
  return h(Blad, { key: 'a', titel: vanMij ? tt(`Jouw ${wat}`, `Your ${wat}`) : tt(`${Wat} van ${n}`, `${Wat} by ${n}`), uitleg: vanMij ? null : stil, sluit }, vanMij ? Bladregel(r ? tt('Reactie verwijderen', 'Delete comment') : tt('Video verwijderen', 'Delete video'), () => { s.stap = 'zeker'; }, K.rood)
    : [Bladregel(r ? tt('Reactie melden', 'Report comment') : tt('Video melden', 'Report video'), () => { s.stap = 'meld'; }), r && b.van.id === samen.ik?.id ? Bladregel(tt('Reactie verwijderen', 'Delete comment'), wis, K.rood) : null, Bladregel(tt(`${n} blokkeren`, `Block ${n}`), () => { s.stap = 'zeker'; }, K.rood)]);
}

/** Een video van de server. Ze speelt als ze in beeld is, telkens opnieuw. Je staat er altijd volledig op. */
export function Clip({ b, actief }) {
  const s = lokaal({ url: null, keer: 0, mis: false, pauze: false }), r = onthoud(() => ({ n: null })), speel = () => { const v = r.n; if (v) v.play().then(() => { s.pauze = false; }, (e) => { if (e?.name === 'NotAllowedError') s.pauze = true; }); };
  effect(() => { let url = null, leeft = true; s.mis = false; server.video(b).then((f) => { if (leeft) { url = URL.createObjectURL(f); s.url = url; } }, () => { if (leeft) s.mis = true; }); return () => { leeft = false; if (url) URL.revokeObjectURL(url); }; }, [b.id, s.keer]);
  effect(() => { const v = r.n; if (!v || !s.url) return undefined; if (actief) speel(); else { v.pause(); v.currentTime = 0; s.pauze = false; } return undefined; }, [actief, s.url]);
  const tik = () => { if (s.mis) { s.url = null; s.keer++; } else if (r.n && s.url) { if (r.n.paused) speel(); else { r.n.pause(); s.pauze = true; } } };
  return h('div', { onClick: tik, role: 'button', 'aria-label': tt(`Video van ${b.van.naam}`, `Video by ${b.van.naam}`), style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center' },
    s.url && !s.mis ? h('video', { ref: (n) => { r.n = n; }, src: s.url, muted: true, playsinline: true, loop: true, preload: 'auto', onError: () => { s.mis = true; }, style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain' }) : null,
    s.mis ? T(tt('Deze video laden lukte niet. Tik om opnieuw te proberen.', "This video didn't load. Tap to try again."), { mid: true }, 'padding:40px;position:relative') : !s.url ? T(tt('Video laden', 'Loading video'), { k: K.stof }, 'position:relative') : s.pauze && actief ? h('div', { style: 'position:relative' }, Icoon('speel', 64)) : null);
}

export function Reacties({ b, terug }) {
  const s = lokaal({ tekst: '', meer: null, op: null }), r = onthoud(() => ({ rol: null, vorig: null })), ik = samen.ik?.id, lijst = samen.reacties && onderElkaar(samen.reacties), boven = new Set((lijst ?? []).map((x) => x.id)), wie = (p, ikzelf) => (p.id === ik ? ikzelf : p.naam);
  effect(() => { samen.openReacties(b); }, [b.id]); vangTerug(s.op, () => { s.op = null; });
  const zie = (id) => r.rol?.querySelector(`[data-r="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  // je eigen nieuwe reactie, of die waarop je antwoordt, komt in beeld
  effect(() => { if (!lijst) return; const was = r.vorig; r.vorig = lijst.length; const n = lijst.reduce((a, x) => (!a || x.gemaakt > a.gemaakt ? x : a), null); if (was !== null && lijst.length > was && n?.van.id === ik) zie(n.id); }, [samen.reacties]);
  effect(() => { if (!s.op) return undefined; const t = setTimeout(() => zie(s.op?.id), 350); return () => clearTimeout(t); }, [s.op?.id]);
  const plaats = (t) => { const aan = s.op; if (t.trim() && !samen.bezig) samen.reageer(b, t, aan, () => { if (t === s.tekst) s.tekst = ''; if (s.op === aan) s.op = null; }); };
  return Scherm(Terugkop(`${wie(b.van, tt('Jij', 'You'))}, ${b.oefening.cijfer(b.duur)}`, terug),
    h('div', { class: 'rol', style: RAND, ref: (n) => { r.rol = n; } }, lijst && !lijst.length ? T(tt('Nog geen reacties. Schrijf de eerste.', 'No comments yet. Write the first one.'), { k: K.stof }, 'padding-top:12px') : null, (lijst ?? []).map((x) => { const onder = boven.has(x.op); return h('div', { key: x.id, 'data-r': x.id, style: `display:flex;gap:12px;padding:10px 0 0 ${onder ? 52 : 0}px` }, Gezicht(x.van, onder ? 32 : 40),
      h('div', { class: 'g' }, h('div', { style: 'display:flex;gap:8px' }, T(wie(x.van, tt('Jij', 'You')), { d: 700 }), T(geleden(x.gemaakt), { k: K.stof })), T(x.tekst, { voor: x.aan?.naam }), h('button', { onClick: () => { s.op = x; document.getElementById('reactie')?.focus(); }, style: 'min-height:44px' }, T(tt('Beantwoord', 'Reply'), { m: 15, d: 700 }))),
      h('button', { onClick: () => { s.meer = x; }, 'aria-label': tt('Meer', 'More'), style: 'width:44px;height:44px;display:flex;align-items:flex-start;justify-content:flex-end;flex:none' }, Icoon('meer', 24, K.stof))); })),
    Melding(RAND),
    b.van.id !== ik && !s.op ? h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;padding:6px 20px;flex:none' }, [tt('Sterk!', 'Strong!'), tt('Mooie lijn', 'Clean line'), b.oefening.telt ? tt('Nog 1 keer', 'One more rep') : tt('Nog 1 seconde', 'One more second')].map((t) => h('button', { onClick: () => plaats(t), style: `min-height:48px;border-radius:24px;border:1.5px solid ${K.rand};padding:0 14px` }, T(t, { m: 15, d: 600 })))) : null,
    s.op ? h('div', { class: 'r', style: `background:${K.staal};padding:6px 20px;flex:none` }, T(tt(`Antwoord aan ${wie(s.op.van, 'jezelf')}`, `Replying to ${wie(s.op.van, 'yourself')}`), { d: 600 }, 'flex:1'), Kortknop('Stop', () => { s.op = null; })) : null,
    h('div', { class: 'r', style: 'padding:6px 20px 14px;gap:14px;flex:none' }, Veld(s.tekst, tt('Schrijf een reactie', 'Write a comment'), (t) => { s.tekst = t.slice(0, 300); }, { regels: Math.min(3, 1 + Math.floor(s.tekst.length / 26)) > 1 ? 3 : 1, css: 'flex:1;min-width:0', id: 'reactie', maxlength: '300', klaar: () => plaats(s.tekst) }), Kortknop(tt('Plaats', 'Post'), () => plaats(s.tekst), 'min-height:56px', { licht: true, aan: !!s.tekst.trim() })),
    s.meer ? h(Meer, { b, r: s.meer, sluit: () => { s.meer = null; } }) : null);
}

export function Klassement({ begin, terug }) {
  const s = lokaal({ o: begin, kiest: false, groei: false }), o = s.o; vangTerug(s.kiest, () => { s.kiest = false; }); effect(() => { samen.haalKlassement(o, s.groei); }, [o.id, s.groei]);
  if (s.kiest) return Oefeningen({ titel: tt('Kies een oefening', 'Pick an exercise'), terug: () => { s.kiest = false; }, kies: (n) => { s.o = n; s.kiest = false; } });
  const lijst = samen.klassement, ik = samen.ik?.id, w = samen.standen.filter((p) => p.oefening === o && p.vorigeWeek !== null && p.vorigeWeek !== undefined).reduce((a, p) => (!a || p.vorigeWeek > a.vorigeWeek ? p : a), null), won = w && (w.wie === ik ? tt('jij', 'you') : samen.vriendjes().find((v) => v.id === w.wie)?.naam);
  return Scherm(Terugkop(tt('Klassement', 'Leaderboard'), terug), h(Oefeningkeuze, { key: o.id, gekozen: o, meer: () => { s.kiest = true; }, kies: (n) => { s.o = n; } }), Wissel([[false, o.telt ? tt('Meeste keren', 'Most reps') : tt('Langste tijd', 'Longest hold')], [true, tt('Vooruitgang', 'Progress')]], s.groei, (g) => { s.groei = g; }, 'margin:8px 20px 0;flex:none'),
    Rol('padding-top:14px', Melding(RAND), lijst && !lijst.length ? h('div', { style: 'padding:20px' }, Kop(tt('Nog niemand deze week', 'Nobody yet this week'), '', { m: 24 }), T(s.groei ? tt(`Hier kom je als je ${o.telt ? 'meer keren haalt' : 'langer volhoudt'} dan in de vier weken ervoor.`, `You show up here when you ${o.telt ? 'do more reps' : 'hold longer'} than in the four weeks before.`) : tt(`Plaats een video van je ${o.klein} en je staat meteen op plaats 1.`, `Post a video of your ${o.klein} and you're in 1st place right away.`), { k: K.stof }, 'padding-top:6px')) : null,
      (lijst ?? []).map((p, i) => { const ikke = p.wie.id === ik, tekort = lijst[0].score - p.score; return h('button', { key: p.wie.id, onClick: () => profiel(p.wie), class: 'r', style: `width:100%;display:flex;gap:12px;padding:10px 20px;background:${ikke ? K.vlak : 'transparent'}` }, T(String(i + 1), { m: 30, k: i ? K.stof : K.geel, d: 850, b: 65, r: 1, vast: true }, 'width:26px;flex:none'), Gezicht(p.wie),
        h('div', { class: 'g' }, Naam(ikke ? tt('Jij', 'You') : p.wie.naam), T(ikke && i && !s.groei ? (tekort < .05 ? tt('Gelijk met plaats 1', 'Tied for 1st place') : tt(`Nog ${o.kort(tekort)} tot plaats 1`, `${o.kort(tekort)} to 1st place`)) : geleden(p.dag), { m: 15, k: K.stof })), T((s.groei ? '+' : '') + o.cijfer(p.score), { m: i ? 36 : 46, k: i ? K.krijt : K.geel, d: 800, b: 66, r: 1, vast: true })); })),
    won ? h('div', { class: 'r', style: `margin:0 20px;border-radius:4px;background:${K.vlak};padding:14px 16px;gap:14px;flex:none` }, Icoon('beker'), T(tt(`Vorige week won ${won} met ${o.kort(w.vorigeWeek)}`, `Last week ${won} won with ${o.kort(w.vorigeWeek)}`), { d: 600, r: 1.2 }, 'flex:1')) : null,
    T(tt("Elke maandag begint het klassement opnieuw. Alleen video's in Samen tellen mee.", 'The leaderboard resets every Monday. Only videos in Feed count.'), { m: 15, k: K.stof }, 'padding:12px 20px 22px;flex:none'));
}

/** Zet een eigen video in Samen. Eerst wordt een kleine kopie gemaakt, de video op je telefoon verandert niet. */
export function Plaatsen({ p, terug, gelukt }) {
  const s = lokaal({ tekst: '', een: false, voor: null, telt: true, stap: null }), o = p.oefening, score = archief.score(p), verstuurt = s.stap === 'v', titel = tt('Plaats in Samen', 'Post to Feed'), weg = () => { if (!verstuurt) terug(); };
  effect(() => { samen.ververs(); return stopDeel; }); vangTerug(verstuurt, () => {}); // even wachten, anders weet je niet of het gelukt is
  if (samen.stand !== 'IN') return Scherm(Terugkop(titel, weg), Poort());
  const vrienden = samen.vriendjes(), teLang = p.voor + p.duur + NA > LANGST;
  const doe = async () => {
    s.stap = 0; samen.zegt(null); let f;
    try { const v = await archief.video(p); if (!v) throw new Error('video is weg'); f = await verklein(v, p, (n) => { s.stap = n; }); } catch (e) { s.stap = null; if (nav.hier.s !== 'Plaatsen') return; logboek.schrijf(`FOUT klein: ${e?.name} ${e?.message}`); return samen.fout(tt('De video klaarmaken lukte niet op deze telefoon.', "This phone couldn't prepare the video.")); }
    if (nav.hier.s !== 'Plaatsen') return; s.stap = 'v'; await samen.plaats(f, p, s.tekst, s.voor?.id, s.telt && !s.een, gelukt); s.stap = null;
  };
  return Scherm(Terugkop(titel, weg), Rol(`${RAND};display:flex;flex-direction:column;gap:14px`,
    h('div', { style: 'display:flex;gap:14px;flex:none' }, h('div', { style: 'width:132px;aspect-ratio:9/16;border-radius:6px;overflow:hidden;position:relative;flex:none' }, h(Beeld, { poging: p, heel: true, css: 'width:100%;height:100%' }), h('div', { style: 'position:absolute;top:0;left:0;right:0;padding:10px 12px 26px;background:linear-gradient(rgba(0,0,0,.7),rgba(0,0,0,.5) 60%,transparent)' }, T(o.cijfer(score), { m: 46, d: 850, b: 62, r: 1, vast: true }), T(o.naam, { m: 14, d: 600, vast: true }))),
      Veld(s.tekst, tt('Schrijf er iets bij', 'Write a caption'), (t) => { s.tekst = t.slice(0, 200); }, { regels: 7, css: 'flex:1;min-width:0', maxlength: '200' })),
    samen.lopend(o, s.voor?.id).map((d) => T(tt(`Telt voor je duel: klop de ${d.oefening.cijfer(d.doel)} van ${d.van.naam}.`, `Counts for your duel: beat ${d.van.naam}'s ${d.oefening.cijfer(d.doel)}.`), { k: K.geel, d: 600 })),
    T(tt('Wie ziet dit?', 'Who can see this?'), { d: 600 }), Wissel([[false, tt('Mijn vrienden', 'My friends')], [true, tt('Een vriend', 'One friend')]], s.een, (e) => { s.een = e; if (!e) s.voor = null; }, 'flex:none'),
    !s.een ? Schuif(tt('Telt mee in het klassement', 'Counts on the leaderboard'), s.telt, (t) => { s.telt = t; }, 'flex:none') : !vrienden.length ? T(tt('Je hebt nog geen vrienden toegevoegd.', "You haven't added any friends yet."), { k: K.stof })
      : vrienden.map((v) => { const aan = s.voor?.id === v.id; return h('button', { role: 'radio', 'aria-checked': String(aan), onClick: () => { s.voor = v; }, class: 'r', style: `width:100%;border-radius:3px;background:${aan ? K.krijt : K.vlak};padding:10px;gap:12px;display:flex;flex:none` }, Gezicht(v), T(v.naam, { d: 600, k: aan ? K.inkt : K.krijt })); }),
    T(tt("Je video blijft 14 dagen in Samen, je score blijft staan. Je kunt 4 video's per dag delen.", 'Your video stays in Feed for 14 days, your score stays for good. You can share 4 videos a day.'), { m: 15, k: K.stof })),
  h('div', { class: 'k', style: 'padding:10px 20px 20px;gap:6px;flex:none' }, teLang ? T(tt('Deze video duurt te lang voor Samen. Delen via een andere app kan wel.', 'This video is too long for Feed. You can still share it through another app.'), { k: K.rood }) : null, Melding(),
    Knop(s.stap === null ? tt('Plaatsen', 'Post') : verstuurt ? tt('Video versturen', 'Uploading video') : s.stap ? tt(`Video klaarmaken, ${s.stap} %`, `Preparing video, ${s.stap}%`) : tt('Video klaarmaken', 'Preparing video'), doe, '', { aan: s.stap === null && !teLang && (!s.een || !!s.voor) })));
}
