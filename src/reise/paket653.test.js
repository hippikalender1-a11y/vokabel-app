import { describe, expect, it } from "vitest";
import { KT_PAARE, naechster, paarIn, verteileHaende } from "./kater.js";
import { naechsteKarte } from "./klingel.js";
import { DO_HAND, DO_STEINE, fuelleHand } from "./domino.js";
import { key, plaetze, plan } from "./dominolegen.js";
import { BODEN, bewege, bodenHoehe, planeReihe } from "./planeten.js";
import { SN_ABSTAND, ablenker, flugdauer } from "./schnuppen.js";
import { amRand } from "./stromasteroiden.js";
import { baueSegel, wendeWort } from "./wende.js";
import { TEILE, teileVon, werftWort } from "./werft.js";

describe("653 Schwarzer Kater", () => {
  it("jede Karte einmal, die Katzen beginnen ohne Paar, du mit einem", () => {
    let gut = 0; for (let v = 0; v < 60; v++) { const H = verteileHaende(KT_PAARE); expect(H.map(h => h.length)).toEqual([7, 6, 6]); expect(new Set(H.flat().map(k => k.p * 2 + k.s)).size).toBe(2 * KT_PAARE + 1); if (paarIn(H[0]) && !paarIn(H[1]) && !paarIn(H[2])) gut++; }
    expect(gut).toBeGreaterThan(50);
  });
  it("der Kater ist nie Teil eines Paars; wer keine Karten hat, wird übersprungen", () => {
    expect(paarIn([{ p: -1, s: 0 }, { p: 1, s: 0 }])).toBe(null); expect(naechster([[1], [], [1]], 0)).toBe(2); expect(naechster([[1], [], []], 0)).toBe(-1); expect(naechster([[], [1], [1]], 2)).toBe(1);
  });
});
describe("653 Klingeln", () => {
  it("ein Paar liegt nur dann offen, wenn es soll; jedes Wort kommt dran", () => {
    for (let v = 0; v < 40; v++) {
      const offen = [null, null, null, null], fertig = new Set(); let i = 0, seit = 0;
      for (let z = 0; z < 900 && fertig.size < 10; z++) {
        const platz = offen.includes(null) ? offen.indexOf(null) : i++ % 4, k = naechsteKarte(offen, platz, seit >= 3, fertig, 12); offen[platz] = k; seit++; const paare = offen.filter((a, x) => a && offen.some((b, y) => b && x < y && a.p === b.p)).length;
        if (k.mit >= 0) { expect(offen[k.mit].p).toBe(k.p); expect(offen[k.mit].s).toBe(1 - k.s); expect(fertig.has(k.p)).toBe(false); fertig.add(k.p); offen[platz] = offen[k.mit] = null; seit = 0; } else expect(paare).toBe(0);
      }
      expect(fertig.size).toBe(10);
    }
  });
});
describe("653 Domino", () => {
  it("eines der vier Module passt immer, bis der Ring zu ist", () => {
    for (let v = 0; v < 80; v++) {
      const n = 10, mod = i => ((i % n) + n) % n; let lo = v % n, hi = lo, hand = [null, null, null, null]; const gelegt = new Set([lo]), rest = () => Array.from({ length: n }, (_, i) => i).filter(t => !gelegt.has(t));
      while (gelegt.size < n) { hand = fuelleHand(hand, rest(), [mod(hi + 1), mod(lo - 1)]); expect(hand.filter(t => t != null).length).toBe(Math.min(DO_HAND, rest().length)); expect(new Set(hand.filter(t => t != null)).size).toBe(hand.filter(t => t != null).length); const i = hand.findIndex(t => t != null && (t === mod(hi + 1) || t === mod(lo - 1))); expect(i).toBeGreaterThanOrEqual(0); if (hand[i] === mod(hi + 1)) hi++; else lo--; gelegt.add(hand[i]); hand[i] = null; }
    }
  });
  it("663: die Schlange lässt sich immer bis zum letzten Stein legen und berührt sich nie selbst", () => {
    for (let v = 0; v < 60; v++) {
      const start = 1 + (Math.random() * (DO_STEINE - 2) | 0), belegt = new Set(["0,0", "1,0"]); let enden = [{ E: [1, 0], d: [1, 0], len: DO_STEINE - 1 - start }, { E: [0, 0], d: [-1, 0], len: start }], alt = plan(belegt, enden);
      for (let i = 1; i < DO_STEINE; i++) {
        const l = plaetze(belegt, enden, alt); enden.forEach((e, k) => expect(l.some(q => q.ende === k)).toBe(e.len > 0));
        const ecken = l.filter(q => q.v[0] !== enden[q.ende].d[0]), wahl = v % 2 && ecken.length ? ecken : l, q = wahl[Math.random() * wahl.length | 0]; for (const c of [q.a, q.b]) { expect(belegt.has(key(c[0], c[1]))).toBe(false); belegt.add(key(c[0], c[1])); }
        enden = enden.map((e, k) => k === q.ende ? { E: q.b, d: q.v, len: e.len - 1 } : e); alt = q.plan;
      }
      expect(belegt.size).toBe(2 * DO_STEINE);
    }
  });
});
describe("653 Planeten", () => {
  it("jeder Planet fällt genau einmal, im Glas liegt anfangs kein Paar", () => { for (let v = 0; v < 30; v++) { const { glas, reihe } = planeReihe(12); expect(new Set(glas.map(k => k.p)).size).toBe(6); expect(new Set([...glas, ...reihe].map(k => k.p * 2 + k.s)).size).toBe(24); } });
  it("die Kugeln bleiben im Glas, kommen zur Ruhe und durchdringen sich kaum", () => {
    for (const art of BODEN) {
      const G = { l: 0, r: 360, unten: 500, art }, K = Array.from({ length: 16 }, (_, i) => ({ x: 60 + (i % 4) * 78 + (i % 3) * 5, y: -i * 60, vx: 0, vy: 0, r: 40 })); for (let i = 0; i < 1500; i++) bewege(K, 1 / 120, G);
      for (const k of K) { expect(k.x >= 39 && k.x <= 321, art).toBe(true); expect(k.y).toBeLessThan(500 - bodenHoehe(art, (k.x - 180) / 180) - 28); expect(Math.hypot(k.vx, k.vy), art).toBeLessThan(40); for (const q of K) if (q !== k) expect(Math.hypot(q.x - k.x, q.y - k.y), art).toBeGreaterThan(72); }
    }
  });
});
describe("660 Sternschnuppen", () => {
  it("falsche Wörter: nie das gesuchte, möglichst nichts doppelt; auch mit sehr wenigen Wörtern immer eines", () => {
    for (let v = 0; v < 300; v++) { const a = ablenker(16, 3, [1, 2, 4], [5, 6, 7, 8, 9], [10, 11]); expect([0, 12, 13, 14, 15]).toContain(a); }
    for (let v = 0; v < 60; v++) { const a = ablenker(4, 0, [1, 2, 3], [3, 2, 1], [1]); expect([1, 2, 3]).toContain(a); } expect(SN_ABSTAND).toBe(5);
  });
  it("das Tempo steigt leicht und bleibt in Grenzen", () => { expect(flugdauer(0, 0)).toBe(7.6); for (let f = 1; f <= 9; f++) expect(flugdauer(f, 0)).toBeLessThan(flugdauer(f - 1, 0)); expect(flugdauer(20, 0)).toBe(5.6); expect(flugdauer(0, 20)).toBe(8.2); });
  it("Kristalle sitzen auf dem Umriss des Felsens", () => { const P = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; expect(amRand(P, 0)).toBeCloseTo(1); expect(amRand(P, -Math.PI / 2)).toBeCloseTo(1); expect(amRand(P, -Math.PI / 4)).toBeCloseTo(Math.SQRT2); });
});
describe("653 Wendekacheln", () => {
  it("vorne steht das Wort, hinten etwas anderes; mindestens zwei Segel sind verdreht", () => {
    for (const w of [{ art: "la", wort: "lune", sprache: "fr" }, { art: "", wort: "window", sprache: "en" }, { art: "der", wort: "Größe", sprache: "de" }, { art: "to", wort: "play", sprache: "en" }]) for (let v = 0; v < 60; v++) { const l = baueSegel(w); expect(l.map(s => s.gut).join("")).toBe(w.art + w.wort); for (const s of l) { expect(s.schlecht).not.toBe(s.gut); if (s.falsch) expect(s.schlecht).toBeTruthy(); } expect(l.filter(s => s.falsch).length).toBeGreaterThanOrEqual(2); }
    expect(wendeWort({ wort: "ab", art: "" })).toBe(false); expect(wendeWort({ wort: "", art: "" })).toBe(false);
  });
});
describe("653 Werft", () => {
  it("alle Buchstaben haben Teile, Akzente sind eigene Teile", () => {
    for (const z of "abcdefghijklmnopqrstuvwxyzß") expect(teileVon(z)?.length, z).toBeGreaterThan(0); expect(teileVon("é").at(-1).k).toBe("´"); expect(teileVon("è").at(-1).k).toBe("`"); expect(teileVon("ü").at(-1).k).toBe("¨"); expect(teileVon("ç").at(-1).k).toBe(","); expect(teileVon("œ")).toBe(null); expect(teileVon("-")).toBe(null);
    for (const [z, t] of Object.entries(TEILE)) for (const [k, p] of t) expect([4, 6, 8, 14].includes(p.length) && p.every(Number.isFinite), z + k).toBe(true);
  });
  it("kein Buchstabe besteht aus denselben Teilen wie ein anderer, außer bei den bekannten Doppelgängern", () => { const m = new Map(); for (const z of Object.keys(TEILE)) { const k = teileVon(z).map(t => t.k).sort().join(""); m.set(k, (m.get(k) || "") + z); } expect([...m.values()].filter(s => s.length > 1).sort()).toEqual(["Bß", "DP", "KY", "LT", "OS", "VX"].sort()); });
  it("nur Wörter mit 3 bis 7 Buchstaben", () => { expect(werftWort({ wort: "play" })).toBe(true); expect(werftWort({ wort: "neighbour" })).toBe(false); expect(werftWort({ wort: "forêt" })).toBe(true); expect(werftWort({ wort: "" })).toBe(false); });
});
