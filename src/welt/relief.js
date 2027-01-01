// 721 Die Oberfläche der kleinen Welten: eine Kugel aus groben Dreiecken (Low Poly), darauf wenige große Berge mit klaren Spitzen. Rein rechnend: je Ecke eine Höhe (in Halbmessern),
// der Zeichner (maler.js) malt jedes Dreieck als ebene Fläche. Wasser liegt auf 0, unter jedem Ding und um die Rakete herum ist der Boden eben.
import { FLUSS, fbm, rng } from "./rauschen.js";
const klemm = v => Math.max(0, Math.min(1, v)), stufe = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, u) => a + (b - a) * u, norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** art: spitz = Gebirge, tafel = Tafelberge, kegel = Vulkane, kuppen = runde Hügel, zacken = Nadeln, krater; a = Höhe, h = sanfte Hügel dazwischen, gipfel/tief = Farbe oben und ab wo, band = Gesteinsschichten */
export const BERGE = {
  wiese: { art: "spitz", a: .36, h: .03, gipfel: "schnee" }, winter: { art: "spitz", a: .38, h: .035, gipfel: "schnee", tief: .34 }, wueste: { art: "tafel", a: .24, h: .015, duene: .035, band: 1 }, vulkan: { art: "kegel", a: .38, h: .03 },
  meer: { art: "spitz", a: .32, h: .015, gipfel: "natur", tief: .3 }, mond: { art: "krater", a: .13, h: .03 }, zauber: { art: "zacken", a: .4, h: .03, gipfel: "akzent", tief: .55 }, bonbon: { art: "kuppen", a: .26, h: .03, gipfel: "schnee", tief: .55 },
  hightech: { art: "tafel", a: .17, h: 0 }, kolonie: { art: "tafel", a: .3, h: .02, band: 1 }, stadt: { art: "kuppen", a: .2, h: .03, gipfel: "natur", tief: .2 }, katzen: { art: "kuppen", a: .25, h: .03, gipfel: "schnee", tief: .6 },
};
/** je Art: wie viele, Halbmesser von–bis, Abstand zueinander */
const FORM = { spitz: [7, .32, .48, .66], tafel: [5, .34, .5, .82], kegel: [5, .4, .56, .78], kuppen: [6, .3, .44, .7], zacken: [10, .2, .32, .66], krater: [8, .24, .42, 1] };

// ── die Kugel: ein Zwanzigflächner, jede Seite in f × f Dreiecke geteilt ──
const g5 = (1 + Math.sqrt(5)) / 2, E12 = [[-1, g5, 0], [1, g5, 0], [-1, -g5, 0], [1, -g5, 0], [0, -1, g5], [0, 1, g5], [0, -1, -g5], [0, 1, -g5], [g5, 0, -1], [g5, 0, 1], [-g5, 0, -1], [-g5, 0, 1]].map(norm);
const F20 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], SEITEN = F20.map(q => { const [a, b, c] = q.map(i => E12[i]), d = punkt(a, kreuz(b, c)); return { a, b, c, m: norm([0, 1, 2].map(k => a[k] + b[k] + c[k])), inv: [kreuz(b, c), kreuz(c, a), kreuz(a, b)].map(v => v.map(w => w / d)) }; });
const NETZE = new Map();
/** { f, P: Ecken (Richtungen), D: Dreiecke (Nummern der Ecken), nr(seite, i, j): Nummer der Ecke } */
function kugelNetz(f) {
  let e = NETZE.get(f); if (e) return e; const P = [], D = [], K = new Map(), T = SEITEN.map(({ a, b, c }) => { const z = []; for (let i = 0; i <= f; i++) { z.push([]); for (let j = 0; j <= f - i; j++) { const p = norm([0, 1, 2].map(k => (a[k] * (f - i - j) + b[k] * i + c[k] * j) / f)), key = p.map(v => Math.round(v * 2e4)).join(); let n = K.get(key); if (n == null) { K.set(key, n = P.length); P.push(p); } z[i].push(n); } } return z; });
  for (const z of T) for (let i = 0; i < f; i++) for (let j = 0; j < f - i; j++) { D.push([z[i][j], z[i + 1][j], z[i][j + 1]]); if (i + j < f - 1) D.push([z[i + 1][j], z[i + 1][j + 1], z[i][j + 1]]); }
  NETZE.set(f, e = { f, P, D, T }); return e;
}
/** Wert an einer beliebigen Stelle: zwischen den drei Ecken des Dreiecks gemittelt – genau die Fläche, die gezeichnet wird */
const liest = (N, W) => p => {
  let s = 0, best = -9; for (let i = 0; i < 20; i++) { const d = punkt(p, SEITEN[i].m); if (d > best) { best = d; s = i; } } const { inv } = SEITEN[s], f = N.f, z = N.T[s]; let [u, v, w] = inv.map(q => Math.max(0, punkt(q, p))); const l = (u + v + w) / f; v /= l; w /= l;
  const i = Math.min(f - 1, Math.floor(v)), j = Math.min(f - 1 - i, Math.floor(w)), a = v - i, b = w - j; return a + b <= 1 || i + j >= f - 1 ? W[z[i][j]] * (1 - a - b) + W[z[i + 1][j]] * a + W[z[i][j + 1]] * b : W[z[i + 1][j + 1]] * (a + b - 1) + W[z[i + 1][j]] * (1 - b) + W[z[i][j + 1]] * (1 - a);
};
/** so viele Dreiecke je Kante: auf kleinen Planeten gröber, damit die Flächen überall ähnlich groß wirken */
export const feinheit = rho => Math.round(lerp(7, 10, rho));

