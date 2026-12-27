import { describe, expect, it } from "vitest";
import { PLAETZE, SP_WOERTER, auswahl, haelt } from "./sprung.js";

describe("682 Katzensprung", () => {
  it("die richtige Antwort ist immer dabei, nichts doppelt, nie das Wort unter der Katze", () => {
    for (let v = 0; v < 300; v++) for (const menge of [3, 4]) { const p = v % 12, unter = (v * 5 + 1) % 24, A = auswahl(24, p, unter === p ? -1 : unter, menge); expect(A).toHaveLength(menge); expect(new Set(A).size).toBe(menge); expect(A).toContain(p); if (unter !== p) expect(A).not.toContain(unter); }
    expect(auswahl(4, 0, -1, 3)).toHaveLength(3);
  });
  it("die Scholle hält zur Rakete hin kürzer, aber nie unter sechs Sekunden", () => { for (let i = 1; i < SP_WOERTER; i++) expect(haelt(i, SP_WOERTER)).toBeLessThan(haelt(i - 1, SP_WOERTER)); expect(haelt(99, SP_WOERTER)).toBeGreaterThan(6); });
  it("Schollen überdecken sich nicht: nebeneinander oder mit Abstand in der Höhe", () => { for (const L of Object.values(PLAETZE)) for (const P of L) P.forEach(([x, y], i) => P.slice(i + 1).forEach(([a, b]) => expect(Math.abs(x - a) >= .44 || Math.abs(y - b) >= .19).toBe(true))); });
});
