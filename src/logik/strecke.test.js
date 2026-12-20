import { describe, expect, it } from "vitest";
import { nachholen, planeStrecke, teileGleich } from "./strecke.js";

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
