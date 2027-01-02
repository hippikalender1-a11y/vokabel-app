// 726 Die Oberfläche der kleinen Welten: eine feine, glatte Kugel mit wenigen großen Bergen. Gegen den Knet-Eindruck: Grate und ausgewaschene Rinnen, Nebengipfel, Felsstufen; dazu merkt sich
// jede Ecke, ob sie in einer Mulde oder auf einer Kante liegt (Schattierung). Rein rechnend; Farben, Fels und Schnee malt maler.js. Wasser liegt auf 0, unter jedem Ding und um die Rakete ist es eben.
import { FLUSS, fbm, rng } from "./rauschen.js";
const klemm = v => Math.max(0, Math.min(1, v)), stufe = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, u) => a + (b - a) * u, norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** art: spitz = Gebirge, tafel = Tafelberge, kegel = Vulkane, kuppen = runde Hügel, zacken = Nadeln, krater; a = Höhe, h = sanfte Hügel dazwischen, gipfel/tief = Farbe oben und ab wo, band = Gesteinsschichten (-1 = weich, ohne Fels) */
export const BERGE = {
  wiese: { art: "spitz", a: .36, h: .03, gipfel: "schnee", tief: .4 }, winter: { art: "spitz", a: .38, h: .035, gipfel: "schnee", tief: .22 }, wueste: { art: "tafel", a: .24, h: .015, duene: .035, band: 1 }, vulkan: { art: "kegel", a: .38, h: .03 },
  meer: { art: "spitz", a: .32, h: .015, gipfel: "natur", tief: .3 }, mond: { art: "krater", a: .13, h: .03 }, zauber: { art: "zacken", a: .4, h: .03, gipfel: "akzent", tief: .55 }, bonbon: { art: "kuppen", a: .26, h: .03, gipfel: "schnee", tief: .55, band: -1 },
  hightech: { art: "tafel", a: .17, h: 0 }, kolonie: { art: "tafel", a: .3, h: .02, band: 1 }, stadt: { art: "kuppen", a: .2, h: .03, gipfel: "natur", tief: .2, band: -1 }, katzen: { art: "spitz", a: .3, h: .03, gipfel: "schnee", tief: .42 },
};
/** je Art: wie viele, Halbmesser von–bis, Abstand zueinander */
const RICHT = Array.from({ length: 300 }, (_, i) => { const y = 1 - (i + .5) / 150, r = Math.sqrt(1 - y * y), w = i * 2.39996; return [Math.cos(w) * r, y, Math.sin(w) * r]; }), quer = m => { const a = norm(Math.abs(m[1]) > .9 ? [0, -m[2], m[1]] : [m[2], 0, -m[0]]); return [a, [m[1] * a[2] - m[2] * a[1], m[2] * a[0] - m[0] * a[2], m[0] * a[1] - m[1] * a[0]]]; };
const FORM = { spitz: [7, .32, .48, .66], tafel: [5, .34, .5, .82], kegel: [5, .4, .56, .78], kuppen: [6, .3, .44, .7], zacken: [10, .2, .32, .66], krater: [8, .24, .42, 1] };

