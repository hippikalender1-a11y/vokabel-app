import { describe, expect, it } from "vitest";
import { M_PAARE, STAPEL, istFrei, legePaare, plaetzeFuer } from "./mahjong.js";
import { FELDER, K_SPALTEN, findeKurier, kurierPlaetze, rutsche, verteileKurier, wegMitKnicken } from "./kurier.js";

describe("650 Mahjong", () => {
  it("Stapel: 24 Steine, keine zwei am selben Fleck, oben liegt nichts in der Luft", () => {
    for (const [name, l] of Object.entries(STAPEL)) { expect(l.length, name).toBe(2 * M_PAARE);
      l.forEach((a, i) => { expect(a.x >= 0 && a.x <= 6).toBe(true); l.forEach((b, j) => { if (i < j && a.z === b.z) expect(Math.abs(a.x - b.x) >= 2 || Math.abs(a.y - b.y) >= 2, name).toBe(true); });
        if (a.z) { let da = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (l.some(b => b.z === a.z - 1 && a.x + dx >= b.x && a.x + dx < b.x + 2 && a.y + dy >= b.y && a.y + dy < b.y + 2)) da++; expect(da, `${name} ${a.x}/${a.y}/${a.z}`).toBe(4); } }); }
  });
  it("jeder Stapel geht in der gelegten Reihenfolge auf, auch mit weniger Paaren", () => {
    for (const f of Object.keys(STAPEL)) for (let n = 6; n <= M_PAARE; n++) for (let v = 0; v < 12; v++) { const p = plaetzeFuer(f, n), l = legePaare(p); expect(l, f + n).toBeTruthy(); expect(l.length).toBe(n); let da = [...p]; for (const [a, b] of l) { expect(istFrei(a, da) && istFrei(b, da)).toBe(true); da = da.filter(s => s !== a && s !== b); } }
  });
  it("frei: verdeckt oder beidseitig eingeklemmt ist nicht frei", () => {
    const a = { x: 0, y: 0, z: 0 }, b = { x: 2, y: 0, z: 0 }, c = { x: 4, y: 0, z: 0 }, d = { x: 4, y: 1, z: 1 }; expect([a, b, c].map(s => istFrei(s, [a, b, c]))).toEqual([true, false, true]); expect(istFrei(c, [a, b, c, d])).toBe(false); expect(istFrei(b, [b, c])).toBe(true);
  });
});
describe("650 Sternenkurier", () => {
  const karte = (...z) => (r, c) => z[r]?.[c] === "#";
  it("höchstens zwei Knicke, außen herum ist frei", () => {
    const f = karte("####", "#..#", "####"), w = (a, b, k = f, R = 3) => wegMitKnicken({ r: a[0], c: a[1] }, { r: b[0], c: b[1] }, k, R, 4);
    expect(w([0, 0], [0, 1])).toEqual([[0, 0], [0, 1]]); expect(w([1, 0], [1, 3])).toEqual([[1, 0], [1, 3]]); expect(w([0, 0], [0, 3])).toEqual([[0, 0], [-1, 0], [-1, 3], [0, 3]]);
    expect(w([0, 1], [2, 2]).length).toBe(4); expect(w([0, 1], [1, 3]).length).toBe(3);
    expect(w([0, 1], [2, 1], karte("####", "####", "####"))).toBe(null);   // außen herum wären es vier Knicke
  });
  it("jeder Weg führt nur über freie Felder", () => {
    for (let v = 0; v < 200; v++) { const zu = new Set(); for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) if (Math.random() < .6) zu.add(r * 10 + c); const b = (r, c) => r >= 0 && c >= 0 && c < 4 && zu.has(r * 10 + c), l = [...zu].map(x => ({ r: x / 10 | 0, c: x % 10 })), [p, q] = [l[0], l[l.length * Math.random() | 0]]; if (p === q) continue; const w = wegMitKnicken(p, q, b, 6, 4); if (!w) continue;
      expect(w.length).toBeLessThanOrEqual(4); expect(w.at(-1)).toEqual([q.r, q.c]); for (let i = 1; i < w.length; i++) { let [r, c] = w[i - 1]; const dr = Math.sign(w[i][0] - r), dc = Math.sign(w[i][1] - c); expect(dr && dc).toBeFalsy(); while (r !== w[i][0] || c !== w[i][1]) { r += dr; c += dc; if (!(r === q.r && c === q.c)) expect(b(r, c)).toBe(false); } } }
  });
  it("Felder haben genug Plätze; die Verteilung geht fast immer ohne Neumischen auf", () => {
    let auf = 0, alle = 0;
    for (const f of FELDER) for (const n of [6, 9, 12]) for (let v = 0; v < 5; v++) { const { R, plaetze } = kurierPlaetze(f, n); expect(plaetze.length).toBe(2 * n); expect(new Set(plaetze.map(p => p.r * 10 + p.c)).size).toBe(2 * n); expect(plaetze.every(p => p.r < R && p.c < K_SPALTEN)).toBe(true);
      let s = verteileKurier(Array.from({ length: 2 * n }, (_, i) => ({ p: i >> 1, s: i % 2 })), plaetze, R, f === "rutscht"); expect(findeKurier(s, R)).toBeTruthy(); alle++; for (let q; (q = findeKurier(s, R));) { s = s.filter(x => x !== q.a && x !== q.b); if (f === "rutscht") rutsche(s, R); } if (!s.length) auf++; }
    expect(auf / alle).toBeGreaterThan(.5);
  });
});
