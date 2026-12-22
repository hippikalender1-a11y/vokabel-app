import { describe, expect, it } from "vitest";
import { datumName, himmelEintrag, himmelFragen, lueckenZahl, merkeImHimmel, schliesseLuecke, zaehleSterne } from "./himmel.js";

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
    expect(e.z).toBe("hsoo");
    expect(Object.keys(e.o)).toEqual(["2", "3"]);
    expect(e.o[2].map(x => x.k)).toEqual(["d"]);   // c war auf Anhieb – nur d ist offen
    expect(e.o[3][0]).toEqual({ k: "e", f: "F-e", a: "A-e", w: ["A-e", "x", "y"] });
    expect(e.c).toEqual({ w: 4, a: 2, n: 1, r: 1 });
    expect(e.G).toBeUndefined();   // alle Größen 1 – nicht gespeichert
  });
  it("Überraschung behält den Motivnamen", () => {
    const r = reise(); r.bild = { ...r.bild, name: "Die Katze", eigen: false };
    expect(himmelEintrag(r).n).toBe("Die Katze");
    expect(datumName("2026-01-05")).toBe("Bild vom 05.01.");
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
  it("Lücke schließen: Stern wird erst hell, wenn alle seine Wörter geschafft sind", () => {
    const r = reise(); r.erst = { ...r.erst, c: "falsch" }; r.ruht = ["c", "d"];
    let e = himmelEintrag(r);
    expect(e.o[2].map(x => x.k)).toEqual(["c", "d"]);
    expect(lueckenZahl(e)).toBe(2);
    e = schliesseLuecke(e, 2, "c");
    expect(e.z[2]).toBe("o");
    e = schliesseLuecke(e, 2, "d");
    expect(e.z[2]).toBe("h");
    expect(e.o[2]).toBeUndefined();
    expect(zaehleSterne(e)).toEqual({ h: 2, s: 1, o: 1 });
  });
  it("Fragen: fehlende Auswahl wird aus anderen Antworten des Himmels ergänzt", () => {
    const e = himmelEintrag(reise(), k => ({ f: "F-" + k, a: "A-" + k }));
    const anderes = { o: { 0: [{ k: "x", f: "Fx", a: "Ax" }, { k: "y", f: "Fy", a: "Ay" }] } };
    const fr = himmelFragen(e, [e, anderes]);
    expect(fr.map(f => f.k)).toEqual(["d", "e"]);
    for (const f of fr) { expect(f.w).toContain(f.a); expect(f.w.length).toBe(3); }
  });
});
