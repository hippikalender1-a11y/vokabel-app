// 671 Drehende Felsen: Körper mit unregelmäßigen Flächen (große abgeschlagene Seiten, dazwischen kleine Splitter). Das Licht steht fest, der Fels dreht sich darin.
import { clamp, hsl, lerp } from "./spielbau.js";
import { nach, weg, zufall } from "./strombild.js";
import { felsFarbe } from "./stromasteroiden.js";

const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const richtung = (k, i) => { const u = zufall(k * 17.3 + i * 3.1) * 2 - 1, w = zufall(k * 7.7 + i * 5.3 + 1) * 6.283, s = Math.sqrt(1 - u * u); return [Math.cos(w) * s, Math.sin(w) * s, u]; };
/** Körper: { P: Ecken, F: Flächen [a, b, c], N: Normalen, mulden, kristall: Richtung } im Einheitsmaß */
export function felsKoerper(k) {
  const D = []; for (let i = 0; D.length < 15 && i < 400; i++) { const d = richtung(k, i); if (D.every(q => Math.hypot(...minus(q, d)) > .52)) D.push(d); }   // weit verteilte Ecken …
  for (let c = 0; c < 3; c++) { const m = richtung(k + 50, c); for (let i = 0; i < 5; i++) { const d = norm(m.map((x, j) => x + (zufall(k * 3 + c * 11 + i * 5 + j) - .5) * .75)); if (D.every(q => Math.hypot(...minus(q, d)) > .17)) D.push(d); } }   // … und drei Stellen mit kleinen Splittern
  const F = [], n = D.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) { const q = kreuz(minus(D[b], D[a]), minus(D[c], D[a])), h = mal(q, D[a]); let vor = true, hint = true; for (let e = 0; e < n && (vor || hint); e++) { if (e === a || e === b || e === c) continue; const x = mal(q, D[e]) - h; if (x > 1e-9) vor = false; if (x < -1e-9) hint = false; } if (vor) F.push([a, b, c]); else if (hint) F.push([a, c, b]); }
  const lang = [1.12 + .16 * zufall(k), .94, .84 + .12 * zufall(k + 9)], P = D.map((d, i) => { const r = .88 + .2 * zufall(k * 5 + i * 13); return d.map((x, j) => x * r * lang[j]); });
  for (let s = 0; s < 6; s++) { const e = richtung(k + 90, s), tief = .66 + .16 * zufall(k + s * 3); for (const p of P) { const x = mal(p, e) - tief; if (x > 0) for (let j = 0; j < 3; j++) p[j] -= e[j] * x; } }   // abgeschlagene Seiten: benachbarte Dreiecke liegen dann in einer Ebene und wirken wie eine große Fläche
  return { P, F, mulden: [0, 1, 2].map(i => ({ d: richtung(k + 130, i), r: .1 + .09 * zufall(k + i * 7) })) };
}
/** Drehung um die Achse a (Länge 1) um den Winkel w */
export const drehe = (a, w) => { const c = Math.cos(w), s = Math.sin(w), t = 1 - c, [x, y, z] = a; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
export const wende = (M, p) => [mal(M[0], p), mal(M[1], p), mal(M[2], p)];
const LICHT = norm([-.55, -.68, .5]), KALT = norm([.75, .6, .1]);
/** Fels mit Halbmesser r um 0/0 */
export function maleFels(g, K, M, r) {
  const Q = K.P.map(p => wende(M, p)); g.lineJoin = "round"; g.lineWidth = .8;
  for (const [a, b, c] of K.F) { const n = kreuz(minus(Q[b], Q[a]), minus(Q[c], Q[a])); if (n[2] <= 0) continue; const e = norm(n), l = clamp(mal(e, LICHT)) * .84 + clamp(mal(e, KALT)) * .24 + .07 + .05 * e[2]; g.fillStyle = g.strokeStyle = felsFarbe(l); weg(g, [Q[a], Q[b], Q[c]].map(p => [p[0] * r, p[1] * r])); g.fill(); g.stroke(); }
  for (const m of K.mulden) { const d = wende(M, m.d); if (d[2] < .35) continue; let t = 9; for (const [a, b, c] of K.F) { const n = kreuz(minus(Q[b], Q[a]), minus(Q[c], Q[a])), x = mal(n, d); if (x > 1e-6) t = Math.min(t, mal(n, Q[a]) / x); } const w = Math.atan2(d[1], d[0]), a = clamp((d[2] - .35) * 4), e = m.r * r; g.save(); g.globalAlpha = a; g.translate(d[0] * t * r, d[1] * t * r); g.rotate(w); g.scale(d[2], 1); g.rotate(-w); g.fillStyle = "rgba(255,214,226,.22)"; g.beginPath(); g.arc(e * .12, e * .16, e, 0, 7); g.fill(); g.fillStyle = nach(g, -e, -e, e, e, [0, felsFarbe(.06)], [1, felsFarbe(.42)]); g.beginPath(); g.arc(0, 0, e, 0, 7); g.fill(); g.restore(); }
}
/** drei Kristalle auf der Stelle d (gedrehte Richtung); an = 0 … 1 leuchtet */
export function maleKristall(g, d, fuss, l, h, an) {
  const q = Math.hypot(d[0], d[1]) || 1e-3, w = Math.atan2(d[1], d[0]) + Math.PI / 2, kurz = lerp(.45, 1, q); g.save(); g.translate(d[0] * fuss, d[1] * fuss); g.rotate(w);
  for (const [dx, f, s] of [[-.34, .62, -.34], [.36, .7, .32], [0, 1, 0]]) { const a = l * f * kurz, b = l * .17; g.save(); g.translate(dx * l * .5, l * .1); g.rotate(s); g.fillStyle = nach(g, 0, -a, 0, 0, [0, hsl(h, 90, lerp(34, 92, an))], [1, hsl(h + 10, 75, lerp(18, 52, an))]); weg(g, [[0, -a], [b, -a * .72], [b * .8, 0], [0, 0]]); g.fill(); g.fillStyle = nach(g, 0, -a, 0, 0, [0, hsl(h, 80, lerp(26, 80, an))], [1, hsl(h + 14, 75, lerp(13, 38, an))]); weg(g, [[0, -a], [-b, -a * .68], [-b * .8, 0], [0, 0]]); g.fill(); g.restore(); } g.restore();
}
