// Het klokje en de stem die meetelt. Tijdens een oefening zie je het scherm meestal niet.
import { Taal } from './taal.js';
import { logboek } from './kluis.js';
const RITME = 44100, STEMRITME = 24000;
let ac = null, begin = null, einde = null, bezig = null, map = '', woorden = {}, laden = null;
const wachters = new Set();

/** Een zacht klokje: twee tonen na elkaar die vanzelf uitsterven. */
function klokje(eerst, dan, hard = .22) {
  const lang = .6, noot = (hz, t) => (t < 0 ? 0 : Math.min(1, t / .012) * Math.exp(-t * 8) * (Math.sin(2 * Math.PI * hz * t) + .2 * Math.sin(4 * Math.PI * hz * t)));
  const g = new Float32Array(lang * RITME).map((_, i) => { const t = i / RITME; return (.8 * noot(eerst, t) + noot(dan, t - .13)) * Math.min(1, (lang - t) / .05); }), top = g.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
  const b = ac.createBuffer(1, g.length, RITME); b.copyToChannel(g.map((x) => x / top * hard), 0); return b;
}
function speel(b) { if (!b || !ac) return null; const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(); return s; }

async function laad() {
  const wil = Taal.engels ? 'stem-en' : 'stem'; if (wil === map) return laden;
  map = wil;
  return laden = (async () => {
    try {
      const b = await (await fetch(new URL(`../stem/${wil}.bin`, import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(0, true), lijst = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), nieuw = {};
      for (const [naam, [plek, lang]] of Object.entries(lijst)) { const s = new Int16Array(b.slice(4 + n + plek, 4 + n + plek + lang)); const a = ac.createBuffer(1, s.length, STEMRITME); a.copyToChannel(Float32Array.from(s, (x) => x / 32768), 0); nieuw[naam] = a; }
      if (map === wil) { woorden = nieuw; logboek.schrijf(`${wil} klaar, ${Object.keys(nieuw).length} zinnen`); }
    } catch (e) { map = ''; logboek.schrijf(`FOUT stem: ${e}`); }
  })();
}

export const Stem = {
  /** Safari laat pas geluid toe als je iets aantikt. Roep dit dus op bij een tik. */
  wek() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* dan volgt het geluid de stille stand */ }
    if (!ac) { ac = new (window.AudioContext ?? window.webkitAudioContext)(); begin = klokje(659.3, 987.8); einde = klokje(784, 523.3); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    return laad();
  },
  start() { speel(begin); }, stop() { speel(einde); },
  /** Na 60 zijn enkel ronde getallen opgenomen. Voor de andere blijft het stil. Met wacht praat de stem niet door het klokje. */
  zeg(naam, wacht = 0) {
    Stem.laatste = naam; const doe = async () => { await laad(); const b = woorden[naam]; if (!b) return; try { bezig?.stop(); } catch { /* al gedaan */ } bezig = speel(b); };
    if (!ac) return; if (!wacht) return void doe(); const id = setTimeout(() => { wachters.delete(id); doe(); }, wacht); wachters.add(id);
  },
  stil() { for (const id of wachters) clearTimeout(id); wachters.clear(); try { bezig?.stop(); } catch { /* al gedaan */ } },
};
