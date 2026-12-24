// Stuurt beelden naar de herkenning. Lukt dat niet apart (oudere iPhones), dan rekent ze mee in het scherm zelf.
let een = null;
/** Laadt de herkenning een keer en houdt ze. Geeft { zoek(bron, t, handstand) } die { punten, breed, hoog } teruggeeft. */
export const haalKijker = (log) => (een ??= maak(log).catch((e) => { een = null; throw e; }));

async function maak(log) {
  const doek = {}, klein = (bron) => {
    const b = bron.videoWidth ?? bron.width, h = bron.videoHeight ?? bron.height, s = Math.min(1, 640 / Math.max(b, h)), w = Math.round(b * s), k = Math.round(h * s);
    if (doek.d?.width !== w || doek.d?.height !== k) { doek.d = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, k) : Object.assign(document.createElement('canvas'), { width: w, height: k }); doek.c = doek.d.getContext('2d'); }
    doek.c.drawImage(bron, 0, 0, w, k); return doek.d;
  };
  try {
    const w = new Worker(new URL('./houding-werker.js', import.meta.url), { type: 'module' }); let wacht = null;
    const vraag = (d, over) => new Promise((ok, mis) => { wacht = { ok, mis }; w.postMessage(d, over); });
    w.onmessage = ({ data: d }) => { if (d.soort === 'log') return log(d.log); const x = wacht; wacht = null; if (d.soort === 'fout') x?.mis(new Error(d.fout)); else x?.ok(d); };
    w.onerror = (e) => { e.preventDefault?.(); wacht?.mis(new Error(e.message || 'werker start niet')); wacht = null; };
    let klaar; try { klaar = await vraag({ soort: 'laad' }); } catch (e) { w.terminate(); throw e; }
    return { apart: true, gemeten: klaar.gemeten, zoek: (bron, t, handstand) => { const beeld = klein(bron).transferToImageBitmap(); return vraag({ soort: 'zoek', beeld, t, handstand }, [beeld]); } };
  } catch (e) {
    log(`herkenning apart lukt niet: ${e.message}`);
    const { Houding } = await import('./houding.js'), h = await Houding.maak(false, log);
    return { apart: false, gemeten: h.gemeten, zoek: async (bron, t, handstand) => { const b = klein(bron), t0 = performance.now(); return { punten: await h.zoek(b, t, handstand), breed: b.width, hoog: b.height, duur: performance.now() - t0 }; } };
  }
}
