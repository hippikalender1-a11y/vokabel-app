// 698 Bauplan einer kleinen Welt: welches Ding wo steht. Rein rechnend. Mit jedem Schwung Wörter kommt etwas dazu, die Orte bleiben dabei gleich.
// Landdinge stehen nur an Land, Boote nur im Wasser – geprüft wird die ganze Standfläche.
import { modell } from "./modelle.js";
import { fbm, hex, rng } from "./rauschen.js";
import { palette } from "./themen.js";
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, FLACH = ["krater", "see", "lava", "blumen", "landeplatz"];
export const MAX = 26, dinge = n => n < 6 ? 0 : Math.min(MAX, Math.round(1.86 * Math.sqrt(n - 4)));   // am Anfang schnell, damit auch 20 Wörter am Tag eine schöne Welt ergeben: 10 → 5, 20 → 7, 50 → 13, 100 → 18, 200 → 26
export const versatz = saat => { const z = rng(saat * 91 + 3); return [z() * 80, z() * 80, z() * 80]; };
const hoehe = S => ([x, y, z]) => fbm((x + S[0]) * 1.25, (y + S[1]) * 1.25, (z + S[2]) * 1.25, 3) * 1.5 + .5;
const UM = [.07, .14].flatMap(q => Array.from({ length: 8 }, (_, i) => [q * Math.cos(i * .785), q * Math.sin(i * .785)]));
const flaeche = (H, p, gut) => { if (!gut(H(p))) return false; const a = norm(kreuz(Math.abs(p[1]) > .98 ? [1, 0, 0] : [0, 1, 0], p)), b = kreuz(p, a); return UM.every(([u, v]) => gut(H(norm(p.map((q, i) => q + a[i] * u + b[i] * v))))); };
/** darf das i-te Ding hier stehen? */
export const passt = (P, H) => (p, i) => P.insel ? i % 4 === 3 ? flaeche(H, p, h => h < .56) : flaeche(H, p, h => h > .59) : !P.see || flaeche(H, p, h => h > P.see + .01);
export function orte(saat, n, geht) { const z = rng(saat * 53 + 7), l = []; for (let v = 0; v < 9000 && l.length < n; v++) { const y = 1.84 * z() - .92, w = z() * 6.283, r = Math.sqrt(1 - y * y), p = [Math.cos(w) * r, y, Math.sin(w) * r], ab = v < 1500 ? .3 : v < 4000 ? .17 : .09; if (l.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 > ab) && geht(p, l.length)) l.push(p); } return l; }
const farbe = c => c.map(v => Math.min(1, v / 255));
/** Modell als Zahlenreihe: je Ecke Ort, Richtung, Farbe, Eigenlicht (10 Werte) – einmal je Modell */
const gepackt = new WeakMap(), packe = netz => {
  let a = gepackt.get(netz); if (a) return a; a = new Float32Array(netz.t.length * 30); let o = 0;
  for (const t of netz.t) { const f = farbe(t.f); for (let k = 0; k < 3; k++) { a.set(t.P[k], o); a.set(t.N[k], o + 3); a.set(f, o + 6); a[o + 9] = t.gl; o += 10; } } gepackt.set(netz, a); return a;
};
export const fuege = (l, n) => { const a = new Float32Array(n); let o = 0; for (const x of l) { a.set(x, o); o += x.length; } return a; };
/** Modell auf die Kugel stellen: aus dem flachen Boden wird die Wölbung der Kugel */
export function stelle(teile, scheine, netz, [px, py, pz], s, gier) {
  const [ax, ay, az] = norm(kreuz(Math.abs(py) > .98 ? [1, 0, 0] : [0, 1, 0], [px, py, pz])), [bx, by, bz] = kreuz([px, py, pz], [ax, ay, az]), c = Math.cos(gier), d = Math.sin(gier), X0 = ax * c + bx * d, X1 = ay * c + by * d, X2 = az * c + bz * d, Z0 = ax * d - bx * c, Z1 = ay * d - by * c, Z2 = az * d - bz * c;
  const punkt = (a, o, x, y, z) => { x *= s; z *= s; const u = px + X0 * x + Z0 * z, v = py + X1 * x + Z1 * z, w = pz + X2 * x + Z2 * z, h = (.99 + y * s) / Math.sqrt(u * u + v * v + w * w); a[o] = u * h; a[o + 1] = v * h; a[o + 2] = w * h; };
  const q = packe(netz), a = new Float32Array(q.length);
  for (let o = 0; o < q.length; o += 10) { punkt(a, o, q[o], q[o + 1], q[o + 2]); const n0 = q[o + 3], n1 = q[o + 4], n2 = q[o + 5]; a[o + 3] = X0 * n0 + px * n1 + Z0 * n2; a[o + 4] = X1 * n0 + py * n1 + Z1 * n2; a[o + 5] = X2 * n0 + pz * n1 + Z2 * n2; a[o + 6] = q[o + 6]; a[o + 7] = q[o + 7]; a[o + 8] = q[o + 8]; a[o + 9] = q[o + 9]; }
  teile.push(a); for (const l of netz.licht) { const e = [0, 0, 0]; punkt(e, 0, ...l.p); scheine.push(...e, l.r * s, ...farbe(hex(l.f)), l.a * .55); }
}
/** Neigung der Achse und Drehung → Matrix (Spalten) */
export function lage(dreh, neig = .38) { const c = Math.cos(neig), s = Math.sin(neig), C = Math.cos(dreh), S = Math.sin(dreh); return new Float32Array([C, S * s, -S * c, 0, c, s, S, -C * s, C * c]); }
/** Drehung, bei der die ersten Dinge gut zu sehen sind (das Wahrzeichen zählt dreifach) */
export function schoeneSeite(O, neig = .38) { let best = 0, wert = -9; for (let k = 0; k < 24; k++) { const w = k / 24 * 6.283; let s = 0; O.slice(0, 12).forEach((p, i) => { const z = p[1] * Math.sin(neig) + (-p[0] * Math.sin(w) + p[2] * Math.cos(w)) * Math.cos(neig); s += (z > .1 && z < .75 ? 1 : z > -.05 ? .5 : -.4) * (i === 7 ? 3 : i < 4 ? 1.5 : 1); }); if (s > wert) { wert = s; best = w; } } return best; }
/** was nacheinander um die Welt kreist: je UM_JE Wörter über das Tagesziel hinaus eines */
export const KREIST = [["mond", 0], ["mond", 1], ["satellit"], ["mond", 2], ["station"], ["mond", 3], ["ufo"]], UM_JE = 20;
export const kreist = mehr => Math.max(0, Math.min(KREIST.length, Math.floor(mehr / UM_JE)));
/** so viel davon ist bei n Wörtern zu sehen (mehr = Wörter über das Tagesziel hinaus) – der Bauplan selbst bleibt gleich, beim Üben muss nichts neu gebaut werden */
export const sichtbar = (b, n, mehr = 0) => ({ stufe: n < 3 ? 0 : n < 6 ? 1 : 2, ding: b.enden[Math.min(dinge(n), b.enden.length - 1)], schein: b.scheinEnden[Math.min(dinge(n), b.scheinEnden.length - 1)], flug: kreist(mehr) });
/** Bauplan der ganzen Welt. o: { thema, saat, ton = Farbdrehung, ring }; bis, mitFlug = nur so viele Dinge bauen (kleine stehende Bilder) */
export function bauplan({ thema = "wiese", saat = 1, ton = 0, ring = false }, bis = MAX, mitFlug = KREIST.length) {
  const P = palette(thema, ton), key = thema + ton, S = versatz(saat), O = orte(saat, MAX, passt(P, hoehe(S))), z = rng(saat * 17 + 1), D = [], L = [], enden = [0], scheinEnden = [0]; let ecken = 0;
  O.slice(0, bis).forEach((p, i) => {
    const g1 = z(), g2 = z(), g3 = z(), art = P.insel && i % 4 === 3 ? "boot" : i === 7 ? P.w : P.flach.length && i % 5 === 2 ? P.flach[(i / 5 | 0) % P.flach.length] : i % 2 && i > 2 ? P.b[Math.floor(g1 * P.b.length)] : P.n[(i + Math.floor(g1 * 2)) % P.n.length];
    stelle(D, L, modell(art, P, key), p, (i === 7 || FLACH.includes(art) ? .5 : .25 + .27 * g2 * g2 + (g2 > .5 ? .03 : 0)) * (art === "berg" || art === "vulkan" ? 1.2 : 1), g3 * 6.28); enden.push(ecken += D[D.length - 1].length / 10); scheinEnden.push(L.length / 8);
  });
  const flug = KREIST.slice(0, mitFlug).map(([art, nr], i) => ({ art, daten: packe(modell(art, P, key, nr)), s: art === "mond" ? .3 - .025 * nr : art === "station" ? .3 : .26, w0: saat * .7 + i * 2.4, R: 1.6 + (i % 3) * .2, kipp: -.28 + (i % 3) * .26, tempo: 1 - (i % 3) * .18 }));
  return { P: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, k === "boden" ? v.map(hex) : typeof v === "string" && v[0] === "#" ? hex(v) : v])), saat, versatz: S, enden, scheinEnden, ding: fuege(D, ecken * 10), scheine: new Float32Array(L), flug, ring: ring ? hex(P.akzent) : null, start: schoeneSeite(O), dreiecke: ecken / 3 };
}
/** wo ein Mond oder Satellit gerade steht: t in Sekunden. M = Lage samt Größe, T = Ort, B = Bahn */
export function flugLage(q, t) {
  const a = q.w0 + t * .35 * q.tempo, k = .36, h = Math.sqrt(1 - k * k), c = Math.cos(q.kipp), s = Math.sin(q.kipp), R = q.R, auf = (x, z) => [x * c + z * k * s, x * s - z * k * c, z * h], T = auf(Math.cos(a) * R, Math.sin(a) * R), [ux, uz] = [auf(1, 0), auf(0, 1)], uy = kreuz(uz, ux), w = t * .5 + q.w0, C = Math.cos(w) * q.s, S = Math.sin(w) * q.s;
  return { M: new Float32Array([...ux.map((v, i) => v * C + uz[i] * S), ...uy.map(v => v * q.s), ...ux.map((v, i) => -v * S + uz[i] * C)]), T, B: new Float32Array([...ux.map(v => v * R), 0, 0, 0, ...uz.map(v => v * R)]) };
}
