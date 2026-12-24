// Een eigen video bekijken, verwijderen en delen.
import { h, K, T, Kop, Knop, Stil, Schuif, Rond, Icoon, Terugkop, Scherm, effect, lokaal, onthoud } from './stijl.js';
import { tt } from './taal.js';
import { NA } from './regels.js';
import { samen } from './samen.js';
import { archief } from './archief.js';
import { keuze, logboek } from './kluis.js';
import { maakDeelvideo, voorbeeld, stopDeel } from './deelvideo.js';
import { Melding } from './samenstuk.js';
import { vulmaat, meet } from './trainscherm.js';
import { stuurBestand } from './delen.js';

const naamVan = (p) => `CaliCam ${p.oefening.naam} ${p.oefening.kort(archief.score(p)).replace(/[:]/g, '.')}.mp4`;
export function Video({ p, terug, deel }) {
  const s = lokaal({ url: null, foto: null, speelt: false, begonnen: false, plaats: 0, kapot: false, wissen: false, ookTijd: false, ookSamen: true, v: 9 / 16, b: 0, h: 0, bezig: false }), r = onthoud(() => ({ n: null, blob: null })), o = p.oefening;
  effect(() => { let url, leeft = true; archief.video(p).then((b) => { if (!leeft) return; if (!b) { s.kapot = true; return; } r.blob = b; url = URL.createObjectURL(b); s.url = url; }, () => { s.kapot = true; }); archief.foto(p).then((u) => { if (leeft) s.foto = u; }); return () => { leeft = false; if (url) URL.revokeObjectURL(url); }; }, [p.id]);
  effect(() => { if (!s.speelt) return undefined; let id; const f = () => { const v = r.n; if (v?.duration) s.plaats = v.currentTime / v.duration; id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, [s.speelt]);
  const wissel = () => { const v = r.n; if (!v || !s.url) return; if (s.speelt) { v.pause(); s.speelt = false; } else { if (v.ended) v.currentTime = 0; v.play().then(() => { s.speelt = true; s.begonnen = true; }, (e) => logboek.schrijf(`afspelen: ${e?.name}`)); } };
  const spring = (e) => { const v = r.n, b = e.currentTarget.getBoundingClientRect(); if (v?.duration) { const x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); v.currentTime = x * v.duration; s.begonnen = true; s.plaats = x; } };
  const [x, y] = vulmaat(s.b || 1, s.h || 1, s.v), plek = `position:absolute;left:${(s.b - x) / 2}px;${y > s.h ? 'bottom:0' : `top:${(s.h - y) / 2}px`};width:${x}px;height:${y}px;max-width:none;object-fit:fill;pointer-events:none`, inSamen = samen.inSamen(p).length > 0;
  const bewaar = async () => { if (r.blob) await stuurBestand(r.blob, naamVan(p), 'video/mp4'); };
  return Scherm(h('div', { ref: meet(s), onClick: wissel, style: 'flex:1;min-height:0;position:relative;overflow:hidden;background:#000' },
    s.url ? h('video', { ref: (n) => { r.n = n; }, src: s.url, muted: true, playsinline: true, preload: 'auto', onLoadedmetadata: (e) => { s.v = e.target.videoWidth / e.target.videoHeight || 9 / 16; }, onEnded: () => { s.speelt = false; s.plaats = 1; }, onError: () => { s.kapot = true; s.speelt = false; }, style: plek }) : null,
    !s.begonnen && s.foto ? h('img', { src: s.foto, alt: '', onLoad: (e) => { s.v = e.target.naturalWidth / e.target.naturalHeight; }, style: plek }) : null, Rond('terug', tt('Terug', 'Back'), (e) => { e.stopPropagation(); terug(); }, 'position:absolute;top:12px;left:12px')),
  s.wissen ? h('div', { key: 'w', class: 'k', style: 'padding:20px 20px 22px;gap:16px;flex:none' }, h('div', {}, Kop(tt('Deze video verwijderen?', 'Delete this video?'), '', { m: 30 }), T(tt('Je kunt dit niet terugdraaien.', "You can't undo this."), { k: K.stof }, 'padding:6px 0 8px'),
      inSamen ? Schuif(tt('Ook uit Samen', 'From Feed too'), s.ookSamen, (w) => { s.ookSamen = w; }) : null, Schuif(o.telt ? tt('Ook dit aantal en je record', 'This count and your PR too') : tt('Ook deze tijd en je record', 'This time and your PR too'), s.ookTijd, (w) => { s.ookTijd = w; }), Melding()),
    h('div', { style: 'display:flex;gap:10px' }, Knop(tt('Houden', 'Keep'), () => { s.wissen = false; }, 'flex:1 1 0;width:auto'), Stil(tt('Verwijderen', 'Delete'), () => { const doe = () => { terug(); archief.wis(p, s.ookTijd); }; // eerst uit Samen: lukt dat niet, dan blijft alles staan en zie je waarom
      if (inSamen && s.ookSamen) { if (!samen.bezig) samen.wisUitSamen(p, doe); } else doe(); }, 'flex:1 1 0', K.rood)))
  : h('div', { key: 'a', class: 'k', style: 'padding:20px 20px 22px;gap:16px;flex:none' }, s.kapot ? T(tt('Deze video kan niet afgespeeld worden.', "This video can't be played."), { k: K.rood })
      : h('div', { class: 'r', style: 'gap:14px' }, h('button', { onClick: wissel, 'aria-label': s.speelt ? tt('Pauzeren', 'Pause') : tt('Afspelen', 'Play'), style: `width:56px;height:56px;border-radius:50%;background:${K.staal};display:flex;align-items:center;justify-content:center;flex:none` }, Icoon(s.speelt ? 'pauze' : 'speel')), Balk(p, s.plaats, spring)),
    h('div', { style: 'display:flex;gap:10px' }, p.bewaard ? Knop(tt('Delen', 'Share'), deel, 'flex:1 1 0;width:auto') : Knop(tt('Toch bewaren', 'Keep anyway'), () => archief.tochBewaren(p), 'flex:1 1 0;width:auto'), Stil(tt('Verwijderen', 'Delete'), () => { r.n?.pause(); s.speelt = false; s.ookTijd = false; s.ookSamen = true; samen.zegt(null); s.wissen = true; }, 'flex:1 1 0', K.rood)),
    p.bewaard && !s.kapot ? [Stil(tt("Zet in Foto's", 'Save to Photos'), bewaar), T(tt('Kies daarna Bewaar video.', 'Then choose Save Video.'), { m: 15, k: K.stof }, 'margin-top:-8px')] : null));
}
/** De seconden voor je start, de poging en het einde. Tik erop om te springen. */
function Balk(p, plaats, spring) {
  const o = p.oefening, vak = (g, k) => h('div', { style: `flex:${g} 1 0;height:12px;background:${k}` });
  return h('div', { onClick: spring, style: 'flex:1;min-width:0;padding:8px 0' }, h('div', { style: 'height:20px;position:relative;display:flex;align-items:center;gap:3px' }, p.voor > .2 ? vak(p.voor, K.staal) : null, vak(Math.max(.3, p.duur), K.mat), vak(NA, K.staal), h('div', { style: `position:absolute;top:0;left:calc(${plaats * 100}% - ${plaats * 4}px);width:4px;height:20px;background:${K.krijt}` })),
    h('div', { style: 'display:flex;justify-content:space-between;padding-top:4px;gap:8px' }, T(p.voor > .2 ? tt('Voor je start', 'Before start') : '', { m: 14, k: K.stof }), T(`${o.naam} ${o.kort(archief.score(p))}`, { m: 14, mid: true }), T(tt('Einde', 'End'), { m: 14, k: K.stof })));
}

/** Toont vooraf hoe je video eruitziet. */
export function Delen({ p, terug, plaats }) {
  const s = lokaal({ beeld: null, vordering: null, mislukt: false, klaar: null }), { deelTijd: tijd, deelLogo: logo } = keuze, bezig = s.vordering !== null; effect(() => stopDeel);
  effect(() => { let leeft = true; s.klaar = null; archief.foto(p).then((u) => u && voorbeeld(u, p, { tijd, logo })).then((u) => { if (leeft && u) s.beeld = u; }).catch((e) => logboek.schrijf(`voorbeeld: ${e?.name}`)); return () => { leeft = false; }; }, [p.id, tijd, logo]);
  const stuur = async (b) => { const u = await stuurBestand(b, naamVan(p), 'video/mp4'); s.klaar = u === 'tik' ? b : u === 'gesloten' ? b : null; };
  const doe = async () => {
    if (s.klaar) return stuur(s.klaar); const v = await archief.video(p).catch(() => null); if (!v) { s.mislukt = true; return undefined; } if (s.mislukt || (!tijd && !logo)) return stuur(v);
    s.vordering = 0; const ik = s.nr = (s.nr ?? 0) + 1; try { const b = await maakDeelvideo(v, p, { tijd, logo }, (n) => { s.vordering = n; }); if (ik !== s.nr) return undefined; s.vordering = null; s.klaar = b; await stuur(b); } catch (e) { logboek.schrijf(`FOUT deelvideo: ${e?.name} ${e?.message}`); s.vordering = null; s.mislukt = true; } return undefined;
  };
  return Scherm(Terugkop(tt('Deel je video', 'Share your video'), terug), h('div', { style: 'flex:1;min-height:0;padding:0 20px;display:flex;align-items:center;justify-content:center' }, s.beeld ? h('img', { src: s.beeld, alt: tt('Voorbeeld van je video', 'Preview of your video'), style: 'max-width:100%;max-height:100%;border-radius:8px' }) : null),
    h('div', { style: 'padding:14px 20px 22px;flex:none' }, Schuif(tt('Tijd in beeld', 'Show time'), tijd, (w) => { if (!bezig) keuze.deelTijd = w; }), Schuif(tt('Logo in beeld', 'Show logo'), logo, (w) => { if (!bezig) keuze.deelLogo = w; }),
      Knop(bezig ? tt(`Video klaarmaken, ${s.vordering} %`, `Preparing video, ${s.vordering}%`) : s.klaar ? tt('Je video is klaar, deel hem', 'Your video is ready, share it') : s.mislukt ? tt('Deel zonder tijd en logo', 'Share without time and logo') : tt('Delen', 'Share'), doe, 'margin-top:8px', { aan: !bezig }),
      Stil(tt('Plaats in Samen', 'Post to Feed'), () => { if (!bezig) plaats(); }, 'width:100%;margin-top:10px'), T(s.mislukt ? tt('De tijd in beeld zetten lukte niet op deze telefoon.', "This phone couldn't add the time to your video.") : tt('Delen gaat naar Instagram, WhatsApp of een andere app. Samen is voor je vrienden in CaliCam.', 'Share sends it to Instagram, WhatsApp or another app. Feed is for your friends in CaliCam.'), { m: 15, k: s.mislukt ? K.rood : K.stof }, 'padding-top:10px')));
}
