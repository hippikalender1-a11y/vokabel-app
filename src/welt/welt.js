// 698 Bauplan einer kleinen Welt: welches Ding wo steht. Rein rechnend. Mit jedem Schwung Wörter kommt etwas dazu, die Orte bleiben dabei gleich.
// Landdinge stehen nur an Land, Boote nur im Wasser – geprüft wird die ganze Standfläche.
import { modell } from "./modelle.js";
import { fbm, hex, imFluss, rng } from "./rauschen.js";
import { ebne, relief } from "./relief.js";
import { palette } from "./themen.js";
import { VOLL, durchmesser } from "../logik/flug.js";
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// 705: Alle Dinge sind auf jedem Planeten gleich groß; ein großer Planet hat mehr Fläche und deshalb mehr davon. Die Fläche wächst wie die Vokabeln, also auch die Zahl der Dinge.
// 713: mehr davon, und zwischen den Gruppen steht hier und da etwas allein.
// 721: umgekehrt – wenige große Dinge, auf dem Handy auf einen Blick zu erkennen (etwa eines je sieben Wörter)
export const MAX = 22, dinge = n => n < 6 ? 0 : Math.min(MAX, Math.round(1.3 + n * .138));   // 6 → 2, 20 → 4, 35 → 6, 60 → 10, 150 → 22
/** Größe eines Planeten mit n Vokabeln (ausgewachsen = 1); Dinge sind in Halbmessern des ausgewachsenen gemessen, auf kleineren also entsprechend größer im Verhältnis */
export const groesse = n => Math.max(.16, durchmesser(n));
const HOCH = .6;   // so hoch ragt das Höchste (ein Blickfang) über den Boden
/** 721: um so viel sind Dinge im Verhältnis zu einem kleineren Planeten größer */
const mehrMass = rho => rho ** -.62;
/** halbe Bildbreite in Halbmessern dieses Planeten, in die alles hineinpasst */
export const weitVon = n => n < 6 ? 1.04 : 1.04 + HOCH * mehrMass(groesse(n));
export const versatz = saat => { const z = rng(saat * 91 + 3); return [z() * 80, z() * 80, z() * 80]; };
/** Höhe des Bodens an einem Punkt der Kugel; 713: wo ein Fluss fließt, gilt sie als ganz unten (−1) – dort steht nichts */
export const bodenHoehe = (S, P, H = hoehe(S)) => { return P.fluss ? p => { const h = H(p); return imFluss([p[0] + S[0], p[1] + S[1], p[2] + S[2]], h, P.fluss) ? -1 : h; } : H; };
const hoehe = S => ([x, y, z]) => fbm((x + S[0]) * 1.25, (y + S[1]) * 1.25, (z + S[2]) * 1.25, 3) * 1.5 + .5;
const UM = [.55, 1].flatMap(q => Array.from({ length: 8 }, (_, i) => [q * Math.cos(i * .785), q * Math.sin(i * .785)]));
const quer = p => { const a = norm(kreuz(Math.abs(p[1]) > .98 ? [1, 0, 0] : [0, 1, 0], p)); return [a, kreuz(p, a)]; };
const flaeche = (H, p, r, gut) => { if (!gut(H(p))) return false; const [a, b] = quer(p); return UM.every(([u, v]) => gut(H(norm(p.map((q, i) => q + (a[i] * u + b[i] * v) * r))))); };
/** Maße eines Modells: höchster Punkt und Halbmesser der Standfläche */
const masse = new WeakMap(), mass = netz => { let m = masse.get(netz); if (!m) { let h = 0, r = 0; for (const t of netz.t) for (const [x, y, z] of t.P) { h = Math.max(h, y); r = Math.max(r, Math.hypot(x, z)); } masse.set(netz, m = { h, r }); } return m; };
/**
 * 705: Die Dinge stehen in Gruppen – ein Wäldchen, ein Dorf, eine Felsgruppe –, dazwischen bleibt der Boden frei. In der Mitte das Größte, außen herum dicht gedrängt
 * Kleineres, nichts ineinander. Die Gruppen füllen sich nacheinander: neue Wörter lassen erst die letzte wachsen, dann entsteht die nächste. Um den Pol bleibt Platz für die Rakete.
 */
