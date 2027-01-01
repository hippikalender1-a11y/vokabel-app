// 716 Zweites Schlussbild der Spiele: statt der Katze fliegt die Rakete durch den Sternenhimmel. Die verdienten Sterne kommen ihr entgegen, sie sammelt sie ein, und sie reihen sich oben auf.
// Die Rakete steht dort, wo sie auch in der Vokabelreise fliegt – „Weiter“ blendet geradewegs in den Weiterflug über.
import { clamp, lerp, licht } from "./spielbau.js";
import { malRakete } from "./raketenmodell.js";

const hin = u => 1 - (1 - u) ** 3, weich = u => u * u * (3 - 2 * u);
export const SAMMELN = { ab: .3, abst: .17, d: .8, mitte: .1, alles: 2.2 };
/** Platz der Rakete und Fluchtpunkt wie in buehne.js (dort 390 breit gerechnet) */
export function flugMasse(W, H) { const S = W / 390, h = H / S, hor = Math.min(352, h * .45); return { S, vx: W / 2, vy: hor * S, rx: W / 2, ry: (hor + 225) * S, l: 58 * S }; }
/** Weg eines Sterns: klein aus der Ferne zur Rakete, dann im Bogen an seinen Platz; u = 0..1 */
export function sammle(u, x, y, m, i) {
  const f = m.flug, s = i || .5, nase = f.ry - f.l * .5; if (u < .5) { const v = (u / .5) ** 1.9; return { x: f.vx + s * f.l * 1.1 * Math.sin(v * Math.PI) * .8, y: lerp(f.vy, nase, v), k: lerp(.05, .75, v), w: v * 4, spur: 0 }; }
  const v = hin((u - .5) / .5), b = Math.sin(v * Math.PI) * m.r * 1.5 * (i < 0 ? -1 : 1); return { x: lerp(f.rx, x, v) + b, y: lerp(nase, y, v), k: .75 + .25 * v, w: (1 - v) * 4, spur: 1 };
}
/** Streifen, die aus dem Fluchtpunkt an der Rakete vorbeiziehen */
export function streifen(g, m, UHR, a) {
  const f = m.flug, R = Math.hypot(m.W, m.H) * .62; g.save(); g.lineCap = "round"; g.strokeStyle = "#cfe0ff";
  for (let i = 0; i < 44; i++) { const q = n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); }, w = i * 2.4, u = (UHR * (.75 + .5 * q(1)) + q(2)) % 1, l0 = R * (.05 + .95 * u ** 2.2), l1 = l0 + R * (.015 + .2 * u ** 1.6), c = Math.cos(w), n = Math.sin(w); g.globalAlpha = a * .62 * Math.sin(u * Math.PI); g.lineWidth = (.7 + 2.3 * u) * f.S; g.beginPath(); g.moveTo(f.vx + c * l0, f.vy + n * l0); g.lineTo(f.vx + c * l1, f.vy + n * l1); g.stroke(); }
  g.restore();
}
/** Rakete: kommt von unten ins Bild und bleibt an ihrem Platz; leuchtet auf, wenn sie einen Stern einsammelt (zahl Sterne) */
export function fliege(g, m, t, UHR, zahl, fort = 0) {
  const f = m.flug, e = hin(clamp((t - .05) / .7)), x = f.rx + Math.sin(UHR * 1.4) * 5 * f.S * e, y = lerp(m.H + f.l * 1.6, f.ry, e) + Math.sin(UHR * 2.1) * 3 * f.S * e - m.H * 1.5 * Math.max(0, fort - .05) ** 2; let hell = 0;
  for (let n = 0; n < zahl; n++) { const s = t - SAMMELN.ab - n * SAMMELN.abst - (n === 4 ? SAMMELN.mitte : 0) - SAMMELN.d * (n === 4 ? .62 : .5); if (s > -.04) hell = Math.max(hell, weich(clamp((s + .04) / .06)) * Math.exp(-Math.max(0, s) * 7)); }
  licht(g, x, y, f.l * 1.9, "140,170,255", .3 * e); if (hell > .02) licht(g, x, y - f.l * .3, f.l * 1.7, "255,220,130", .9 * hell);
  malRakete(g, x, y, f.l * (1.12 + .1 * hell) * (1 + .5 * (1 - e)), Math.cos(UHR * 1.4) * .1, 40);
}
