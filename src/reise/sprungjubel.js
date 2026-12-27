// 685 Katzensprung, richtige Antwort: die Scholle unter der Katze leuchtet auf, ein Lichtring läuft über sie hinweg, Sterne steigen auf. Dazu im Wechsel eines von dreien:
// Kristalle aus Licht wachsen am Rand, eine Lichtsäule steigt auf oder Strahlen drehen sich hinter dem Fels. Alles schwillt weich an, nichts blitzt über den ganzen Schirm.
import { clamp, hsl, licht } from "./spielbau.js";
import { funkel, nach, weg, zufall } from "./strombild.js";

export const JUBEL = ["kristalle", "saeule", "strahlen"], JUBEL_S = 1.7;
/** Stärke des Leuchtens nach t Sekunden: rasch, aber weich an, langsam aus */
export const staerke = t => t < 0 || t >= JUBEL_S ? 0 : Math.sin(clamp(t / .22) * Math.PI / 2) * (1 - clamp((t - .45) / (JUBEL_S - .45))) ** 1.6;
/** hinter der Scholle, Ursprung = Mitte ihrer Oberseite; b breit, k Maßstab */
export function jubelHinten(g, b, k, art, t) {
  const e = staerke(t); if (!e) return; g.save(); g.translate(0, 18 * k); g.scale(1, .72); licht(g, 0, 0, b * 1.05, "255,214,120", .95 * e); g.restore();
  if (art === "strahlen") { g.save(); g.translate(0, 14 * k); g.rotate(t * .35); const r = b * (.7 + .45 * clamp(t / .5)), v = g.createRadialGradient(0, 0, b * .2, 0, 0, r); v.addColorStop(0, `rgba(255,236,170,${.7 * e})`); v.addColorStop(1, "rgba(255,220,140,0)"); g.fillStyle = v; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const w = i % 2 ? .07 : .13; weg(g, [[0, 0], [Math.cos(-w) * r, Math.sin(-w) * r], [Math.cos(w) * r, Math.sin(w) * r]]); g.fill(); } g.restore(); }
  if (art === "saeule") { const h = 230 * k * Math.sin(clamp(t / .45) * Math.PI / 2); for (const [f, a] of [[.43, .22], [.32, .26], [.2, .34]]) { g.fillStyle = nach(g, 0, 0, 0, -h, [0, `rgba(255,232,160,${a * e})`], [1, "rgba(255,232,160,0)"]); weg(g, [[-b * f, 0], [-b * f * 1.18, -h], [b * f * 1.18, -h], [b * f, 0]]); g.fill(); } }
}
/** auf der Scholle (vor dem Fels, hinter der Katze); bild = vorgemalter Fels, h Farbton */
export function jubelVorn(g, b, k, art, t, bild, h) {
  const e = staerke(t); if (!e) return; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = .62 * e; g.drawImage(bild, -bild.mx, -bild.my, bild.b, bild.h); g.restore();
  for (const ab of [0, .2]) { const u = clamp((t - ab) / .85); if (!u || u === 1) continue; const q = 1 - (1 - u) ** 2, r = b * (.2 + .52 * q); for (const [w, a] of [[9, .22], [3, .85]]) { g.strokeStyle = `rgba(255,240,190,${a * (1 - u)})`; g.lineWidth = w * k * (1 - .5 * u); g.beginPath(); g.ellipse(0, 0, r, r * .17, 0, 0, 7); g.stroke(); } }
  if (art === "kristalle") for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, x = s * b * (.5 - .055 * (i >> 1)), u = clamp((t - .04 * i) / .32), gr = (u < 1 ? 1.12 * Math.sin(u * Math.PI * .6) : 1.065) * clamp((JUBEL_S - t) / .5), l = (44 - 7 * (i >> 1)) * k * gr, w = 5.5 * k * gr; if (l <= .5) continue; g.save(); g.translate(x, 3 * k); g.rotate(s * (.5 - .13 * (i >> 1))); licht(g, 0, -l * .5, l * .9, "255,225,150", .5 * e); g.fillStyle = "#fff6d2"; weg(g, [[0, -l], [-w, -l * .66], [-w * .6, 0], [0, 0]]); g.fill(); g.fillStyle = hsl(h + 30, 95, 78); weg(g, [[0, -l], [w, -l * .66], [w * .6, 0], [0, 0]]); g.fill(); g.restore(); }
  for (let i = 0; i < 9; i++) { const u = (t - .07 * i) / (.8 + .4 * zufall(i + 3)); if (u <= 0 || u >= 1) continue; const x = (zufall(i * 7 + 1) - .5) * b * 1.05 + Math.sin(u * 4 + i) * 7 * k; funkel(g, x, -4 * k - (60 + 80 * zufall(i + 20)) * k * (1 - (1 - u) ** 2), (8 + 8 * zufall(i + 40)) * k, Math.sin(u * Math.PI), "255,240,190"); }
}
