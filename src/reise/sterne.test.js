import { describe, expect, it } from "vitest";
import { KATZE, bildAus, linienTiefe, sternZustaende, vereinfache, verteileSterne, wortZustand } from "./sterne.js";

const linie = (x0, y0, x1, y1, n = 40) => ({ art: "strich", pts: Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]), k: 1 });

describe("587 Sternbild", () => {
  it("Dreieck: Ecken bleiben, Enden rasten ein, Linien verbinden", () => {
    const v = vereinfache([linie(100, 400, 300, 400), linie(300, 400, 200, 200), linie(200, 200, 100, 400)]);
    expect(v.pkt.length).toBeGreaterThanOrEqual(3);
    expect(v.pkt.length).toBeLessThanOrEqual(15);
    for (const [x, y] of [[100, 400], [300, 400], [200, 200]]) expect(v.pkt.some(p => Math.hypot(p[0] - x, p[1] - y) < 8)).toBe(true);
    expect(v.lin.length).toBeGreaterThanOrEqual(v.pkt.length);   // geschlossener Ring
  });
  it("angetippter Stern bleibt mit seiner Stufe", () => {
    const v = vereinfache([{ art: "punkt", x: 50, y: 50, stufe: 3, k: 1 }, linie(100, 100, 300, 100)]);
    expect(v.stufe).toContain(3);
  });
  it("Überraschung = Katze", () => {
    const b = bildAus(null);
    expect(b.name).toBe(KATZE.name); expect(b.S.length).toBe(16); expect(b.eigen).toBe(false);
  });
  it("Sterne auf Wörter verteilen: jeder Stern trägt Wörter, jedes Wort kommt vor", () => {
    const keys = Array.from({ length: 30 }, (_, i) => "k" + i);
    const v = verteileSterne(keys, 16, 5);
    expect(v.length).toBe(16); expect(v.every(x => x.length >= 1)).toBe(true);
    expect(new Set(v.flat()).size).toBe(30);
    const w = verteileSterne(["a", "b"], 5, 5);
    expect(w.every(x => x.length === 1)).toBe(true); expect(new Set(w.flat())).toEqual(new Set(["a", "b"]));
  });
  it("Stand der Sterne: hell, schwach, offen, unentschieden", () => {
    const reise = { erst: { a: "richtig", b: "nachgeholt", c: "falsch" }, ruht: ["d"], mini: { e: true, f: false }, sterne: [["a"], ["a", "b"], ["c"], ["d"], ["e"], ["f"], []] };
    expect(wortZustand(reise, "c")).toBe(null);
    expect(sternZustaende(reise)).toEqual(["hell", "schwach", null, "offen", "hell", "offen", null]);
    expect(sternZustaende(reise, true)).toEqual(["hell", "schwach", "offen", "offen", "hell", "offen", "hell"]);
  });
  it("Linienaufbau beginnt in der Mitte", () => {
    const { mitte, tiefe } = linienTiefe(KATZE.S, KATZE.L);
    expect(tiefe[mitte]).toBe(0);
    expect(tiefe.every(Number.isFinite)).toBe(true);
  });
});
