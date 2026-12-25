// 660 Zeichenhilfen für die Welten der Sternschnuppen (Sternbilder, Asteroiden, Raketen)
import { SCHRIFT, hsl } from "./spielbau.js";
import { licht, tonRgb } from "./spielrahmen.js";

export const nach = (g, x0, y0, x1, y1, ...f) => { const v = g.createLinearGradient(x0, y0, x1, y1); f.forEach(([s, c]) => v.addColorStop(s, c)); return v; };
export const himmel = (g, m, ...f) => { g.fillStyle = nach(g, 0, 0, 0, m.H, ...f); g.fillRect(0, 0, m.W, m.H); };
export const zufall = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
/** schräge Bahn von ganz außerhalb des Bildes: d = 1 von links oben, −1 von rechts oben. SPUR = Ort unter dem Schild (Anteil der Breite, 0 = Mitte) */
const NEIGUNG = .43, SPUR = [-.42, -.05, -.24, .11];
export function bahn(m, s, u, d) {
  const vor = d * (m.bb * (SPUR[s.i % 4] + (zufall(s.i * 3 + 1) - .5) * .07) ), y = -56 + u * (m.boden + 56), x = m.W / 2 + vor + d * (y - 144) * NEIGUNG, l = Math.hypot(1, NEIGUNG), seite = d * (x - m.W / 2);
  return { d, x, y, rx: -d * NEIGUNG / l, ry: -1 / l, aus: y >= m.boden || seite > m.W / 2 - m.b * .2, raus: y > m.H + 190 || seite > m.W / 2 + m.b / 2 + 90 };
}
/** zwei bis drei parallele Lichtstrahlen, die an der Oberkante ansetzen */
export function strahlen(g, m, o, h, oben, L0 = 165) {
  const L = L0; for (const [x, b, l, a] of [[-.06, 24, 1, .9], [-.27, 13, .82, .7], [.13, 6, .55, .45]]) {
    const X = o.d * x * m.b, ex = X + o.rx * L * l, ey = oben + o.ry * L * l; g.fillStyle = nach(g, X, oben, ex, ey, [0, hsl(h, 100, 84, a)], [.3, hsl(h, 95, 68, a * .55)], [1, hsl(h, 95, 60, 0)]);
    g.beginPath(); g.moveTo(X - b / 2, oben + 3); g.lineTo(ex - b * .32, ey); g.lineTo(ex + b * .32, ey); g.lineTo(X + b / 2, oben + 3); g.fill();
  }
  g.save(); g.translate(-o.d * .1 * m.b, oben + 2); g.scale(1, .32); licht(g, 0, 0, m.b * .36, tonRgb(h), .9); g.restore();
}
/** Stern mit vier feinen Strahlen */
export function funkel(g, x, y, r, a, c = "255,255,255") { licht(g, x, y, r * .5, "150,200,255", a * .7); for (const [w, h] of [[r, r * .07], [r * .07, r]]) { const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${c},${a})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); } }
export const weg = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
/** heller Text mit weichem Schatten, eine Größe je Wort */
export function hellText(g, s, t, b, max = 25) { s.gr ||= (() => { let f = max; for (; f > 11; f -= .5) { g.font = `800 ${f}px ${SCHRIFT}`; if (g.measureText(t).width <= b) break; } return f; })(); g.font = `800 ${s.gr}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(3,3,28,.65)"; g.fillText(t, 0, 3.5); g.fillStyle = "#fff"; g.fillText(t, 0, 1); g.textBaseline = "alphabetic"; }
export const sechseck = (b, h) => [[-b / 2, 0], [-b / 2 + h * .48, -h / 2], [b / 2 - h * .48, -h / 2], [b / 2, 0], [b / 2 - h * .48, h / 2], [-b / 2 + h * .48, h / 2]];
