// Alles van Samen: wie je bent, je vrienden, de video's, duels en de kopie van je tijden.
import { ververs } from './beeld.js';
import { tt } from './taal.js';
import { server, ServerFout, GeenNet, UIT, uuid, som } from './server.js';
import { Kopie, dag } from './vooruitgang.js';
import { archief } from './archief.js';
import { logboek } from './kluis.js';
import { nieuwtjes, duelstand } from './stand.js';

/** Kleine letters, cijfers en een streepje onderaan: zo kun je een naam foutloos doorzeggen. */
export const nettenaam = (s) => s.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
/** Een grove controle, de server kijkt het echt na. */
export const mailKlopt = (s) => /^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(s.trim());
/** Wat er in de QR-code staat. */
export const vriendcode = (naam) => `calicam:${naam}`;
export const uitCode = (s) => { const n = s?.startsWith('calicam:') ? s.slice(8) : null; return n && n.length >= 3 && n.length <= 20 && n === nettenaam(n) ? n : null; };

const LEEG = () => ({ stand: 'UIT', ik: null, berichten: null, vrienden: [], reacties: null, klassement: null, geblokkeerd: [], gemeld: null, gemeldProfiel: [], mededelingen: [], extra: {}, compleet: false, standen: [], fotoKeuze: null, duels: [], uitslag: null, codeVoor: null, nieuweVriend: null, vindbaar: null, kopieAan: null, kopieToen: null, terug: null, nieuwsTot: 0 });
const mislukt = () => tt('Dat lukte niet door een fout in de app. Blijft het misgaan, meld het dan bij Hulp in Instellingen.', "That didn't work because of a bug in the app. If it keeps happening, report it under Help in Settings.");
const genoeg = () => tt("Je hebt vandaag al 4 video's gedeeld. Morgen kun je er weer delen.", "You've shared 4 videos today. You can share more tomorrow.");
const tekstfout = () => ({ 23514: tt('Deze tekst kan niet. Haal scheldwoorden en beledigingen weg.', "This text isn't allowed. Remove any swearing or insults."), 42501: tt('Je kunt voorlopig niets plaatsen.', "You can't post for now."), CC008: genoeg() });
const algemeld = () => ({ 23505: tt('Je hebt dit al gemeld.', "You've already reported this.") });

let laatst = 0, laatste = null, wachtrij = Promise.resolve(); const vijven = new Set();
/** Een ding tegelijk met de kopie van je tijden. */
const beurt = (f) => { const p = wachtrij.then(f); wachtrij = p.catch(() => {}); return p; };
const zet = (d) => { Object.assign(samen, d); ververs(); };
const leeg = () => { laatst = 0; laatste = null; zet(LEEG()); };

/** Voert iets uit op de server. fouten geeft voor bekende foutcodes een eigen uitleg. */
async function doe(werk, fouten = {}) {
  zet({ bezig: true, melding: null, mis: false });
  try { await werk(); return true; } catch (e) {
    if (e instanceof ServerFout) {
      if (e.soort === UIT) { leeg(); samen.fout(tt('Je bent uitgelogd. Log opnieuw in.', "You've been logged out. Log in again.")); }
      else samen.fout(fouten[e.soort] ?? (e.code === 429 ? tt('Dat ging te vaak na elkaar. Wacht even en probeer opnieuw.', 'Too many tries in a row. Wait a moment and try again.') : e.code >= 500 ? tt('De server van CaliCam antwoordt niet. Dat ligt niet aan jou. Probeer het over een paar minuten opnieuw.', "The CaliCam server isn't responding. It's not you. Try again in a few minutes.") : mislukt()));
    } else if (e instanceof GeenNet) samen.fout(tt('Geen verbinding. Kijk je internet na en probeer opnieuw.', 'No connection. Check your internet and try again.'));
    else { logboek.schrijf(`FOUT samen: ${e?.name} ${e?.message}`); samen.fout(mislukt()); }
    return false;
  } finally { zet({ bezig: false }); }
}
const stil = async (wat, f) => { try { return await f(); } catch (e) { logboek.schrijf(`${wat} lukte niet: ${e?.name}`); return null; } };

