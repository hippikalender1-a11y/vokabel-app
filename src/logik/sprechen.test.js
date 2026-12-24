import { describe, expect, it } from "vitest";
import { langGenug, pruefeSatz, sprechAufgaben, verstanden, zerlegeSatz } from "./sprechen.js";

describe("651 Sprechen", () => {
  it("nur lange Wörter und Wendungen; Artikel, „to“ und sb./sth. zählen nicht mit", () => {
    for (const a of ["breakfast", "the neighbour", "to look after sb.", "good morning", "grandparents (pl.)"]) expect(langGenug(a), a).toBe(true);
    for (const a of ["bag", "the garden", "to play", "to do sth.", "to get up", "", "window / breakfast"]) expect(langGenug(a), a).toBe(false);
  });
  it("Wörter verstehen", () => {
    expect(verstanden("the neighbour", ["Neighbour"])).toBe(true); expect(verstanden("to look after sb.", ["look after"])).toBe(true); expect(verstanden("breakfast", ["break fast"])).toBe(true); expect(verstanden("breakfast", ["basket", "brexit"])).toBe(false);
  });
  it("Satz zerlegen: Lücke statt des Wortes; zu kurz oder ohne Markierung fällt weg", () => {
    expect(zerlegeSatz("I have *breakfast* at seven.")).toEqual({ text: "I have breakfast at seven.", wort: "breakfast", luecke: "I have ____ at seven." });
    expect(zerlegeSatz("A *cat*!")).toBe(null); expect(zerlegeSatz("I have breakfast at seven.")).toBe(null);
  });
  it("Satz prüfen: das gesuchte Wort muss dabei sein, kleine Hörfehler sind erlaubt", () => {
    const s = { text: "I’m in the garden with my brother.", wort: "garden" };
    expect(pruefeSatz(s, ["I'm in the garden with my brother"])).toMatchObject({ ok: true, quote: 1 });
    expect(pruefeSatz(s, ["quatsch", "in the garden with my brother"]).ok).toBe(true);
    const f = pruefeSatz(s, ["I'm in the kitchen with my brother"]); expect(f).toMatchObject({ ok: false, wortDa: false }); expect(f.teile.filter(t => !t.ok).map(t => t.t)).toEqual(["garden"]);
    expect(pruefeSatz(s, ["garden"])).toMatchObject({ ok: false, wortDa: true }); expect(pruefeSatz(s, []).ok).toBe(false);
  });
  it("Aufgaben: halb Sätze, halb lange Wörter, kein Wort doppelt; ohne Sätze nur lange Wörter", () => {
    const w = [..."abcdefghijklmnopqrst"].map((k, i) => ({ key: k, f: "f" + k, a: i % 2 ? "langeswort" + k : "kurz", sprache: "en" })), sa = Object.fromEntries(w.map(x => [x.key, [{ s: `Das ist ein *${x.key}* im Haus.`, u: "u" + x.key }]]));
    for (let v = 0; v < 30; v++) { const l = sprechAufgaben(w, sa); expect(l).toHaveLength(10); expect(new Set(l.map(x => x.key)).size).toBe(10); expect(l.filter(x => x.art === "satz").length).toBeGreaterThanOrEqual(5); expect(l.filter(x => x.art === "wort").every(x => x.a.startsWith("langes"))).toBe(true); expect(l.some(x => x.art === "wort")).toBe(true); }
    const o = sprechAufgaben(w); expect(o).toHaveLength(10); expect(o.every(x => x.art === "wort" && x.a !== "kurz")).toBe(true); expect(sprechAufgaben([{ key: "x", f: "Hut", a: "hat" }])).toEqual([]);
  });
});
