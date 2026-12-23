import { describe, expect, it } from "vitest";
import { pruefeStrecke, fuegeSpieleEin, istSpiel, nachholen, planeStrecke, teileGleich, waehleArten } from "./strecke.js";

const e = (art, n, start = 0, wdh = false) => Array.from({ length: n }, (_, i) => ({ key: `${art}${start + i}`, art, wdh }));

describe("587 Strecke – Aufteilen", () => {
  it("gleich große Abschnitte nah an der Wunschmenge, kein kleiner Rest", () => {
    expect(teileGleich(8)).toEqual([8]);
    expect(teileGleich(11)).toEqual([11]);
    expect(teileGleich(12)).toEqual([6, 6]);
    expect(teileGleich(17)).toEqual([9, 8]);
    expect(teileGleich(3)).toEqual([3]);
    expect(teileGleich(0)).toEqual([]);
    expect(teileGleich(20, 5)).toEqual([5, 5, 5, 5]);
  });
});

describe("587 Strecke – Abschnitte", () => {
  it("gleiche Arten gebündelt, leicht -> schwer", () => {
    const s = planeStrecke([...e("karte", 3), ...e("mc", 2), ...e("karte", 2, 3), ...e("puzzle", 4), ...e("lueckensatz", 3)]);
    expect(s.abschnitte.map(a => a.art)).toEqual(["mc", "puzzle", "lueckensatz", "karte"]);
    expect(s.abschnitte.find(a => a.art === "karte").keys).toEqual(["karte0", "karte1", "karte2", "karte3", "karte4"]);
  });
  it("viele Wörter einer Art werden geteilt", () => {
    const s = planeStrecke(e("karte", 20));
    expect(s.abschnitte.map(a => a.keys.length)).toEqual([7, 7, 6]);
    expect(planeStrecke(e("karte", 20), { wunsch: 10 }).abschnitte.map(a => a.keys.length)).toEqual([10, 10]);
  });
  it("Memory und Zuordnung nie direkt hintereinander, Tastatur nie zweimal hintereinander", () => {
    const s = planeStrecke([...e("memory", 16), ...e("zuordnung", 8), ...e("mc", 16)]);
    expect(s.abschnitte.map(a => a.art)).toEqual(["memory", "mc", "memory", "mc", "zuordnung"]);
    const arten = s.abschnitte.map(a => a.art);
    for (let i = 1; i < arten.length; i++) expect(["memory", "zuordnung"].includes(arten[i - 1]) && ["memory", "zuordnung"].includes(arten[i])).toBe(false);
    const t = planeStrecke([...e("tippen", 16), ...e("karte", 8)]).abschnitte.map(a => a.art);
    expect(t).toEqual(["tippen", "karte", "tippen"]);
  });
  it("gemischt: reihum je Art", () => {
    const s = planeStrecke([...e("karte", 16), ...e("mc", 16)], { reihenfolge: "gemischt" });
    expect(s.abschnitte.map(a => a.art)).toEqual(["karte", "mc", "karte", "mc"]);
  });
});

describe("587 Strecke – Minispiel", () => {
  it("Wiederholungen ins Minispiel, nicht in die Abschnitte", () => {
    const s = planeStrecke([...e("karte", 4), ...e("karte", 5, 10, true)]);
    expect(s.minispiel).toEqual({ gewertet: ["karte10", "karte11", "karte12", "karte13", "karte14"], extra: [] });
    expect(s.abschnitte.flatMap(a => a.keys)).toEqual(["karte0", "karte1", "karte2", "karte3"]);
  });
  it("unter 3 Wiederholungen: mit Tageswörtern ungewertet auffüllen; ohne Wiederholungen nur Tageswörter", () => {
    expect(planeStrecke([...e("mc", 4), ...e("karte", 1, 10, true)]).minispiel).toEqual({ gewertet: ["karte10"], extra: ["mc0", "mc1"] });
    expect(planeStrecke(e("mc", 4)).minispiel).toEqual({ gewertet: [], extra: ["mc0", "mc1", "mc2"] });
  });
});

