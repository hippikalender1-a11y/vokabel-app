// 721 Die Oberfläche der kleinen Welten: eine Kugel aus groben Dreiecken (Low Poly), darauf wenige große Berge mit klaren Spitzen. Rein rechnend: je Ecke eine Höhe (in Halbmessern),
// der Zeichner (maler.js) malt jedes Dreieck als ebene Fläche. Wasser liegt auf 0, unter jedem Ding und um die Rakete herum ist der Boden eben.
import { FLUSS, fbm, rng } from "./rauschen.js";
const klemm = v => Math.max(0, Math.min(1, v)), stufe = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, u) => a + (b - a) * u, norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** art: spitz = Gebirge, tafel = Tafelberge, kegel = Vulkane, kuppen = runde Hügel, zacken = Nadeln, krater; a = Höhe, h = sanfte Hügel dazwischen, gipfel/tief = Farbe oben und ab wo, band = Gesteinsschichten, rau = überall steinig (harte Flächen) */
export const BERGE = {
  wiese: { art: "spitz", a: .36, h: .03, gipfel: "schnee" }, winter: { art: "spitz", a: .38, h: .035, gipfel: "schnee", tief: .34 }, wueste: { art: "tafel", a: .24, h: .015, duene: .035, band: 1 }, vulkan: { art: "kegel", a: .38, h: .03, rau: 1 },
  meer: { art: "spitz", a: .32, h: .015, gipfel: "natur", tief: .3 }, mond: { art: "krater", a: .13, h: .03, rau: 1 }, zauber: { art: "zacken", a: .4, h: .03, gipfel: "akzent", tief: .55 }, bonbon: { art: "kuppen", a: .26, h: .03, gipfel: "schnee", tief: .55 },
  hightech: { art: "tafel", a: .17, h: 0 }, kolonie: { art: "tafel", a: .3, h: .02, band: 1 }, stadt: { art: "kuppen", a: .2, h: .03, gipfel: "natur", tief: .2 }, katzen: { art: "kuppen", a: .25, h: .03, gipfel: "schnee", tief: .6 },
};
/** je Art: wie viele, Halbmesser von–bis, Abstand zueinander */
const RICHT = Array.from({ length: 300 }, (_, i) => { const y = 1 - (i + .5) / 150, r = Math.sqrt(1 - y * y), w = i * 2.39996; return [Math.cos(w) * r, y, Math.sin(w) * r]; }), quer = m => { const a = norm(Math.abs(m[1]) > .9 ? [0, -m[2], m[1]] : [m[2], 0, -m[0]]); return [a, [m[1] * a[2] - m[2] * a[1], m[2] * a[0] - m[0] * a[2], m[0] * a[1] - m[1] * a[0]]]; };
/** Punkte auf Ringen um die Mitte: [Abstand in Halbmessern, Zahl] – so sitzen Kraterränder und die Kanten der Tafelberge genau */
const RINGE = { spitz: [[.42, 5], [1, 8]], tafel: [[.62, 7], [.98, 8]], kegel: [[.12, 4], [.27, 7], [1, 9]], kuppen: [[.5, 6], [.97, 8]], zacken: [[.5, 4], [1, 6]], krater: [[.5, 5], [.94, 9], [1.3, 9]] };
const FORM = { spitz: [7, .32, .48, .66], tafel: [5, .34, .5, .82], kegel: [5, .4, .56, .78], kuppen: [6, .3, .44, .7], zacken: [10, .2, .32, .66], krater: [8, .24, .42, 1] };

