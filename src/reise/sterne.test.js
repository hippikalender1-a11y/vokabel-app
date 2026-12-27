import { describe, expect, it } from "vitest";
import { bildAus, KATZE, linienTiefe, ohneStern, spielKey, sternInLinie, sternZustaende, vereinfache, verteileReise, verteileSterne, wortZustand } from "./sterne.js";

const linie = (x0, y0, x1, y1, n = 40) => ({ art: "strich", pts: Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]), k: 1 });

describe("587 Sternbild", () => {
  it("Dreieck: Ecken bleiben, Enden rasten ein, Linien verbinden", () => {
    const v = vereinfache([linie(100, 400, 300, 400), linie(300, 400, 200, 200), linie(200, 200, 100, 400)]);
    expect(v.pkt.length).toBeGreaterThanOrEqual(3);
    expect(v.pkt.length).toBeLessThanOrEqual(15);
    for (const [x, y] of [[100, 400], [300, 400], [200, 200]]) expect(v.pkt.some(p => Math.hypot(p[0] - x, p[1] - y) < 8)).toBe(true);
    expect(v.lin.length).toBeGreaterThanOrEqual(v.pkt.length);   // geschlossener Ring
  });
  it("angetippter Stern bleibt mit seiner Stufe", () => {
    const v = vereinfache([{ art: "punkt", x: 50, y: 50, stufe: 3, k: 1 }, linie(100, 100, 300, 100)]);
    expect(v.stufe).toContain(3);
  });
  it("Überraschung = Katze", () => {
    const b = bildAus(null);
    expect(b.name).toBe(KATZE.name); expect(b.S.length).toBe(16); expect(b.eigen).toBe(false);
  });
  it("Sterne auf Wörter verteilen: jeder Stern trägt Wörter, jedes Wort kommt vor", () => {
    const keys = Array.from({ length: 30 }, (_, i) => "k" + i);
    const v = verteileSterne(keys, 16, 5);
    expect(v.length).toBe(16); expect(v.every(x => x.length >= 1)).toBe(true);
    expect(new Set(v.flat()).size).toBe(30);
    const w = verteileSterne(["a", "b"], 5, 5);
    expect(w.every(x => x.length === 1)).toBe(true); expect(new Set(w.flat())).toEqual(new Set(["a", "b"]));
  });
  it("Stand der Sterne: hell, schwach, offen, unentschieden", () => {
    const reise = { erst: { a: "richtig", b: "nachgeholt", c: "falsch" }, ruht: ["d"], mini: { e: true, f: false }, sterne: [["a"], ["a", "b"], ["c"], ["d"], ["e"], ["f"], []] };
    expect(wortZustand(reise, "c")).toBe("offen"); expect(wortZustand(reise, "b")).toBe("offen"); expect(wortZustand(reise, "x")).toBe(null);   // 689: einmal falsch bleibt eine Lücke, auch nachgeholt
    expect(sternZustaende(reise)).toEqual(["hell", "offen", "offen", "offen", "hell", "offen", null]);
    expect(sternZustaende(reise, true)).toEqual(["hell", "offen", "offen", "offen", "hell", "offen", "hell"]);
  });
  it("Linienaufbau beginnt in der Mitte", () => {
    const { mitte, tiefe } = linienTiefe(KATZE.S, KATZE.L);
    expect(tiefe[mitte]).toBe(0);
    expect(tiefe.every(Number.isFinite)).toBe(true);
  });
});