describe("587 Strecke – Nachholen", () => {
  const ab = [{ art: "mc", keys: ["a", "b"] }, { art: "karte", keys: ["c"] }];
  it("Falsche kommen im nächsten Abschnitt in dessen Art wieder", () => {
    const r = nachholen(ab, 0, ["a"]);
    expect(r.abschnitte[1].keys).toEqual(["c", "a"]);
    expect(r.versuche).toEqual({ a: 1 });
    expect(ab[1].keys).toEqual(["c"]);   // unverändert
  });
  it("am Ende: eigener Nachhol-Abschnitt; Runden-Art wird Auswahl-Abfrage", () => {
    expect(nachholen(ab, 1, ["c"]).abschnitte[2]).toEqual({ art: "karte", keys: ["c"], nachholen: true });
    expect(nachholen([{ art: "memory", keys: ["x"] }], 0, ["x"]).abschnitte[1].art).toBe("mc");
  });
  it("höchstens 3 Nachholversuche, danach ruht das Wort bis morgen", () => {
    const r = nachholen(ab, 0, ["a", "b"], { a: 3, b: 1 });
    expect(r.ruht).toEqual(["a"]);
    expect(r.abschnitte[1].keys).toEqual(["c", "b"]);
    expect(r.versuche).toEqual({ a: 3, b: 2 });
  });
  it("Abstand x einstellbar", () => {
    const r = nachholen([...ab, { art: "puzzle", keys: ["d"] }], 0, ["a"], {}, { wiederholNach: 2 });
    expect(r.abschnitte[2].keys).toEqual(["d", "a"]);
  });
});

describe("587 Strecke – Antwortart je Abschnitt", () => {
  const w = (stufe, n, moeglich, start = 0) => Array.from({ length: n }, (_, i) => ({ key: `${stufe}${start + i}`, stufe, moeglich }));
  it("ein Stück bekommt eine gemeinsame Art, die Arten wechseln ab", () => {
    const r = waehleArten([...w("leicht", 16, ["mc", "puzzle"]), ...w("pruef", 4, ["karte"])], { zufall: () => 0 });
    const arten = r.map(e => e.art);
    expect(new Set(arten.slice(0, 8)).size).toBe(1);
    expect(new Set(arten.slice(8, 16)).size).toBe(1);
    expect(arten[0]).not.toBe(arten[8]);
    expect(arten.slice(16)).toEqual(["karte", "karte", "karte", "karte"]);
  });
  it("Wörter, die die Art des Stücks nicht können, nehmen ihre erste mögliche", () => {
    const r = waehleArten([...w("leicht", 5, ["mc", "lueckensatz"]), { key: "x", stufe: "leicht", moeglich: ["mc"] }, { key: "y", stufe: "leicht", moeglich: ["puzzle"] }], { zufall: () => .99 });
    expect(r.find(e => e.key === "x").art).toBe("mc");
    expect(r.find(e => e.key === "y").art).toBe("puzzle");
  });
  it("zusammen mit planeStrecke: ganze Abschnitte statt Einzelarten", () => {
    const s = planeStrecke(waehleArten(w("leicht", 24, ["mc", "puzzle", "hoeren", "memory"]), { zufall: () => .5 }));
    expect(s.abschnitte.length).toBe(3);
    expect(s.abschnitte.every(a => a.keys.length === 8)).toBe(true);
  });
});

describe("603 Satz-Arten auf Planeten", () => {
  const ein = (n, mitSatz) => Array.from({ length: n }, (_, i) => ({ key: "k" + i, stufe: "mittel", moeglich: ["karte", "mc", ...(i < mitSatz ? ["satzfinden", "satzbauen"] : [])] }));
  const zaehle = (n, mitSatz) => { let s = 0; for (let i = 0; i < 300; i++) if (waehleArten(ein(n, mitSatz)).some(e => e.art.startsWith("satz"))) s++; return s; };
  it("schon wenn die Hälfte der Wörter Sätze hat, darunter nicht", () => { expect(zaehle(8, 4)).toBeGreaterThan(90); expect(zaehle(8, 7)).toBeGreaterThan(90); expect(zaehle(8, 3)).toBe(0); });
  it("die übrigen Wörter bekommen gemeinsam eine andere Art", () => {
    for (let i = 0; i < 200; i++) { const l = waehleArten(ein(8, 5)), a = new Set(l.map(e => e.art)); expect(a.size).toBeLessThanOrEqual(2); for (const e of l) expect(e.moeglich).toContain(e.art); }
  });
});

