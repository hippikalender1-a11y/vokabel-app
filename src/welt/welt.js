// 698 Bauplan einer kleinen Welt: welches Ding wo steht. Rein rechnend. Alle etwa 7 Wörter kommt etwas dazu, die Orte bleiben dabei gleich.
// Landdinge stehen nur an Land, Boote nur im Wasser – geprüft wird die ganze Standfläche.
import { modell } from "./modelle.js";
import { fbm, hex, rng } from "./rauschen.js";
import { palette } from "./themen.js";
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, FLACH = ["krater", "see", "lava", "blumen", "landeplatz"];
export const MAX = 26, dinge = n => n < 20 ? 0 : Math.min(MAX, Math.round((n - 10) / 7));
export const versatz = saat => { const z = rng(saat * 91 + 3); return [z() * 80, z() * 80, z() * 80]; };
const hoehe = S => ([x, y, z]) => fbm((x + S[0]) * 1.25, (y + S[1]) * 1.25, (z + S[2]) * 1.25, 3) * 1.5 + .5;
const UM = [.07, .14].flatMap(q => Array.from({ length: 8 }, (_, i) => [q * Math.cos(i * .785), q * Math.sin(i * .785)]));
const flaeche = (H, p, gut) => { if (!gut(H(p))) return false; const a = norm(kreuz(Math.abs(p[1]) > .98 ? [1, 0, 0] : [0, 1, 0], p)), b = kreuz(p, a); return UM.every(([u, v]) => gut(H(norm(p.map((q, i) => q + a[i] * u + b[i] * v))))); };
/** darf das i-te Ding hier stehen? */
export const passt = (P, H) => (p, i) => P.insel ? i % 4 === 3 ? flaeche(H, p, h => h < .56) : flaeche(H, p, h => h > .59) : !P.see || flaeche(H, p, h => h > P.see + .01);
export function orte(saat, n, geht) { const z = rng(saat * 53 + 7), l = []; for (let v = 0; v < 9000 && l.length < n; v++) { const y = 1.84 * z() - .92, w = z() * 6.283, r = Math.sqrt(1 - y * y), p = [Math.cos(w) * r, y, Math.sin(w) * r], ab = v < 1500 ? .3 : v < 4000 ? .17 : .09; if (l.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 > ab) && geht(p, l.length)) l.push(p); } return l; }
const farbe = c => c.map(v => Math.min(1, v / 255));
/** Modell auf die Kugel stellen und als Zahlenreihe anhängen: Ort, Richtung, Farbe, Eigenlicht */
function stelle(aus, scheine, netz, ort, s, gier) {
  const a = norm(kreuz(Math.abs(ort[1]) > .98 ? [1, 0, 0] : [0, 1, 0], ort)), b = kreuz(ort, a), c = Math.cos(gier), d = Math.sin(gier), X = a.map((v, i) => v * c + b[i] * d), Z = a.map((v, i) => v * d - b[i] * c), punkt = ([x, y, z]) => { const q = norm(ort.map((v, i) => v + X[i] * x * s + Z[i] * z * s)), h = .99 + y * s; return [q[0] * h, q[1] * h, q[2] * h]; };
  for (const t of netz.t) { const f = farbe(t.f); for (let k = 0; k < 3; k++) { const n = t.N[k]; aus.push(...punkt(t.P[k]), X[0] * n[0] + ort[0] * n[1] + Z[0] * n[2], X[1] * n[0] + ort[1] * n[1] + Z[1] * n[2], X[2] * n[0] + ort[2] * n[1] + Z[2] * n[2], ...f, t.gl); } }
  for (const l of netz.licht) scheine.push(...punkt(l.p), l.r * s, ...farbe(hex(l.f)), l.a * .55);
}
const frei = netz => { const l = []; for (const t of netz.t) { const f = farbe(t.f); for (let k = 0; k < 3; k++) l.push(...t.P[k], ...t.N[k], ...f, t.gl); } return new Float32Array(l); };
/** Neigung der Achse und Drehung → Matrix (Spalten) */
export function lage(dreh, neig = .38) { const c = Math.cos(neig), s = Math.sin(neig), C = Math.cos(dreh), S = Math.sin(dreh); return new Float32Array([C, S * s, -S * c, 0, c, s, S, -C * s, C * c]); }
/** Drehung, bei der die ersten Dinge gut zu sehen sind (das Wahrzeichen zählt dreifach) */
export function schoeneSeite(O, neig = .38) { let best = 0, wert = -9; for (let k = 0; k < 24; k++) { const w = k / 24 * 6.283; let s = 0; O.slice(0, 12).forEach((p, i) => { const z = p[1] * Math.sin(neig) + (-p[0] * Math.sin(w) + p[2] * Math.cos(w)) * Math.cos(neig); s += (z > .1 && z < .75 ? 1 : z > -.05 ? .5 : -.4) * (i === 7 ? 3 : i < 4 ? 1.5 : 1); }); if (s > wert) { wert = s; best = w; } } return best; }
/** was nacheinander um die Welt kreist: je UM_JE Wörter über das Tagesziel hinaus eines */
export const KREIST = [["mond", 0], ["mond", 1], ["satellit"], ["mond", 2], ["station"], ["mond", 3], ["ufo"]], UM_JE = 20;
export const kreist = mehr => Math.max(0, Math.min(KREIST.length, Math.floor(mehr / UM_JE)));
/** so viel davon ist bei n Wörtern zu sehen (mehr = Wörter über das Tagesziel hinaus) – der Bauplan selbst bleibt gleich, beim Üben muss nichts neu gebaut werden */
export const sichtbar = (b, n, mehr = 0) => ({ stufe: n < 10 ? 0 : n < 20 ? 1 : 2, ding: b.enden[Math.min(dinge(n), b.enden.length - 1)], schein: b.scheinEnden[Math.min(dinge(n), b.scheinEnden.length - 1)], flug: kreist(mehr) });
/** Bauplan der ganzen Welt. o: { thema, saat, ton = Farbdrehung, ring } */
export function bauplan({ thema = "wiese", saat = 1, ton = 0, ring = false }) {
  const P = palette(thema, ton), key = thema + ton, S = versatz(saat), O = orte(saat, MAX, passt(P, hoehe(S))), z = rng(saat * 17 + 1), D = [], L = [], enden = [0], scheinEnden = [0];
  O.forEach((p, i) => {
    const g1 = z(), g2 = z(), g3 = z(), art = P.insel && i % 4 === 3 ? "boot" : i === 7 ? P.w : P.flach.length && i % 5 === 2 ? P.flach[(i / 5 | 0) % P.flach.length] : i % 2 && i > 2 ? P.b[Math.floor(g1 * P.b.length)] : P.n[(i + Math.floor(g1 * 2)) % P.n.length];
    stelle(D, L, modell(art, P, key), p, (i === 7 || FLACH.includes(art) ? .5 : .25 + .27 * g2 * g2 + (g2 > .5 ? .03 : 0)) * (art === "berg" || art === "vulkan" ? 1.2 : 1), g3 * 6.28); enden.push(D.length / 10); scheinEnden.push(L.length / 8);
  });
  const flug = KREIST.map(([art, nr], i) => ({ art, daten: frei(modell(art, P, key, nr)), s: art === "mond" ? .3 - .025 * nr : art === "station" ? .3 : .26, w0: saat * .7 + i * 2.4, R: 1.6 + (i % 3) * .2, kipp: -.28 + (i % 3) * .26, tempo: 1 - (i % 3) * .18 }));
  return { P: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, k === "boden" ? v.map(hex) : typeof v === "string" && v[0] === "#" ? hex(v) : v])), saat, versatz: S, enden, scheinEnden, ding: new Float32Array(D), scheine: new Float32Array(L), flug, ring: ring ? hex(P.akzent) : null, start: schoeneSeite(O), dreiecke: D.length / 30 };
}
/** wo ein Mond oder Satellit gerade steht: t in Sekunden. M = Lage samt Größe, T = Ort, B = Bahn */
export function flugLage(q, t) {
  const a = q.w0 + t * .35 * q.tempo, k = .36, h = Math.sqrt(1 - k * k), c = Math.cos(q.kipp), s = Math.sin(q.kipp), R = q.R, auf = (x, z) => [x * c + z * k * s, x * s - z * k * c, z * h], T = auf(Math.cos(a) * R, Math.sin(a) * R), [ux, uz] = [auf(1, 0), auf(0, 1)], uy = kreuz(uz, ux), w = t * .5 + q.w0, C = Math.cos(w) * q.s, S = Math.sin(w) * q.s;
  return { M: new Float32Array([...ux.map((v, i) => v * C + uz[i] * S), ...uy.map(v => v * q.s), ...ux.map((v, i) => -v * S + uz[i] * C)]), T, B: new Float32Array([...ux.map(v => v * R), 0, 0, 0, ...uz.map(v => v * R)]) };
}
