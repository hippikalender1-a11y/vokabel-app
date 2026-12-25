import { describe, expect, it } from "vitest";
import { drehe, felsKoerper, wende } from "./felsen.js";

describe("671 Felsen", () => {
  it("geschlossener Körper: jede Kante gehört zu genau zwei Flächen, große und kleine Flächen gemischt", () => {
    for (let k = 1; k <= 20; k++) { const { P, F } = felsKoerper(k), kanten = new Map(); for (const f of F) for (let i = 0; i < 3; i++) { const e = [f[i], f[(i + 1) % 3]].sort((a, b) => a - b).join(); kanten.set(e, (kanten.get(e) || 0) + 1); }
      expect([...kanten.values()].every(x => x === 2), `Form ${k}`).toBe(true); expect(F.length).toBe(2 * P.length - 4);
      const gr = F.map(([a, b, c]) => { const u = P[b].map((x, i) => x - P[a][i]), v = P[c].map((x, i) => x - P[a][i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }); expect(Math.max(...gr) / (Math.min(...gr) + 1e-4)).toBeGreaterThan(5); }
  });
  it("Drehen ändert keine Längen", () => { const M = drehe([.6, 0, .8], 1.3), p = wende(M, [.3, -.7, .5]); expect(Math.hypot(...p)).toBeCloseTo(Math.hypot(.3, .7, .5), 9); });
});
