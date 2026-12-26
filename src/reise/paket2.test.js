import { describe, expect, it } from "vitest";
import { M_PAARE, STAPEL, istFrei, legePaare, plaetzeFuer } from "./mahjongstapel.js";

describe("671 Mahjong", () => {
  it("Stapel: 24 Steine, keine zwei am selben Fleck, oben liegt nichts in der Luft", () => {
    for (const [name, l] of Object.entries(STAPEL)) { expect(l.length, name).toBe(2 * M_PAARE); l.forEach((a, i) => { l.forEach((b, j) => { if (i < j && a.z === b.z) expect(Math.abs(a.x - b.x) > 1.999 || Math.abs(a.y - b.y) > 1.999, name).toBe(true); }); if (a.z) expect(l.some(b => b.z === a.z - 1 && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2), name).toBe(true); }); }
  });
  it("jedes Wort bleibt lesbar: auf jedem Stein ist oben oder unten die halbe Höhe frei", () => {
    for (const [name, l] of Object.entries(STAPEL)) for (const s of l) { let p = 0, frei = 0; for (const [a, b] of l.filter(q => q.z > s.z && Math.abs(q.x - s.x) < 1.999 && Math.abs(q.y - s.y) < 1.999).map(q => [Math.max(0, q.y - s.y), Math.min(2, q.y - s.y + 2)]).sort((a, b) => a[0] - b[0])) { frei = Math.max(frei, a - p); p = Math.max(p, b); } expect(Math.max(frei, 2 - p), `${name} ${s.x}/${s.y}/${s.z}`).toBeGreaterThan(.99); }
  });
  it("jeder Stapel geht auf, auch mit weniger Paaren – und zwar in jeder Reihenfolge (festspielen ist unmöglich)", () => {
    for (const f of Object.keys(STAPEL)) for (let n = 2; n <= M_PAARE; n++) for (let v = 0; v < 12; v++) { const l = legePaare(plaetzeFuer(f, n)); expect(l, f + n).toBeTruthy(); expect(l.length).toBe(n); let da = l.flatMap(([a, b], p) => [{ ...a, p }, { ...b, p }]); while (da.length) { const fr = da.filter(s => istFrei(s, da)), paare = fr.flatMap(a => fr.filter(b => b !== a && b.p === a.p).map(() => a.p)); expect(paare.length, f + n).toBeGreaterThan(0); const p = paare[Math.random() * paare.length | 0]; da = da.filter(s => s.p !== p); } }
  });
  it("frei: verdeckt oder beidseitig eingeklemmt ist nicht frei", () => {
    const a = { x: 0, y: 0, z: 0 }, b = { x: 2, y: 0, z: 0 }, c = { x: 4, y: 0, z: 0 }, d = { x: 4, y: 1, z: 1 }; expect([a, b, c].map(s => istFrei(s, [a, b, c]))).toEqual([true, false, true]); expect(istFrei(c, [a, b, c, d])).toBe(false); expect(istFrei(b, [b, c])).toBe(true);
  });
});
