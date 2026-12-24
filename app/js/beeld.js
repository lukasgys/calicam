// Een klein hulpje om schermen te bouwen: je beschrijft wat er moet staan en alleen wat verandert, wordt aangepast.
let wortel = null, maak = null, gepland = false, bezig = null, naloop = [], refs = [];
const SVG = 'http://www.w3.org/2000/svg';

/** Een stukje scherm. soort is een tagnaam of een functie(props) die een stukje teruggeeft. */
export const h = (soort, p, ...kinderen) => ({ soort, p: p ?? {}, key: p?.key, kinderen: vlak(kinderen) });
const vlak = (k) => k.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== true).map((x) => (typeof x === 'object' ? x : { soort: '#', tekst: String(x) }));

export function toon(waar, functie) { wortel = { waar, oud: null }; maak = functie; teken(); }
/** Er is iets veranderd: teken opnieuw, een keer voor alles wat nu gebeurt. */
export function ververs() { if (gepland || !maak) return; gepland = true; setTimeout(() => { gepland = false; teken(); }, 0); }
function teken() {
  const nieuw = h(maak);
  zet(wortel.waar, wortel.oud, nieuw, null, false); wortel.oud = nieuw;
  const n = [...refs, ...naloop]; refs = []; naloop = []; for (const f of n) f(); // eerst weten waar alles staat, dan pas de rest
}

const dom = (v) => (v.kind ? dom(v.kind) : v.node);
const zelfde = (a, b) => a && a.soort === b.soort && a.key === b.key;

function zet(ouder, oud, nieuw, voor, svg) {
  if (!zelfde(oud, nieuw)) { const plek = oud ? dom(oud).nextSibling : voor; if (oud) weg(oud, true); return maakAan(ouder, nieuw, plek, svg); }
  if (nieuw.soort === '#') { nieuw.node = oud.node; if (oud.tekst !== nieuw.tekst) nieuw.node.data = nieuw.tekst; return; }
  if (typeof nieuw.soort === 'function') { nieuw.haken = oud.haken; const k = reken(nieuw); zet(ouder, oud.kind, k, null, svg); nieuw.kind = k; return; }
  nieuw.node = oud.node; const s = svg || nieuw.soort === 'svg';
  eigenschappen(nieuw.node, oud.p, nieuw.p, s); reeks(nieuw.node, oud.kinderen, nieuw.kinderen, s && nieuw.soort !== 'foreignObject');
}
function maakAan(ouder, v, voor, svg) {
  if (v.soort === '#') { v.node = document.createTextNode(v.tekst); ouder.insertBefore(v.node, voor); return; }
  if (typeof v.soort === 'function') { v.haken = []; v.kind = reken(v); maakAan(ouder, v.kind, voor, svg); return; }
  const s = svg || v.soort === 'svg';
  v.node = s ? document.createElementNS(SVG, v.soort) : document.createElement(v.soort);
  eigenschappen(v.node, {}, v.p, s);
  for (const k of v.kinderen) maakAan(v.node, k, null, s);
  if (v.soort === 'select' && 'value' in v.p) v.node.value = v.p.value;
  ouder.insertBefore(v.node, voor);
  if (v.p.ref) { const n = v.node; refs.push(() => v.p.ref(n)); }
}
function reken(v) {
  const vorig = bezig; bezig = { haken: v.haken, i: 0 };
  try { return v.soort(v.p, v.kinderen) || { soort: '#', tekst: '' }; } finally { bezig = vorig; }
}
function weg(v, metDom) {
  if (v.kind) { weg(v.kind, metDom); for (const k of v.haken) k.klaar?.(); return; }
  for (const k of v.kinderen ?? []) weg(k, false);
  if (metDom) v.node.remove();
}
function reeks(ouder, oud, nieuw, svg) {
  const sleutels = new Map(); for (const o of oud) if (o.key !== undefined) sleutels.set(o.key, o);
  const over = new Set(oud); let i = 0; const paren = [];
  for (const n of nieuw) {
    let o;
    if (n.key !== undefined) o = sleutels.get(n.key); else { while (i < oud.length && (oud[i].key !== undefined || !over.has(oud[i]))) i++; o = oud[i]; if (o && !zelfde(o, n)) { // een stuk ertussen gekomen of verdwenen
      let j = i + 1; while (j < oud.length && !(over.has(oud[j]) && oud[j].key === undefined && zelfde(oud[j], n))) j++;
      o = j < oud.length && oud.length !== nieuw.length ? oud[j] : o; } }
    if (o && zelfde(o, n) && over.has(o)) { over.delete(o); paren.push([o, n]); } else paren.push([null, n]);
  }
  for (const o of over) weg(o, true);
  let plek = ouder.firstChild;
  for (const [o, n] of paren) {
    if (o) { const d = dom(o); if (d !== plek) ouder.insertBefore(d, plek); zet(ouder, o, n, null, svg); }
    else maakAan(ouder, n, plek, svg);
    plek = dom(n).nextSibling;
  }
}
function eigenschappen(node, oud, nieuw, svg) {
  for (const n of new Set([...Object.keys(oud), ...Object.keys(nieuw)])) {
    const w = nieuw[n];
    if (n === 'key' || n === 'ref') continue;
    if (n === 'value') { if (node.value !== w) node.value = w ?? ''; continue; }
    if (n === 'checked') { node.checked = !!w; continue; }
    if (w === oud[n]) continue;
    if (n.startsWith('on')) node[n.toLowerCase()] = w ?? null;
    else if (n === 'style' && typeof w === 'object') { const v = typeof oud.style === 'object' ? oud.style : {}; for (const k of new Set([...Object.keys(v), ...Object.keys(w)])) if (v[k] !== w[k]) k.startsWith('--') ? node.style.setProperty(k, w[k] ?? '') : (node.style[k] = w[k] ?? ''); }
    else if (n === 'muted' || n === 'srcObject') node[n] = w;
    else if (w === undefined || w === null || w === false) node.removeAttribute(n);
    else node.setAttribute(n, w === true ? '' : w);
  }
}

// ---- wat een onderdeel onthoudt ----

function haak(maakNieuw) { const { haken } = bezig, i = bezig.i++; return haken[i] ??= maakNieuw(); }
const anders = (a, b) => !a || a.length !== b.length || a.some((x, i) => !Object.is(x, b[i]));
/** Een eigen geheugen voor dit onderdeel. Verander je er iets in, dan wordt het scherm bijgewerkt. */
export const lokaal = (begin) => haak(() => ({ s: new Proxy(typeof begin === 'function' ? begin() : { ...begin }, { set(d, k, w) { if (!Object.is(d[k], w)) { d[k] = w; ververs(); } return true; } }) })).s;
/** Rekent iets pas opnieuw uit als deps verandert. */
export function onthoud(f, deps = []) { const k = haak(() => ({})); if (anders(k.deps, deps)) { k.w = f(); k.deps = deps; } return k.w; }
/** Doet iets nadat het scherm er staat, en opnieuw als deps verandert. Geeft f een functie terug, dan ruimt die op. */
export function effect(f, deps = []) {
  const k = haak(() => ({}));
  if (!anders(k.deps, deps)) return;
  k.deps = deps;
  naloop.push(() => { k.klaar?.(); const r = f(); k.klaar = typeof r === 'function' ? r : null; });
}
