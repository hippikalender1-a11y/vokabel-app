// 595 Gemeinsames der Minispiele: Leinwand mit Takt und Größe, umbrechender Text, Frage-Schild, Endbild, Sternenhimmel.
export const SCHRIFT = "system-ui,-apple-system,'Segoe UI',sans-serif";
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export const rnd = n => Math.floor(Math.random() * n);
export const mische = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const KOPF_Y = 62, KOPF_H = 50;   // Frage-Schild unter der Kopfzeile der Reise

/** Leinwand: zeichne(dt) je Bild, groesse(W, H) bei jeder Größenänderung; stop() beendet */
export function starteLeinwand(cv, { groesse, zeichne }) {
  const g = cv.getContext("2d"); let lauf = true, alt = performance.now();
  const messen = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = r.width || 390, H = r.height || 780;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); groesse(W, H); };
  messen(); addEventListener("resize", messen);
  const bild = jetzt => { if (!lauf) return; const dt = Math.min(.05, Math.max(0, (jetzt - alt) / 1000)); alt = jetzt; zeichne(dt); requestAnimationFrame(bild); };
  return { los: () => requestAnimationFrame(bild), stop: () => { lauf = false; removeEventListener("resize", messen); } };
}
/** Klick-/Zieh-Ereignisse mit Koordinaten auf der Leinwand; Rückgabe meldet wieder ab */
export function hoereZeiger(cv, { ab, bew, los }) {
  const p = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e]; };
  const l = [["pointerdown", e => ab?.(...p(e))], ["pointermove", e => bew?.(...p(e))], ["pointerup", e => los?.(true, ...p(e))], ["pointercancel", e => los?.(false, ...p(e))]];
  l.forEach(([n, f]) => cv.addEventListener(n, f)); return () => l.forEach(([n, f]) => cv.removeEventListener(n, f));
}
/** Text mittig in ein Feld: so groß wie möglich, bricht an Leerzeichen um, bevor er zu klein wird */
export function textFeld(g, t, x, y, maxW, maxH, fs, farbe = "#fff", gewicht = 800) {
  const woerter = String(t).split(/\s+/); let zeilen = [String(t)], f = fs;
  for (; f >= 8; f -= .5) {
    g.font = `${gewicht} ${f}px ${SCHRIFT}`; zeilen = [];
    for (const w of woerter) { const z = zeilen.length ? zeilen[zeilen.length - 1] + " " + w : w; if (zeilen.length && g.measureText(z).width <= maxW) zeilen[zeilen.length - 1] = z; else zeilen.push(w); }
    if (zeilen.every(z => g.measureText(z).width <= maxW) && zeilen.length * f * 1.12 <= maxH) break;
  }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe;
  zeilen.forEach((z, i) => g.fillText(z, x, y + (i - (zeilen.length - 1) / 2) * f * 1.12));
  g.textBaseline = "alphabetic"; return Math.max(...zeilen.map(z => g.measureText(z).width));
}
export function schild(g, x, y, b, h, r, fuell, rand, breite = 2) { g.fillStyle = fuell; g.strokeStyle = rand; g.lineWidth = breite; g.beginPath(); g.roundRect(x, y, b, h, r); g.fill(); g.stroke(); }
/** Fortschrittspunkte unter dem Frage-Schild; farbe(i) */
export function punkte(g, W, n, farbe) { for (let i = 0; i < n; i++) { g.fillStyle = farbe(i); g.beginPath(); g.arc(W / 2 + (i - (n - 1) / 2) * 13, KOPF_Y + KOPF_H + 10, 3.2, 0, 7); g.fill(); } }
export const machSterne = n => Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: .4 + Math.random() ** 3 * 1.6, a: .25 + Math.random() * .55, ph: Math.random() * 6.3 }));
export function sterneMalen(g, W, H, liste, UHR, dampf = () => 1) { for (const s of liste) { g.globalAlpha = s.a * (.7 + .3 * Math.sin(UHR * 1.6 + s.ph)) * dampf(s.y); g.fillStyle = "#fff"; g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill(); } g.globalAlpha = 1; }
/** „Geschafft!“ mit Sternen und „Weiter“; u = Einblenden 0..1. Ergebnis: Höhe des Knopfs */
export function endeBild(g, W, H, u, sterne) {
  g.fillStyle = `rgba(5,7,25,${.75 * u})`; g.fillRect(0, 0, W, H); g.globalAlpha = u; const y = H * .38;
  textFeld(g, "Geschafft!", W / 2, y, W - 40, 60, 30, "#fff", 900); if (sterne) textFeld(g, sterne, W / 2, y + 44, W - 40, 40, 23, "#ffd76a", 700);
  g.fillStyle = "#7c6bff"; g.beginPath(); g.roundRect(W / 2 - 80, y + 78, 160, 44, 22); g.fill(); textFeld(g, "Weiter", W / 2, y + 101, 140, 40, 17, "#fff", 700); g.globalAlpha = 1; return y + 100;
}