// 592: von Hand bearbeitetes Bild (Netz) – bleibt genau so, neue Striche rasten an seinen Sternen ein
describe("592 Netz", () => {
  it("Netz aus der Vorschau ergibt dieselbe Vorschau", () => {
    const v = vereinfache([linie(100, 400, 300, 400), linie(300, 400, 200, 200), linie(200, 200, 100, 400)]);
    const n = vereinfache([{ art: "netz", pkt: v.pkt, lin: v.lin, stufe: v.stufe.map((s, i) => i === 0 ? 5 : s), k: 1 }]);
    expect(n.pkt).toEqual(v.pkt);
    expect(n.lin.map(l => [...l].sort().join()).sort()).toEqual(v.lin.map(l => [...l].sort().join()).sort());
    expect(n.stufe[0]).toBe(5);
  });
  it("auch eng liegende Sterne bleiben getrennt; Stern auf der Linie eingefügt", () => {
    const n = vereinfache([{ art: "netz", pkt: [[100, 100], [103, 100], [300, 100], [200, 100]], lin: [[0, 3], [3, 2]], stufe: [1, 1, 1, 4] }]);
    expect(n.pkt.length).toBe(4); expect(n.lin.length).toBe(2); expect(n.stufe[3]).toBe(4);
  });
  it("neuer Strich rastet am Netz ein", () => {
    const n = vereinfache([{ art: "netz", pkt: [[100, 100], [300, 100]], lin: [[0, 1]], stufe: [1, 1] }, linie(300, 104, 300, 300)]);
    expect(n.pkt.filter(p => Math.hypot(p[0] - 300, p[1] - 100) < 8).length).toBe(1);
  });
  it("5 Größenstufen im Bild", () => {
    const b = bildAus([{ art: "netz", pkt: [[100, 100], [300, 100]], lin: [[0, 1]], stufe: [1, 5] }]);
    expect(b.GR[1]).toBeGreaterThan(3);
  });
});

describe("592 Sterne bearbeiten", () => {
  const n = { art: "netz", pkt: [[0, 0], [100, 0], [200, 0], [100, 100]], lin: [[0, 1], [1, 2]], stufe: [1, 1, 1, 3] };
  it("Stern mitten aus der Linie: die Linie läuft weiter", () => {
    const r = ohneStern(n, 1);
    expect(r.pkt).toEqual([[0, 0], [200, 0], [100, 100]]);
    expect(r.lin).toEqual([[0, 1]]);
    expect(r.stufe).toEqual([1, 1, 3]);
  });
  it("Endstern heraus: nur seine Linie fällt weg; freistehender heraus", () => {
    expect(ohneStern(n, 0).lin).toEqual([[0, 1]]);
    expect(ohneStern(n, 3).lin).toEqual([[0, 1], [1, 2]]);
  });
  it("Stern in die Linie einfügen", () => {
    const r = sternInLinie(n, 2, 1, [150, 0]);
    expect(r.pkt[4]).toEqual([150, 0]);
    expect(r.lin).toEqual([[0, 1], [2, 4], [4, 1]]);
    expect(vereinfache([r]).pkt.length).toBe(5);
  });
});

describe("606 Sterne der Spielstationen", () => {
  const keys = Array.from({ length: 30 }, (_, i) => "w" + i);
  it("je Station eigene Sterne, alle Wörter bleiben verteilt, die Zahl der Sterne gleich", () => {
    for (const [n, st, je] of [[15, [2], 2], [15, [2, 5], 2], [9, [2], 1], [24, [1, 3, 5], 2]]) {
      const s = verteileReise(keys, st, n, 5); expect(s).toHaveLength(n); expect(new Set(s.flat().filter(k => k.startsWith("w"))).size).toBe(30);
      for (const i of st) expect(s.filter(l => l.length === 1 && l[0] === spielKey(i))).toHaveLength(je);
      expect(s.every(l => l.length)).toBe(true);
    }
    expect(verteileReise(keys, [], 15, 5)).toEqual(verteileSterne(keys, 15, 5)); expect(verteileReise(keys, [1, 2, 3], 6, 5).flat().filter(k => k.startsWith("spiel")).length).toBeLessThanOrEqual(2);
  });
  it("steigen erst nach dem Spiel auf: hell bzw. schwach", () => {
    const sterne = [["w0"], [spielKey(1)]], r = erst => sternZustaende({ sterne, erst });
    expect(r({ w0: "richtig" })).toEqual(["hell", null]); expect(r({ w0: "richtig", [spielKey(1)]: "richtig" })).toEqual(["hell", "hell"]); expect(r({ [spielKey(1)]: "nachgeholt" })).toEqual([null, "schwach"]);
  });
});
