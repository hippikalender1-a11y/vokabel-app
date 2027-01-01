// 724 Katzenbauten: jede Welt hat welche, und jedes Modell lässt sich in jeder Welt bauen
import { expect, it } from "vitest";
import { KATZENBAU } from "./katzenbau.js";
import { MODELL, modell } from "./modelle.js";
import { THEMEN, palette } from "./themen.js";
it("724 jede Welt hat Katzenbauten, alle Modelle sind heil", () => {
  for (const t of Object.keys(THEMEN)) {
    const P = palette(t, 40); expect(P.c.length).toBeGreaterThan(2); for (const a of [...P.c, ...P.k, ...P.b, ...P.n]) expect(MODELL[a], a).toBeTypeOf("function");
    for (const a of Object.keys(KATZENBAU)) { const n = modell(a, P, t + "test"); expect(n.t.length).toBeGreaterThan(10); expect(n.t.every(d => [...d.P.flat(), ...d.N.flat(), ...d.f].every(Number.isFinite)), a + t).toBe(true); }
  }
});
