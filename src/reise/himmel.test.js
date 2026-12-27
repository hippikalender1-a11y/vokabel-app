import { describe, expect, it } from "vitest";
import { ANTEIL, himmelPlaetze } from "./himmelBuehne.js";
import { bildKennung, bildTitel, datumName, himmelEintrag, himmelFragen, lueckenZahl, merkeImHimmel, schliesseLuecke, zaehleSterne } from "./himmel.js";

// Reise mit erreichtem Tagesziel: 4 Sterne, Wörter a–e
const reise = () => ({
  datum: "2026-12-22", ziel: true,
  bild: { name: "Dein Bild", eigen: true, S: [[10, 10], [20, 20], [30, 30], [40, 40]], L: [[0, 1], [1, 2], [2, 3]], GR: [1, 1, 1, 1] },
  sterne: [["a"], ["b"], ["c", "d"], ["e"]],
  abschnitte: [{ keys: ["a", "b", "c", "d"] }], minispiel: { gewertet: ["e"], extra: [] },
  erst: { a: "richtig", b: "nachgeholt", c: "richtig", d: "falsch" }, ruht: ["d"], mini: { e: false },
});

describe("591 Sternenhimmel", () => {
  it("Eintrag: Zustand je Stern, Lücken mit ihren offenen Wörtern, Zahlen des Tages", () => {
    const e = himmelEintrag(reise(), k => ({ f: "F-" + k, a: "A-" + k, w: ["A-" + k, "x", "y"] }));
    expect(e.d).toBe("2026-12-22");
    expect(e.n).toBe("Bild vom 22.12.");
    expect(e.z).toBe("hooo");
    expect(Object.keys(e.o)).toEqual(["1", "2", "3"]);
    expect(e.o[2].map(x => x.k)).toEqual(["d"]);   // c war auf Anhieb – nur d ist offen
    expect(e.o[3][0]).toEqual({ k: "e", f: "F-e", a: "A-e", w: ["A-e", "x", "y"] });
    expect(e.c).toEqual({ w: 4, a: 2, n: 1, r: 1 });
    expect(e.G).toBeUndefined();   // alle Größen 1 – nicht gespeichert
  });
  it("Überraschung behält den Motivnamen", () => {
    const r = reise(); r.bild = { ...r.bild, name: "Die Katze", eigen: false };
    expect(himmelEintrag(r).n).toBe("Die Katze");
    expect(datumName("2026-01-05")).toBe("Bild vom 05.01."); expect([bildTitel({ name: "Dein Bild", eigen: true, titel: "Blume" }, "2026-01-05"), bildTitel({ name: "Dein Bild", eigen: true }, "2026-01-05"), bildTitel({ name: "Der Wal" }, "2026-01-05")]).toEqual(["Blume", "Bild vom 05.01.", "Der Wal"]);
  });
  it("merken: gleiches Datum ersetzt, der vergebene Name bleibt, nach Datum sortiert", () => {
    let b = merkeImHimmel([], himmelEintrag(reise()));
    b = [{ ...b[0], n: "Mein Drache" }];
    const r2 = reise(); r2.datum = "2026-12-20";
    b = merkeImHimmel(b, himmelEintrag(r2));
    b = merkeImHimmel(b, himmelEintrag(reise()));
    expect(b.map(x => x.d)).toEqual(["2026-12-20", "2026-12-22"]);
    expect(b[1].n).toBe("Mein Drache");
  });
  it("604: jede Reise ihr eigenes Bild – auch mehrere am selben Tag", () => {
    const r = id => ({ ...reise(), id });
    let b = merkeImHimmel([], himmelEintrag(r("a"))); b = merkeImHimmel(b, himmelEintrag(r("b"))); b = merkeImHimmel(b, himmelEintrag(r("c")));
    expect(b.map(x => x.n)).toEqual(["Bild vom 22.12.", "Bild vom 22.12. (2)", "Bild vom 22.12. (3)"]); expect(b.map(bildKennung)).toEqual(["a", "b", "c"]);
    b[1].n = "Mein Wal"; b = merkeImHimmel(b, himmelEintrag(r("b"))); expect(b.map(x => x.n)).toEqual(["Bild vom 22.12.", "Mein Wal", "Bild vom 22.12. (3)"]);   // dieselbe Reise ersetzt nur sich
    const frueher = { ...reise(), datum: "2026-12-21", id: "z" }; expect(merkeImHimmel(b, himmelEintrag(frueher)).map(bildKennung)).toEqual(["z", "a", "b", "c"]);
  });
  it("604: ältere Einträge ohne Kennung bleiben neben einem neuen Bild desselben Tages stehen", () => {
    const alt = himmelEintrag(reise()), b = merkeImHimmel([alt], himmelEintrag({ ...reise(), id: "n" })); expect(b).toHaveLength(2); expect(bildKennung(b[0])).toBe("2026-12-22");
    const anders = reise(); anders.bild = { ...anders.bild, S: [[1, 1], [2, 2], [3, 3], [4, 4]] }; expect(merkeImHimmel([alt], himmelEintrag(anders))).toHaveLength(2);
  });
  it("Lücke schließen: Stern wird erst hell, wenn alle seine Wörter geschafft sind", () => {
    const r = reise(); r.erst = { ...r.erst, c: "falsch" }; r.ruht = ["c", "d"];
    let e = himmelEintrag(r);
    expect(e.o[2].map(x => x.k)).toEqual(["c", "d"]);
    expect(lueckenZahl(e)).toBe(3);
    e = schliesseLuecke(e, "c");
    expect(e.z[2]).toBe("o");
    e = schliesseLuecke(e, "d");
    expect(e.z[2]).toBe("h");
    expect(e.o[2]).toBeUndefined();
    expect(zaehleSterne(e)).toEqual({ h: 2, s: 0, o: 2 });
  });
  it("689: ein Wort an mehreren Sternen wird einmal gefragt und schließt alle seine Lücken", () => {
    const r = reise(); r.sterne = [["a"], ["b"], ["b", "d"], ["b"]]; const e = himmelEintrag(r, k => ({ f: "F" + k, a: "A" + k })); expect(e.z).toBe("hooo"); expect(himmelFragen(e).map(f => f.k)).toEqual(["b", "d"]);
    const n = schliesseLuecke(e, "b"); expect(n.z).toBe("hhoh"); expect(schliesseLuecke(n, "d").z).toBe("hhhh");
  });
  it("619: beim Malen vergebener Name statt Datum", () => {
    const r = reise(); expect(himmelEintrag(r).n).toMatch(/^Bild vom /);
    r.bild = { ...r.bild, titel: "Mein Drache" }; expect(himmelEintrag(r).n).toBe("Mein Drache");
  });
  it("Fragen: fehlende Auswahl wird aus anderen Antworten des Himmels ergänzt", () => {
    const e = himmelEintrag(reise(), k => ({ f: "F-" + k, a: "A-" + k }));
    const anderes = { o: { 0: [{ k: "x", f: "Fx", a: "Ax" }, { k: "y", f: "Fy", a: "Ay" }] } };
    const fr = himmelFragen(e, [e, anderes]);
    expect(fr.map(f => f.k)).toEqual(["b", "d", "e"]);
    for (const f of fr) { expect(f.w).toContain(f.a); expect(f.w.length).toBe(3); }
  });
});

describe("622 Plätze am Himmel", () => {
  it("Bilder überlappen nie, auch nicht mit den Ecken (1 bis 120 Bilder)", () => {
    const punkt = p => [Math.cos(p.alt) * Math.sin(p.az), Math.sin(p.alt), Math.cos(p.alt) * Math.cos(p.az)];
    for (let n = 1; n <= 120; n++) {
      const { plaetze, groesse } = himmelPlaetze(n), c = plaetze.map(punkt), ecke = Math.atan(Math.tan(groesse * ANTEIL) * Math.SQRT2);
      expect(plaetze.length).toBe(n); let min = 9;
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.acos(Math.min(1, c[i][0] * c[j][0] + c[i][1] * c[j][1] + c[i][2] * c[j][2])));
      expect(min, `${n} Bilder`).toBeGreaterThan(2 * ecke);
    }
  });
});
