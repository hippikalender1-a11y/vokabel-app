// 716 Weiche Übergänge zur Vokabelreise: das letzte Bild (Startrampe, Schlussbild eines Spiels) liegt kurz über der neuen Seite und löst sich auf.
// 718: es steht dabei nicht still – die alte Leinwand malt unsichtbar weiter, hier wird jedes Bild von ihr übernommen: die Rakete fliegt weiter, bis nichts mehr zu sehen ist.
// Die Seite darunter ruft loese(), sobald sie malt; die alte Seite gibt ihr stop() über laufWeiter() ab.
let wartet = null, zeigt = null;
const ruhig = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** cv = gerade gezeigte Leinwand; dauer in ms; zoom = so weit wächst das alte Bild; um = Mitte des Wachsens */
export function haltFest(cv, { dauer = 620, zoom = 1.16, um = "50% 50%" } = {}) {
  if (!cv?.width || !document.body) return; zeigt?.weg(); const r = cv.getBoundingClientRect(), c = document.createElement("canvas"), g = c.getContext("2d"); let id = 0;
  const male = () => { if (!cv.width) return; if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } else g.clearRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0); }, takt = () => { id = requestAnimationFrame(takt); male(); };
  male(); if (!ruhig()) id = requestAnimationFrame(takt);
  c.dataset.ueberblenden = ""; c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:70;pointer-events:none;transform-origin:${um};`; document.body.append(c);
  const w = { c, cv, dauer, zoom: ruhig() ? 1 : zoom, stop: null, weg() { if (zeigt !== w) return; zeigt = null; if (wartet === w) wartet = null; clearTimeout(w.uhr); cancelAnimationFrame(id); w.stop?.(); c.remove(); c.width = 0; } };
  w.uhr = setTimeout(loese, 1500); wartet = zeigt = w;   // kommt keine neue Seite, geht es trotzdem weiter
}
/** beim Verlassen der alten Seite statt stop(): malt ihre Leinwand noch in der Überblendung, hört sie erst danach auf */
export function laufWeiter(cv, stop) { if (cv && zeigt?.cv === cv) zeigt.stop = stop; else stop(); }
export function loese() {
  const w = wartet; if (!w) return; wartet = null; clearTimeout(w.uhr);
  if (!w.c.animate) { w.weg(); return; } const a = w.c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `scale(${w.zoom})` }], { duration: w.dauer, easing: "cubic-bezier(.3,.1,.5,1)", fill: "forwards" }); a.onfinish = a.oncancel = () => w.weg(); setTimeout(() => w.weg(), w.dauer + 400);
}