// ── das Netz (722): Punkte in ungleichen Abständen – weit in der Ebene, eng an Bergen und Küsten –, dazwischen Dreiecke (Hülle der Punkte auf der Kugel) ──
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Dreiecke [a, b, c, na, nb, nc]: Ecken und die Nachbarn jenseits der Kanten ab, bc, ca */
function dreiecke(P) {
  let F = []; const neu = (a, b, c) => { const n = kreuz(P[b].map((v, k) => v - P[a][k]), P[c].map((v, k) => v - P[a][k])); return { e: [a, b, c], n, d: punkt(n, P[a]) }; };
  { const [a, b, c, d] = [0, 1, 2, 3]; for (const q of [[a, b, c, d], [a, c, d, b], [a, d, b, c], [b, d, c, a]]) { const f = neu(q[0], q[1], q[2]); F.push(punkt(f.n, P[q[3]]) > f.d ? neu(q[0], q[2], q[1]) : f); } }
  for (let i = 4; i < P.length; i++) {
    const p = P[i], bleibt = [], K = new Set(); for (const f of F) { if (f.n[0] * p[0] + f.n[1] * p[1] + f.n[2] * p[2] > f.d + 1e-12) { const [a, b, c] = f.e; K.add(a * 4096 + b); K.add(b * 4096 + c); K.add(c * 4096 + a); } else bleibt.push(f); }
    for (const k of K) { const a = Math.floor(k / 4096), b = k % 4096; if (!K.has(b * 4096 + a)) bleibt.push(neu(a, b, i)); } F = bleibt;
  }
  const W = new Map(); F.forEach(({ e: [a, b, c] }, i) => { W.set(a * 4096 + b, i); W.set(b * 4096 + c, i); W.set(c * 4096 + a, i); }); return F.map(({ e: [a, b, c] }) => [a, b, c, W.get(b * 4096 + a), W.get(c * 4096 + b), W.get(a * 4096 + c)]);
}
/** Wert an einer beliebigen Stelle: zwischen den drei Ecken des Dreiecks gemittelt – genau die Fläche, die gezeichnet wird. Gesucht wird von Nachbar zu Nachbar */
const liest = (N, W) => p => {
  let t = N.zuletzt || 0; for (let k = 0; k < 400; k++) { const [a, b, c, x, y, z] = N.D[t], A = N.P[a], B = N.P[b], C = N.P[c], w = punkt(kreuz(A, B), p), u = punkt(kreuz(B, C), p), v = punkt(kreuz(C, A), p); if (w >= -1e-9 && u >= -1e-9 && v >= -1e-9 || k === 399) { N.zuletzt = t; const s = u + v + w; return (W[a] * u + W[b] * v + W[c] * w) / s; } t = w <= u && w <= v ? x : u <= v ? y : z; }
};