// ── das Netz: ein aufgeblasener Würfel, überall gleich fein; je Seite N Felder und RAND Punkte über die Kante hinaus (für Neigung und Mulden) ──
const SEITEN = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]], RAND = 4, NETZE = new Map();
function gitter(N) {
  let e = NETZE.get(N); if (e) return e; const M = N + 1 + 2 * RAND; e = new Float32Array(6 * M * M * 3); let o = 0;
  for (const [m, a, b] of SEITEN) for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const u = Math.tan(((i - RAND) / N - .5) * Math.PI / 2), v = Math.tan(((j - RAND) / N - .5) * Math.PI / 2), l = Math.sqrt(1 + u * u + v * v); for (let k = 0; k < 3; k++) e[o++] = (m[k] + a[k] * u + b[k] * v) / l; }
  NETZE.set(N, e); return e;
}
/** Wert an einer beliebigen Stelle: zwischen den vier Gitterpunkten gemittelt */
const liest = (N, W) => p => {
  const M = N + 1 + 2 * RAND, x = Math.abs(p[0]), y = Math.abs(p[1]), z = Math.abs(p[2]), s = z >= x && z >= y ? (p[2] > 0 ? 0 : 1) : x >= y ? (p[0] > 0 ? 2 : 3) : p[1] > 0 ? 4 : 5, [m, a, b] = SEITEN[s], t = punkt(p, m), u = (Math.atan(punkt(p, a) / t) * 2 / Math.PI + .5) * N + RAND, v = (Math.atan(punkt(p, b) / t) * 2 / Math.PI + .5) * N + RAND, i = Math.floor(u), j = Math.floor(v), o = s * M * M + i * M + j, c = u - i, d = v - j;
  return (W[o] * (1 - d) + W[o + 1] * d) * (1 - c) + (W[o + M] * (1 - d) + W[o + M + 1] * d) * c;
};
const rau = (x, y, z) => 2 * fbm(x, y, z, 1);
/** 727 Grundriss eines Berges: ein Stern aus n Graten (außen) und Tälern (innen). Der Berg ist die Pyramide darüber – wenige große, ebene Hänge mit klaren Graten. → Liste [Winkel, Länge] */
const stern = (z, n, g0, g1, t0, t1) => { const l = [], w0 = z() * 6.283; for (let i = 0; i < 2 * n; i++) l.push([w0 + (i + (z() - .5) * .5) / (2 * n) * 6.283, i % 2 ? lerp(t0, t1, z()) : lerp(g0, g1, z())]); l.push([l[0][0] + 6.28319, l[0][1]]); return l; };
/** wie weit der Grundriss in Richtung w reicht */
const reicht = (l, w) => { while (w < l[0][0]) w += 6.28319; while (w >= l[0][0] + 6.28319) w -= 6.28319; let i = 0; while (i < l.length - 2 && w >= l[i + 1][0]) i++; const [a, p] = l[i], [b, q] = l[i + 1]; return p * q * Math.sin(b - a) / (p * Math.sin(w - a) + q * Math.sin(b - w)); };

