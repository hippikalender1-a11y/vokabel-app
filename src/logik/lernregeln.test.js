// 503 Schritt 1: Lernmodus (Antwortarten, Prüffrage, Leicht vor mittel, Neustart des Abstands, Fällig ab ⅔) – Vorgabe aus = bisheriges Verhalten
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MODI_REIHENFOLGE, aufstiegGesperrt, berechneNeuenScore, istFaellig, istPruefform, lernArten, lernModusSpalten, lernRegeln, loeseSpaltenModusAuf, steigendStufe, wiederholTage } from "../quiz.jsx";

// Node ohne Browser-Speicher: einfacher Ersatz
const speicher = new Map();
globalThis.localStorage = { getItem: k => speicher.has(k) ? speicher.get(k) : null, setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: k => speicher.delete(k), clear: () => speicher.clear() };

const JETZT = new Date(2026, 11, 14, 15, 0).getTime();
const vorTagen = d => new Date(JETZT - d * 86400000).toISOString();
const regeln = r => localStorage.setItem("vokabel_einstellungen", JSON.stringify({ lernRegeln: r }));
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(JETZT); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

describe("Vorgabe: Lernmodus aus", () => {
  it("lernRegeln ohne Einstellung = aus", () => {
    expect(lernRegeln()).toEqual({ an: false, arten: null, pruefform: "karte", leichtMittel: false, neustart: false, fastFaellig: false, planNeuZufall: false, planReihenfolge: "schlechteste" });
  });
  it("richtig vor der Fälligkeit: Abstand läuft weiter (stufeSeit bleibt)", () => {
    const seit = vorTagen(1);
    expect(berechneNeuenScore({ score: 3, stufeSeit: seit }, "richtig", "schwer").stufeSeit).toBe(seit);
  });
  it("aus: jede Antwort hebt; Unterschalter wirken nicht ohne Lernmodus", () => {
    expect(aufstiegGesperrt([["E1", "mc"]])).toBe(false);
    regeln({ neustart: true, fastFaellig: true });
    const seit = vorTagen(1);
    expect(berechneNeuenScore({ score: 3, stufeSeit: seit }, "richtig", "schwer").stufeSeit).toBe(seit);
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(wiederholTage()[2] * 2 / 3) })).toBe(false);
  });
  it("Quiz-Start: ohne Lernmodus bleibt die Auswahl des Quiz", () => {
    expect(lernModusSpalten({ E1: "mc" }, ["E1"], false)).toEqual({ E1: "mc" });
  });
});

describe("Lernmodus: Antwortarten", () => {
  it("an: jede Spalte bekommt alle Arten (Vorgabe) bzw. die angehakten", () => {
    regeln({ an: true });
    expect(lernModusSpalten({ E1: "mc" }, ["E1", "D1"], false)).toEqual({ E1: MODI_REIHENFOLGE, D1: MODI_REIHENFOLGE });
    regeln({ an: true, arten: ["tippen", "mc"] });
    expect(lernModusSpalten({ E1: "karte" }, ["E1"], false)).toEqual({ E1: ["mc", "tippen"] });
    expect(lernArten({ arten: [] })).toEqual(MODI_REIHENFOLGE);
  });
  it("reines Akzent-Quiz bleibt unverändert", () => {
    regeln({ an: true });
    expect(lernModusSpalten({ E1: "akzent" }, ["E1"], true)).toEqual({ E1: "akzent" });
  });
});

describe("Abstand neu starten (im Lernmodus)", () => {
  it("richtig, nicht fällig: Stufe bleibt, Abstand beginnt jetzt", () => {
    regeln({ an: true, neustart: true });
    const f = berechneNeuenScore({ score: 4, stufeSeit: vorTagen(2) }, "richtig", "schwer");
    expect(f.score).toBe(4);
    expect(Date.parse(f.stufeSeit)).toBe(JETZT);
    expect(f.extraGewusst).toBe(1);
  });
  it("fällig: steigt normal auf", () => {
    regeln({ an: true, neustart: true });
    expect(berechneNeuenScore({ score: 3, stufeSeit: vorTagen(wiederholTage()[0]) }, "richtig", "schwer").score).toBe(4);
  });
});

