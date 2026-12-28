import { describe, expect, it } from "vitest";
import { ausgleich, fuegeFluegeEin, fuegeSpieleEin, istFlug, istSpiel, planeStrecke, teileFluege } from "./strecke.js";
const neu = n => Array.from({ length: n }, (_, i) => ({ key: `n${i}`, art: "karte", wdh: false })), wdh = n => Array.from({ length: n }, (_, i) => ({ key: `w${i}`, art: "karte", wdh: true, sicher: 3 + i % 4 }));
describe("696 Ausgleich Planeten und Raketenflug", () => {
  it("10 neue und 50 Wiederholungen: 24 auf die Planeten, 36 in zwei Flügen; die wackligsten auf die Planeten", () => {
    const e = ausgleich([...neu(10), ...wdh(50)]), auf = e.filter(x => !x.wdh), s = planeStrecke(e); expect(auf.length).toBe(24); expect(Math.max(...auf.filter(x => x.sicher).map(x => x.sicher))).toBeLessThanOrEqual(4);
    expect(s.abschnitte.map(a => a.keys.length)).toEqual([8, 8, 8]); expect(teileFluege(s.minispiel.gewertet).map(x => x.length)).toEqual([18, 18]);
  });
  it("wenige Wiederholungen oder genug Neues: alles wie bisher", () => { for (const l of [[...neu(4), ...wdh(9)], [...neu(20), ...wdh(20)]]) expect(ausgleich(l)).toBe(l); });
  it("Etappen: höchstens etwa 20 (bis 25 bleibt es ein Flug), kein Wort geht verloren", () => { for (let n = 0; n < 300; n++) { const k = Array.from({ length: n }, (_, i) => i), t = teileFluege(k); expect(t.flat()).toEqual(k); for (const x of t) expect(x.length).toBeLessThanOrEqual(25); if (n > 25) expect(Math.min(...t.map(x => x.length))).toBeGreaterThan(12); } });
  it("Flüge stehen zwischen den Planeten, nicht hintereinander und nicht direkt vor dem letzten; die Reihenfolge der Planeten bleibt", () => {
    for (const [p, f, g] of [[3, 1, 0], [3, 1, 25], [6, 2, 25], [10, 5, 25], [8, 3, 40], [2, 1, 0], [1, 2, 0]]) {
      const ab = Array.from({ length: p }, (_, i) => ({ art: "karte", keys: Array.from({ length: 8 }, (_, j) => `${i}_${j}`) })), mit = g ? fuegeSpieleEin(ab, p * 8 + f * 20, g).abschnitte : ab, l = fuegeFluegeEin(mit, Array.from({ length: f }, (_, i) => [`f${i}`]));
      expect(l.filter(istFlug).length).toBe(f); expect(l.filter(a => !istSpiel(a))).toEqual(ab); expect(istFlug(l[0])).toBe(false); expect(l.filter(istFlug).map(a => a.etappe)).toEqual(Array.from({ length: f }, (_, i) => i + 1));
      if (p > 1) expect(istFlug(l.at(-1))).toBe(false); if (p > f) for (let i = 1; i < l.length; i++) expect(istFlug(l[i]) && istFlug(l[i - 1]), `${p}/${f}/${g}`).toBe(false);
    }
  });
});
