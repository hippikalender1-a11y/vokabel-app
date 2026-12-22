import { describe, expect, it } from "vitest";
import { erzeugeLabyrinth, LAB_GROESSEN } from "./labyrinth.js";

// kleine feste Zufallsquelle, damit die Tests gleich bleiben
const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const D = [[-1, 0, 1], [0, 1, 2], [1, 0, 4], [0, -1, 8]];

describe("594 Labyrinth", () => {
  for (const [C, R] of LAB_GROESSEN.slice(0, 3)) it(`${C}×${R}: alle Felder erreichbar, drei Ausgänge oben, Wege lang und früh getrennt`, () => {
    const m = erzeugeLabyrinth(C, R, saat(C * 100 + R));
    const seen = new Set([m.start.join()]), q = [m.start];
    while (q.length) { const [r, c] = q.shift(); for (const [dr, dc, b] of D) if (m.offen[r][c] & b) { const k = [r + dr, c + dc].join(); if (!seen.has(k)) { seen.add(k); q.push([r + dr, c + dc]); } } }
    expect(seen.size).toBe(C * R);
    expect(m.ausg).toHaveLength(3); expect(m.ausg[0]).toBe(0); expect(m.ausg[2]).toBe(C - 1);
    expect(m.ok).toBe(true);
    expect(m.mn).toBeGreaterThanOrEqual(R * 1.6); expect(m.gemein).toBeLessThanOrEqual(m.mn * .5);
  });
});
