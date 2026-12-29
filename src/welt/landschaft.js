// 700 Der Boden des Startbilds: dieselbe Welt wie der Planet der letzten Landung, aber von ganz nah. Man sieht nur ihre Kuppe mit dem Horizont, darauf wachsen
// passende Dinge – mit jedem Schwung Vokabeln kommt etwas dazu, die Orte bleiben gleich. Gemalt wird einmal je Stand (maler.js), nicht in jedem Bild.
import { modell } from "./modelle.js";
import { fbm, hex, rng } from "./rauschen.js";
import { palette } from "./themen.js";
import { fuege, lage, stelle, versatz } from "./welt.js";

export const LAND_MAX = 40;
/** so viele Dinge stehen da: tag = Vokabeln dieses Planeten, alle = gelernte Vokabeln des Schulordners (wächst langsam mit) */
export const landDinge = (tag, alle = 0) => Math.min(LAND_MAX, Math.round(3 + 1.55 * Math.sqrt(Math.max(0, tag)) + .5 * Math.sqrt(Math.max(0, alle))));

// hier stehen Rakete, Katze und Zauberbuch – dort soll fester Boden sein
const VORN = [[-.28, .6], [-.2, .68], [0, .55], [.08, .65], [.26, .65], [.3, .58], [-.1, .7], [.15, .7]].map(([x, z]) => ({ x, z }));
// die großen Dinge zuerst dort, wo das Startbild frei ist: rechts neben der Rakete und links über der Sprechblase – [x in halben Bildbreiten, z, Größe]
const GROSS = [[.68, -.07, .23], [-.64, -.09, .29], [.96, -.03, .19], [.44, -.12, .25], [-.97, -.05, .22], [-.3, -.13, .25]];
// Plätze in der Ansicht: x = seitlich, z = nach vorn (0 = Horizont), beides in Kugelradien; hinten große Silhouetten, vorne Kleines an den Seiten
function plaetze(saat, weit) {
  const z = rng(saat * 71 + 13), l = GROSS.map(([x, t, s]) => ({ x: weit * (x + .1 * (z() - .5)), z: t, s: s * (.9 + .2 * z()), reihe: 0, gross: true })); z();
  for (let v = 0; v < 4000 && l.length < LAND_MAX; v++) {
    const i = l.length, reihe = i % 3 === 2 ? 2 : i % 2 ? 1 : 0, seite = (i + (saat & 1)) % 2 ? 1 : -1, u = z(), a = reihe === 2 ? weit * (.6 + .38 * u) : reihe ? weit * (.22 + .82 * u) : weit * (.06 + 1.02 * u);
    const q = { x: seite * a, z: reihe === 2 ? .17 + .26 * z() : reihe ? .02 + .12 * z() : -.16 + .13 * z(), s: (reihe === 2 ? .085 + .03 * z() : reihe ? .1 + .05 * z() : .17 + .09 * z()) * (1 - .25 * l.length / LAND_MAX), reihe };
    const eng = v < 1200 ? 1 : v < 2600 ? .7 : .45; if (l.every(p => Math.hypot(p.x - q.x, (p.z - q.z) * 1.6) > ((p.gross ? .3 * p.s : p.s) + q.s) * .55 * eng)) l.push(q);
  }
  return l;
}
/** Ort in der Ansicht → Ort auf der Welt (M dreht die Welt in die Ansicht, Spalten) */
const ort = (M, { x, z }) => { const y = Math.sqrt(Math.max(0, 1 - x * x - z * z)); return [0, 1, 2].map(k => M[k * 3] * x + M[k * 3 + 1] * y + M[k * 3 + 2] * z); };

/** plan = weltVon(…); weit = halbe Bildbreite in Kugelradien; n0 = so viele Dinge werden gezeigt → Bauplan wie in welt.js, dazu M (Lage der Welt) */
export function landschaft({ thema, saat, ton = 0 }, weit = .4, n0 = LAND_MAX) {
  // etwas weniger Wasser als auf der Kugel, sonst bliebe am Horizont kaum Platz
  const P0 = palette(thema, ton), P = P0.see ? { ...P0, see: P0.see - .1 } : P0, key = thema + ton, S = versatz(saat), H = ([x, y, z]) => fbm((x + S[0]) * 1.25, (y + S[1]) * 1.25, (z + S[2]) * 1.25, 3) * 1.5 + .5, Q = plaetze(saat, weit), z = rng(saat * 29 + 3);
  const land = p => P.insel ? H(p) > .585 : !P.see || H(p) > P.see + .006, frei = (L, q, s = q.s || .1) => land(ort(L, q)) && [0, 1, 2, 3, 4, 5].every(k => land(ort(L, { x: q.x + Math.cos(k * 1.05) * s * .36, z: q.z + Math.sin(k * 1.05) * s * .36 })));   // die ganze Standfläche muss an Land liegen
  // die Welt so drehen, dass am Horizont möglichst viel festes Land liegt
  let M = null, best = -1; for (let k = 0; k < 140; k++) { const L = lage(k * .61, -1.2 + (k % 9) * .3), n = Q.slice(0, 30).filter(q => frei(L, q)).length + Q.slice(0, 6).filter(q => frei(L, q)).length * 2 + VORN.filter(q => frei(L, q, .1)).length * 2; if (n > best) { best = n; M = L; } }
  const D = [], L = [], enden = [0], scheinEnden = [0]; let ecken = 0, nr = 0;
  for (const q of Q) {
    const g1 = z(), g2 = z(), i = nr; let r = frei(M, q) ? q : null; for (let k = 0; !r && k < 14; k++) { const w = k * 2.4, d = .02 + k * .006, n = { ...q, x: q.x + Math.cos(w) * d, z: q.z + Math.sin(w) * d }; if (frei(M, n)) r = n; } const p = ort(M, r || q); let art = i === 3 ? P.w === "rakete" ? "schuessel" : P.w : q.gross ? P.n[(i + saat) % P.n.length] : q.reihe === 2 ? (g1 < .5 && P.flach.length ? P.flach[i % P.flach.length] : P.n[i % P.n.length]) : i % 2 && g2 < .75 ? P.b[Math.floor(g1 * P.b.length)] : P.n[(i + Math.floor(g1 * 2)) % P.n.length];
    if (!r) { if (!P.insel) continue; art = "boot"; q.s *= .72; }
    stelle(D, L, modell(art, P, key), p, (art === "berg" || art === "vulkan" ? 1.25 : 1) * q.s * (.62 + .38 * Math.min(1, Math.max(0, n0 - i) / 9)),   // was gerade dazugekommen ist, ist noch klein und wächst mit
      g2 * 6.28); nr++; enden.push(ecken += D[D.length - 1].length / 10); scheinEnden.push(L.length / 8);
  }
  return { P: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, k === "boden" ? v.map(hex) : typeof v === "string" && v[0] === "#" ? hex(v) : v])), farben: P, saat, versatz: S, enden, scheinEnden, ding: fuege(D, ecken * 10), scheine: new Float32Array(L), flug: [], ring: null, fein: 3, M, n: nr };
}
export const landSicht = (b, n) => { const i = Math.min(n, b.enden.length - 1); return { stufe: 2, ding: b.enden[i], schein: b.scheinEnden[i], flug: 0 }; };