async function haal() {
  if (!(await server.akkoord())) return zet({ stand: 'REGELS' });
  const p = samen.ik ?? await server.profiel(); if (!p) return zet({ ik: null, stand: 'NAAM' });
  zet({ ik: p, stand: 'IN' });
  const [vrienden, berichten, mededelingen, duels, extra] = await Promise.all([server.vrienden(), server.berichten(), server.mededelingen(), server.duels(), server.extras()]);
  zet({ vrienden, berichten, mededelingen, duels, extra, compleet: true }); await haalStanden(); await stil('kopie halen', () => beurt(leesKopie)); laatst = Date.now(); ververs();
}
/** Lukt dit niet, dan werkt de rest gewoon verder. */
const haalStanden = () => stil('standen halen', async () => zet({ standen: await server.standen() }));

// ---- reservekopie van je tijden ----
async function leesKopie() {
  if (laatste && server.kopieVersie && (await server.versieKopie()) === server.kopieVersie) return; // niets nieuws
  const b = await server.kopie(); zet({ kopieAan: !!b, kopieToen: b?.toen ?? null });
  if (!b) { server.kopieVersie = null; laatste = null; return zet({ terug: null }); }
  const hier = samen.mijn(), alles = Kopie.met(hier, b.wat);
  if (b.versie === server.kopieVersie) zet({ terug: null }); // deze telefoon bewaarde als laatste
  else if (Kopie.gelijk(alles, hier)) { server.kopieVersie = b.versie; zet({ terug: null }); } // hier staat alles al
  else if (!server.kopieVersie) return zet({ terug: b.wat }); // nieuwe telefoon: eerst vragen
  else { server.kopieVersie = b.versie; samen.zetTerug(alles); } // je andere telefoon was hier
  laatste = b.wat;
}
async function stuurKopie() {
  for (let i = 0; i < 2; i++) {
    const k = samen.mijn(); if ((laatste && Kopie.gelijk(k, laatste)) || !samen.kopieAan || samen.terug) return;
    const b = await server.bewaarKopie(k, server.kopieVersie); if (b) { server.kopieVersie = b.versie; laatste = k; return zet({ kopieToen: b.toen }); }
    await leesKopie(); // een andere telefoon was ons voor: eerst samenvoegen
  }
}

/** Zoekt een nieuwe video uit voor de duels waarvoor ze telt. */
const beter = (score) => (a, b) => { const w = (d) => (score > d.doel ? d.doel : -d.doel); return w(b) > w(a) ? b : a; };
async function haalReacties(b) { const r = await server.reacties(b.id); zet({ reacties: r, berichten: samen.berichten?.map((x) => (x.id === b.id ? { ...x, reacties: r.length } : x)) }); }

