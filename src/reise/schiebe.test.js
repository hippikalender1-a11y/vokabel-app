import { describe, expect, it } from "vitest";
import { baueBrett, rasterFuer, schiebe } from "./schiebe.js";

const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
describe("Schiebepuzzle", () => {
  it("Raster: bis 8 Zeichen eine Reihe, längere über zwei, Platz zum Rangieren", () => {
    for (let n = 2; n <= 13; n++) { const { C, R, wort } = rasterFuer(n); expect(C * wort).toBeGreaterThanOrEqual(n); expect(C * R - 1 - n).toBeGreaterThanOrEqual(3); expect(C).toBeLessThanOrEqual(8); }
  });
  it("gemischt aus der Lösung heraus: Züge rückwärts ergeben das Wort, genug Buchstaben liegen falsch", () => {
    for (const [wort, art] of [["ami", "l'"], ["fenêtre", "la"], ["papillon", "le"], ["bibliothèque", "la"], ["extraordinaire", ""]]) for (let s = 1; s < 12; s++) {
      const ziel = [...(art ? [art] : []), ...wort], b = baueBrett(ziel, ["x", "y", "z"], saat(s * 97)), lies = () => ziel.map((_, i) => { const k = b.feld[Math.floor(i / b.C)][i % b.C]; return k == null ? null : b.kacheln[k].z; });
      expect(ziel.filter((z, i) => lies()[i] !== z).length).toBeGreaterThanOrEqual(Math.ceil(ziel.length * .6));
      expect(b.feld.flat().filter(k => k == null).length).toBe(1); expect(b.kacheln.filter(k => !k.z).length).toBeGreaterThanOrEqual(2);
      let l = b.luecke; for (const p of [...b.zuege].reverse()) { expect(schiebe(b.feld, l, p)).toBe(true); l = p; }
      expect(lies()).toEqual(ziel);
    }
  });
  it("nur in der Reihe oder Spalte der Lücke", () => { const f = [[0, 1, 2], [3, null, 4]]; expect(schiebe(f, [1, 1], [0, 0])).toBe(false); expect(schiebe(f, [1, 1], [1, 1])).toBe(false); expect(schiebe(f, [1, 1], [1, 2])).toBe(true); expect(f[1]).toEqual([3, 4, null]); });
});
