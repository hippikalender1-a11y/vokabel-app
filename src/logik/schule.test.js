import { describe, expect, it } from "vitest";
import { naechsteSchultage, schwerpunktKeys, schwerpunktVorgabe, aufgabeKonfiguration, datumKurz, datumName, eintragDatum, relativTag, schulReihe, schulSprache, tagIso, tagVerschieben, tageAb, woerterMitDatum } from "./schule.js";

describe("503 Schulordner – Datum", () => {
  it("Tag und Namen", () => {
    expect(tagIso(new Date(2026, 11, 14, 18, 30).getTime())).toBe("2026-12-14");
    expect(datumName("2026-12-14")).toBe("14.12.26");
    expect(datumKurz("2026-12-14")).toBe("Mo 14.12.");
  });
  it("Tage verschieben und Abstand – auch über den Monatswechsel", () => {
    expect(tagVerschieben("2026-12-31", 1)).toBe("2027-01-01");
    expect(tagVerschieben("2026-03-01", -1)).toBe("2026-02-28");
    expect(tageAb("2026-12-18", "2026-12-14")).toBe(4);
    expect(relativTag("2026-12-13", "2026-12-14")).toBe("gestern");
    expect(relativTag("2026-12-10", "2026-12-14")).toBe("vor 4 Tagen");
  });
  it("Datum eines Eintrags: angegeben, sonst Speichertag", () => {
    expect(eintragDatum({ schule: { datum: "2026-12-02" }, timestamp: 0 })).toBe("2026-12-02");
    expect(eintragDatum({ timestamp: new Date(2026, 10, 5, 9).getTime() })).toBe("2026-11-05");
  });
});

describe("503 Schulordner – Zeitleiste und Wörter", () => {
  const g = [
    { id: "a", ordner: "s", timestamp: 1, schule: { art: "aufgabe", datum: "2026-12-02" }, konfiguration: { listenIds: ["l1"], vokabelAuswahl: ["l1__1", "l1__2"] } },
    { id: "b", ordner: "s", timestamp: 2, schule: { art: "aufgabe", datum: "2026-12-09" }, konfiguration: { listenIds: ["l1", "l2"], vokabelAuswahl: ["l1__2", "l2__7"] } },
    { id: "c", ordner: "x", timestamp: 3, konfiguration: { listenIds: ["l3"], vokabelAuswahl: ["l3__1"] } },
  ];
  it("neueste oben, Unterordner unten", () => {
    expect(schulReihe([{ id: "o", istOrdner: true }, g[0], g[1]]).map(x => x.id)).toEqual(["b", "a", "o"]);
  });
  it("frühestes Datum je Vokabel, nur dieser Ordner, ohne das bearbeitete Quiz", () => {
    const m = woerterMitDatum(g, "s");
    expect(m.get("l1__2")).toBe("2026-12-02");
    expect(m.get("l2__7")).toBe("2026-12-09");
    expect(m.has("l3__1")).toBe(false);
    expect(woerterMitDatum(g, "s", "a").get("l1__2")).toBe("2026-12-09");
  });
  it("Konfiguration aus den gewählten Vokabeln", () => {
    const k = aufgabeKonfiguration(["l1__1", "l2__3"], { E1: { aktiv: true }, D1: { aktiv: true } });
    expect(k.listenIds).toEqual(["l1", "l2"]);
    expect(k.bereichTyp).toBe("bereich");
    expect(k.quizFrageTyp).toBe("D1");
    expect(k.quizAntwortTypenGeordnet).toEqual(["E1"]);
  });
  it("Sprache aus der ersten bekannten Liste", () => {
    expect(schulSprache(g, "s", [{ id: "l1", sprache: "fr" }])).toBe("fr");
    expect(schulSprache(g, "leer", [])).toBe(null);
  });
});

describe("503 Schulaufgabe", () => {
  const g = [
    { id: "a1", ordner: "s", timestamp: 1, schule: { art: "aufgabe", datum: "2026-11-20" }, konfiguration: { vokabelAuswahl: ["l__1", "l__2"] } },
    { id: "t1", ordner: "s", timestamp: 2, schule: { art: "ex", termin: "2026-11-27" }, konfiguration: { vokabelAuswahl: ["l__1", "l__2"] } },
    { id: "a2", ordner: "s", timestamp: 3, schule: { art: "aufgabe", datum: "2026-12-02" }, konfiguration: { vokabelAuswahl: ["l__3", "l__4"] } },
    { id: "a3", ordner: "s", timestamp: 4, schule: { art: "aufgabe", datum: "2026-12-09" }, konfiguration: { vokabelAuswahl: ["l__4", "l__5"] } },
  ];
  it("Schwerpunkt: Aufgaben seit der letzten Schulaufgabe", () => {
    expect(schwerpunktVorgabe(g, "s", "2026-12-18")).toEqual(["a2", "a3"]);
    expect(schwerpunktVorgabe(g, "s", "2026-11-25")).toEqual(["a1"]);   // vor der Ex: alles bis zum Termin
    expect(schwerpunktKeys(g, ["a2", "a3"])).toEqual(["l__3", "l__4", "l__5"]);
  });
  it("kommende Schulaufgabe oben, vergangene nach Datum", () => {
    const t2 = { id: "t2", ordner: "s", timestamp: 5, schule: { art: "ex", termin: "2026-12-18" } };
    expect(schulReihe([...g, t2], "2026-12-14").map(x => x.id)).toEqual(["t2", "a3", "a2", "t1", "a1"]);
  });
  it("Wörter früherer Aufgaben: Schulaufgaben zählen nicht", () => {
    expect(woerterMitDatum(g, "s").get("l__1")).toBe("2026-11-20");
  });
  it("nächste Schultage ohne Wochenende", () => {
    expect(naechsteSchultage("2026-12-17", 3)).toEqual(["2026-12-18", "2026-12-21", "2026-12-22"]);
  });
});
