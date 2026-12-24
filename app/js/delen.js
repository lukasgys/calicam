// Een bestand of tekst doorgeven aan een andere app. Kan de browser dat niet, dan bewaren we het bestand gewoon.
import { logboek } from './kluis.js';
/** Geeft 'klaar', 'gesloten' of 'tik' terug. Bij tik wil de telefoon dat je eerst nog eens tikt. */
export async function stuurBestand(blob, naam, soort) {
  const f = new File([blob], naam, { type: soort });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'klaar'; } catch (e) { if (e?.name === 'AbortError') return 'gesloten'; if (e?.name === 'NotAllowedError') return 'tik'; logboek.schrijf(`delen lukte niet: ${e?.name}`); } }
  const u = URL.createObjectURL(f), a = Object.assign(document.createElement('a'), { href: u, download: naam }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return 'klaar';
}
export async function stuurTekst(text) { if (navigator.share) { try { await navigator.share({ text }); return 'klaar'; } catch (e) { if (e?.name === 'AbortError') return 'gesloten'; } } try { await navigator.clipboard.writeText(text); return 'kopie'; } catch { return 'mis'; } }