export const POL = .17;   // so weit um den Pol steht nichts (Halbmesser des ausgewachsenen Planeten)
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), landArt = P => P.insel ? h => h > .59 : P.see ? h => h > P.see + .01 : h => h > -.9, wasserArt = h => h < .56;
/** Mitten der Gruppen: die ersten drei nicht ganz unten, die zweite nicht zu weit von der ersten (man sieht beide), sonst gut verteilt */
function mitten(P, H, saat) {
  const z0 = rng(saat * 53 + 7), M = [], land = landArt(P), wo = () => { const y = 1.74 * z0() - .94, w = z0() * 6.283, r = Math.sqrt(1 - y * y); return [Math.cos(w) * r, y, Math.sin(w) * r]; };
  for (let v = 0; v < 14; v++) { let best = null, wert = -9; for (let k = 0; k < (P.insel ? 260 : 90); k++) { const p = wo(), u = z0(); if (v < 3 && (p[1] < -.35 || p[1] > .6) || !flaeche(H, p, P.insel ? .06 : .13, land)) continue; const e = M.length ? Math.min(...M.map(q => abstand(p, q))) : 1; if (e < (v < 8 ? .62 : .42)) continue; const w = M.length === 1 ? -Math.abs(e - .95) : Math.min(e, 1.1) + u * .25; if (w > wert) { wert = w; best = p; } } if (best) M.push(best); }
  return M;
}
/** 729 andere Anordnung: genau die Dinge der Vorlage O0, wieder in ihren Gruppen, aber an neuen Plätzen; findet eines dort keinen Platz, steht es irgendwo für sich */
function umstellen(P, H, saat, O0, rho) {
  const G = mehrMass(rho), M = mitten(P, H, saat), l = [], z = rng(saat * 131 + 41), land = landArt(P); z();
  for (const o of O0) {
    const geht = o.art === "boot" ? wasserArt : land, c = M[o.gr], w0 = z() * 6.283, setz = (p, eng, fuss) => { if (Math.acos(Math.min(1, p[1])) < POL / rho + o.R || !l.every(q => abstand(p, q.p) > (q.R + o.R) * eng) || !flaeche(H, p, Math.max(.03, Math.min(.2, o.R * fuss)), geht)) return false; l.push({ ...o, p }); return true; }; let da = false;
    if (c) { const [a, b] = quer(c); if (!l.some(q => q.gr === o.gr)) da = setz(c, .9, .7); for (let t = 0; t < 90 && !da; t++) { const e = Math.min(1.45, (.08 + t * .01) * G), w = w0 + t * 2.4; da = setz(norm(c.map((q, k) => q * Math.cos(e) + (a[k] * Math.cos(w) + b[k] * Math.sin(w)) * Math.sin(e))), .9, .7); } }
    for (let t = 0; t < 900 && !da; t++) { const y = 1.8 * z() - .94, w = z() * 6.283, r = Math.sqrt(1 - y * y); da = setz([Math.cos(w) * r, y, Math.sin(w) * r], t < 300 ? 1.1 : t < 600 ? .9 : .78, t < 300 ? .7 : .45); }
  }
  return l;
}
function gruppen(P, H, saat, key, viele, rho) {
  const G = mehrMass(rho), l = [], M = mitten(P, H, saat), land = landArt(P), wasser = wasserArt, d2 = abstand, NATUR = P.n.filter(a => a !== "berg"), BAU = P.b, zeichen = P.w === "rakete" ? "schuessel" : P.w;
  // einzelne Dinge zwischen den Gruppen (713): nach jeder zweiten Gruppe eines, mit Abstand zu allem anderen
  const allein = j => { const z = rng(saat * 173 + j * 509 + 29), art = P.flach.length && z() < .3 ? P.flach[j % P.flach.length] : NATUR[Math.floor(z() * NATUR.length)], n = modell(art, P, key), { h, r } = mass(n), s = Math.min(P.flach.includes(art) ? .46 : .45 + .08 * z(), (HOCH - .02) / Math.max(h, .1)) * G, R = r * s * .92, gier = z() * 6.28; for (let v = 0; v < 60; v++) { const y = 1.7 * z() - .9, w = z() * 6.283, q = Math.sqrt(1 - y * y), p = [Math.cos(w) * q, y, Math.sin(w) * q]; if (Math.acos(Math.min(1, y)) < POL / rho + R || !l.every(o => d2(p, o.p) > o.R + R + (v < 40 ? .16 : .05) * G) || !flaeche(H, p, Math.max(.03, Math.min(.2, R * .8)), land)) continue; l.push({ p, s, R, art, gier, zeichen: false }); return; } };
  for (const runde of [0, 1, 2]) M.forEach((c, j) => {   // sind alle Gruppen voll und fehlt noch etwas, wachsen sie in einer zweiten Runde weiter
    const z = rng(saat * 131 + j * 977 + runde * 7919 + 11), [a, b] = quer(c), bau = j % 2 === 1, zahl = 3 + Math.floor(z() * 3), haupt = NATUR[(j + Math.floor(z() * NATUR.length)) % NATUR.length];
    for (let i = runde ? 1 : 0; i < zahl; i++) {
      const [g1, g2, g3, w0] = [z(), z(), z(), z() * 6.283]; if (l.length >= viele) return;
      const mitte = !i, blick = mitte && (j === 1 || j === 4), flach = i === zahl - 1 && P.flach.length && g1 < .6, art = flach ? P.flach[j % P.flach.length] : blick ? j === 1 ? zeichen : BAU[Math.floor(g2 * BAU.length)] : bau ? mitte || g1 < .62 ? BAU[Math.floor(g2 * BAU.length)] : haupt : mitte || g1 < .72 ? haupt : NATUR[Math.floor(g2 * NATUR.length)];
      const nimm = (art, geht, s0) => { const n = modell(art, P, key), { h, r } = mass(n), s = Math.min(s0, (HOCH - .02) / Math.max(h, .1)) * G, R = r * s * .92;
        for (let t = 0; t < 90; t++) { const e = Math.min(1.45, mitte ? 0 : (.08 + t * .01) * G), w = w0 + t * 2.4, p = mitte ? c : norm(c.map((q, k) => q * Math.cos(e) + (a[k] * Math.cos(w) + b[k] * Math.sin(w)) * Math.sin(e))); if (Math.acos(Math.min(1, p[1])) < POL / rho + R || !l.every(q => d2(p, q.p) > (q.R + R) * .9) || !flaeche(H, p, Math.max(.03, Math.min(.2, R * .7)), geht)) { if (mitte) break; continue; } return l.push({ p, s, R, art, gier: g3 * 6.28, zeichen: blick, gr: j }); } return 0; };
      const s0 = flach ? .5 : blick ? .68 : .47 + .09 * g3;   // feste Größe; nur der Blickfang ragt heraus
      if (!nimm(art, land, s0) && P.insel) nimm("boot", wasser, .44); else if (P.insel && i === 2 && l.length < viele) nimm("boot", wasser, .44);
    }
    if (!P.insel && l.length < viele && (j + runde) % 2 === 0) allein(j + runde * 31);
  });
  return l;
}
const klemm = v => Math.max(0, Math.min(1, v)), farbe = c => c.map(v => Math.min(1, v / 255));
/** Modell als Zahlenreihe: je Ecke Ort, Richtung, Farbe, Eigenlicht (10 Werte) – einmal je Modell */
const gepackt = new WeakMap(), packe = netz => {
  let a = gepackt.get(netz); if (a) return a; a = new Float32Array(netz.t.length * 30); let o = 0;
  for (const t of netz.t) { const f = farbe(t.f); for (let k = 0; k < 3; k++) { a.set(t.P[k], o); a.set(t.N[k], o + 3); a.set(f, o + 6); a[o + 9] = t.gl; o += 10; } } gepackt.set(netz, a); return a;
};
export const fuege = (l, n) => { const a = new Float32Array(n); let o = 0; for (const x of l) { a.set(x, o); o += x.length; } return a; };
/** Modell auf die Kugel stellen: aus dem flachen Boden wird die Wölbung der Kugel */
export function stelle(teile, scheine, netz, [px, py, pz], s, gier, auf = 0) {
  const [ax, ay, az] = norm(kreuz(Math.abs(py) > .98 ? [1, 0, 0] : [0, 1, 0], [px, py, pz])), [bx, by, bz] = kreuz([px, py, pz], [ax, ay, az]), c = Math.cos(gier), d = Math.sin(gier), X0 = ax * c + bx * d, X1 = ay * c + by * d, X2 = az * c + bz * d, Z0 = ax * d - bx * c, Z1 = ay * d - by * c, Z2 = az * d - bz * c;
  const punkt = (a, o, x, y, z) => { x *= s; z *= s; const u = px + X0 * x + Z0 * z, v = py + X1 * x + Z1 * z, w = pz + X2 * x + Z2 * z, h = (.99 + auf + y * s) / Math.sqrt(u * u + v * v + w * w); a[o] = u * h; a[o + 1] = v * h; a[o + 2] = w * h; };
  const q = packe(netz), a = new Float32Array(q.length);
  for (let o = 0; o < q.length; o += 10) { punkt(a, o, q[o], q[o + 1], q[o + 2]); const n0 = q[o + 3], n1 = q[o + 4], n2 = q[o + 5]; a[o + 3] = X0 * n0 + px * n1 + Z0 * n2; a[o + 4] = X1 * n0 + py * n1 + Z1 * n2; a[o + 5] = X2 * n0 + pz * n1 + Z2 * n2; a[o + 6] = q[o + 6]; a[o + 7] = q[o + 7]; a[o + 8] = q[o + 8]; a[o + 9] = q[o + 9]; }
  teile.push(a); for (const l of netz.licht) { const e = [0, 0, 0]; punkt(e, 0, ...l.p); scheine.push(...e, l.r * s, ...farbe(hex(l.f)), l.a * .55); }
}
/** Neigung der Achse und Drehung → Matrix (Spalten) */
export const NEIGUNG = .38;
export function lage(dreh, neig = NEIGUNG) { const c = Math.cos(neig), s = Math.sin(neig), C = Math.cos(dreh), S = Math.sin(dreh); return new Float32Array([C, S * s, -S * c, 0, c, s, S, -C * s, C * c]); }
/** Drehung, bei der die ersten Dinge gut zu sehen sind (das Wahrzeichen zählt dreifach); O = [{ p, zeichen }] */
export function schoeneSeite(O, neig = NEIGUNG) { let best = 0, wert = -9; for (let k = 0; k < 24; k++) { const w = k / 24 * 6.283; let s = 0; O.slice(0, 12).forEach(({ p, zeichen }, i) => { const t = -p[0] * Math.sin(w) + p[2] * Math.cos(w), x = p[0] * Math.cos(w) + p[2] * Math.sin(w), z = p[1] * Math.sin(neig) + t * Math.cos(neig), hell = -.5 * x + .62 * (p[1] * Math.cos(neig) - t * Math.sin(neig)) + .6 * z; s += (z > 0 ? Math.min(z, .7) * (.35 + .65 * klemm(hell + .2)) : -.15) * (zeichen ? 3 : i < 5 ? 1.8 : 1); }); if (s > wert) { wert = s; best = w; } } return best; }
/** was nacheinander um die Welt kreist: je UM_JE Wörter über das Tagesziel hinaus eines */
export const KREIST = [["mond", 0], ["mond", 1], ["satellit"], ["mond", 2], ["station"], ["mond", 3], ["ufo"]], UM_JE = 20;
export const kreist = mehr => Math.max(0, Math.min(KREIST.length, Math.floor(mehr / UM_JE)));
/** 718: liegt an diesem Punkt der Kugel offenes Wasser (Meer, See, sonst ein Fluss)? null = diese Welt hat keines */
export const wasserVon = b => { const { P, versatz: S } = b; if (!P.insel && !P.see && !(P.fluss && !P.lava)) return null; const H = hoehe(S), tief = P.insel ? .55 : P.see ? P.see - .025 : -9; return p => { const h = H(p); return h < tief || (!P.see && !P.insel && imFluss([p[0] + S[0], p[1] + S[1], p[2] + S[2]], h, P.fluss * .5)); }; };
/** so viel davon ist bei n Wörtern zu sehen (mehr = Wörter über das Tagesziel hinaus) – der Bauplan selbst bleibt gleich, beim Üben muss nichts neu gebaut werden */
export const sichtbar = (b, n, mehr = 0) => ({ stufe: n < 3 ? 0 : n < 6 ? 1 : 2, ding: b.enden[Math.min(dinge(n), b.enden.length - 1)], schein: b.scheinEnden[Math.min(dinge(n), b.scheinEnden.length - 1)], flug: kreist(mehr) });
/** 714 Blinklichter: ab etwa 20 Wörtern bekommt jedes weitere Ding ein, zwei kleine Lichter in seine Nähe – Glühwürmchen, Laternen, Glut, Positionslichter. Eigenes Leuchten, keine echte Beleuchtung */
const GLIMM = { wiese: ["#fff29a", "#ffd670"], winter: ["#9fe8ff", "#ffe27a"], wueste: ["#ffb45a", "#ffe08a"], vulkan: ["#ff7a3c", "#ffd27a"], meer: ["#7ff5e6", "#ffe27a"], mond: ["#5ff0e0", "#ff7a90"], zauber: ["#9dffd0", "#ff8ac2"], bonbon: ["#ffffff", "#ff9fd0"], hightech: ["#2ff0e6", "#ff5fc4"], kolonie: ["#4fe8ff", "#ff9a4a"], stadt: ["#ffd98a", "#4ff0e0"], katzen: ["#ffe27a", "#6fd0ff"] }, GLIMM_AB = 3;
function glimmen(L, o, i, thema, saat, G) {
  if (i < GLIMM_AB) return; const z = rng(saat * 71 + i * 313 + 5), [a, b] = quer(o.p); z();
  for (let k = 0; k < 2; k++) { const w = z() * 6.283, e = o.R * (.7 + .7 * z()) + .03 * G, h = 1 + o.auf + (.03 + .12 * z()) * G, p = norm(o.p.map((q, j) => q + (a[j] * Math.cos(w) + b[j] * Math.sin(w)) * e)); L.push(...p.map(q => q * h), (.075 + .03 * z()) * G, ...farbe(hex(GLIMM[thema][(i + k) % 2])), 1 + Math.floor(z() * 40) + .62); }
}
const ECKEN = [[1, 0], [-.5, .87], [-.5, -.87]];
/** 720: Kleinkram neben einem Ding (721: höchstens eines, dafür groß genug zum Erkennen) */
function kleinkram(P, o, i, O, H, saat, rho, feste) {
  const G = mehrMass(rho);
  const z = rng(saat * 211 + i * 401 + 77), l = [], land = P.insel ? h => h > .592 : P.see ? h => h > P.see + .012 : h => h > -.9; z(); if (!P.k) return l; const zahl = feste ? feste.length : i % 3 === 2 ? 0 : 1, [a, b] = quer(o.p), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (let v = 0; v < 22 && l.length < zahl; v++) { const u = Math.floor(z() * P.k.length), art = feste ? feste[l.length] : P.k[u], s = (.27 + .05 * z()) * G, w = z() * 6.283, e = Math.min(1.2, o.R + (.05 + .17 * z()) * G), p = norm(o.p.map((q, j) => q * Math.cos(e) + (a[j] * Math.cos(w) + b[j] * Math.sin(w)) * Math.sin(e))), r = s * .45; if (Math.acos(Math.min(1, p[1])) < (POL - .03) / rho || !O.every(q => d(p, q.p) > q.R * .95 + r) || !l.every(q => d(p, q.p) > (q.s + s) * .5) || !land(H(p)) || !ECKEN.every(([u, v]) => land(H(norm(p.map((q, j) => q + (a[j] * u + b[j] * v) * Math.max(.02, r))))))) continue; l.push({ p, s, art, gier: z() * 6.283 }); }
  return l;
}
/** 729 Anordnung mit etwa gleich viel Land wie das Vorbild: aus acht Möglichkeiten die ähnlichste */
const PROBE = Array.from({ length: 160 }, (_, i) => { const y = 1 - (i + .5) / 80, r = Math.sqrt(1 - y * y), w = i * 2.39996; return [Math.cos(w) * r, y, Math.sin(w) * r]; });
function aehnlich(P, S0, saat) { const ufer = P.insel ? .59 : P.see; if (!ufer) return versatz(saat); const anteil = S => { const H = hoehe(S); return PROBE.filter(p => H(p) > ufer).length; }, soll = anteil(S0); let best = null, wert = 999; for (let i = 0; i < 8; i++) { const S = versatz(saat + i * 1009), d = Math.abs(anteil(S) - soll); if (d < wert) { wert = d; best = S; } } return best; }
const VORLAGEN = new Map();
/** Bauplan der ganzen Welt. o: { thema, saat = Anordnung, stamm = der Planet selbst (gleich saat: so wie er entstanden ist), ton = Farbdrehung, ring }; n = Vokabeln (danach richten sich Zahl und verhältnismäßige Größe der Dinge), mitFlug = nur so viele Monde bauen */
export function bauplan({ thema = "wiese", saat = 1, stamm = saat, ton = 0, ring = false }, n = VOLL, mitFlug = KREIST.length) {
  const P = palette(thema, ton), key = thema + ton, neu = stamm !== saat, S = neu ? aehnlich(P, versatz(stamm), saat) : versatz(saat), rho = groesse(n), grob = P.see || P.fluss || P.insel ? 1 : Math.max(.5, rho), D = [], L = [], enden = [0], scheinEnden = [0]; let ecken = 0;
  const kennung = `${key}|${stamm}|${n}`; if (neu && !VORLAGEN.has(kennung)) bauplan({ thema, saat: stamm, ton }, n, 0); const V = neu ? VORLAGEN.get(kennung) : null, K = [];
  // 720: Dinge stehen in den Tälern und an den Füßen der Berge, nicht auf den Gipfeln
  const R0 = relief({ P, thema, S, saat, grob, rho, frei: Math.min(.5, POL / rho), vorlage: V?.berge }), H = p => { const h = R0.boden(p); return P.fluss && Math.abs(R0.fluss(p)) < P.fluss * (1 - klemm((h - .5) / .22)) * 1.3 ? -1 : Math.abs(R0.h(p)) > .05 + R0.a * (P.insel ? .4 : .16) ? -9 : h; }, O = V ? umstellen(P, H, saat, V.O, rho) : gruppen(P, H, saat, key, dinge(n), rho);
  if (!V) O.forEach((o, i) => { o.nr = i; }); for (const o of O) o.auf = R0.h(o.p); const R1 = ebne(R0, O); for (const o of O) o.auf = R1.h(o.p);
  O.forEach((o, i) => { const vorher = D.length; stelle(D, L, modell(o.art, P, key), o.p, o.s, o.gier, o.auf + (P.flach.includes(o.art) ? .012 : 0)); const kram = kleinkram(P, o, i, O, H, saat, rho, V?.K[V.O.findIndex(q => q.nr === o.nr)]); K.push(kram.map(k => k.art)); for (const k of kram) stelle(D, L, modell(k.art, P, key), k.p, k.s, k.gier, R1.h(k.p) - .002); glimmen(L, o, i, thema, saat, mehrMass(rho)); for (let j = vorher; j < D.length; j++) ecken += D[j].length / 10; enden.push(ecken); scheinEnden.push(L.length / 8); });
  if (!V) { VORLAGEN.set(kennung, { O, K, berge: R0.vorlage }); while (VORLAGEN.size > 6) VORLAGEN.delete(VORLAGEN.keys().next().value); }   // die nächste Anordnung braucht sie
  const flug = KREIST.slice(0, mitFlug).map(([art, nr], i) => ({ art, daten: packe(modell(art, P, key, nr)), s: art === "mond" ? .3 - .025 * nr : art === "station" ? .3 : .26, w0: stamm * .7 + i * 2.4, R: 1.6 + (i % 3) * .2, kipp: -.28 + (i % 3) * .26, tempo: 1 - (i % 3) * .18 }));
  return { P: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, k === "boden" ? v.map(hex) : typeof v === "string" && v[0] === "#" ? hex(v) : v])), saat, versatz: S, fein: Math.max(.34, rho), grob, relief: R1,   // auch das Muster des Bodens bleibt gleich groß (Küsten bleiben, wo sie sind)
    enden, scheinEnden, arten: O.map(o => o.art), orte: O.map(o => o.p.map(v => v * (.99 + o.auf))), hoch: HOCH * mehrMass(rho), ding: fuege(D, ecken * 10), scheine: new Float32Array(L), flug, ring: ring ? hex(P.akzent) : null, start: schoeneSeite(O), dreiecke: ecken / 3 };
}
// ── 705 Rakete auf dem Pol, freies Drehen, Gesteinsbrocken ──
/** 3 × 3-Matrizen, Spalten hintereinander */
export const mal = (A, B) => { const o = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2]; return o; };
export const wende = (M, [x, y, z]) => [0, 1, 2].map(k => M[k] * x + M[3 + k] * y + M[6 + k] * z);
/** Drehung um eine Achse (Länge 1) */
export function um([x, y, z], w) { const c = Math.cos(w), s = Math.sin(w), t = 1 - c; return new Float32Array([t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]); }
/** eine beliebige Lage zerlegen: { dreh = Drehung um die eigene Achse, achse, w = so weit ist der Pol gekippt } – M = um(achse, w) · lage(dreh) */
export function zerlege(M, neig = NEIGUNG) {
  const t = [0, Math.cos(neig), Math.sin(neig)], p = [M[3], M[4], M[5]], k = kreuz(t, p), l = Math.hypot(...k), w = Math.atan2(l, t[0] * p[0] + t[1] * p[1] + t[2] * p[2]), achse = l > 1e-5 ? k.map(v => v / l) : [1, 0, 0], L = mal(um(achse, -w), M);
  return { achse, w, dreh: Math.atan2(L[1] * Math.sin(neig) - L[2] * Math.cos(neig), L[0]) };
}
/** Rakete auf dem Pol der Welt mit der Lage M, h = Höhe in Kugelradien */
export const aufPol = (M, h) => ({ M: M.map(v => v * h), T: wende(M, [0, .985, 0]) });
export const raketenNetz = () => packe(modell("startrakete", palette("mond"), "rakete"));
/** an leeren Tagen schwebt nur ein dunkler Brocken: Bauplan wie eine Welt, aber ohne Kugel */
export function brocken(saat) { const P = palette("mond"), n = modell("brocken", P, "brocken", saat % 40), ding = packe(n); return { P: {}, saat, versatz: [0, 0, 0], enden: [0, ding.length / 10], scheinEnden: [0, 0], ding, scheine: new Float32Array(0), flug: [], ring: null, start: saat % 6, nackt: true }; }
export const BROCKEN_SICHT = { stufe: 2, ding: 0, schein: 0, flug: 0 };
/** wo ein Mond oder Satellit gerade steht: t in Sekunden. M = Lage samt Größe, T = Ort */
export function flugLage(q, t) {
  const a = q.w0 + t * .35 * q.tempo, k = .36, h = Math.sqrt(1 - k * k), c = Math.cos(q.kipp), s = Math.sin(q.kipp), R = q.R, auf = (x, z) => [x * c + z * k * s, x * s - z * k * c, z * h], T = auf(Math.cos(a) * R, Math.sin(a) * R), [ux, uz] = [auf(1, 0), auf(0, 1)], uy = kreuz(uz, ux), w = t * .5 + q.w0, C = Math.cos(w) * q.s, S = Math.sin(w) * q.s;
  return { M: new Float32Array([...ux.map((v, i) => v * C + uz[i] * S), ...uy.map(v => v * q.s), ...ux.map((v, i) => -v * S + uz[i] * C)]), T };
}
