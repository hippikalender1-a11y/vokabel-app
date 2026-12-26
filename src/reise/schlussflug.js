// 677 Flugbahnen der Katze ins Schlussbild: glatte Raumkurven [x, y, Größe], nach Weglänge abgeflogen (sanft los, gleichmäßig, lang ausrollen).
// P = Stützpunkte eines natürlichen kubischen Splines (x als Anteil der Breite, Mitte .5; y als Anteil der Höhe; Größe als Anteil der Endgröße); K = zwei Griffpunkte
// einer Bezierkurve. Anfang (Platz der Katze im Spiel) und Ende (Mitte) kommen dazu; s = Dauer in Sekunden; dreh "bahn" = Kopf voran, sonst legt sie sich in die Kurve.
import { clamp, lerp } from "./spielbau.js";

const PI = Math.PI, weich = u => u * u * (3 - 2 * u);
export const BAHNEN = {
  // vom Nutzer eingezeichnet: EIN durchgehender Bogen von unten links weit nach rechts und zur Mitte, keine Gegenkurve
  bogen: { s: 1.9, dreh: "kurve", K: [[.758, .840], [.911, .395]] },
  umkreisen: { s: 3, dreh: "kurve", P: [[.3, .6, .6], [.66, .5, .95], [.87, .35, .74], [.66, .2, .5], [.32, .19, .48], [.14, .32, .68], [.34, .425, 1.02]] },
  slalom: { s: 2.7, dreh: "kurve", P: [[.42, .81, .4], [.72, .745, .46], [.77, .655, .52], [.52, .59, .6], [.26, .53, .7], [.19, .43, .8], [.32, .345, .92]] },
  ausDerFerne: { s: 3, dreh: "kurve", P: [[.46, .66, .27], [.77, .44, .15], [.84, .24, .085], [.66, .115, .062], [.38, .13, .085], [.2, .25, .2], [.25, .385, .52], [.43, .39, .9]] },
  looping: { s: 2.9, dreh: "bahn", P: [[.3, .66, .46], [.62, .55, .56], [.82, .4, .62], [.72, .235, .62], [.44, .19, .62], [.24, .31, .68], [.33, .45, .8], [.53, .46, .92]] },
};
/** natürlicher kubischer Spline durch y an den Stellen x */
function spline(x, y) {
  const n = x.length - 1, h = [], a = [], l = [1], mu = [0], z = [0], c = Array(n + 1).fill(0), b = [], d = []; for (let i = 0; i < n; i++) h[i] = x[i + 1] - x[i];
  for (let i = 1; i < n; i++) { a[i] = 3 / h[i] * (y[i + 1] - y[i]) - 3 / h[i - 1] * (y[i] - y[i - 1]); l[i] = 2 * (x[i + 1] - x[i - 1]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (a[i] - h[i - 1] * z[i - 1]) / l[i]; }
  for (let j = n - 1; j >= 0; j--) { c[j] = z[j] - mu[j] * c[j + 1]; b[j] = (y[j + 1] - y[j]) / h[j] - h[j] * (c[j + 1] + 2 * c[j]) / 3; d[j] = (c[j + 1] - c[j]) / (3 * h[j]); }
  return t => { let j = 0; while (j < n - 1 && t > x[j + 1]) j++; const q = t - x[j]; return y[j] + q * (b[j] + q * (c[j] + q * d[j])); };
}
const glaette = (l, weit) => { const n = l.length; return l.map((_, i) => { let s = 0, g = 0; for (let k = -weit; k <= weit; k++) { const w = Math.exp(-4.5 * (k / weit) ** 2), j = clamp(i + k, 0, n - 1); s += l[j] * w; g += w; } return s / g; }); };
const N = 480, vorrat = new Map();
/** Bahn einmal ausrechnen: N + 1 Lagen gleichmäßig über die Flugzeit */
function rechne(art, V, G, m) {
  const B = BAHNEN[art], E = Math.min(m.W, 620), zp = ([x, y, r = 1]) => [m.cx + (x - .5) * E, y * m.H, Math.max(1.2, r * G[2])], hoch = V[1] < m.H * .62, P = (B.P || []).map(([x, y, r]) => zp([hoch && V[0] < m.cx ? 1 - x : x, y, r]));
  // Startet die Katze schon oben im Bild (Leitungen, Sudoku, Flagge), entfallen die ersten Punkte, solange sie dort hart wenden müsste; steht sie links, fliegt sie spiegelverkehrt
  while (hoch && P.length > 3 && ((P[0][0] - V[0]) * (P[1][0] - P[0][0]) + (P[0][1] - V[1]) * (P[1][1] - P[0][1]) < 0 || Math.hypot(P[0][0] - V[0], P[0][1] - V[1]) < E * .2)) P.shift();
  const Q = [V, ...P, G], k = [0], abst = (a, b) => Math.hypot((a[0] - b[0]) / m.e, (a[1] - b[1]) / m.e, .13 * Math.log(a[2] / b[2]));
  for (let i = 1; i < Q.length; i++) k.push(k[i - 1] + Math.sqrt(abst(Q[i], Q[i - 1]))); const X = spline(k, Q.map(q => q[0])), Y = spline(k, Q.map(q => q[1])), R = spline(k, Q.map(q => Math.log(q[2]))), ende = k.at(-1);
  const M = 1600, C = B.K?.map(zp), bez = (u, i) => (1 - u) ** 3 * V[i] + 3 * u * (1 - u) ** 2 * C[0][i] + 3 * u * u * (1 - u) * C[1][i] + u ** 3 * G[i];
  if (C && hoch) C[0] = [Math.max(C[0][0], V[0] + E * .15), V[1] + m.H * .03];
  const F = Array.from({ length: M + 1 }, (_, i) => { if (C) { const u = i / M; return [bez(u, 0), bez(u, 1), V[2] * (G[2] / V[2]) ** u]; } const t = ende * i / M; return [X(t), Y(t), Math.exp(R(t))]; }), L = [0]; for (let i = 1; i <= M; i++) L.push(L[i - 1] + abst(F[i], F[i - 1]));
  // Tempo über die Zeit: weich anfahren, gleichmäßig, lang und weich ausrollen
  const T = [0]; for (let i = 1; i <= N; i++) { const u = (i - .5) / N; T.push(T[i - 1] + weich(clamp(u / .24)) * weich(clamp((1 - u) / .42))); }
  let j = 0; const S = T.map(x => { const z = x / T[N] * L[M]; while (j < M - 1 && L[j + 1] < z) j++; const q = clamp((z - L[j]) / (L[j + 1] - L[j] || 1)); return [0, 1, 2].map(i => lerp(F[j][i], F[j + 1][i], q)); });
  const vx = S.map((_, i) => (S[Math.min(N, i + 1)][0] - S[Math.max(0, i - 1)][0]) / m.e * N / 2 / B.s), vy = S.map((_, i) => (S[Math.min(N, i + 1)][1] - S[Math.max(0, i - 1)][1]) / m.e * N / 2 / B.s); let w;
  if (B.dreh === "bahn") {   // Kopf voran: Richtung ohne Sprung mitzählen, am Ende wieder aufrecht
    let alt = null; w = vx.map((x, i) => { if (Math.hypot(x, vy[i]) < .02) return alt; let a = Math.atan2(x, -vy[i]); if (alt != null) while (Math.abs(a - alt) > PI) a += a < alt ? 2 * PI : -2 * PI; return alt = a; }); const erst = w.find(x => x != null); w = w.map(x => x ?? erst); const auf = Math.round(w[Math.round(N * .8)] / (2 * PI)) * 2 * PI;
    w = w.map((x, i) => { const u = i / N; return lerp(0, lerp(x, auf, weich(clamp((u - .66) / .3))), weich(clamp(u / .22))); });
  } else w = vx.map(x => .62 * Math.tanh(x * .62));
  return { S, w: glaette(w, Math.round(N * .07)) };
}
/** Lage der Katze zur Zeit t: x, y, r, Drehung w, Anteil u */
export function lage(art, t, V, m) {
  const G = [m.cx, m.cy, m.r], key = [art, m.W, m.H, ...V].join(); let B = vorrat.get(key); if (!B) { if (vorrat.size > 12) vorrat.clear(); vorrat.set(key, B = rechne(art, V, G, m)); }
  const u = clamp(t / BAHNEN[art].s), p = u * N, i = Math.min(N - 1, p | 0), q = p - i, a = B.S[i], b = B.S[i + 1], ruhe = weich(clamp((u - .7) / .3)); return { x: lerp(a[0], b[0], q), y: lerp(a[1], b[1], q), r: lerp(a[2], b[2], q), w: lerp(B.w[i], B.w[i + 1], q) - .1 * ruhe, u };
}