/** Boden einer Welt: frei = so weit um den Pol bleibt es eben, rho = Größe des Planeten → { N: Feinheit, H: Höhe, G: Glut (> 0 Lava, < 0 Kraterboden), B: Rauschen des Bodens, R: Fluss, S: wie weit oben am Berg, h(p), boden(p), fluss(p) } */
export function relief({ P, thema, S, saat, grob = 1, frei = .2, rho = 1, vorlage }) {
  const B = BERGE[thema], z = rng(saat * 37 + 19), q = p => [p[0] * grob + S[0], p[1] * grob + S[1], p[2] * grob + S[2]], boden = ([x, y, w]) => fbm(x * 1.25, y * 1.25, w * 1.25, 3) * 1.5 + .5; z();
  const ufer = P.insel ? .585 : P.see || -9, oben = RICHT.map(p => boden(q(p))).sort((a, b) => a - b), hoch = Math.max(ufer + (P.insel ? .035 : .06), oben[Math.floor(oben.length * .42)]);
  // einzelne Berge: Mitte m, Halbmesser r, Höhe k – möglichst auf hohem Land, nie an der Rakete
  const trocken = (m, e) => { if (ufer < 0) return true; const [a, b] = quer(m); return [0, 1, 2, 3, 4, 5].every(i => boden(q(norm(m.map((c, k) => c + (a[k] * Math.cos(i * 1.047) + b[k] * Math.sin(i * 1.047)) * e)))) > ufer); };   // rund um die Spitze festes Land
  const E = [], [zahl, r0, r1, eng] = FORM[B.art], soll = Math.max(3, Math.round(zahl * lerp(.45, 1, rho)));
  // 729 andere Anordnung: genau die Berge der Vorlage an neuen Stellen (je länger gesucht wird, desto enger dürfen sie stehen)
  for (const o of vorlage || []) for (let v = 0; v < 700; v++) {
    const y = 1.8 * z() - .94, w = z() * 6.283, s = Math.sqrt(1 - y * y), m = [Math.cos(w) * s, y, Math.sin(w) * s], lax = v > 350 ? .7 : 1; if (Math.acos(y) < frei + o.r * .8 * lax || boden(q(m)) < (v > 350 ? ufer + .03 : hoch) || !trocken(m, o.r * (P.insel ? .25 : .45) * lax) || !E.every(e => Math.hypot(...m.map((c, i) => c - e.m[i])) > (e.r + o.r) * eng * lax)) continue;
    const [a, b] = quer(m); E.push({ ...o, m, a, b, spitzen: o.spitzen.map(([p, ...rest]) => { const u = punkt(p, o.a) - punkt(o.m, o.a), t = punkt(p, o.b) - punkt(o.m, o.b); return [norm(m.map((c, k) => c + a[k] * u + b[k] * t)), ...rest]; }) }); break;
  }
  if (!vorlage) for (let v = 0; v < 500 && E.length < soll; v++) { const y = 1.8 * z() - .94, w = z() * 6.283, s = Math.sqrt(1 - y * y), m = [Math.cos(w) * s, y, Math.sin(w) * s], g = z(), r = lerp(r0, r1, E.length < 2 ? .7 + .3 * g : g) * (v > 250 ? .8 : 1); if (Math.acos(y) < frei + r * .8 || boden(q(m)) < hoch || !trocken(m, r * (P.insel ? .25 : .45)) || !E.every(e => Math.hypot(...m.map((c, i) => c - e.m[i])) > (e.r + r) * eng)) continue; E.push({ m, r, k: lerp(.55, 1, (r - r0 * .8) / (r1 - r0 * .8)) * (.9 + .1 * g) }); }
  if (!vorlage) for (const e of E) {   // Nebengipfel: aus einem Kegel wird ein Bergstock
    [e.a, e.b] = quer(e.m); e.c = Math.cos(Math.min(1.5, e.r * 1.4)); e.w = z() * 50; const plan = () => B.art === "kegel" ? stern(z, 7, 1, 1.12, .82, .92) : B.art === "tafel" ? stern(z, 4, .95, 1.1, .78, .92) : B.art === "zacken" ? stern(z, 4, 1, 1.2, .6, .78) : stern(z, 4, 1.02, 1.28, .62, .8); e.spitzen = [[e.m, e.r, e.k, plan()]]; if (B.art !== "spitz" && B.art !== "zacken") continue; const w0 = z() * 6.283, zahl = 2;
    for (let i = 0; i < zahl; i++) { const w = w0 + (i + .6 * z()) / zahl * 6.283, d = e.r * (.34 + .2 * z()); e.spitzen.push([norm(e.m.map((c, k) => c + (e.a[k] * Math.cos(w) + e.b[k] * Math.sin(w)) * d)), e.r * (.58 + .14 * z()), e.k * (.45 + .2 * z()), plan()]); }
  }
  const N = Math.round(lerp(72, 116, rho)), D = gitter(N), M = D.length / 3, [H, G, A, R, Sch] = Array.from({ length: 5 }, () => new Float32Array(M));
  for (let i = 0, j = 0; i < M; i++, j += 3) {
    const p = [D[j], D[j + 1], D[j + 2]], [x, y, w] = q(p), b = A[i] = boden([x, y, w]), pol = Math.acos(Math.min(1, Math.max(-1, p[1]))), rund = stufe(frei, frei + .14, pol), L = P.insel ? stufe(.585, .625, b) : P.see ? stufe(P.see, P.see + .08, b) : 1;
    R[i] = P.fluss ? fbm(x * FLUSS.f + FLUSS.x, y * FLUSS.f + FLUSS.y, w * FLUSS.f + FLUSS.z, 3) : 9; if (!rund || !L) continue;
    let o = B.h * (fbm(x * 1.9 + 5, y * 1.9, w * 1.9, 1) * 1.6 + .5), berg = 0, gl = 0; if (B.duene) o += B.duene * (1 - Math.abs(Math.sin(x * 9 + w * 5 + 5 * fbm(x * 1.6, y * 1.6, w * 1.6, 2)))) ** 1.3;
    for (const e of E) {
      if (punkt(p, e.m) < e.c) continue; const { r, k } = e, f = 1 / r, X = p[0] * f + e.w, Y = p[1] * f, Z = p[2] * f, krumm = rau(X * 1.7, Y * 1.7, Z * 1.7); let d = Math.acos(Math.min(1, punkt(p, e.m))) / r;
      if (B.art === "krater") { const t = k * (.6 + r * 1.3); d += .05 * krumm; const strahl = 1 + .25 * krumm; berg += d < .93 ? -.5 * t + 1.35 * t * stufe(.58, .93, d) ** 1.5 : .85 * t * Math.max(0, 1 - (d - .93) / .42) ** 2 * strahl; if (d < .32) berg += .32 * t * (1 - d / .32) ** 1.5; if (d < .72) gl = Math.min(gl, -stufe(.72, .56, d)); continue; }
      let v = 0;
      if (B.art === "tafel") { d = d / reicht(e.spitzen[0][3], Math.atan2(punkt(p, e.b), punkt(p, e.a))) + .09 * krumm + .035 * rau(X * 3.1, Y * 3.1, Z * 3.1); v = .62 * stufe(.96, .8, d) + .38 * stufe(.62, .5, d) + .12 * Math.max(0, 1 - d) * (d > .8); }
      else if (B.art === "kuppen") v = Math.max(0, 1 - d * d) ** 1.1 * (.96 + .1 * krumm);
      else for (const [m, rs, ks, plan] of e.spitzen) {
        const D1 = Math.acos(Math.min(1, punkt(p, m))) / rs; if (D1 > 1.35) continue; const an = Math.min(1, D1 * 2.2), welle = rau(X * 3.1 + 9, Y * 3.1, Z * 3.1), w1 = Math.atan2(punkt(p, e.b) - punkt(m, e.b), punkt(p, e.a) - punkt(m, e.a)) + an * (.42 * krumm + .1 * welle);   // 728: geschwungene statt schnurgerade Grate
        const u = D1 / lerp(reicht(plan, w1), .9, .05 + .25 * stufe(.5, 1, D1)) + an * (.09 * rau(X * 1.7 + 20, Y * 1.7, Z * 1.7) + .025 * welle); if (u >= 1) continue;
        if (B.art === "kegel") { const rand = .17, s = (1 - u) ** 1.2 * 1.3; v = D1 < rand ? Math.min(s, .62 + .4 * (D1 / rand) ** 3) : s; gl = Math.max(gl, 1 - stufe(.07, .17, D1)); }
        else v = Math.max(v, ks * (1 - u) ** (B.art === "zacken" ? 1.3 : 1.2));
      }
      if (B.art !== "spitz" && B.art !== "zacken") v *= k; berg = Math.max(berg, v);
    }
    const V = L * rund; H[i] = (o * (1 - Math.min(1, Math.abs(berg) * 2)) + B.a * berg) * V; G[i] = gl * V; Sch[i] = Math.max(0, berg) * V; R[i] += Math.sign(R[i] || 1) * Math.max(0, berg) * .5;
  }
  const W = N + 1 + 2 * RAND, glaetten = F => { const o = Float32Array.from(F); for (let s = 0; s < 6; s++) for (let i = 1; i < W - 1; i++) for (let j = 1; j < W - 1; j++) { const c = s * W * W + i * W + j; F[c] = .52 * o[c] + .08 * (o[c - 1] + o[c + 1] + o[c - W] + o[c + W]) + .04 * (o[c - W - 1] + o[c - W + 1] + o[c + W - 1] + o[c + W + 1]); } }; glaetten(H); glaetten(Sch);   // Grate ohne Zackenrand
  const r = { N, H, G, B: A, R, S: Sch, a: B.a, tief: B.tief ?? .5, gipfel: B.gipfel, band: B.band || 0, netz: !!P.netz, berge: E.length, vorlage: E }; return { ...r, h: liest(N, H), boden: liest(N, A), fluss: liest(N, R) };
}
/** unter jedem Ding einebnen: D = [{ p, R, auf }] */
export function ebne(r, D) {
  const E = D.map(({ p, R, auf }) => ({ p, auf, i: R * 1.02, a: R * 1.5 + .03, c: Math.cos(Math.min(1.5, R * 1.5 + .03)) })), Q = gitter(r.N), H = Float32Array.from(r.H), S = Float32Array.from(r.S);
  for (let i = 0, j = 0; i < H.length; i++, j += 3) for (const e of E) { const d = Q[j] * e.p[0] + Q[j + 1] * e.p[1] + Q[j + 2] * e.p[2]; if (d > e.c) { const u = stufe(e.i, e.a, Math.acos(Math.min(1, d))); H[i] = lerp(e.auf, H[i], u); S[i] *= u; } }
  return { ...r, H, S, h: liest(r.N, H) };
}
/** Zahlen für die Grafikkarte, 12 je Ecke: Richtung und Höhe · Normale und Glut · Rauschen, Fluss, Mulde (< 0) oder Kante (> 0), Bergstufe */
export function bodenNetz(r) {
  const { N, H } = r, D = gitter(N), M = N + 1 + 2 * RAND, aus = new Float32Array(6 * (N + 1) * (N + 1) * 12), ort = new Float32Array(H.length * 3); let o = 0; for (let i = 0; i < ort.length; i++) ort[i] = D[i] * (1 + H[Math.floor(i / 3)]);
  for (let s = 0; s < 6; s++) for (let i = RAND; i <= N + RAND; i++) for (let j = RAND; j <= N + RAND; j++) {
    const c = s * M * M + i * M + j, a = (c - M) * 3, b = (c + M) * 3, d = (c - 1) * 3, e = (c + 1) * 3, ux = ort[b] - ort[a], uy = ort[b + 1] - ort[a + 1], uz = ort[b + 2] - ort[a + 2], vx = ort[e] - ort[d], vy = ort[e + 1] - ort[d + 1], vz = ort[e + 2] - ort[d + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const nah = (H[c - 2 * M] + H[c + 2 * M] + H[c - 2] + H[c + 2]) / 4, fern = (H[c - 4 * M] + H[c + 4 * M] + H[c - 4] + H[c + 4]) / 4;
    aus[o] = D[c * 3]; aus[o + 1] = D[c * 3 + 1]; aus[o + 2] = D[c * 3 + 2]; aus[o + 3] = H[c]; aus[o + 4] = nx / l; aus[o + 5] = ny / l; aus[o + 6] = nz / l; aus[o + 7] = r.G[c]; aus[o + 8] = r.B[c]; aus[o + 9] = r.R[c]; aus[o + 10] = ((H[c] - nah) * 1.4 + (H[c] - fern) * .8) * 40; aus[o + 11] = r.S[c]; o += 12;
  } return aus;
}
export function netzFolge(N) { const l = new Uint32Array(36 * N * N), E = N + 1; let o = 0; for (let s = 0; s < 6; s++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = s * E * E + i * E + j; l.set([a, a + E, a + E + 1, a, a + E + 1, a + 1], o); o += 6; } return l; }
/** glatte Kugel als Dreiecke (Startbild) */
export const glatt = n => { const l = [], p = (i, j) => { const a = i / n * Math.PI, b = j / n * Math.PI; return [Math.sin(a) * Math.cos(b), Math.cos(a), -Math.sin(a) * Math.sin(b)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * n; j++) { const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; l.push(...a, ...b, ...c, ...a, ...c, ...d); } return new Float32Array(l); };
