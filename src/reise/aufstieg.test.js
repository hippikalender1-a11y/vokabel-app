import { describe, expect, it } from "vitest";
import { GIPFEL, lage, umlauf } from "./aufstieg.js";
import { SORTEN, WELTEN } from "./kugelwelten.js";

describe("683 Weg nach oben im Katzensprung", () => {
  const m = { H: 780, spanne: 560 };
  it("fährt die Kamera hinauf, zieht alles nach unten vorbei – Nahes schneller als Fernes", () => { const weg = t => lage(m, 3, 4, t) - lage(m, 2, 4, t); expect(weg(.16)).toBeGreaterThan(50); expect(weg(.52)).toBeGreaterThan(3 * weg(.16)); expect(weg(1)).toBeCloseTo(m.spanne); });
  it("Sterne laufen um und bleiben im Bild", () => { for (let h = 0; h < GIPFEL * 560; h += 37) { const y = umlauf(.3, h, 800); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThan(800); } });
});
describe("683 Glaskugeln", () => { it("sechs Welten mit klar verschiedenen Farbtönen", () => { expect(SORTEN).toHaveLength(6); const h = SORTEN.map(s => WELTEN[s].h).sort((a, b) => a - b); h.forEach((x, i) => expect((h[(i + 1) % 6] - x + 360) % 360).toBeGreaterThan(25)); }); });
