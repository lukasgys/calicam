// Praat met de server van CaliCam. De regels in de database bepalen wat je mag zien, niet de app.
import { lees, schrijf, logboek, zoekOefening } from './kluis.js';
import { Kopie } from './vooruitgang.js';
export const UIT = 'uitgelogd', REGELS = '2026-12-24';
/** Openbare sleutel: ze zegt enkel welke app dit is en geeft zelf nergens toegang toe. */
const SLEUTEL = 'sb_publishable_syVl7SHEVB6v-h4qHOKWxw_FWbG58aJ', JSONS = 'application/json', KORT = { Prefer: 'return=minimal' }, RUIMTE = 80e6;
export const post = { adres: 'https://vvygnszvdvfjefvsnycm.supabase.co' }; // de tests zetten hier een eigen server neer
export class ServerFout extends Error { constructor(code, soort) { super(`${code} ${soort}`); this.code = code; this.soort = soort; } }
export class GeenNet extends Error {}

let kluis = lees('account', {});
const zet = (d) => { kluis = { ...kluis, ...d }; schrijf('account', kluis); };
async function vergeet() { kluis = {}; schrijf('account', null); schrijf('media', null); try { await caches.delete('samen'); } catch { /* geen opslag */ } }
const mij = () => { if (!kluis.ik) throw new ServerFout(401, UIT); return kluis.ik; };
export const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));
export const som = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const q = encodeURIComponent;

async function stuur(methode, pad, sleutel, soort, lijf, kop = {}, tijd = 30000) {
  const af = new AbortController(), klok = setTimeout(() => af.abort(), tijd); let r;
  try {
    try { r = await fetch(post.adres + pad, { method: methode, headers: { apikey: SLEUTEL, ...(sleutel ? { Authorization: `Bearer ${sleutel}` } : {}), ...(lijf ? { 'Content-Type': soort } : {}), ...kop }, body: lijf ?? undefined, signal: af.signal, cache: 'no-store' }); if (r.ok) { const b = await r.blob(); return b; } } catch { throw new GeenNet(); }
  } finally { clearTimeout(klok); }
  const f = await r.json().catch(() => ({})), wat = f.error_code || `${f.code ?? ''}`;
  // geen namen, teksten of adressen in het logboek, alleen welk soort vraag misliep
  logboek.schrijf(`SERVER ${methode} ${pad.split('?')[0].split('/').slice(0, 5).join('/')} gaf ${r.status} ${wat}`); throw new ServerFout(r.status, wat);
}
async function toegang(pad, vraag) { const j = JSON.parse(await (await stuur('POST', `/auth/v1/${pad}`, null, JSONS, JSON.stringify(vraag))).text()); zet({ toegang: j.access_token, vernieuw: j.refresh_token, tot: Date.now() + j.expires_in * 1000, ik: j.user.id }); }

/** De toegang verloopt na een uur en wordt dan vanzelf vernieuwd, een keer tegelijk. */
let beurt = null;
async function sleutel() {
  if (!kluis.toegang) throw new ServerFout(401, UIT); if (kluis.tot > Date.now() + 60000) return kluis.toegang;
  beurt ??= (async () => { try { await toegang('token?grant_type=refresh_token', { refresh_token: kluis.vernieuw }); } catch (e) { if (e.code >= 400 && e.code <= 403) { await vergeet(); throw new ServerFout(401, UIT); } throw e; } finally { beurt = null; } })();
  await beurt; return kluis.toegang;
}
async function metSleutel(doe) {
  const s = await sleutel();
  try { return await doe(s); } catch (e) { if (e.code !== 401) throw e; if (kluis.toegang === s) zet({ tot: 0 }); return doe(await sleutel()); } // de klok van de telefoon kan verzet zijn
}
const vraag = async (methode, pad, lijf, kop) => (await metSleutel((s) => stuur(methode, `/rest/v1/${pad}`, s, JSONS, lijf ? JSON.stringify(lijf) : null, kop))).text();
const lijst = async (pad) => JSON.parse(await vraag('GET', pad)), rpc = async (naam, lijf = {}) => { const s = (await vraag('POST', `rpc/${naam}`, lijf)).trim(); return s ? JSON.parse(s) : null; };
const mens = (j) => ({ id: j.id, naam: j.naam }), tijd = (s) => Date.parse(s);
const paar = (ander) => [mij(), ander].sort(), waar = (ander) => { const [a, b] = paar(ander); return `vrienden?a=eq.${a}&b=eq.${b}`; };
/** Een bestand dat al weg is, telt als gewist. */
const wisBestanden = (emmer, prefixes) => metSleutel((s) => stuur('DELETE', `/storage/v1/object/${emmer}`, s, JSONS, JSON.stringify({ prefixes })));
const zetBestand = (pad, soort, blob) => metSleutel((s) => stuur('POST', `/storage/v1/object/${pad}`, s, soort, blob, {}, 180000));

