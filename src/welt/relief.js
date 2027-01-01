// 720 Berge und Täler der kleinen Welten. Rein rechnend: eine Höhe über der Kugel (in Halbmessern) je Richtung. Der Zeichner verschiebt damit einmal beim Laden das Netz der
// Kugel (bodenNetz), der Bauplan stellt die Dinge auf dieselbe Höhe. Wasser liegt immer auf 0, unter jedem Ding und um die Rakete herum ist der Boden eben.
import { FLUSS, fbm, rng } from "./rauschen.js";
const klemm = v => Math.max(0, Math.min(1, v)), stufe = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, u) => a + (b - a) * u;
/** art: grat = Gebirge mit Graten, tafel = Tafelberge, kegel = Vulkane, kuppen = runde Hügel, zacken = spitze Nadeln, krater; a = Höhe, h = sanfte Hügel dazwischen, gipfel/band = Farbe oben, Gesteinsschichten */
export const BERGE = {
  wiese: { art: "grat", a: .17, h: .03, gipfel: "schnee" }, winter: { art: "grat", a: .2, h: .03, gipfel: "schnee", tief: .45 }, wueste: { art: "tafel", a: .13, h: .012, duene: .034, band: 1 }, vulkan: { art: "kegel", a: .27, h: .03 },
  meer: { art: "grat", a: .15, h: .012, gipfel: "natur", tief: .3 }, mond: { art: "krater", a: .07, h: .03 }, zauber: { art: "zacken", a: .22, h: .03, gipfel: "akzent" }, bonbon: { art: "kuppen", a: .14, h: .03, gipfel: "schnee" },
  hightech: { art: "tafel", a: .09, h: 0 }, kolonie: { art: "tafel", a: .15, h: .025, band: 1 }, stadt: { art: "kuppen", a: .1, h: .025, gipfel: "natur", tief: .2 }, katzen: { art: "kuppen", a: .13, h: .03, gipfel: "schnee" },
};
const RICHT = Array.from({ length: 220 }, (_, i) => { const y = 1 - (i + .5) / 110, r = Math.sqrt(1 - y * y), w = i * 2.39996; return [Math.cos(w) * r, y, Math.sin(w) * r]; });
/** → { a: höchste Höhe, h(p), glut(p) } für die Richtung p (Länge 1); glut > 0 Lava im Krater, < 0 dunkler Kraterboden. frei = so weit um den Pol bleibt es eben */
export function relief({ P, thema, S, saat, grob = 1, frei = .2 }) {
  const B = BERGE[thema]; if (!B) return null;
  const q = p => [p[0] * grob + S[0], p[1] * grob + S[1], p[2] * grob + S[2]], boden = ([x, y, z]) => fbm(x * 1.25, y * 1.25, z * 1.25, 3) * 1.5 + .5, z = rng(saat * 37 + 19); z();
  const land = P.insel ? h => stufe(.585, .64, h) : P.see ? h => stufe(P.see + .005, P.see + .13, h) : () => 1;
  const tal = ([x, y, w], h) => { const b = (P.fluss || 0) * (1 - stufe(.5, .72, h)); return b > .001 ? stufe(b * 1.35, b * 4, Math.abs(fbm(x * FLUSS.f + FLUSS.x, y * FLUSS.f + FLUSS.y, w * FLUSS.f + FLUSS.z, 3))) : 1; };
  const alle = RICHT.map(p => boden(q(p))).sort((a, b) => a - b), bei = u => alle[Math.floor(u * 219)], von = Math.max(bei(.74), P.insel ? .63 : P.see ? P.see + .04 : 0), bis = Math.max(bei(.95), von + .06);   // jede Welt bekommt Gebirge: das höchste Viertel ihres Landes
  // einzelne Berge oder Krater: Mitte m, Halbmesser r, Höhe k
  const E = []; if (["kegel", "kuppen", "zacken", "krater"].includes(B.art)) {
    const [zahl, r0, r1, eng] = { kegel: [8, .26, .46, .7], kuppen: [15, .2, .4, .55], zacken: [22, .11, .2, .5], krater: [20, .1, .34, .95] }[B.art];
    for (let v = 0; v < 400 && E.length < zahl; v++) { const y = 1.8 * z() - .96, w = z() * 6.283, s = Math.sqrt(1 - y * y), m = [Math.cos(w) * s, y, Math.sin(w) * s], g = z(), r = lerp(r0, r1, E.length < 3 ? .7 + .3 * g : g * g), h = boden(q(m)); if (Math.acos(y) < frei + r * .7 || (P.see && h < P.see + .05) || !E.every(e => Math.hypot(...m.map((c, i) => c - e.m[i])) > (e.r + r) * eng)) continue; E.push({ m, r, k: lerp(.55, 1, g), c: Math.cos(Math.min(1.5, r * 1.5)) }); }
  }
  const einzeln = (p, Q) => { let o = 0, gl = 0; for (const { m, r, k, c } of E) { const d = p[0] * m[0] + p[1] * m[1] + p[2] * m[2]; if (d < c) continue; const x = Math.acos(Math.min(1, d)) / r;
    if (B.art === "krater") { const t = k * (.5 + r * 1.6); if (x < 1) { o -= .55 * t * (1 - x ** 4); gl = Math.min(gl, -(1 - stufe(.6, .95, x))); } o += .5 * t * Math.exp(-(((x - 1) / .17) ** 2)); }
    else if (x < 1) { const rau = 1 + .5 * fbm(Q[0] * 5, Q[1] * 5, Q[2] * 5, 2);
      if (B.art === "kegel") { const w = k * (1 - x) ** 1.5 * rau * 1.35; o = Math.max(o, x < .2 ? k * .8 ** 1.5 * 1.35 * rau - .22 * k * (1 - (x / .2) ** 2) : w); gl = Math.max(gl, 1 - stufe(.08, .24, x)); }
      else if (B.art === "kuppen") o = Math.max(o, k * (1 - x * x) ** 1.3 * (.94 + .06 * rau)); else o = Math.max(o, k * (1 - x) ** 1.15 * (.75 + .25 * rau)); } } return [o, gl]; };
  const hoehe = (p, mitGlut) => {
    const pol = Math.acos(Math.min(1, Math.max(-1, p[1]))); if (pol < frei) return mitGlut ? [0, 0, boden(q(p))] : 0;
    const Q = q(p), h = boden(Q), L = land(h); if (L <= 0) return mitGlut ? [0, 0, h] : 0; const V = L * (B.art === "kegel" ? 1 : tal(Q, h)) * stufe(frei, frei + .16, pol), [x, y, w] = Q; let o = B.h ? B.h * (fbm(x * 2.7 + 5, y * 2.7, w * 2.7, 2) + .5) : 0, gl = 0;
    if (B.duene) o += B.duene * (1 - Math.abs(Math.sin(x * 9 + w * 5 + 5 * fbm(x * 1.6, y * 1.6, w * 1.6, 2)))) ** 1.4 * (1 - stufe(von - .03, von, h));
    if (B.art === "grat") { const m = stufe(von, bis, h); if (m > 0) { const r = 1 - Math.min(1, Math.abs(fbm(x * 2.6 + 31, y * 2.6, w * 2.6, 3)) * 3.4); o += B.a * m * (.3 + .7 * r ** 1.4); } }
    else if (B.art === "tafel") { const k = .05 * fbm(x * 7, y * 7, w * 7, 2); o += B.a * (.62 * stufe(von, von + .035, h + k) + .38 * stufe(lerp(von, bis, .6), lerp(von, bis, .6) + .03, h + k)); }
    else { const [e, g] = einzeln(p, Q); o += B.a * e; gl = g; }
    return mitGlut ? [o * V, gl * stufe(.3, .9, V), h] : o * V;
  };
  return { a: B.a, tief: B.tief ?? .6, gipfel: B.gipfel, band: B.band || 0, h: hoehe, beide: p => hoehe(p, true) };
}
/** unter jedem Ding einebnen: D = [{ p, R, auf }] */
export const ebne = (r, D) => {
  const E = D.map(({ p, R, auf }) => ({ p, auf, i: R * 1.02, a: R * 1.55 + .03, c: Math.cos(Math.min(1.5, R * 1.55 + .03)) })), flach = (p, o) => { for (let i = 0; i < E.length; i++) { const e = E[i], d = p[0] * e.p[0] + p[1] * e.p[1] + p[2] * e.p[2]; if (d > e.c) o = lerp(e.auf, o, stufe(e.i, e.a, Math.acos(Math.min(1, d)))); } return o; };
  return { ...r, h: p => flach(p, r.h(p)), flach };
};
// ── das Netz der Kugel: ein aufgeblasener Würfel, überall gleich fein ──
const NETZE = new Map();
/** Richtungen aller Gitterpunkte (je Seite (N + 3)², also mit einer Reihe über den Rand hinaus) – einmal je Feinheit */
function gitter(N) {
  let e = NETZE.get(N); if (e) return e; const M = N + 3; e = new Float32Array(6 * M * M * 3); let o = 0;
  for (const [m, a, b] of SEITEN) for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const u = Math.tan(((i - 1) / N - .5) * Math.PI / 2), v = Math.tan(((j - 1) / N - .5) * Math.PI / 2), l = Math.sqrt(1 + u * u + v * v); for (let k = 0; k < 3; k++) e[o++] = (m[k] + a[k] * u + b[k] * v) / l; }
  NETZE.set(N, e); return e;
}
/** alle Höhen einmal auf dem Gitter ausrechnen; danach lesen h(p) und boden(p) nur noch ab (zwischen den Punkten gemittelt) */
export function gerastert(r, N) {
  const D = gitter(N), M = N + 3, H = new Float32Array(D.length / 3), G = new Float32Array(H.length), B = new Float32Array(H.length); for (let i = 0, o = 0; i < H.length; i++, o += 3) { const [h, g, b] = r.beide([D[o], D[o + 1], D[o + 2]]); H[i] = h; G[i] = g; B[i] = b; }
  const liest = H => p => {
    const x = Math.abs(p[0]), y = Math.abs(p[1]), z = Math.abs(p[2]), s = z >= x && z >= y ? (p[2] > 0 ? 0 : 1) : x >= y ? (p[0] > 0 ? 2 : 3) : p[1] > 0 ? 4 : 5, [m, a, b] = SEITEN[s], t = p[0] * m[0] + p[1] * m[1] + p[2] * m[2];
    const u = (Math.atan((p[0] * a[0] + p[1] * a[1] + p[2] * a[2]) / t) * 2 / Math.PI + .5) * N + 1, v = (Math.atan((p[0] * b[0] + p[1] * b[1] + p[2] * b[2]) / t) * 2 / Math.PI + .5) * N + 1, i = Math.min(M - 2, Math.floor(u)), j = Math.min(M - 2, Math.floor(v)), o = s * M * M + i * M + j, c = u - i, d = v - j;
    return (H[o] * (1 - d) + H[o + 1] * d) * (1 - c) + (H[o + M] * (1 - d) + H[o + M + 1] * d) * c;
  };
  return { ...r, N, H, G, h: liest(H), boden: liest(B) };
}
const SEITEN = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
/** Ecken: Richtung (3), Höhe, Normale (3), Glut; r = gerasterte Höhen (mit ebne) oder null für die glatte Kugel, N = Felder je Würfelkante */
export function bodenNetz(r, N) {
  const D = gitter(N), M = N + 3, aus = new Float32Array(6 * (N + 1) * (N + 1) * 8), G = new Float32Array(M * M * 8); let o = 0;
  for (let s = 0; s < 6; s++) {
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const c = s * M * M + i * M + j, p = [D[c * 3], D[c * 3 + 1], D[c * 3 + 2]], h = r ? r.flach(p, r.H[c]) : 0, g = r ? r.G[c] : 0, t = (i * M + j) * 8; G[t] = p[0]; G[t + 1] = p[1]; G[t + 2] = p[2]; G[t + 3] = h; G[t + 4] = g; G[t + 5] = p[0] * (1 + h); G[t + 6] = p[1] * (1 + h); G[t + 7] = p[2] * (1 + h); }
    for (let i = 1; i <= N + 1; i++) for (let j = 1; j <= N + 1; j++) {
      const t = (i * M + j) * 8, x0 = t - M * 8 + 5, x1 = t + M * 8 + 5, y0 = t - 3, y1 = t + 13, ux = G[x1] - G[x0], uy = G[x1 + 1] - G[x0 + 1], uz = G[x1 + 2] - G[x0 + 2], vx = G[y1] - G[y0], vy = G[y1 + 1] - G[y0 + 1], vz = G[y1 + 2] - G[y0 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; for (let k = 0; k < 4; k++) aus[o + k] = G[t + k]; aus[o + 4] = nx / l; aus[o + 5] = ny / l; aus[o + 6] = nz / l; aus[o + 7] = G[t + 4]; o += 8;
    }
  } return aus;
}
export function netzFolge(N) { const l = new Uint16Array(36 * N * N), E = N + 1; let o = 0; for (let s = 0; s < 6; s++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = s * E * E + i * E + j; l.set([a, a + E, a + E + 1, a, a + E + 1, a + 1], o); o += 6; } return l; }
