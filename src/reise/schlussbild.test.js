import { describe, expect, it } from "vitest";
import { naechste } from "./schlussbild.js";
import { BAHNEN, lage } from "./schlussflug.js";
import { EFFEKTE } from "./schlusseffekte.js";

const mass = (W, H) => { const e = Math.min(W, 620), ku = Math.min(1, H / 780); return { W, H, e, ku, r: e * .1 * ku, cx: W / 2, cy: H * .29 }; };
describe("677 Schlussbild", () => {
  it("alle Flüge und Hintergründe kommen dran, nie zweimal hintereinander dasselbe", () => {
    for (const alle of [Object.keys(BAHNEN), Object.keys(EFFEKTE)]) { let war, folge = []; for (let i = 0; i < alle.length * 40; i++) { war = naechste(alle, war); expect(war.jetzt).not.toBe(folge.at(-1)); folge.push(war.jetzt); war = JSON.parse(JSON.stringify(war)); }
      for (let i = 0; i < folge.length; i += alle.length) expect(new Set(folge.slice(i, i + alle.length)).size).toBe(alle.length); }
    expect([Object.keys(BAHNEN).length, Object.keys(EFFEKTE).length]).toEqual([5, 9]);
  });
  it("jede Bahn ist glatt, bleibt im Bild und endet aufrecht in der Mitte – aus dem Streifen unten, von außen (Mahjong), aus Leitungen, Sudoku und Flagge", () => {
    for (const [W, H] of [[412, 780], [360, 620], [820, 1120]]) for (const V of [[30, H - 65, 14], [-34, H * .93, 14], [W < 400 ? 66 : W / 2 - 128, 110, 32], [W * .34, H * .42, 21], [W * .58 + 60, H * .5, 28]]) for (const art of Object.keys(BAHNEN)) {
      const m = mass(W, H), L = []; for (let t = 0; t <= BAHNEN[art].s + 1e-6; t += 1 / 60) L.push(lage(art, t, V, m)); const wo = `${art} ${W} ${V.map(Math.round)}`;
      expect([L[0].x, L[0].y, L[0].r].every((x, i) => Math.abs(x - V[i]) < .01), wo).toBe(true);
      for (let i = 2; i < L.length; i++) { const [a, b, c] = [L[i - 2], L[i - 1], L[i]]; expect(Math.hypot(c.x - 2 * b.x + a.x, c.y - 2 * b.y + a.y) / m.e, wo + " Knick").toBeLessThan(.009); expect(Math.abs(c.w - 2 * b.w + a.w), wo + " Ruck").toBeLessThan(.025); }
      for (const p of L) { expect(p.x + p.r, wo).toBeLessThan(W + 2); expect(p.y - p.r, wo).toBeGreaterThan(-2); expect(p.y, wo).toBeLessThan(H); if (V[0] > 0) expect(p.x - p.r, wo).toBeGreaterThan(-2); }
      const z = L.at(-1); expect(Math.hypot(z.x - m.cx, z.y - m.cy), wo).toBeLessThan(.5); expect(Math.abs(Math.sin(z.w)), wo).toBeLessThan(.11);
    }
  });
});