export const server = {
  /** Wie er ingelogd is, of niets. */
  get ik() { return kluis.ik ?? null; },
  // inloggen
  metGoogle: (bewijs, nonce) => toegang('token?grant_type=id_token', { provider: 'google', id_token: bewijs, nonce }),
  stuurCode: (mail) => stuur('POST', '/auth/v1/otp', null, JSONS, JSON.stringify({ email: mail, create_user: true })),
  metCode: (mail, code) => toegang('verify', { type: 'email', email: mail, token: code }),
  async uitloggen() { try { await metSleutel((s) => stuur('POST', '/auth/v1/logout?scope=local', s, JSONS, '{}')); } catch (e) { logboek.schrijf(`uitloggen op de server lukte niet: ${e.name}`); } await vergeet(); },
  /** Wist eerst je video's, dan je account. Mislukt het eerste, dan blijft je account bestaan. */
  async verwijderAccount() { await wisVideos(); const e = (await lijst(`profiel_extra?select=foto&id=eq.${mij()}`))[0]; if (e?.foto) await server.wisFoto(e.foto); await rpc('verwijder_account'); await vergeet(); },

  // profiel en vrienden
  async profiel() { const p = (await lijst(`profielen?select=id,naam&id=eq.${mij()}`))[0]; return p ? mens(p) : null; },
  /** VRIJ, BEZET of KAN_NIET, met ideeen die wel vrij zijn. */
  async bekijkNaam(naam) { const j = await rpc('bekijk_naam', { n: naam }); return { naam, stand: j.stand, ideeen: j.ideeen }; },
  async maakProfiel(naam) { await vraag('POST', 'profielen', { id: mij(), naam }, KORT); return { id: mij(), naam }; },
  /** Ging je akkoord met de huidige voorwaarden? Na een keer ja vragen we het niet meer aan de server. */
  async akkoord() { if (kluis.akkoord === REGELS) return true; const ja = (await lijst(`akkoorden?select=versie&versie=eq.${REGELS}`)).length > 0; if (ja) zet({ akkoord: REGELS }); return ja; },
  async geefAkkoord() { try { await vraag('POST', 'akkoorden', { versie: REGELS }, KORT); } catch (e) { if (e.soort !== '23505') throw e; } zet({ akkoord: REGELS }); },
  /** Van jezelf en van je vrienden: { id: { bio, favoriet, foto } }. Van anderen geeft de server niets. */
  extras: async () => Object.fromEntries((await lijst('profiel_extra?select=id,bio,favoriet,foto')).map((j) => [j.id, { bio: j.bio, favoriet: zoekOefening(j.favoriet) ?? null, foto: j.foto ?? null }])),
  wijzigNaam: (naam) => vraag('PATCH', `profielen?id=eq.${mij()}`, { naam }, KORT),
  bewaarExtra: (e) => vraag('POST', 'profiel_extra', { id: mij(), bio: e.bio, favoriet: e.favoriet?.id ?? null, foto: e.foto }, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
  async plaatsFoto(jpg) { const pad = `${mij()}/${uuid()}.jpg`; await zetBestand(`fotos/${pad}`, 'image/jpeg', jpg); return pad; },
  wisFoto: (pad) => wisBestanden('fotos', [pad]),
  /** Van jou en je vrienden: per oefening de beste score in Samen. */
  standen: async () => (await rpc('standen')).filter((j) => zoekOefening(j.oefening)).map((j) => ({ wie: j.wie, oefening: zoekOefening(j.oefening), score: +j.score, dag: tijd(j.dag), bericht: j.bericht, vorige: j.vorige ?? null, week: j.week ?? null, vorigeWeek: j.vorige_week ?? null })),
  get nieuwsTot() { return kluis.nieuws ?? 0; }, set nieuwsTot(t) { zet({ nieuws: t }); },
  async zoek(naam) { const p = (await lijst(`profielen?select=id,naam&naam=eq.${q(naam)}`))[0]; return p ? mens(p) : null; },
  /** Hoogstens vijf mensen van wie de naam met stuk begint. */
  zoekVrienden: async (stuk) => (await rpc('zoek_vrienden', { stuk })).map(mens),
  vindbaar: async () => (await rpc('vindbaar')) === true, zetVindbaar: (aan) => rpc('zet_vindbaar', { aan }),
  /** { wie, aanvaard, vraagVanMij, sinds }. */
  vrienden: async () => (await lijst('vrienden?select=a,b,vrager,aanvaard,gemaakt,pa:profielen!vrienden_a_fkey(id,naam),pb:profielen!vrienden_b_fkey(id,naam)')).map((j) => { const ander = j.a === mij() ? j.pb : j.pa; return ander && { wie: mens(ander), aanvaard: j.aanvaard, vraagVanMij: j.vrager === mij(), sinds: j.gemaakt ? tijd(j.gemaakt) : 0 }; }).filter(Boolean).sort((a, b) => (a.wie.naam < b.wie.naam ? -1 : 1)),
  vraagVriend: (wie) => { const [a, b] = paar(wie); return vraag('POST', 'vrienden', { a, b, vrager: mij() }, KORT); },
  aanvaard: (wie) => vraag('PATCH', waar(wie), { aanvaard: true }, KORT), ontvriend: (wie) => vraag('DELETE', waar(wie), null, KORT),
  geblokkeerd: async () => (await lijst('blokkades?select=wie,profiel:profielen!blokkades_wie_fkey(naam)')).filter((j) => j.profiel).map((j) => ({ id: j.wie, naam: j.profiel.naam })),
  blokkeer: (wie) => vraag('POST', 'blokkades', { van: mij(), wie }, KORT), deblokkeer: (wie) => vraag('DELETE', `blokkades?van=eq.${mij()}&wie=eq.${wie}`, null, KORT),

  // video's
  berichten: async () => (await lijst('berichten?select=id,van,oefening,duur,video,tekst,gemaakt,maker:profielen!berichten_van_fkey(naam),high_fives!high_fives_bericht_fkey(van),reacties!reacties_bericht_fkey(count)&video_weg=is.false&order=gemaakt.desc&limit=40')).filter((j) => zoekOefening(j.oefening))
    .map((j) => ({ id: j.id, van: { id: j.van, naam: j.maker.naam }, oefening: zoekOefening(j.oefening), duur: +j.duur, video: j.video, tekst: j.tekst, gemaakt: tijd(j.gemaakt), fives: j.high_fives.length, gegeven: j.high_fives.some((x) => x.van === mij()), reacties: j.reacties[0]?.count ?? 0 })),
  /** Hoeveel video's je vandaag nog mag delen. De server bewaakt het zelf ook. */
  nogTeDelen: () => rpc('nog_te_delen'),
  /** Geeft terug hoe de server deze video noemt. */
  async plaats(video, o, duur, tekst, voor, teltMee) {
    const pad = `${mij()}/${uuid()}.mp4`; await zetBestand(`videos/${pad}`, 'video/mp4', video);
    try { return JSON.parse(await vraag('POST', 'berichten?select=id', { oefening: o.id, duur: Math.floor(duur * 10 + 1e-6) / 10, video: pad, tekst, telt_mee: teltMee, ...(voor ? { alleen_voor: voor } : {}) }, { Prefer: 'return=representation' }))[0].id; }
    catch (e) { try { await wisBestanden('videos', [pad]); } catch { /* blijft dan staan */ } throw e; } // geen losse video laten staan
  },
  async wis(b) { await wisBestanden('videos', [b.video]); await vraag('DELETE', `berichten?id=eq.${b.id}`, null, KORT); },
  /** Al je video's en scores in Samen, je account blijft. */
  async wisAlles() { await wisVideos(); await vraag('DELETE', `berichten?van=eq.${mij()}`, null, KORT); },
  video: (b) => haal('videos', b.video), foto: (pad) => haal('fotos', pad),
  highFive: (b, aan) => (aan ? vraag('POST', 'high_fives', { bericht: b.id }, KORT) : vraag('DELETE', `high_fives?bericht=eq.${b.id}&van=eq.${mij()}`, null, KORT)),
  /** op is de bovenste reactie waar dit onder hoort, aan is wie je antwoordt. */
  reacties: async (bericht) => (await lijst(`reacties?select=id,van,tekst,gemaakt,op,aan,maker:profielen!reacties_van_fkey(naam),wie:profielen!reacties_aan_fkey(naam)&bericht=eq.${bericht}&order=gemaakt&limit=200`)).map((j) => ({ id: j.id, van: { id: j.van, naam: j.maker.naam }, tekst: j.tekst, gemaakt: tijd(j.gemaakt), op: j.op ?? null, aan: j.wie ? { id: j.aan, naam: j.wie.naam } : null })),
  reageer: (bericht, tekst, op) => vraag('POST', 'reacties', { bericht, tekst, ...(op ? { op } : {}) }, KORT), wisReactie: (id) => vraag('DELETE', `reacties?id=eq.${id}`, null, KORT),
  meld: (bericht, reactie, reden) => vraag('POST', 'meldingen', { reden, ...(bericht ? { bericht } : {}), ...(reactie ? { reactie } : {}) }, KORT),
  /** Mag ook zonder account. We sturen bewust niet mee wie je bent. */
  meldFout: (o, wat, tekst, versie, toestel, metingen) => stuur('POST', '/rest/v1/rpc/meld_fout', null, JSONS, JSON.stringify({ oefening: o?.id ?? null, wat, tekst, versie: versie.slice(0, 40), toestel: toestel.slice(0, 120), metingen: metingen ?? null })),

  // duels: { id, bericht, van, aan, oefening, doel, beste, aangenomen, tot }
  duels: async () => (await lijst('uitdagingen?select=id,bericht,aangenomen,tot,doel:berichten!uitdagingen_bericht_fkey(oefening,duur),beste:berichten!uitdagingen_antwoord_fkey(duur),pv:profielen!uitdagingen_van_fkey(id,naam),pa:profielen!uitdagingen_aan_fkey(id,naam)&order=gemaakt.desc&limit=100')).filter((j) => j.doel && j.pv && j.pa && zoekOefening(j.doel.oefening)) // wie niet meer bevriend is, ziet ook het duel niet
    .map((j) => ({ id: j.id, bericht: j.bericht, van: mens(j.pv), aan: mens(j.pa), oefening: zoekOefening(j.doel.oefening), doel: +j.doel.duur, beste: j.beste ? +j.beste.duur : null, aangenomen: j.aangenomen, tot: tijd(j.tot) })),
  daagUit: (b, wie) => rpc('daag_uit', { mijn_bericht: b, wie }), neemOp: (b) => rpc('neem_op', { video_bericht: b }), weiger: (d) => vraag('DELETE', `uitdagingen?id=eq.${d.id}`, null, KORT), antwoord: (d, mijn) => rpc('antwoord', { uitdaging: d.id, mijn_bericht: mijn }),

  // reservekopie van je tijden: { wat, versie, toen }
  async kopie() { const j = (await lijst(`reservekopieen?select=gegevens,versie,bijgewerkt&wie=eq.${mij()}`))[0]; return j ? { wat: Kopie.lees(j.gegevens), versie: j.versie, toen: tijd(j.bijgewerkt) } : null; },
  versieKopie: async () => (await lijst(`reservekopieen?select=versie&wie=eq.${mij()}`))[0]?.versie ?? null,
  /** vorige is de versie die we kennen. Zette een andere telefoon er intussen iets nieuws neer, dan komt er niets terug en is er niets overschreven. */
  async bewaarKopie(k, vorige) {
    const versie = uuid(), j = { gegevens: Kopie.json(k), versie }, R = { Prefer: 'return=representation' }; let terug;
    try { terug = JSON.parse(vorige ? await vraag('PATCH', `reservekopieen?wie=eq.${mij()}&versie=eq.${vorige}&select=bijgewerkt`, j, R) : await vraag('POST', 'reservekopieen?select=bijgewerkt', { ...j, wie: mij() }, R)); } catch (e) { if (e.soort === '23505') return null; throw e; }
    return terug[0] ? { wat: k, versie, toen: tijd(terug[0].bijgewerkt) } : null;
  },
  wisKopie: () => vraag('DELETE', `reservekopieen?wie=eq.${mij()}`, null, KORT),
  get kopieVersie() { return kluis.kopie ?? null; }, set kopieVersie(v) { zet({ kopie: v }); },
  /** Welke video op je telefoon welk bericht in Samen werd. */
  geplaatst: (id) => kluis.plaats?.[id] ?? [], onthoudPlaats: (id, b) => zet({ plaats: { ...kluis.plaats, [id]: [...server.geplaatst(id), b] } }), vergeetPlaats: (id) => { const { [id]: _, ...over } = kluis.plaats ?? {}; zet({ plaats: over }); },
  /** Wist een van je eigen berichten. Was het er al niet meer, dan is dat ook goed. */
  async wisEigen(b) { const j = (await lijst(`berichten?select=id,video&id=eq.${b}&van=eq.${mij()}`))[0]; if (!j) return; await wisBestanden('videos', [j.video]); await vraag('DELETE', `berichten?id=eq.${b}`, null, KORT); },

  // toezicht
  meldProfiel: (wie, reden) => vraag('POST', 'meldingen', { profiel: wie, reden }, KORT),
  gemeldeProfielen: async () => ((await rpc('open_profielen')) ?? []).map((j) => ({ wie: mens(j), bio: j.bio, foto: j.foto ?? null, redenen: [...new Set(j.redenen)], verborgen: j.verborgen })),
  async beslisProfiel(g, weg, stop) { if (weg && g.foto) await server.wisFoto(g.foto); await rpc('beslis_profiel', { p: g.wie.id, weg, stop }); },
  /** Niets als je geen beheerder bent. */
  async gemeld() { const l = await rpc('open_meldingen'); return l && l.filter((j) => zoekOefening(j.oefening)).map((j) => ({ bericht: { id: j.bericht, van: { id: j.maker, naam: j.naam }, oefening: zoekOefening(j.oefening), duur: +j.duur, video: j.video, tekst: j.tekst, gemaakt: tijd(j.gemaakt), fives: 0, gegeven: false, reacties: 0 }, reactie: j.reactie ?? null, redenen: [...new Set(j.redenen)], verborgen: j.verborgen })); },
  async beslis(g, weg, stop) { if (weg && !g.reactie) await wisBestanden('videos', [g.bericht.video]); await rpc('beslis', { b: g.reactie ? null : g.bericht.id, r: g.reactie, weg, stop }); },
  mededelingen: () => lijst('mededelingen?select=id,tekst&order=gemaakt'), gelezen: (m) => vraag('DELETE', `mededelingen?id=eq.${m.id}`, null, KORT),
  mijnGegevens: async () => JSON.stringify(await rpc('mijn_gegevens'), null, 2),
  klassement: async (o, groei) => (await rpc('klassement', { o: o.id, groei })).map((j) => ({ wie: { id: j.wie, naam: j.naam }, score: +j.score, dag: tijd(j.dag) })),
};
async function wisVideos() { const v = (await lijst(`berichten?select=video&van=eq.${mij()}`)).map((j) => j.video); for (let i = 0; i < v.length; i += 100) await wisBestanden('videos', v.slice(i, i + 100)); }

/** Haalt een video of foto een keer op en houdt ze een tijdje bij, dat spaart data. */
const onderweg = new Map();
function haal(emmer, pad) {
  if (!onderweg.has(pad)) onderweg.set(pad, haalNu(emmer, pad).finally(() => onderweg.delete(pad)));
  return onderweg.get(pad);
}
async function haalNu(emmer, pad) {
  const sl = `https://media.calicam/${pad}`, bak = await globalThis.caches?.open('samen').catch(() => null), tik = (groot) => { const m = lees('media', {}); m[pad] = [groot, Date.now()]; let vrij = RUIMTE; for (const [p, [g]] of Object.entries(m).sort((a, b) => b[1][1] - a[1][1])) if ((vrij -= g) < 0) { delete m[p]; bak?.delete(`https://media.calicam/${p}`); } schrijf('media', m); };
  const al = await bak?.match(sl); if (al) { const b = await al.blob(); tik(b.size); return b; }
  const b = await metSleutel((s) => stuur('GET', `/storage/v1/object/authenticated/${emmer}/${pad}`, s, null, null, {}, 120000));
  const goed = new Blob([b], { type: emmer === 'videos' ? 'video/mp4' : 'image/jpeg' }); try { await bak?.put(sl, new Response(goed)); tik(goed.size); } catch { /* vol: dan halen we ze volgende keer opnieuw */ }
  return goed;
}
