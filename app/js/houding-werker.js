// De herkenning draait apart, zodat het beeld en de opname niet haperen terwijl ze rekent.
import { Houding } from './houding.js';
let h = null;
onmessage = async ({ data: d }) => {
  try {
    if (d.soort === 'laad') { h = await Houding.maak(true, (log) => postMessage({ soort: 'log', log })); postMessage({ soort: 'klaar', gemeten: h.gemeten }); await h.tweede((log) => postMessage({ soort: 'log', log })); }
    else { const t0 = performance.now(), punten = await h.zoek(d.beeld, d.t, d.handstand), { width: breed, height: hoog } = d.beeld; d.beeld.close(); postMessage({ soort: 'punten', punten, breed, hoog, duur: performance.now() - t0 }); }
  } catch (e) { postMessage({ soort: 'fout', bij: d.soort, fout: String(e?.message ?? e) }); }
};