export const samen = {
  ...LEEG(), stand: server.ik ? 'LADEN' : 'UIT', nieuwsTot: server.nieuwsTot, bezig: false,
  /** Een korte zin voor op het scherm: wat er misliep (dan is mis waar), of wat er gelukt is. */
  melding: null, mis: false, fout: (t) => zet({ melding: t, mis: true }), zegt: (t) => zet({ melding: t, mis: false }),
  /** De video die in beeld stond, om na een reactie op dezelfde plek terug te komen. */
  gezien: null, mijn: null, zetTerug: null,
  vriendjes: () => samen.vrienden.filter((v) => v.aanvaard).map((v) => v.wie),
  /** Wie jouw vriend wil worden, het nieuwste verzoek eerst. */
  vragen: () => samen.vrienden.filter((v) => !v.aanvaard && !v.vraagVanMij).sort((a, b) => b.sinds - a.sinds),
  nieuws: () => (samen.ik ? nieuwtjes(samen.standen, samen.ik.id, samen.vriendjes(), Date.now()) : []),
  /** Een geel bolletje bij Vrienden: iemand wil je vriend worden, of er is nieuws dat je nog niet zag. */
  ietsNieuws: () => samen.vragen().length > 0 || samen.nieuws().some((n) => n.wat.dag > samen.nieuwsTot),
  nieuwsGelezen() { const t = Math.max(0, ...samen.nieuws().map((n) => n.wat.dag)); if (t > samen.nieuwsTot) { server.nieuwsTot = t; zet({ nieuwsTot: t }); } },
  teBekijken: () => (samen.gemeld?.length ?? 0) + samen.gemeldProfiel.length,

  ververs() { if (server.ik) return doe(haal); if (samen.stand !== 'UIT') leeg(); },
  /** Op de achtergrond kijken of er iets nieuws is, hoogstens een keer per minuut en zonder foutmelding. */
  async kijk() { if (!server.ik || ['NAAM', 'REGELS'].includes(samen.stand) || samen.bezig || samen.kijkt || Date.now() - laatst < 60000) return; samen.kijkt = true; try { await haal(); } catch (e) { logboek.schrijf(`kijken lukte niet: ${e?.name}`); if (!server.ik) leeg(); else laatst = Date.now(); } samen.kijkt = false; },

  /** Stuurt je tijden naar je account als er iets veranderde. Lukt het niet, dan proberen we het de volgende keer. */
  bewaarKopie() { if (samen.kopieAan && !samen.terug && samen.stand === 'IN') stil('kopie bewaren', () => beurt(stuurKopie)); },
  zetKopie: (aan) => doe(() => beurt(async () => {
    if (!aan) { await server.wisKopie(); server.kopieVersie = null; laatste = null; return zet({ kopieAan: false, kopieToen: null, terug: null }); }
    await leesKopie();
    if (samen.kopieAan === false) { const k = samen.mijn(), b = await server.bewaarKopie(k, null); if (b) { server.kopieVersie = b.versie; laatste = k; zet({ kopieToen: b.toen, kopieAan: true }); } else await leesKopie(); }
  })),
  /** ja: zet je tijden terug. Anders begin je opnieuw en verdwijnen de oude ook uit je account. */
  kies: (ja) => doe(() => beurt(async () => {
    const k = samen.terug; if (!k) return; const b = await server.kopie();
    if (ja) { samen.zetTerug(b ? Kopie.met(samen.mijn(), b.wat) : k); server.kopieVersie = b?.versie ?? null; laatste = b?.wat ?? null; return zet({ kopieAan: !!b, terug: null }); }
    const hier = samen.mijn(), n = await server.bewaarKopie(hier, b?.versie ?? null); if (!n) throw new GeenNet(); // intussen veranderd
    server.kopieVersie = n.versie; laatste = hier; zet({ kopieToen: n.toen, terug: null });
  })),

  /** De berichten in Samen die van deze video komen. */
  inSamen: (p) => (samen.stand === 'IN' ? server.geplaatst(p.id) : []),
  /** Lukt dit niet, dan blijft de video ook op je telefoon staan. */
  wisUitSamen: (p, klaar) => doe(async () => { for (const id of samen.inSamen(p)) { await server.wisEigen(id); zet({ berichten: samen.berichten?.filter((b) => b.id !== id) ?? null }); } server.vergeetPlaats(p.id); klaar(); zet({ duels: await server.duels() }); await haalStanden(); }),

  /** Google toont zijn eigen pagina en stuurt je daarna terug naar de app, met een bewijs erbij. */
  metGoogle: () => doe(async () => { const nonce = uuid(), staat = uuid(); sessionStorage.setItem('google', JSON.stringify({ nonce, staat })); localStorage.setItem('cc.google', JSON.stringify({ nonce, staat })); location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: GOOGLE, response_type: 'id_token', redirect_uri: TERUG(), scope: 'openid email', nonce: await som(nonce), state: staat, prompt: 'select_account' })}`); }),
  /** Kwamen we net terug van Google? */
  async naGoogle() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('id_token') && !h.has('error')) return false;
    history.replaceState(null, '', location.pathname); const b = JSON.parse(localStorage.getItem('cc.google') ?? 'null'); localStorage.removeItem('cc.google'); sessionStorage.removeItem('google');
    if (!h.has('id_token')) { if (h.get('error') !== 'access_denied') { logboek.schrijf(`GOOGLE ${h.get('error')}`); samen.fout(tt('Inloggen met Google lukt niet. Probeer het opnieuw, of gebruik je e-mail.', "Google login isn't working. Try again, or use your email.")); } return true; }
    if (!b || b.staat !== h.get('state')) { samen.fout(tt('Inloggen met Google lukt niet. Probeer het opnieuw, of gebruik je e-mail.', "Google login isn't working. Try again, or use your email.")); return true; }
    await doe(async () => { await server.metGoogle(h.get('id_token'), b.nonce); zet({ stand: 'LADEN' }); await haal(); }); return true;
  },
  stuurCode: (mail) => doe(async () => { await server.stuurCode(mail); zet({ codeVoor: mail }); }, { email_address_not_authorized: tt('Naar dit adres kunnen we nog geen code sturen.', "We can't send a code to this address yet."), validation_failed: tt('Dit e-mailadres klopt niet.', "This email address isn't valid.") }),
  metCode: (code) => doe(async () => { await server.metCode(samen.codeVoor, code); zet({ codeVoor: null, stand: 'LADEN' }); await haal(); }, { otp_expired: tt('Deze code klopt niet of is verlopen.', 'This code is wrong or has expired.') }),
  /** Lukt dit niet, dan hoor je het pas als je de naam neemt. */
  bekijkNaam: (naam) => stil('naam bekijken', () => server.bekijkNaam(naam)),
  kiesNaam: (naam) => doe(async () => { zet({ ik: await server.maakProfiel(naam) }); await haal(); }, { 23505: tt('Deze naam is al gekozen.', 'This name is taken.'), 23514: tt('Deze naam is tegen onze richtlijnen.', 'This name goes against our guidelines.') }),
  akkoord: () => doe(async () => { await server.geefAkkoord(); await haal(); }), uitloggen: () => doe(async () => { await server.uitloggen(); leeg(); }),
  /** Lukt dit niet, dan blijft ook alles op je telefoon staan. */
  wisAlles: (klaar) => doe(async () => { await server.wisAlles(); klaar(); zet({ berichten: await server.berichten(), duels: await server.duels() }); await haalStanden(); }),
  verwijderAccount: (klaar) => doe(async () => { await server.verwijderAccount(); leeg(); klaar(); }),

  async highFive(b) {
    if (vijven.has(b.id)) return; vijven.add(b.id); // de vorige tik is nog onderweg
    const aan = !b.gegeven, toon = (ja, bij) => zet({ berichten: samen.berichten?.map((x) => (x.id === b.id ? { ...x, gegeven: ja, fives: x.fives + bij } : x)) ?? null });
    toon(aan, aan ? 1 : -1); // meteen tonen, en terugzetten als het niet lukt
    await doe(async () => { try { await server.highFive(b, aan); } catch (e) { toon(!aan, aan ? -1 : 1); throw e; } finally { vijven.delete(b.id); } });
  },
  openReacties(b) { zet({ reacties: null }); return doe(async () => zet({ reacties: await server.reacties(b.id) })); },
  reageer: (b, tekst, op, gelukt) => doe(async () => { await server.reageer(b.id, tekst.trim(), op?.id); gelukt(); await haalReacties(b); }, { ...tekstfout(), CC404: tt('Deze reactie is er niet meer.', 'This comment is no longer there.') }),
  wisReactie: (b, r) => doe(async () => { await server.wisReactie(r.id); await haalReacties(b); }),
  meld: (b, r, reden) => doe(async () => { await server.meld(r ? null : b.id, r?.id, reden); if (!r) zet({ berichten: samen.berichten?.filter((x) => x.id !== b.id) ?? null }); else await haalReacties(b); samen.zegt(tt('Bedankt, we kijken ernaar. Jij ziet dit niet meer.', "Thanks, we'll look into it. You won't see this anymore.")); }, algemeld()),
  haalGemeld: () => doe(async () => { const g = await server.gemeld(); zet({ gemeld: g, gemeldProfiel: g ? await server.gemeldeProfielen() : [] }); }),
  beslis: (g, weg, stop) => doe(async () => { await server.beslis(g, weg, stop); zet({ gemeld: await server.gemeld(), berichten: await server.berichten() }); }),
  beslisProfiel: (g, weg, stop) => doe(async () => { await server.beslisProfiel(g, weg, stop); zet({ gemeldProfiel: await server.gemeldeProfielen(), extra: await server.extras() }); }),
  meldProfiel: (p, reden) => doe(async () => { await server.meldProfiel(p.id, reden); const { [p.id]: _, ...over } = samen.extra; zet({ extra: over }); samen.zegt(tt('Bedankt, we kijken ernaar. Jij ziet de foto en bio niet meer.', "Thanks, we'll look into it. You won't see the photo and bio anymore.")); }, algemeld()),
  async kiesFoto(bestand) { try { zet({ fotoKeuze: await kleineFoto(bestand) }); } catch (e) { logboek.schrijf(`FOUT foto: ${e?.name}`); samen.fout(tt('Deze foto openen lukt niet. Kies een andere.', "This photo won't open. Choose another one.")); } },
  /** Je naam komt als laatste: die kun je niet zomaar opnieuw veranderen als iets anders mislukt. */
  bewaarProfiel: (naam, bio, favoriet, fotoWeg, gelukt) => doe(async () => {
    const ikke = samen.ik; if (!ikke) return; const oud = samen.extra[ikke.id] ?? { bio: '', favoriet: null, foto: null }, foto = samen.fotoKeuze ? await server.plaatsFoto(samen.fotoKeuze) : fotoWeg ? null : oud.foto;
    if (bio !== oud.bio || favoriet !== oud.favoriet || foto !== oud.foto) {
      try { await server.bewaarExtra({ bio, favoriet, foto }); } catch (e) { if (foto && foto !== oud.foto) await stil('nieuwe foto wissen', () => server.wisFoto(foto)); throw e; }
      zet({ extra: { ...samen.extra, [ikke.id]: { bio, favoriet, foto } }, fotoKeuze: null }); if (oud.foto && oud.foto !== foto) await stil('oude foto wissen', () => server.wisFoto(oud.foto));
    }
    if (naam !== ikke.naam) { await server.wijzigNaam(naam); zet({ ik: { ...ikke, naam } }); }
    gelukt(); zet({ berichten: await server.berichten() });
  }, { 23505: tt('Deze naam is al gekozen.', 'This name is taken.'), 23514: tt('Je naam of bio kan niet. Haal scheldwoorden en beledigingen weg.', "Your name or bio isn't allowed. Remove any swearing or insults."), CC014: tt('Je naam kun je maar een keer per 14 dagen wijzigen.', 'You can only change your name once every 14 days.'), 42501: tt('Je kunt voorlopig niets plaatsen.', "You can't post for now.") }),
  gelezen(m) { zet({ mededelingen: samen.mededelingen.filter((x) => x !== m) }); return doe(() => server.gelezen(m)); },
  gegevens: (klaar) => doe(async () => klaar(await server.mijnGegevens())),
  blokkeer: (wie) => doe(async () => { await server.blokkeer(wie.id); await haal(); samen.zegt(tt(`${wie.naam} is geblokkeerd.`, `${wie.naam} is blocked.`)); }, { 23505: tt(`Je hebt ${wie.naam} al geblokkeerd.`, `You've already blocked ${wie.naam}.`) }),
  haalGeblokkeerd: () => doe(async () => zet({ geblokkeerd: await server.geblokkeerd() })), deblokkeer: (wie) => doe(async () => { await server.deblokkeer(wie.id); zet({ geblokkeerd: await server.geblokkeerd() }); await haal(); }),
  wis: (b) => doe(async () => { await server.wis(b); zet({ berichten: samen.berichten?.filter((x) => x.id !== b.id) ?? null, duels: await server.duels() }); await haalStanden(); }),

  /** Zoekt mee terwijl je typt. Lukt het niet, dan krijg je niets terug. */
  zoekVrienden: (stuk) => stil('vrienden zoeken', () => server.zoekVrienden(stuk)),
  haalVindbaar: () => doe(async () => zet({ vindbaar: await server.vindbaar() })), zetVindbaar: (aan) => doe(async () => { await server.zetVindbaar(aan); zet({ vindbaar: aan }); }),
  /** wie is een naam, of iemand uit de lijst. */
  voegToe(wie) {
    const naam = wie.naam ?? wie;
    return doe(async () => {
      const p = wie.id ? wie : samen.ik?.naam === naam ? samen.ik : await server.zoek(naam), al = samen.vrienden.find((v) => v.wie.id === p?.id);
      if (!p) samen.fout(tt(`Niemand gevonden met de naam ${naam}.`, `Nobody found with the name ${naam}.`));
      else if (p.id === samen.ik?.id) samen.zegt(tt('Dat ben je zelf.', "That's you."));
      else if (al?.aanvaard) samen.zegt(tt('Jullie zijn al vrienden.', "You're already friends."));
      else if (al?.vraagVanMij) samen.zegt(tt(`${naam} moet je verzoek nog aanvaarden.`, `${naam} hasn't accepted your request yet.`));
      else if (al) { await server.aanvaard(p.id); await haal(); zet({ nieuweVriend: p }); samen.zegt(tt(`Jij en ${naam} zijn nu vrienden.`, `You and ${naam} are now friends.`)); }
      else { await server.vraagVriend(p.id); zet({ vrienden: await server.vrienden() }); samen.zegt(tt(`Verzoek gestuurd naar ${naam}.`, `Request sent to ${naam}.`)); }
    }, { CC020: tt('Je stuurde vandaag al 20 verzoeken. Morgen kun je er weer sturen.', "You've sent 20 requests today. You can send more tomorrow."), CC030: tt(`Je kunt ${naam} nu geen verzoek sturen. Probeer het later opnieuw.`, `You can't send ${naam} a request right now. Try again later.`) });
  },
  aanvaard: (v) => doe(async () => { await server.aanvaard(v.wie.id); await haal(); zet({ nieuweVriend: v.wie }); }), ontvriend: (v) => doe(async () => { await server.ontvriend(v.wie.id); await haal(); }),

  haalDuels: () => doe(async () => zet({ duels: await server.duels() })),
  daagUit: (bericht, wie) => doe(async () => { await server.daagUit(bericht, wie.id); zet({ duels: await server.duels() }); samen.zegt(tt(`${wie.naam} heeft drie dagen om je te kloppen.`, `${wie.naam} has three days to beat you.`)); }, { 23505: tt(`Je hebt ${wie.naam} al uitgedaagd met deze video.`, `You've already challenged ${wie.naam} with this video.`), P0001: tt(`${wie.naam} kan deze video niet zien.`, `${wie.naam} can't see this video.`) }),
  neemOp: (bericht) => doe(async () => { await server.neemOp(bericht); zet({ duels: await server.duels() }); }), weiger: (d) => doe(async () => { await server.weiger(d); zet({ duels: await server.duels() }); }),
  /** De duels waarvoor een video van deze oefening nu telt. */
  lopend: (o, voor) => samen.duels.filter((d) => d.oefening === o && d.aan.id === samen.ik?.id && duelstand(d, d.aan.id, Date.now()) === 'BEZIG' && (!voor || voor === d.van.id)),
  haalKlassement(o, groei) { zet({ klassement: null }); const ik = samen.klasNr = (samen.klasNr ?? 0) + 1; return doe(async () => { const k = await server.klassement(o, groei); if (ik === samen.klasNr) zet({ klassement: k }); }); },

  plaats: (video, p, tekst, voor, teltMee, gelukt) => doe(async () => {
    if ((await server.nogTeDelen()) <= 0) return samen.fout(genoeg());
    const score = archief.score(p), id = await server.plaats(video, p.oefening, score, tekst.trim(), voor, teltMee); server.onthoudPlaats(p.id, id); zet({ berichten: await server.berichten() });
    // de video staat er al: mislukt het duel, dan mag je niet denken dat het plaatsen mislukte
    try {
      zet({ duels: await server.duels() }); const mee = samen.lopend(p.oefening, voor); for (const d of mee) await server.antwoord(d, id);
      if (mee.length) { const s = Math.floor(score * 10 + 1e-6) / 10; zet({ duels: await server.duels(), uitslag: { ...mee.reduce(beter(s)), beste: s } }); }
    } catch (e) { logboek.schrijf(`FOUT duel: ${e?.message}`); samen.fout(tt('Je video staat erin, maar je duel bijwerken lukte niet. Plaats de video straks opnieuw.', "Your video is posted, but your duel didn't update. Post the video again later.")); }
    await haalStanden(); gelukt();
  }, tekstfout()),
};

/** Welke app dit is bij Google. Openbaar, net als het adres van de app. */
const GOOGLE = '411110448927-2tj0khretfb30ihpla1imnf6q4i2nmub.apps.googleusercontent.com', TERUG = () => location.origin + location.pathname.replace(/index\.html$/, '');
/** Hoogstens 480 punten breed en 190 kB, vierkant uit het midden. */
export async function kleineFoto(bestand) {
  const url = URL.createObjectURL(bestand), i = new Image();
  try {
    i.src = url; await i.decode(); const z = Math.min(i.naturalWidth, i.naturalHeight), m = Math.min(480, z), d = Object.assign(document.createElement('canvas'), { width: m, height: m });
    d.getContext('2d').drawImage(i, (i.naturalWidth - z) / 2, (i.naturalHeight - z) / 2, z, z, 0, 0, m, m);
    for (let k = .85; k > .2; k -= .1) { const b = await new Promise((ok) => d.toBlob(ok, 'image/jpeg', k)); if (b && b.size <= 190000) return b; } throw new Error('foto te groot');
  } finally { URL.revokeObjectURL(url); }
}