/** Boden einer Welt: f = Feinheit, frei = so weit um den Pol bleibt es eben, rho = Größe des Planeten → { N, P: Ecken, H: Höhe, G: Glut (> 0 Lava, < 0 Kraterboden), B: Rauschen des Bodens, R: Fluss, S: wie weit oben am Berg, h(p), boden(p) } */
export function relief({ P, thema, S, saat, grob = 1, frei = .2, rho = 1, f = feinheit(rho) }) {
  const B = BERGE[thema], N = kugelNetz(f), kante = 1.1 / f, z = rng(saat * 37 + 19), q = p => [p[0] * grob + S[0], p[1] * grob + S[1], p[2] * grob + S[2]], boden = ([x, y, w]) => fbm(x * 1.25, y * 1.25, w * 1.25, 3) * 1.5 + .5; z();
  const ufer = P.insel ? .585 : P.see || -9, oben = N.P.map(p => boden(q(p))).sort((a, b) => a - b), hoch = Math.max(ufer + (P.insel ? .035 : .06), oben[Math.floor(oben.length * .42)]);
  // einzelne Berge: Mitte m, Halbmesser r, Höhe k – möglichst auf hohem Land, nie an der Rakete
  const E = [], [zahl, r0, r1, eng] = FORM[B.art], soll = Math.max(3, Math.round(zahl * lerp(.45, 1, rho)));
  for (let v = 0; v < 500 && E.length < soll; v++) { const y = 1.8 * z() - .94, w = z() * 6.283, s = Math.sqrt(1 - y * y), m = [Math.cos(w) * s, y, Math.sin(w) * s], g = z(), r = lerp(r0, r1, E.length < 2 ? .7 + .3 * g : g) * (v > 250 ? .8 : 1); if (Math.acos(y) < frei + r * .8 || boden(q(m)) < hoch || !E.every(e => Math.hypot(...m.map((c, i) => c - e.m[i])) > (e.r + r) * eng)) continue; E.push({ m, r, k: lerp(.55, 1, (r - r0 * .8) / (r1 - r0 * .8)) * (.9 + .1 * g) }); }
  // Ecken leicht verrücken, damit kein Muster zu sehen ist; je Berg rückt die nächste Ecke genau auf die Spitze
  const O = N.P.map(p => norm(p.map(c => c + (z() - .5) * kante * .42))), fest = new Set(); for (const e of E) { let b = -1, d = -9; N.P.forEach((p, i) => { const c = punkt(p, e.m); if (c > d && !fest.has(i)) { d = c; b = i; } }); fest.add(b); O[b] = e.m; }
  const M = O.length, H = new Float32Array(M), G = new Float32Array(M), A = new Float32Array(M), R = new Float32Array(M), Sch = new Float32Array(M);
  O.forEach((p, i) => {
    const [x, y, w] = q(p), b = A[i] = boden([x, y, w]), pol = Math.acos(Math.min(1, Math.max(-1, p[1]))), zu = z(), rund = stufe(frei, frei + .14, pol), L = P.insel ? stufe(.585, .625, b) : P.see ? stufe(P.see, P.see + .07, b) : 1;
    R[i] = P.fluss ? fbm(x * FLUSS.f + FLUSS.x, y * FLUSS.f + FLUSS.y, w * FLUSS.f + FLUSS.z, 3) : 9; if (!rund || !L) return;
    let o = B.h * (.3 + .9 * zu) * (1 - .6 * (Math.abs(R[i]) < (P.fluss || 0) * 2)), berg = 0, gl = 0; if (B.duene) o += B.duene * (1 - Math.abs(Math.sin(x * 6 + w * 4 + 4 * fbm(x * 1.6, y * 1.6, w * 1.6, 2))));
    for (const { m, r, k } of E) {
      const d = Math.acos(Math.min(1, punkt(p, m))) / r; if (d > 1.35) continue; const rau = fest.has(i) ? 1 : .74 + .52 * zu;
      if (B.art === "krater") { const t = k * (.6 + r * 1.3); berg += d < .8 ? -.5 * t * (1 - (d / .8) ** 3) : t * Math.max(0, 1 - Math.abs(d - .95) / .34) * (.8 + .4 * zu); if (d < .7) gl = -1; }
      else if (d < 1) { let v;
        if (B.art === "spitz") v = (1 - d) ** 1.35 * rau; else if (B.art === "zacken") v = (1 - d) ** 1.3 * (.7 + .3 * rau); else if (B.art === "kuppen") v = (1 - d * d) ** .85 * (.9 + .1 * rau);
        else if (B.art === "tafel") v = stufe(.98, .66, d); else { v = d < .14 ? .5 : (1 - d) ** .95 * 1.12 * (.9 + .2 * zu); if (d < .14) gl = 1; else if (d < .5) v = Math.min(v, .78 + .1 * zu); }
        berg = Math.max(berg, v * k); }
    }
    const V = L * rund; H[i] = (o * (1 - Math.min(1, Math.abs(berg) * 2)) + B.a * berg) * V; G[i] = gl * V; Sch[i] = berg * V + (fest.has(i) ? 0 : (zu - .5) * .16); R[i] += Math.sign(R[i] || 1) * Math.max(0, berg) * .5;
  });
  const r = { N, P: O, H, G, B: A, R, S: Sch, a: B.a, tief: B.tief ?? .5, gipfel: B.gipfel, band: B.band || 0, kante, berge: E.length }; return { ...r, h: liest(N, H), boden: liest(N, A), fluss: liest(N, R) };
}
/** unter jedem Ding einebnen: D = [{ p, R, auf }] */
export function ebne(r, D) {
  const E = D.map(({ p, R, auf }) => ({ p, auf, i: R + r.kante * .7, a: R + r.kante * 1.7 })), H = r.H.map((h, i) => { for (const e of E) { const d = punkt(r.P[i], e.p); if (d > .5) { const w = Math.acos(Math.min(1, d)); if (w < e.a) h = lerp(e.auf, h, stufe(e.i, e.a, w)); } } return h; });
  return { ...r, H, h: liest(r.N, H) };
}
/** Zahlen für die Grafikkarte, 16 je Ecke und jedes Dreieck für sich: Richtung und Höhe · Normale der Fläche und Glut · Mitte der Fläche und Zufall · Rauschen, Fluss, Rauschen der Mitte, Bergstufe */
export function bodenNetz(r) {
  const D = r.N.D, aus = new Float32Array(D.length * 48); let o = 0, x = 7;
  for (const t of D) {
    const Q = t.map(i => r.P[i].map(v => v * (1 + r.H[i]))), n = norm(kreuz(Q[1].map((v, k) => v - Q[0][k]), Q[2].map((v, k) => v - Q[0][k]))), m = norm([0, 1, 2].map(k => r.P[t[0]][k] + r.P[t[1]][k] + r.P[t[2]][k])), b = (r.B[t[0]] + r.B[t[1]] + r.B[t[2]]) / 3; if (punkt(n, m) < 0) for (let k = 0; k < 3; k++) n[k] = -n[k]; x = (x * 16807) % 2147483647; const zu = x / 2147483647;
    for (const i of t) { aus.set(r.P[i], o); aus[o + 3] = r.H[i]; aus.set(n, o + 4); aus[o + 7] = r.G[i]; aus.set(m, o + 8); aus[o + 11] = zu; aus[o + 12] = r.B[i]; aus[o + 13] = r.R[i]; aus[o + 14] = b; aus[o + 15] = r.S[i]; o += 16; }
  } return aus;
}
/** glatte Kugel als Dreiecke (Startbild) */
export const glatt = f => { const N = kugelNetz(f); return new Float32Array(N.D.flatMap(t => t.flatMap(i => N.P[i]))); };