describe("Fällig ab ⅔ (im Lernmodus)", () => {
  it("Stufe 3 (30 Tage): nach 20 Tagen fällig, nach 19 nicht", () => {
    regeln({ an: true, fastFaellig: true });
    const t = wiederholTage()[2];
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(t * 2 / 3) })).toBe(true);
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(t * 2 / 3 - 1) })).toBe(false);
  });
});

describe("Prüffrage", () => {
  it("Karte/Tastatur: Karte und Tastatur zählen, MC nicht", () => {
    expect(istPruefform([["E1", "karte"]], "karte")).toBe(true);
    expect(istPruefform([["E1", "tippen"]], "karte")).toBe(true);
    expect(istPruefform([["E1", "mc"]], "karte")).toBe(false);
  });
  it("Tastatur: Karte nur bei deutscher Antwort", () => {
    expect(istPruefform([["E1", "karte"]], "tastatur")).toBe(false);
    expect(istPruefform([["D1", "karte"]], "tastatur")).toBe(true);
  });
  it("im Lernmodus: MC sperrt den Aufstieg, Karte nicht", () => {
    regeln({ an: true });
    expect(aufstiegGesperrt([["E1", "mc"]])).toBe(true);
    expect(aufstiegGesperrt([["E1", "karte"]])).toBe(false);
  });
  it("gesperrt: Score 2 bleibt unter der Schwelle, fällig steigt nicht und bleibt fällig", () => {
    expect(berechneNeuenScore({ score: 2 }, "richtig", "schwer", true, undefined, true).score).toBe(2);
    const seit = vorTagen(wiederholTage()[0]);
    const f = berechneNeuenScore({ score: 3, stufeSeit: seit }, "richtig", "schwer", true, undefined, true);
    expect(f.score).toBe(3);
    expect(f.stufeSeit).toBe(seit);
    expect(istFaellig(f)).toBe(true);
  });
  it("falsch bleibt falsch (−1) – auch gesperrt", () => {
    expect(berechneNeuenScore({ score: 2 }, "falsch", "schwer", true, undefined, true).score).toBe(1);
  });
});

describe("Auswahl der Antwortart im Lernmodus", () => {
  const ALLE = ["karte", "mc", "tippen", "puzzle", "luecke", "lueckensatz"];
  const vok = f => ({ id: "v1", E1: { wert: "dog" }, D1: { wert: "Hund" }, fortschritt: f });
  const ziehe = (f, basis = ALLE, n = 60) => new Set(Array.from({ length: n }, () => loeseSpaltenModusAuf({ E1: basis }, vok(f), "D1").E1));
  it("Stand der Vokabel", () => {
    expect(steigendStufe(null)).toBe("leicht");
    expect(steigendStufe({ score: -2 })).toBe("leicht");
    expect(steigendStufe({ score: 1 })).toBe("mittel");
    expect(steigendStufe({ score: 2 })).toBe("pruef");
    expect(steigendStufe({ score: 3, stufeSeit: vorTagen(1) })).toBe(null);
    expect(steigendStufe({ score: 3, stufeSeit: vorTagen(wiederholTage()[0]) })).toBe("pruef");
  });
  it("vor der Prüffrage alle Arten gemischt; letzter Schritt nur Karte/Tastatur", () => {
    regeln({ an: true });
    expect(ziehe(null).size).toBeGreaterThan(3);
    expect([...ziehe({ score: 2 })].every(m => ["karte", "tippen"].includes(m))).toBe(true);
  });
  it("Leicht vor mittel: Neu nur leichte, Gewusst mittlere", () => {
    regeln({ an: true, leichtMittel: true });
    expect([...ziehe(null)].every(m => ["mc", "puzzle"].includes(m))).toBe(true);
    expect([...ziehe({ score: 1 })].every(m => ["puzzle", "luecke"].includes(m))).toBe(true);
  });
  it("Prüffrage Tastatur: letzter Schritt nur Tastatur", () => {
    regeln({ an: true, pruefform: "tastatur" });
    expect([...ziehe({ score: 2 })]).toEqual(["tippen"]);
  });
  it("Prüf-Art nicht angehakt: Karte kommt dazu", () => {
    regeln({ an: true });
    expect(loeseSpaltenModusAuf({ E1: ["mc", "puzzle"] }, vok({ score: 2 }), "D1").E1).toBe("karte");
  });
  it("aus: freie Auswahl wie bisher", () => {
    expect(ziehe({ score: 2 }, ALLE, 200).size).toBeGreaterThan(3);
  });
});
