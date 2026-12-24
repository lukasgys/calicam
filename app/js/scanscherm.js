// De code van een vriend scannen met de camera. Er wordt niets opgenomen of verstuurd.
import { h, K, T, Rond, effect, onthoud } from './stijl.js';
import { tt } from './taal.js';
import { leesQr } from './qr.js';
import { logboek } from './kluis.js';
export function Scannen({ terug, gelezen, mis }) {
  const r = onthoud(() => ({ v: null }));
  effect(() => {
    let leeft = true, s = null, t = 0; const d = document.createElement('canvas'), c = d.getContext('2d', { willReadFrequently: true });
    const kijk = () => { if (!leeft) return; const v = r.v; if (v?.videoWidth) { const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); d.width = Math.round(v.videoWidth * k); d.height = Math.round(v.videoHeight * k); c.drawImage(v, 0, 0, d.width, d.height); let u = null; try { u = leesQr(c.getImageData(0, 0, d.width, d.height)); } catch (e) { logboek.schrijf(`scan: ${e?.message}`); } if (u) return gelezen(u); } t = setTimeout(kijk, 160); };
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }).then(async (x) => { if (!leeft) return x.getTracks().forEach((y) => y.stop()); s = x; r.v.srcObject = x; await r.v.play().catch(() => {}); kijk(); }, (e) => { logboek.schrijf(`scan: ${e?.name}`); if (leeft) mis(); });
    return () => { leeft = false; clearTimeout(t); s?.getTracks().forEach((x) => x.stop()); };
  });
  return h('div', { style: 'position:absolute;inset:0;background:#000;overflow:hidden' }, h('video', { ref: (n) => { r.v = n; }, muted: true, playsinline: true, autoplay: true, style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover' }),
    h('div', { style: `position:absolute;left:50%;top:46%;width:min(66vw,280px);aspect-ratio:1;transform:translate(-50%,-50%);border:4px solid ${K.krijt};border-radius:12px;box-shadow:0 0 0 200vmax rgba(0,0,0,.45)` }), Rond('terug', tt('Terug', 'Back'), terug, 'position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px'),
    h('div', { style: 'position:absolute;left:20px;right:20px;bottom:calc(48px + env(safe-area-inset-bottom))' }, T(tt('Richt op de code op de telefoon van je vriend', "Point at the code on your friend's phone"), { d: 600, mid: true })));
}
