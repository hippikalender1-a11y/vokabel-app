import { describe, expect, it } from "vitest";
import { M_PAARE, STAPEL, formenFuer, istFrei, legePaare, plaetzeFuer, ueber } from "./mahjongstapel.js";
describe("716 Mahjong-Stapel", () => {
  for (const form of Object.keys(STAPEL)) for (let n = 4; n <= M_PAARE; n++) it(`${form} mit ${n} Paaren ist gestapelt und geht auf`, () => {
    const p = plaetzeFuer(form, n), oben = p.filter(s => s.z > 0); expect(p.length).toBe(2 * n); expect(oben.length).toBeGreaterThanOrEqual((formenFuer(n).includes(form) ? n * .4 : 1));
    for (const s of oben) expect(p.some(q => q.z < s.z && ueber(q, s))).toBe(true); expect(p.some(s => !istFrei(s, p))).toBe(true);   // jeder obere liegt auf etwas, und nicht alle sind gleich verfügbar
    for (let i = 0; i < 20; i++) expect(legePaare(p.map(s => ({ ...s })))).not.toBeNull(); });
});
it("für jede Paarzahl bleiben mindestens drei Formen zur Abwechslung", () => { for (let n = 5; n <= M_PAARE; n++) expect(formenFuer(n).length, `${n}`).toBeGreaterThanOrEqual(3); });