/** Boden einer Welt: frei = so weit um den Pol bleibt es eben, rho = Größe des Planeten → { N: { P: Ecken, D: Dreiecke }, H: Höhe, G: Glut (> 0 Lava, < 0 Kraterboden), B: Rauschen des Bodens, R: Fluss, S: wie weit oben am Berg, h(p), boden(p) } */
export function relief({ P, thema, S, saat, grob = 1, frei = .2, rho = 1 }) {
  const B = BERGE[thema], weit = lerp(.19, .125, rho), z = rng(saat * 37 + 19), q = p => [p[0] * grob + S[0], p[1] * grob + S[1], p[2] * grob + S[2]], boden = ([x, y, w]) => fbm(x * 1.25, y * 1.25, w * 1.25, 3) * 1.5 + .5; z();
  const ufer = P.insel ? .585 : P.see || -9, oben = RICHT.map(p => boden(q(p))).sort((a, b) => a - b), hoch = Math.max(ufer + (P.insel ? .035 : .06), oben[Math.floor(oben.length * .42)]);
  // einzelne Berge: Mitte m, Halbmesser r, Höhe k – möglichst auf hohem Land, nie an der Rakete
  const trocken = (m, e) => { if (ufer < 0) return true; const [a, b] = quer(m); return [0, 1, 2, 3, 4, 5].every(i => boden(q(norm(m.map((c, k) => c + (a[k] * Math.cos(i * 1.047) + b[k] * Math.sin(i * 1.047)) * e)))) > ufer); };   // rund um die Spitze festes Land
  const E = [], [zahl, r0, r1, eng] = FORM[B.art], soll = Math.max(3, Math.round(zahl * lerp(.45, 1, rho)));
  for (let v = 0; v < 500 && E.length < soll; v++) { const y = 1.8 * z() - .94, w = z() * 6.283, s = Math.sqrt(1 - y * y), m = [Math.cos(w) * s, y, Math.sin(w) * s], g = z(), r = lerp(r0, r1, E.length < 2 ? .7 + .3 * g : g) * (v > 250 ? .8 : 1); if (Math.acos(y) < frei + r * .8 || boden(q(m)) < hoch || !trocken(m, r * (P.insel ? .25 : .45)) || !E.every(e => Math.hypot(...m.map((c, i) => c - e.m[i])) > (e.r + r) * eng)) continue; E.push({ m, r, k: lerp(.55, 1, (r - r0 * .8) / (r1 - r0 * .8)) * (.9 + .1 * g) }); }
  // Punkte: zuerst Spitzen, Ränder und Füße der Berge, dann der Rest mit wechselndem Abstand
  const O = [], zu0 = [], platz = (p, ab) => { const c = Math.cos(ab); for (let i = 0; i < O.length; i++) { const q = O[i]; if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] > c) return false; } return true; }, setze = (p, ab, b) => { if (!platz(p, ab)) return; O.push(p); zu0.push(b); };
  for (const { m } of E) setze(m, .02, 1);
  for (const { m, r } of E) { const [a, b] = quer(m), w0 = z() * 6.283; for (const [d, n] of RINGE[B.art]) { const zahl = Math.max(4, Math.round(n * (.8 + .5 * z()))), w1 = w0 + z() * 2; for (let i = 0; i < zahl; i++) { const w = w1 + (i + .5 * z()) / zahl * 6.283, e = r * d * (.93 + .14 * z()); setze(norm(m.map((c, k) => c * Math.cos(e) + (a[k] * Math.cos(w) + b[k] * Math.sin(w)) * Math.sin(e))), weit * .3, 0); } } }
  for (let v = 0; v < 5200; v++) {
    const y = 2 * z() - 1, w = z() * 6.283, s = Math.sqrt(1 - y * y), p = [Math.cos(w) * s, y, Math.sin(w) * s]; if (!platz(p, weit * .5)) continue; const Q = q(p), h = boden(Q), ab = weit * (.5 + 1.2 * stufe(-.2, .24, fbm(p[0] * 2.3 + S[1], p[1] * 2.3, p[2] * 2.3, 2))), nah = E.some(e => punkt(p, e.m) > Math.cos(e.r * 1.05 + weit * .8)), fluss = P.fluss && h < .68 && Math.abs(fbm(Q[0] * FLUSS.f + FLUSS.x, Q[1] * FLUSS.f + FLUSS.y, Q[2] * FLUSS.f + FLUSS.z, 3)) < .1, rand = Math.abs(h - ufer) < .05 || (P.insel && Math.abs(h - .632) < .03);
    setze(p, nah ? weit * (.62 + .5 * z()) : fluss || rand ? Math.min(ab, weit * .62) : ab, 0);
  }
  const N = { P: O, D: dreiecke(O) }, kante = weit, M = O.length, H = new Float32Array(M), G = new Float32Array(M), A = new Float32Array(M), R = new Float32Array(M), Sch = new Float32Array(M), fest = { has: i => zu0[i] === 1 };
  O.forEach((p, i) => {
    const [x, y, w] = q(p), b = A[i] = boden([x, y, w]), pol = Math.acos(Math.min(1, Math.max(-1, p[1]))), zu = z(), rund = stufe(frei, frei + .14, pol), L = P.insel ? stufe(.585, .625, b) : P.see ? stufe(P.see, P.see + .07, b) : 1;
    R[i] = P.fluss ? fbm(x * FLUSS.f + FLUSS.x, y * FLUSS.f + FLUSS.y, w * FLUSS.f + FLUSS.z, 3) : 9; if (!rund || !L) return;
    let o = B.h * (.3 + .9 * zu) * (1 - .6 * (Math.abs(R[i]) < (P.fluss || 0) * 2)), berg = 0, gl = 0; if (B.duene) o += B.duene * (1 - Math.abs(Math.sin(x * 6 + w * 4 + 4 * fbm(x * 1.6, y * 1.6, w * 1.6, 2))));
    for (const { m, r, k } of E) {
      const d = Math.acos(Math.min(1, punkt(p, m))) / r; if (d > 1.35) continue; const rau = fest.has(i) ? 1 : .74 + .52 * zu;
      if (B.art === "krater") { const t = k * (.6 + r * 1.3); berg += d < .8 ? -.5 * t * (1 - (d / .8) ** 3) : t * Math.max(0, 1 - Math.abs(d - .95) / .34) * (.8 + .4 * zu); if (d < .7) gl = -1; }
      else if (d < 1) { let v;
        if (B.art === "spitz") v = (1 - d) ** 1.35 * rau; else if (B.art === "zacken") v = (1 - d) ** 1.3 * (.7 + .3 * rau); else if (B.art === "kuppen") v = (1 - d * d) ** .85 * (.9 + .1 * rau);
        else if (B.art === "tafel") v = stufe(.98, .66, d); else { v = d < .14 ? .5 : (1 - d) ** .95 * 1.15 * (.92 + .16 * zu); if (d < .14) gl = 1; else if (d < .4) v = Math.min(v, .86 + .1 * zu); }
        berg = Math.max(berg, v * k); }
    }
    const V = L * rund; H[i] = (o * (1 - Math.min(1, Math.abs(berg) * 2)) + B.a * berg) * V; G[i] = gl * V; Sch[i] = berg * V + (fest.has(i) ? 0 : (zu - .5) * .16); R[i] += Math.sign(R[i] || 1) * Math.max(0, berg) * .5;
  });
  const r = { N, P: O, H, G, B: A, R, S: Sch, a: B.a, tief: B.tief ?? .5, gipfel: B.gipfel, band: B.band || 0, rau: B.rau || 0, netz: !!P.netz, kante, berge: E.length }; return { ...r, h: liest(N, H), boden: liest(N, A), fluss: liest(N, R) };
}
/** unter jedem Ding einebnen: D = [{ p, R, auf }] */
export function ebne(r, D) {
  const E = D.map(({ p, R, auf }) => ({ p, auf, i: R + r.kante * .7, a: R + r.kante * 1.7 })), H = r.H.map((h, i) => { for (const e of E) { const d = punkt(r.P[i], e.p); if (d > .5) { const w = Math.acos(Math.min(1, d)); if (w < e.a) h = lerp(e.auf, h, stufe(e.i, e.a, w)); } } return h; });
  const Sch = r.S.map((v, i) => Math.min(v, H[i] / r.a + .1));   // wo eingeebnet wurde, liegt auch kein Schnee mehr
  return { ...r, H, S: Sch, h: liest(r.N, H) };
}
/** 722 „Glättungswinkel“: Flächen, die flacher als das aneinanderstoßen, gehen weich ineinander über; nur steilere Kanten sind scharf. cos des Winkels */
export const WINKEL = 27 * Math.PI / 180;
/** 723: wie steinig eine Fläche ist (0 = weich, 1 = jede Kante scharf): ganze Steinwelten, Berghänge und Krater; sonst wird der Boden nach oben hin kantiger */
const steinig = (r, t, steil) => r.rau ? 1 : Math.max(stufe(.1, .3, (Math.abs(r.H[t[0]]) + Math.abs(r.H[t[1]]) + Math.abs(r.H[t[2]])) / 3 / r.a), stufe(.04, .09, steil));
/** Zahlen für die Grafikkarte, 16 je Ecke und jedes Dreieck für sich: Richtung und Höhe · Normale und Glut · Mitte der Fläche und Zufall · Rauschen, Fluss, Steilheit der Fläche, Bergstufe */
export function bodenNetz(r) {
  const { P, D } = r.N, aus = new Float32Array(D.length * 48), Q = P.map((p, i) => p.map(v => v * (1 + r.H[i]))), um = P.map(() => []), roh = D.map(([a, b, c], i) => { um[a].push(i); um[b].push(i); um[c].push(i); return kreuz(Q[b].map((v, k) => v - Q[a][k]), Q[c].map((v, k) => v - Q[a][k])); }), ein = roh.map(norm); let o = 0, x = 7;
  D.forEach((t, j) => {
    const e = ein[j], m = norm([0, 1, 2].map(k => P[t[0]][k] + P[t[1]][k] + P[t[2]][k])), steil = 1 - punkt(e, m); x = (x * 16807) % 2147483647; const hart = steinig(r, t, steil), zu = .5 + (x / 2147483647 - .5) * (r.netz ? 1 : hart), grenze = Math.cos(WINKEL * (1 - hart));
    for (let k = 0; k < 3; k++) { const i = t[k], n = [0, 0, 0]; for (const f of um[i]) if (f === j || punkt(ein[f], e) > grenze) { n[0] += roh[f][0]; n[1] += roh[f][1]; n[2] += roh[f][2]; } aus.set(P[i], o); aus[o + 3] = r.H[i]; aus.set(norm(n), o + 4); aus[o + 7] = r.G[i]; aus.set(m, o + 8); aus[o + 11] = zu; aus[o + 12] = r.B[i]; aus[o + 13] = r.R[i]; aus[o + 14] = steil; aus[o + 15] = r.S[i]; o += 16; }
  }); return aus;
}
/** glatte Kugel als Dreiecke (Startbild) */
export const glatt = n => { const l = [], p = (i, j) => { const a = i / n * Math.PI, b = j / n * Math.PI; return [Math.sin(a) * Math.cos(b), Math.cos(a), -Math.sin(a) * Math.sin(b)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * n; j++) { const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; l.push(...a, ...b, ...c, ...a, ...c, ...d); } return new Float32Array(l); };
