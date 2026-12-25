// 660 Zeichenhilfen für die Welten der Spiele (Sternschnuppen, Wendekacheln, Klingeln)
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
/** aktueller Pfad als leuchtende Linie */
export const neon = (g, h, a = 1, w = 1, s = 100) => { g.lineJoin = g.lineCap = "round"; for (const [b, al, l] of [[10, .09, 60], [5, .24, 64], [2, 1, 82]]) { g.lineWidth = b * w; g.strokeStyle = hsl(h, s, l, al * a); g.stroke(); } };
/** aktueller Pfad als leuchtende Linie mit eigenem Verlauf: f(Deckkraft) → Farbe */
export const neonF = (g, f, w = 1) => { g.lineJoin = g.lineCap = "round"; for (const [b, al] of [[10, .1], [5, .28], [2.2, 1]]) { g.lineWidth = b * w; g.strokeStyle = f(al); g.stroke(); } };
export const pfotenAbdruck = (g, x, y, s, w, f) => { g.save(); g.translate(x, y); g.rotate(w); g.scale(s, s); g.fillStyle = f; g.beginPath(); g.moveTo(0, -.05); g.bezierCurveTo(.5, -.05, .78, .42, .52, .7); g.bezierCurveTo(.3, .9, .18, .66, 0, .66); g.bezierCurveTo(-.18, .66, -.3, .9, -.52, .7); g.bezierCurveTo(-.78, .42, -.5, -.05, 0, -.05); g.fill(); for (const [a, b, r, q] of [[-.72, -.12, -.5, .22], [-.27, -.52, -.15, .25], [.27, -.52, .15, .25], [.72, -.12, .5, .22]]) { g.beginPath(); g.ellipse(a, b, q * .82, q * 1.15, r, 0, 7); g.fill(); } g.restore(); };
/** Katzenkopf als Umriss in b × h (Ohren oben), Mitte bei 0/0 */
export function katzenkopf(g, b, h, ohr = .23) {
  const x = b / 2, y = h / 2, o = h * ohr, t = -y + o; g.beginPath(); g.moveTo(-x, t + o * .75); g.lineTo(-x * .93, -y + o * .22); g.quadraticCurveTo(-x * .89, -y - o * .04, -x * .75, -y + o * .1); g.lineTo(-x * .42, t - o * .06); g.quadraticCurveTo(0, t - o * .24, x * .42, t - o * .06); g.lineTo(x * .75, -y + o * .1); g.quadraticCurveTo(x * .89, -y - o * .04, x * .93, -y + o * .22); g.lineTo(x, t + o * .75);
  g.bezierCurveTo(x * 1.03, y * .5, x * .94, y, x * .55, y); g.lineTo(-x * .55, y); g.bezierCurveTo(-x * .94, y, -x * 1.03, y * .5, -x, t + o * .75); g.closePath();
}
/** Achteck mit abgeschrägten Ecken */
export const achteck = (b, h, e) => [[-b / 2 + e, -h / 2], [b / 2 - e, -h / 2], [b / 2, -h / 2 + e], [b / 2, h / 2 - e], [b / 2 - e, h / 2], [-b / 2 + e, h / 2], [-b / 2, h / 2 - e], [-b / 2, -h / 2 + e]];
/** Wolkenbank aus Kreisen [x, y, r]: eine zusammenhängende Fläche mit hellem Saum oben. saum/fuell = Füllungen, unten = bis wohin sie reicht */
export function wolkenbank(g, L, saum, fuell, unten, dick = 3) {
  for (const [f, d, k] of [[saum, 0, 0], [fuell, dick, dick]]) { g.fillStyle = f; g.beginPath(); for (const [x, y, r] of L) { g.moveTo(x + r - k, y + d); g.arc(x, y + d, Math.max(1, r - k * .6), 0, 7); } if (unten != null) { const xs = L.map(q => q[0]), a = Math.min(...xs), b = Math.max(...xs), y = L.reduce((s, q) => s + q[1], 0) / L.length; g.rect(a, y + d, b - a, Math.max(0, unten - y)); } g.fill(); }
}
