// 716 Weiche Übergänge zur Vokabelreise: das letzte Bild (Startrampe, Schlussbild eines Spiels) liegt kurz über der neuen Seite und löst sich auf.
// Es wächst dabei weiter in Flugrichtung, darunter ist die Rakete schon in voller Fahrt. Die Seite darunter ruft loese(), sobald sie malt.
let wartet = null;
const ruhig = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** cv = gerade gezeigte Leinwand; dauer in ms; zoom = so weit wächst das alte Bild; um = Mitte des Wachsens */
export function haltFest(cv, { dauer = 620, zoom = 1.16, um = "50% 50%" } = {}) {
  if (!cv?.width || !document.body) return; loese(); const r = cv.getBoundingClientRect(), c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; c.getContext("2d").drawImage(cv, 0, 0);
  c.dataset.ueberblenden = ""; c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:70;pointer-events:none;transform-origin:${um};`; document.body.append(c);
  wartet = { c, dauer, zoom: ruhig() ? 1 : zoom, uhr: setTimeout(loese, 1500) };   // kommt keine neue Seite, geht es trotzdem weiter
}
export function loese() {
  const w = wartet; if (!w) return; wartet = null; clearTimeout(w.uhr); const weg = () => { w.c.remove(); w.c.width = 0; };
  if (!w.c.animate) { weg(); return; } const a = w.c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `scale(${w.zoom})` }], { duration: w.dauer, easing: "cubic-bezier(.3,.1,.5,1)", fill: "forwards" }); a.onfinish = a.oncancel = weg; setTimeout(weg, w.dauer + 400);
}
