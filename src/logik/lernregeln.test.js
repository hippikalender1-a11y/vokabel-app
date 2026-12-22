// 503 Schritt 1: Lernmodus (Antwortarten, Prüffrage, Leicht vor mittel, Neustart des Abstands, Fällig ab ⅔) – Vorgabe aus = bisheriges Verhalten
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LERN_ARTEN_STANDARD, MODI_REIHENFOLGE, aufstiegGesperrt, berechneNeuenScore, istFaellig, istPruefform, lernArten, lernModusSpalten, lernRegeln, loeseSpaltenModusAuf, reiseFolgeFilter, reiseTagesGrenze, setzeReiseBuch, steigendStufe, wiederholTage } from "../quiz.jsx";

// Node ohne Browser-Speicher: einfacher Ersatz
const speicher = new Map();
globalThis.localStorage = { getItem: k => speicher.has(k) ? speicher.get(k) : null, setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: k => speicher.delete(k), clear: () => speicher.clear() };

const JETZT = new Date(2026, 11, 14, 15, 0).getTime();
const vorTagen = d => new Date(JETZT - d * 86400000).toISOString();
const regeln = r => localStorage.setItem("vokabel_einstellungen", JSON.stringify({ lernRegeln: r }));
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(JETZT); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

describe("538 Vorgabe: Lernmodus an, Prüffrage nur Karte, Tastatur aus", () => {
  it("lernRegeln ohne Einstellung", () => {
    expect(lernRegeln()).toEqual({ an: true, arten: null, pruefform: "nurkarte", leichtMittel: false, planNeuZufall: false, reise: false, reiseMix: false });
    expect(lernArten()).toEqual(MODI_REIHENFOLGE.filter(m => m !== "tippen"));
  });
  it("richtig vor der Fälligkeit: der Abstand beginnt immer neu – auch ohne Lernmodus", () => {
    expect(Date.parse(berechneNeuenScore({ score: 3, stufeSeit: vorTagen(1) }, "richtig", "schwer").stufeSeit)).toBe(JETZT);
    regeln({ an: false });
    expect(Date.parse(berechneNeuenScore({ score: 3, stufeSeit: vorTagen(1) }, "richtig", "schwer").stufeSeit)).toBe(JETZT);
  });
  it("aus: jede Antwort hebt; ein altes „fällig ab ⅔“ wirkt nicht mehr", () => {
    regeln({ an: false, fastFaellig: true });
    expect(aufstiegGesperrt([["E1", "mc"]])).toBe(false);
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(wiederholTage()[2] * 2 / 3) })).toBe(false);
    regeln({ an: true, fastFaellig: true });
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(wiederholTage()[2] * 2 / 3) })).toBe(false);
  });
  it("Quiz-Start: ohne Lernmodus bleibt die Auswahl des Quiz", () => {
    regeln({ an: false });
    expect(lernModusSpalten({ E1: "mc" }, ["E1"], false)).toEqual({ E1: "mc" });
  });
});

describe("Lernmodus: Antwortarten", () => {
  it("an: jede Spalte bekommt alle Arten (Vorgabe) bzw. die angehakten", () => {
    regeln({ an: true });
    expect(lernModusSpalten({ E1: "mc" }, ["E1", "D1"], false)).toEqual({ E1: LERN_ARTEN_STANDARD, D1: LERN_ARTEN_STANDARD });
    regeln({ an: true, arten: ["tippen", "mc"] });
    expect(lernModusSpalten({ E1: "karte" }, ["E1"], false)).toEqual({ E1: ["mc", "tippen"] });
    expect(lernArten({ arten: [] })).toEqual(MODI_REIHENFOLGE);   // leer angehakt: alle (Notbremse)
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

describe("538: fällig erst nach dem ganzen Abstand", () => {
  it("Stufe 3 (30 Tage): nach 30 Tagen fällig, nach 20 nicht", () => {
    const t = wiederholTage()[2];
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(t) })).toBe(true);
    expect(istFaellig({ score: 5, stufeSeit: vorTagen(t * 2 / 3) })).toBe(false);
  });
});

describe("Prüffrage", () => {
  it("Karte/Tastatur: Karte und Tastatur zählen, MC nicht", () => {
    expect(istPruefform([["E1", "karte"]], "karte")).toBe(true);
    expect(istPruefform([["E1", "tippen"]], "karte")).toBe(true);
    expect(istPruefform([["E1", "mc"]], "karte")).toBe(false);
  });
  it("538 nur Karte: Tastatur zählt nicht", () => {
    expect(istPruefform([["E1", "karte"]], "nurkarte")).toBe(true);
    expect(istPruefform([["E1", "tippen"]], "nurkarte")).toBe(false);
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
  it("538 Vorgabe nur Karte: letzter Schritt nur Karte", () => {
    regeln({ an: true });
    expect([...ziehe({ score: 2 })]).toEqual(["karte"]);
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
    regeln({ an: false });
    expect(ziehe({ score: 2 }, ALLE, 200).size).toBeGreaterThan(3);
  });
});

// 590: gemischte Planeten – Folge der Antwortarten über den Tag
describe("Reise-Folge (590)", () => {
  const buch = (verlauf, tag = {}, grenze = 3) => ({ verlauf, tag, grenze });
  it("Tastatur und Memory nie zweimal hintereinander", () => {
    expect(reiseFolgeFilter(["tippen", "karte"], buch(["tippen"]))).toEqual(["karte"]);
    expect(reiseFolgeFilter(["memory", "mc"], buch(["memory"]))).toEqual(["mc"]);
    expect(reiseFolgeFilter(["tippen", "karte"], buch(["mc"]))).toEqual(["tippen", "karte"]);
  });
  it("Tastatur und Memory höchstens bis zur Tagesgrenze", () => {
    expect(reiseFolgeFilter(["tippen", "mc"], buch(["mc"], { tippen: 3 }))).toEqual(["mc"]);
    expect(reiseFolgeFilter(["tippen", "mc"], buch(["mc"], { tippen: 2 }))).toEqual(["tippen", "mc"]);
    expect(reiseTagesGrenze(16)).toBe(3); expect(reiseTagesGrenze(40)).toBe(5);
  });
  it("keine Art öfter als 4-mal hintereinander – außer es geht nicht anders", () => {
    expect(reiseFolgeFilter(["karte", "mc"], buch(["karte", "karte", "karte", "karte"]))).toEqual(["mc"]);
    expect(reiseFolgeFilter(["karte", "mc"], buch(["mc", "karte", "karte", "karte"]))).toEqual(["karte", "mc"]);
    expect(reiseFolgeFilter(["karte"], buch(["karte", "karte", "karte", "karte"]))).toEqual(["karte"]);   // Prüffrage nur Karte
  });
  it("über viele Fragen: nie zwei Tastatur, nie fünf gleiche, Tastatur höchstens 3", () => {
    localStorage.clear();
    setzeReiseBuch({ datum: "2026-12-22", grenze: 3 });
    const v = { E1: { wert: "dog" }, D1: { wert: "Hund" } }, folge = [];
    for (let i = 0; i < 60; i++) folge.push(loeseSpaltenModusAuf({ E1: ["karte", "tippen"] }, v, "D1", "E1").E1);
    setzeReiseBuch(null);
    expect(folge.filter(a => a === "tippen").length).toBeLessThanOrEqual(3);
    expect(folge.some((a, i) => a === "tippen" && folge[i + 1] === "tippen")).toBe(false);
    expect(JSON.parse(localStorage.getItem("vokabel_reise590_buch")).tag.tippen).toBe(folge.filter(a => a === "tippen").length);
  });
});
