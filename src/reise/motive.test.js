import { describe, expect, it } from "vitest";
import { FEIN_AB, MOTIVE, MOTIVE_EINFACH, MOTIVE_FEIN, baueMotiv, waehleMotiv } from "./motive.js";

describe("592 Überraschungs-Motive", () => {
  it("50 Motive mit gültigen Linien", () => {
    expect(MOTIVE.length).toBe(50);
    expect(new Set(MOTIVE.map(m => m.name)).size).toBe(50);
    for (const m of MOTIVE) {
      expect(m.S.length).toBeGreaterThanOrEqual(4);
      expect(m.L.every(([a, b]) => a !== b && m.S[a] && m.S[b])).toBe(true);
      expect(m.GR.length).toBe(m.S.length);
    }
  });
  it("lieber ein Motiv, das noch nicht am Himmel steht", () => {
    const alle = ["Die Katze", ...MOTIVE.map(m => m.name)];
    expect(waehleMotiv(alle.slice(1), () => 0).name).toBe("Die Katze");
    expect(waehleMotiv(alle.filter(n => n !== "Der Wal"), () => .99).name).toBe("Der Wal");
    expect(alle).toContain(waehleMotiv(alle, () => .5).name);   // alle schon da: irgendeines
    expect(waehleMotiv([], () => .3).eigen).toBe(false);
  });
});

describe("592 feine Motive", () => {
  it("50 feine Motive, mehr Sterne als die einfachen, gültig", () => {
    expect(MOTIVE_EINFACH).toBe(MOTIVE);
    expect(MOTIVE_FEIN.length).toBe(50);
    expect(new Set(MOTIVE_FEIN.map(m => m.name)).size).toBe(50);
    const mittel = l => l.reduce((a, m) => a + m.S.length, 0) / l.length;
    expect(mittel(MOTIVE_FEIN)).toBeGreaterThan(mittel(MOTIVE_EINFACH) * 1.8);
    for (const m of MOTIVE_FEIN) {
      expect(m.S.length).toBeLessThanOrEqual(80);
      expect(m.L.every(([a, b]) => a !== b && m.S[a] && m.S[b])).toBe(true);
      expect(m.S.every(([x, y]) => x >= 25 && x <= 192 && y >= 12 && y <= 194)).toBe(true);
    }
  });
  it("Kurzschrift: Kreis, Stern, gemeinsame Punkte, Größen", () => {
    expect(baueMotiv("C 5,5,2,8").pkt.length).toBe(8);
    expect(baueMotiv("S 5,5,3,1,5!2").stufe.every(s => s === 2)).toBe(true);
    const m = baueMotiv("L 0,0 5,5 | L 5,5 10,0 | P 5,5!3");
    expect(m.pkt.length).toBe(3); expect(m.lin.length).toBe(2); expect(m.stufe[1]).toBe(3);
    expect(baueMotiv("K 0,0 5,5 10,0").pkt.length).toBe(5);
  });
  it("ab 25 Wörtern die feine Fassung", () => {
    expect(FEIN_AB).toBe(25);
    expect(MOTIVE_FEIN.map(m => m.name)).toContain(waehleMotiv([], () => .5, 25).name);
    expect(["Die Katze", ...MOTIVE_EINFACH.map(m => m.name)]).toContain(waehleMotiv([], () => .5, 24).name);
  });
});
