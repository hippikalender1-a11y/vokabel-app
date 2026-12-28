import { describe, expect, it } from "vitest";
import { anfang, beginnt, tippStufen } from "./tipp.js";
import { gueteVon, sterneVon } from "./schlussbild.js";
describe("696 Hilfe und Sterne", () => {
  it("erst der Hinweis in Worten, dann die Hilfe; beim nächsten Wort wieder von vorn", () => {
    const l = [], d = tippStufen(), sag = t => l.push(t), hilf = () => l.push("hilfe");
    expect([d(1, "A", sag, hilf), d(1, "A", sag, hilf), d(1, "A", sag, hilf), d(2, "B", sag, hilf), d(3, "", sag, hilf)]).toEqual([1, 2, 2, 1, 2]); expect(l).toEqual(["A", "hilfe", "hilfe", "B", "hilfe"]);
  });
  it("Anfangsbuchstabe ohne Artikel", () => { expect(["the cloud", "to give up", "l'école", "der Hut", "une île", "a", "(sich) freuen", "Straße"].map(anfang)).toEqual(["c", "g", "é", "H", "î", "a", "f", "S"]); expect(beginnt("key")).toBe("Es beginnt mit „k“."); });
  it("fünf Sterne nur ohne jeden Fehler, sonst nach Anteil, nie keiner", () => {
    expect([sterneVon(12, 12), sterneVon(11, 12), sterneVon(9, 12), sterneVon(8, 12), sterneVon(6, 12), sterneVon(5, 12), sterneVon(3, 12), sterneVon(2, 12), sterneVon(0, 12)]).toEqual([5, 4, 4, 3, 3, 2, 2, 1, 1]);
    expect([sterneVon(0, 1, gueteVon([1])), sterneVon(0, 1, gueteVon([2])), sterneVon(2, 3, gueteVon([0, 1, 0])), sterneVon(0, 3, gueteVon([1, 2, 9]))]).toEqual([4, 3, 4, 2]);
  });
});
