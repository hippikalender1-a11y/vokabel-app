import { describe, expect, it } from "vitest";
import { RASTER, baueBrett, kachelnFuer, liest, schiebe } from "./schiebe.js";

const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
describe("Schiebepuzzle", () => {
  it("nur Wörter, die das Feld genau füllen; der Artikel zählt mit, wenn es damit aufgeht", () => {
    for (const [n, [C, R]] of Object.entries(RASTER)) expect(C * R).toBe(Number(n) + 1);
    expect(kachelnFuer({ art: "le", wort: "chat" })).toEqual({ z: ["le", "c", "h", "a", "t"], art: 1 });
    expect(kachelnFuer({ art: "le", wort: "livre" })).toEqual({ z: [..."lelivre"], art: 2 });
    expect(kachelnFuer({ art: "l'", wort: "école" })).toEqual({ z: [..."école"], art: 0 });
    expect(kachelnFuer({ art: "la", wort: "maison" })).toEqual({ z: ["la", ..."maison"], art: 1 });
    expect(kachelnFuer({ art: "", wort: "jouer" })).toEqual({ z: [..."jouer"], art: 0 });
    expect(kachelnFuer({ art: "le", wort: "professeur" }).z).toHaveLength(11);
    expect(kachelnFuer({ art: "le", wort: "réfrigérateur" })).toEqual({ z: [..."leréfrigérateur"], art: 2 });
    for (const w of [{ art: "", wort: "lire" }, { art: "l'", wort: "ami" }, { art: "", wort: "extraordinaire" }]) expect(kachelnFuer(w)).toBe(null);
  });
  it("gemischt aus der Lösung heraus: Züge rückwärts ergeben das Wort, genug Buchstaben liegen falsch, das Feld ist voll", () => {
    for (const w of [{ art: "le", wort: "chat" }, { art: "la", wort: "maison" }, { art: "le", wort: "papillon" }, { art: "", wort: "heureux" }, { art: "le", wort: "professeur" }, { art: "le", wort: "réfrigérateur" }]) for (let s = 1; s < 30; s++) {
      const ziel = kachelnFuer(w).z, b = baueBrett(ziel, saat(s * 97)), falsch = ziel.filter((z, i) => b.kacheln[b.feld[Math.floor(i / b.C)][i % b.C]]?.z !== z).length;
      expect(falsch).toBeGreaterThanOrEqual(Math.ceil(ziel.length * .6)); expect(liest(b.feld, b.kacheln, ziel)).toBe(false);
      expect(b.feld.flat().filter(k => k == null).length).toBe(1); expect(b.feld.flat().filter(k => k != null).map(k => b.kacheln[k].z).sort()).toEqual([...ziel].sort());
      let l = b.luecke; for (const p of [...b.zuege].reverse()) { expect(schiebe(b.feld, l, p)).toBe(true); l = p; }
      expect(liest(b.feld, b.kacheln, ziel)).toBe(true);
    }
  });
  it("gelöst erst, wenn der freie Platz am Ende steht", () => {
    const k = [..."jouer"].map(z => ({ z })), z = [..."jouer"];
    expect(liest([[0, 1, 2], [3, 4, null]], k, z)).toBe(true); expect(liest([[0, 1, 2], [3, null, 4]], k, z)).toBe(false); expect(liest([[null, 0, 1], [2, 3, 4]], k, z)).toBe(false); expect(liest([[1, 0, 2], [3, 4, null]], k, z)).toBe(false);
  });
  it("nur in der Reihe oder Spalte der Lücke", () => { const f = [[0, 1, 2], [3, null, 4]]; expect(schiebe(f, [1, 1], [0, 0])).toBe(false); expect(schiebe(f, [1, 1], [1, 1])).toBe(false); expect(schiebe(f, [1, 1], [1, 2])).toBe(true); expect(f[1]).toEqual([3, 4, null]); });
});
