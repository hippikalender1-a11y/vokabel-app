import { describe, expect, it } from "vitest";
import { MOTIVE, waehleMotiv } from "./motive.js";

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
  it("603: nur Motive mit wenigen Sternen", () => {
    expect(Math.max(...MOTIVE.map(m => m.S.length))).toBeLessThanOrEqual(30);
    expect(MOTIVE.reduce((n, m) => n + m.S.length, 0) / MOTIVE.length).toBeLessThan(18);
  });
  it("lieber ein Motiv, das noch nicht am Himmel steht", () => {
    const alle = ["Die Katze", ...MOTIVE.map(m => m.name)];
    expect(waehleMotiv(alle.slice(1), () => 0).name).toBe("Die Katze");
    expect(waehleMotiv(alle.filter(n => n !== "Der Wal"), () => .99).name).toBe("Der Wal");
    expect(alle).toContain(waehleMotiv(alle, () => .5).name);   // alle schon da: irgendeines
    expect(waehleMotiv([], () => .3).eigen).toBe(false);
  });
});
