import { describe, expect, it } from "vitest";
import { GIPFEL, eile, fahrt, lage, umlauf } from "./aufstieg.js";
import { SORTEN, WELTEN } from "./kugelwelten.js";

describe("683 Weg nach oben im Katzensprung", () => {
  const m = { H: 780, spanne: 560 };
  it("fährt die Kamera hinauf, zieht alles nach unten vorbei – Nahes schneller als Fernes", () => { const weg = t => lage(m, 3, 4, t) - lage(m, 2, 4, t); expect(weg(.16)).toBeGreaterThan(50); expect(weg(.52)).toBeGreaterThan(3 * weg(.16)); expect(weg(1)).toBeCloseTo(m.spanne); });
  it("Sterne laufen um und bleiben im Bild", () => { for (let h = 0; h < GIPFEL * 560; h += 37) { const y = umlauf(.3, h, 800); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThan(800); } });
});
describe("683 Glaskugeln", () => { it("sechs Welten mit klar verschiedenen Farbtönen", () => { expect(SORTEN).toHaveLength(6); const h = SORTEN.map(s => WELTEN[s].h).sort((a, b) => a - b); h.forEach((x, i) => expect((h[(i + 1) % 6] - x + 360) % 360).toBeGreaterThan(25)); }); });
describe("684 ruhige Kamerafahrt", () => {
  it("fährt sanft an und läuft sanft aus, kein Sprung zieht Sterne in die Länge", () => {
    expect(fahrt(0)).toBe(0); expect(fahrt(1)).toBe(1); expect(fahrt(.05)).toBeLessThan(.002); let schnell = 0; for (let u = 0; u < 1; u += .01) { const d = fahrt(u + .01) - fahrt(u); expect(d).toBeGreaterThanOrEqual(0); schnell = Math.max(schnell, d / .01); }
    expect(eile(schnell * .69 / 1.3)).toBe(0); expect(eile(3.4)).toBeGreaterThan(1);
  });
});
