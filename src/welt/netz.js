// 698 Baukasten für kleine räumliche Modelle. x rechts, y nach oben (vom Boden weg), z nach vorn; etwa 1 hoch.
import { hex, mix, rng } from "./rauschen.js";
const PI = Math.PI;
export const f = (s, u = 0) => mix(hex(s), u > 0 ? [255, 255, 255] : [20, 12, 60], Math.abs(u));
const WENIGER = n => n <= 6 ? n : n <= 10 ? 6 : 8, schattiert = (c, i) => { const u = [.05, -.06, .01, .07, -.03][i % 5]; return mix(c, u > 0 ? [255, 255, 255] : [20, 12, 60], Math.abs(u)); };
export class Netz {
  constructor() { this.t = []; this.licht = []; this.kantig = true;   // 721: Low Poly – wenige Seiten, jede eine ebene Fläche
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; }
  p([x, y, z]) { const m = this.m; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; }
  n([x, y, z]) { const m = this.m, a = [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z], l = Math.hypot(...a) || 1; return a.map(v => v / l); }
  /** innerhalb von male() verschoben, gedreht (um y, dann z, dann x) und vergrößert */
  mit({ x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0, s = 1 }, male) {
    const a = this.m, [cy, sy, cz, sz, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz), Math.cos(rx), Math.sin(rx)];
    const R = [cy * cz, -cy * sz * cx + sy * sx, cy * sz * sx + sy * cx, sz, cz * cx, -cz * sx, -sy * cz, sy * sz * cx + cy * sx, -sy * sz * sx + cy * cx].map(v => v * s), T = [x, y, z], b = [];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) b.push(a[i * 4] * R[j] + a[i * 4 + 1] * R[3 + j] + a[i * 4 + 2] * R[6 + j]); b.push(a[i * 4] * T[0] + a[i * 4 + 1] * T[1] + a[i * 4 + 2] * T[2] + a[i * 4 + 3]); }
    this.m = b; male(this); this.m = a; return this;
  }
  tri(a, b, c, farbe, gl = 0, N = null) {
    const A = this.p(a), B = this.p(b), C = this.p(c); let n;
    if (N) n = N.map(q => this.n(q)); else { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...k); if (l < 1e-9) return; const q = k.map(w => w / l); n = [q, q, q]; }
    this.t.push({ P: [A, B, C], N: n, f: farbe, gl });
  }
  vier(a, b, c, d, farbe, gl) { this.tri(a, b, c, farbe, gl); this.tri(a, c, d, farbe, gl); }
  schein(p, r, farbe, a = .6) { const s = Math.hypot(this.m[0], this.m[4], this.m[8]); this.licht.push({ p: this.p(p), r: r * s, f: farbe, a }); }
  /** Quader: Mitte x/z, Unterkante y */
  box(x, y, z, b, h, t, farbe, gl) {
    const [a, c, d, e] = [x - b / 2, x + b / 2, z - t / 2, z + t / 2], o = y + h, P = [[a, y, e], [c, y, e], [c, o, e], [a, o, e], [a, y, d], [c, y, d], [c, o, d], [a, o, d]];
    for (const [i, j, k, l] of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7]]) this.vier(P[i], P[j], P[k], P[l], farbe, gl); return this;
  }
  /** Satteldach, First längs x */
  dach(x, y, z, b, h, t, farbe) { const [a, c, d, e] = [x - b / 2, x + b / 2, z - t / 2, z + t / 2]; this.vier([a, y, e], [c, y, e], [c, y + h, z], [a, y + h, z], farbe); this.vier([c, y, d], [a, y, d], [a, y + h, z], [c, y + h, z], farbe); this.tri([a, y, d], [a, y, e], [a, y + h, z], farbe); this.tri([c, y, e], [c, y, d], [c, y + h, z], farbe); this.vier([a, y, d], [c, y, d], [c, y, e], [a, y, e], farbe); return this; }
  /** Drehkörper aus [Halbmesser, Höhe]-Punkten; farbe kann je Ring oder je Seite wechseln: farbe(ring, seite) */
  dreh(L, n, farbe, { x = 0, z = 0, eckig = false, gl = 0, zu = true, roh = false } = {}) {
    if (this.kantig) { eckig = true; if (!roh) n = WENIGER(n); }
    const F = typeof farbe === "function" ? farbe : () => farbe, W = Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 2 * PI), Math.sin(i / n * 2 * PI)]), nr = L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1; return [v / l, -u / l]; });
    for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) {
      const [r0, y0] = L[i], [r1, y1] = L[i + 1], [c0, s0] = W[j], [c1, s1] = W[j + 1], P = [[x + r0 * c0, y0, z + r0 * s0], [x + r0 * c1, y0, z + r0 * s1], [x + r1 * c1, y1, z + r1 * s1], [x + r1 * c0, y1, z + r1 * s0]], q = this.kantig && !gl ? schattiert(F(i, j), i * 7 + j * 3) : F(i, j);
      if (eckig) { if (r0) this.tri(P[0], P[1], P[2], q, gl); if (r1) this.tri(P[0], P[2], P[3], q, gl); }
      else { const [a, b] = L.length === 2 ? [nr[0], nr[0]] : [nr[i], nr[i + 1]], N = [[a[0] * c0, a[1], a[0] * s0], [a[0] * c1, a[1], a[0] * s1], [b[0] * c1, b[1], b[0] * s1], [b[0] * c0, b[1], b[0] * s0]]; if (r0) this.tri(P[0], P[1], P[2], q, gl, [N[0], N[1], N[2]]); if (r1) this.tri(P[0], P[2], P[3], q, gl, [N[0], N[2], N[3]]); }
    }
    const e = L[L.length - 1]; if (zu && e[0] > .001) for (let j = 0; j < n; j++) this.tri([x, e[1], z], [x + e[0] * W[j][0], e[1], z + e[0] * W[j][1]], [x + e[0] * W[j + 1][0], e[1], z + e[0] * W[j + 1][1]], F(L.length - 1, j), gl); return this;
  }
  rohr(r0, r1, y0, y1, n, farbe, o) { return this.dreh([[r0, y0], [r1, y1]], n, farbe, o); }
  kugel(x, y, z, r, farbe, { n = 14, flach = 1, gl = 0, von = -1, eckig = false, roh = false } = {}) { if (this.kantig && !roh) n = WENIGER(n); const k = Math.max(3, Math.round(n * .55)), L = Array.from({ length: k + 1 }, (_, i) => { const w = Math.asin(von) + (PI / 2 - Math.asin(von)) * i / k; return [i === k ? 0 : r * Math.cos(w), y + r * flach * Math.sin(w)]; }); return this.dreh(L, n, farbe, { x, z, gl, eckig, zu: false, roh: true }); }
  /** Reif um die y-Achse */
  reif(R, r, farbe, { n = 18, k = 6, y = 0, gl = 0 } = {}) { if (this.kantig) { n = Math.min(n, 12); k = Math.min(k, 4); } const P = (i, j) => { const a = i / n * 2 * PI, b = j / k * 2 * PI, q = R + r * Math.cos(b); return [[q * Math.cos(a), y + r * Math.sin(b), q * Math.sin(a)], [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; if (this.kantig) { this.vier(a[0], b[0], c[0], d[0], farbe, gl); continue; } this.tri(a[0], b[0], c[0], farbe, gl, [a[1], b[1], c[1]]); this.tri(a[0], c[0], d[0], farbe, gl, [a[1], c[1], d[1]]); } return this; }
  /** kantiger Brocken */
  stein(x, y, z, r, farbe, saat = 1, hoch = .8) { const s = rng(saat * 71 + 3), n = 7, L = [[1, 0], [.95, .35], [.62, .78], [0, .95]], J = L.map(() => Array.from({ length: n }, () => .82 + .34 * s())), P = (i, j) => { const q = j % n, w = (q + i * .35) / n * 2 * PI, u = J[i][q] * r; return [x + L[i][0] * u * Math.cos(w), y + (L[i][1] + (i === 3 ? 0 : (J[i][q] - 1) * .25)) * r * hoch, z + L[i][0] * u * Math.sin(w)]; }; for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) { this.tri(P(i, j), P(i, j + 1), P(i + 1, j + 1), farbe); if (i < 2) this.tri(P(i, j), P(i + 1, j + 1), P(i + 1, j), farbe); } return this; }
}
