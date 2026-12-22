import { describe, expect, it } from "vitest";
import { STUFEN, kratzerFuer, unterschiede } from "./rubbeln.js";

const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
describe("Freirubbeln", () => {
  it("findet Stellen, die das Wort von jedem anderen unterscheiden", () => {
    expect(unterschiede("house", ["mouse", "horse"])).toEqual([0, 2]); expect(unterschiede("été", ["ete", "eté"]).length).toBeGreaterThan(0);
    for (const [w, a] of [["kitchen", ["chicken", "kitten"]], ["through", ["though", "thorough"]], ["cat", ["cats", "car"]], ["a", ["ab", "b"]]]) { const l = unterschiede(w, a); for (const x of a) expect(l.some(i => [...w][i] !== [...x][i]) || x.startsWith(w), `${w}/${x}`).toBe(true); expect(l.every(i => i >= 0 && i < w.length)).toBe(true); }
  });
  it("Kratzer: leicht oben, schwer unten; an jeder Unterschied-Stelle ein steiler über die ganze Höhe", () => {
    const x = [0, .6, 1.2, 1.8, 2.4, 3], mitte = (st, zuf) => { const l = kratzerFuer(x, [2], st, zuf), [steil, ...rest] = l; expect(steil.y0).toBeLessThan(-.7); expect(steil.y1).toBeGreaterThan(0); expect((steil.x0 + steil.x1) / 2).toBeGreaterThan(x[2]); expect((steil.x0 + steil.x1) / 2).toBeLessThan(x[3]); expect(rest).toHaveLength(STUFEN[st].n); return rest.reduce((s, q) => s + (q.y0 + q.y1) / 2, 0) / rest.length; };
    for (let s = 1; s < 20; s++) { const o = mitte("leicht", saat(s)), m = mitte("mittel", saat(s)), u = mitte("schwer", saat(s)); expect(o).toBeLessThan(m); expect(m).toBeLessThan(u); }
  });
});
