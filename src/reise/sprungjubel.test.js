import { expect, it } from "vitest";
import { JUBEL_S, staerke } from "./sprungjubel.js";
it("685 das Aufleuchten schwillt ohne Sprung an und klingt ganz ab", () => { expect(staerke(0)).toBe(0); expect(staerke(JUBEL_S)).toBe(0); let max = 0; for (let t = 0; t < JUBEL_S; t += 1 / 60) { max = Math.max(max, staerke(t)); expect(Math.abs(staerke(t + 1 / 60) - staerke(t))).toBeLessThan(.13); } expect(max).toBeGreaterThan(.95); });
