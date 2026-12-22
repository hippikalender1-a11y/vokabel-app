import { describe, expect, it } from "vitest";
import { BLOCK, baueSudoku, fuelleWortreihe, naechsterSchritt, sudokuZeichen, tastenFolge } from "./sudoku.js";

const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
// unabhängig vom Spiel: alle Lösungen zählen (bis 2)
const passt = (f, N, i, w) => { const [br, bc] = BLOCK[N], r = Math.floor(i / N), c = i % N; for (let j = 0; j < N * N; j++) { const y = Math.floor(j / N), x = j % N; if (j !== i && f[j] === w && (y === r || x === c || (Math.floor(y / br) === Math.floor(r / br) && Math.floor(x / bc) === Math.floor(c / bc)))) return false; } return true; };
const zaehle = (f, N) => { const i = f.indexOf(null); if (i < 0) return 1; let n = 0; for (let w = 0; w < N && n < 2; w++) if (passt(f, N, i, w)) { f[i] = w; n += zaehle(f, N); f[i] = null; } return n; };

describe("Buchstaben-Sudoku", () => {
  it("nur Wörter mit 4 oder 6 verschiedenen Zeichen, der Artikel zählt mit, wenn es damit aufgeht", () => {
    expect(sudokuZeichen({ art: "la", wort: "lune" })).toEqual({ z: [..."lune"], art: 0 }); expect(sudokuZeichen({ art: "le", wort: "jardin" })).toEqual({ z: [..."jardin"], art: 0 });
    expect(sudokuZeichen({ art: "le", wort: "train" })).toEqual({ z: ["le", ..."train"], art: 1 }); expect(sudokuZeichen({ art: "der", wort: "Hund" })).toEqual({ z: [..."Hund"], art: 0 });
    for (const w of [{ art: "", wort: "jouer" }, { art: "la", wort: "tête" }, { art: "la", wort: "pomme" }, { art: "", wort: "Otto" }]) expect(sudokuZeichen(w), w.wort).toBe(null);
  });
  it("die Wortreihe füllt sich selbst: erst wenn der Buchstabe überall sonst richtig liegt, und leert sich wieder", () => {
    const N = 4, { loesung, reihe } = baueSudoku(N, saat(5)), w = 2, p = reihe * N + w, f = loesung.map((v, i) => Math.floor(i / N) === reihe ? null : v), stellen = f.map((v, i) => v === w ? i : -1).filter(i => i >= 0);
    expect(stellen).toHaveLength(3); expect(fuelleWortreihe(f, loesung, reihe, N)).toEqual(loesung);
    const ohne = [...f]; ohne[stellen[0]] = null; expect(fuelleWortreihe(ohne, loesung, reihe, N)[p]).toBe(null); const zuviel = [...f]; zuviel[f.findIndex((v, i) => v != null && v !== w && i !== p)] = w; expect(fuelleWortreihe(zuviel, loesung, reihe, N)[p]).toBe(null);
  });
  it("Tasten nie in der Reihenfolge des Worts; die Wortreihe kommt überall vor", () => {
    for (const w of ["lune", "lait", "jardin", "abci", "étoile"]) { const z = [...w], f = tastenFolge(z); expect(f.map(i => z[i]).join("")).not.toBe(w); expect([...f].sort()).toEqual(z.map((_, i) => i)); }
    for (const N of [4, 6]) { const n = Array(N).fill(0), zuf = saat(77); for (let i = 0; i < 120; i++) n[baueSudoku(N, zuf).reihe]++; expect(Math.min(...n)).toBeGreaterThan(120 / N * .35); }
  }, 30000);
  for (const N of [4, 6]) it(`${N}×${N}: gültig, eindeutig, ohne Raten und ohne Einträge in der Wortreihe lösbar`, () => {
    for (let s = 1; s <= 40; s++) { const b = baueSudoku(N, saat(s * 131)), { loesung, vor, reihe } = b;
      loesung.forEach((w, i) => expect(passt(loesung, N, i, w)).toBe(true)); expect(loesung.slice(reihe * N, reihe * N + N)).toEqual(Array.from({ length: N }, (_, i) => i));
      expect(vor.slice(reihe * N, reihe * N + N).every(v => v == null)).toBe(true); vor.forEach((v, i) => { if (v != null) expect(v).toBe(loesung[i]); });
      expect(zaehle([...vor], N)).toBe(1); let f = [...vor]; for (let q; (q = naechsterSchritt(f, N, reihe));) { expect(Math.floor(q.i / N)).not.toBe(reihe); f[q.i] = q.w; f = fuelleWortreihe(f, loesung, reihe, N); } expect(f).toEqual(loesung);
      expect(vor.filter(v => v != null).length).toBeLessThanOrEqual(N === 4 ? 8 : 20); }
  });
});
