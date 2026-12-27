import { describe, expect, it } from "vitest";
import { naechsteKarte } from "./klingel.js";
import { DO_HAND, DO_STEINE, fuelleHand } from "./domino.js";
import { key, plaetze, plan } from "./dominolegen.js";
import { BODEN, bewege, bodenHoehe, naechsteKugel } from "./planeten.js";
import { ablenker, flugdauer } from "./schnuppen.js";
import { amRand } from "./stromasteroiden.js";
import { baueSegel, wendeWort } from "./wende.js";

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
  it("der Partner fällt nach wenigen Würfen, alle Paare kommen dran, nie sind zu viele Hälften offen", () => {
    const abst = []; for (let v = 0; v < 400; v++) {   // trifft = wie oft der Wurf gleich den Partner erwischt; Verschmolzenes trägt das nächste Wort
      const trifft = [1, .7, .4][v % 3], n = 14, folge = Array.from({ length: n }, (_, i) => i), fertig = new Set(), alter = {}, seit = {}; let glas = folge.slice(0, 5).map((p, i) => ({ p, s: i % 2 })), jetzt = null, dann = null, wurf = 0;
      const da = () => { const d = {}; for (const k of [...glas, jetzt, dann]) if (k) d[k.p] = (d[k.p] || 0) | 1 << k.s; return d; }, waehle = () => naechsteKugel(folge.filter(p => !fertig.has(p)), da(), alter), weiter = () => { jetzt = dann; dann = null; jetzt ||= waehle(); dann = jetzt && waehle(); }; glas.forEach(k => { seit[k.p] = 0; }); weiter();
      while (jetzt && wurf < 200) { const k = jetzt, partner = glas.find(q => q.p === k.p); wurf++; if (partner) { expect(partner.s).not.toBe(k.s); abst.push(wurf - seit[k.p]); } else seit[k.p] = wurf; glas.push(k);
        const paar = glas.filter(q => glas.some(z => z !== q && z.p === q.p)).filter((q, _, l) => q.p === l[0].p); if (paar.length === 2 && Math.random() < trifft) { glas = glas.filter(q => !paar.includes(q)); fertig.add(paar[0].p); const d = da(), neu = folge.find(p => !fertig.has(p) && !d[p]); if (neu != null) { glas.push({ p: neu, s: v % 2 }); seit[neu] = wurf; } }
        const d = da(); for (const p of folge) alter[p] = d[p] === 1 || d[p] === 2 ? (alter[p] || 0) + 1 : 0; weiter(); expect(Object.values(da()).filter(x => x < 3).length).toBeLessThanOrEqual(8); }
      expect(folge.every(p => fertig.has(p) || glas.filter(q => q.p === p).length === 2)).toBe(true);
    }
    expect(Math.max(...abst)).toBeLessThanOrEqual(9); expect(abst.reduce((x, y) => x + y, 0) / abst.length).toBeLessThan(5.6); if (process.env.ZEIG) console.log("Abstand Mittel", (abst.reduce((x, y) => x + y, 0) / abst.length).toFixed(2), "höchstens", Math.max(...abst), "Verteilung", [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => (abst.filter(x => x === i).length / abst.length * 100).toFixed(0) + " %").join(" "));
  });
  it("die Kugeln bleiben im Glas, kommen zur Ruhe und durchdringen sich kaum", () => {
    for (const art of BODEN) {
      const G = { l: 0, r: 360, unten: 500, art }, K = Array.from({ length: 16 }, (_, i) => ({ x: 60 + (i % 4) * 78 + (i % 3) * 5, y: -i * 60, vx: 0, vy: 0, r: 40 })); for (let i = 0; i < 1500; i++) bewege(K, 1 / 120, G);
      for (const k of K) { expect(k.x >= 39 && k.x <= 321, art).toBe(true); expect(k.y).toBeLessThan(500 - bodenHoehe(art, (k.x - 180) / 180) - 28); expect(Math.hypot(k.vx, k.vy), art).toBeLessThan(40); for (const q of K) if (q !== k) expect(Math.hypot(q.x - k.x, q.y - k.y), art).toBeGreaterThan(72); }
    }
  });
});
describe("660 Sternschnuppen", () => {
  it("falsche Wörter: nie das gesuchte, möglichst nichts doppelt; auch mit sehr wenigen Wörtern immer eines", () => {
    for (let v = 0; v < 300; v++) { const a = ablenker(16, 3, [1, 2, 4], [5, 6, 7, 8, 9], [10, 11]); expect([10, 11]).toContain(a); expect([0, 10, 11, 12, 13, 14, 15]).toContain(ablenker(16, 3, [1, 2, 4], [5, 6, 7, 8, 9], [])); expect([13, 14]).toContain(ablenker(16, 3, [1, 2, 4], [5, 6, 7, 8, 9], [2, 7, 13, 14])); }
    for (let v = 0; v < 60; v++) { const a = ablenker(4, 0, [1, 2, 3], [3, 2, 1], [1]); expect([1, 2, 3]).toContain(a); }
  });
  it("das Tempo steigt leicht und bleibt in Grenzen", () => { expect(flugdauer(0, 0)).toBe(6); for (let f = 1; f <= 9; f++) expect(flugdauer(f, 0)).toBeLessThan(flugdauer(f - 1, 0)); expect(flugdauer(20, 0)).toBe(4.6); expect(flugdauer(0, 20)).toBe(6.8); });
  it("Kristalle sitzen auf dem Umriss des Felsens", () => { const P = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; expect(amRand(P, 0)).toBeCloseTo(1); expect(amRand(P, -Math.PI / 2)).toBeCloseTo(1); expect(amRand(P, -Math.PI / 4)).toBeCloseTo(Math.SQRT2); });
});
describe("653 Wendekacheln", () => {
  it("vorne steht das Wort, hinten etwas anderes; mindestens zwei Segel sind verdreht", () => {
    for (const w of [{ art: "la", wort: "lune", sprache: "fr" }, { art: "", wort: "window", sprache: "en" }, { art: "der", wort: "Größe", sprache: "de" }, { art: "to", wort: "play", sprache: "en" }]) for (let v = 0; v < 60; v++) { const l = baueSegel(w); expect(l.map(s => s.gut).join("")).toBe(w.art + w.wort); for (const s of l) { expect(s.schlecht).not.toBe(s.gut); if (s.falsch) expect(s.schlecht).toBeTruthy(); } expect(l.filter(s => s.falsch).length).toBeGreaterThanOrEqual(2); }
    expect(wendeWort({ wort: "ab", art: "" })).toBe(false); expect(wendeWort({ wort: "", art: "" })).toBe(false);
  });
});
