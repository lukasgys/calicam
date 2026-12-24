// Onthoudt welk scherm er staat en laat de terugknop van de browser doen wat je verwacht.
import { effect, onthoud, ververs } from './beeld.js';
const haken = []; let slot = false;
export const nav = {
  /** De stapel schermen: [{ s: naam, ...gegevens }]. Het laatste staat in beeld. */
  pad: [{ s: 'Kiezen' }], naGa: null,
  get hier() { return nav.pad.at(-1); },
  ga(pad) { nav.pad = pad.map((x) => (typeof x === 'string' ? { s: x } : x)); nav.naGa?.(); hou(); ververs(); },
  naar(s, gegevens) { nav.ga([...nav.pad, { s, ...gegevens }]); },
  terug() { nav.ga(nav.pad.length > 1 ? nav.pad.slice(0, -1) : ['Kiezen']); },
  begin() { nav.ga(['Kiezen']); },
};
/** De terugknop of het vegen van de rand: eerst een open venster, dan het scherm. */
function terugtik() { const f = haken.at(-1); if (f) f(); else if (nav.stop?.()) { /* de training is gestopt */ } else if (nav.pad.length > 1) nav.terug(); }
/** Zolang er iets is om naar terug te gaan, staat er een extra plek in de geschiedenis. */
function hou() { if (!slot && (nav.pad.length > 1 || haken.length)) { slot = true; history.pushState({ cc: 1 }, ''); } }
export function luister() { if (history.state?.cc) slot = true; addEventListener('popstate', () => { slot = false; terugtik(); hou(); }); }
/** Zolang aan waar is, gaat terug eerst hierheen. */
export function vangTerug(aan, f) { const k = onthoud(() => ({})); k.f = f; effect(() => { if (!aan) return undefined; const g = () => k.f(); haken.push(g); hou(); return () => { const i = haken.indexOf(g); if (i >= 0) haken.splice(i, 1); }; }, [!!aan]); }