describe("594 Spielstationen", () => {
  const ab = (...n) => n.map((k, i) => ({ art: "mc", keys: Array.from({ length: k }, (_, j) => `w${i}_${j}`) }));
  it("unter 25 Wörtern keine Station", () => {
    const a = ab(8, 8, 8); expect(fuegeSpieleEin(a, 24)).toEqual({ abschnitte: a, n: 0 });
  });
  it("je volle 25 Wörter eine, gleichmäßig zwischen den Planeten, nie vor dem ersten", () => {
    const e = fuegeSpieleEin(ab(8, 8, 8, 8), 32);
    expect(e.n).toBe(1); expect(e.abschnitte.map(a => a.art)).toEqual(["mc", "mc", "spiel", "mc", "mc"]);
    const z = fuegeSpieleEin(ab(9, 9, 9, 9, 9, 9), 54);
    expect(z.n).toBe(2); expect(z.abschnitte.map(a => a.art)).toEqual(["mc", "mc", "spiel", "mc", "mc", "spiel", "mc", "mc"]);
    expect(z.abschnitte.filter(istSpiel).every(a => a.keys.length === 0)).toBe(true);
  });
  it("602: Wörter je Station einstellbar, nie zwei Stationen hintereinander", () => {
    const a = ab(8, 8, 8, 8);
    for (const [je, n] of [[10, 3], [15, 2], [30, 1], [40, 0]]) {
      const e = fuegeSpieleEin(a, 32, je); expect(e.n).toBe(n); expect(e.abschnitte[0].art).toBe("mc");
      for (let i = 1; i < e.abschnitte.length; i++) expect(istSpiel(e.abschnitte[i]) && istSpiel(e.abschnitte[i - 1])).toBe(false);
    }
  });
  it("höchstens eine je Lücke; ein einziger Planet: Station danach (vor der Rakete)", () => {
    expect(fuegeSpieleEin(ab(30), 30).abschnitte.map(a => a.art)).toEqual(["mc", "spiel"]);
    const e = fuegeSpieleEin(ab(40, 40), 80);
    expect(e.n).toBe(2); expect(e.abschnitte.map(a => a.art)).toEqual(["mc", "spiel", "mc", "spiel"]);
  });
  it("Nachholen überspringt Spielstationen", () => {
    const l = [{ art: "mc", keys: ["a"] }, { art: "spiel", spiel: "labyrinth", keys: [] }, { art: "tippen", keys: ["b"] }];
    const n = nachholen(l, 0, ["a"]);
    expect(n.abschnitte[1].keys).toEqual([]); expect(n.abschnitte[2].keys).toEqual(["b", "a"]);
    const m = nachholen(l.slice(0, 2), 0, ["a"]);
    expect(m.abschnitte.length).toBe(3); expect(m.abschnitte[2]).toMatchObject({ art: "mc", keys: ["a"], nachholen: true });
  });
});

describe("631 Selbstprüfung einer laufenden Reise", () => {
  const reise = { idx: 1, abschnitte: [{ art: "mc", keys: ["l__1"] }, { art: "karte", keys: ["l__2", "l__3"] }, { art: "spiel", keys: [] }, { art: "mc", keys: ["l__4"] }], sterne: [["l__1"], ["l__2", "l__3"], ["l__4"]] };
  it("ohne Befund bleibt es dieselbe Reise", () => { expect(pruefeStrecke(reise, () => true)).toBe(reise); expect(pruefeStrecke(null, () => true)).toBe(null); });
  it("verschwundene Wörter fallen weg, leere Planeten auch – nur ab dem Standort", () => {
    const p = pruefeStrecke(reise, k => k !== "l__1" && k !== "l__3" && k !== "l__4");
    expect(p.idx).toBe(1); expect(p.abschnitte.map(a => a.keys)).toEqual([["l__1"], ["l__2"], []]); expect(p.abschnitte[2].art).toBe("spiel"); expect(p.sterne).toEqual([[], ["l__2"], []]);
  });
  it("leerer Planet am Standort und Standort hinter dem Ende", () => {
    expect(pruefeStrecke({ ...reise, abschnitte: [{ art: "mc", keys: ["l__1"] }, { art: "mc", keys: [] }] }, () => true).abschnitte.length).toBe(1);
    expect(pruefeStrecke({ ...reise, idx: 9 }, () => true).idx).toBe(4);
  });
});
