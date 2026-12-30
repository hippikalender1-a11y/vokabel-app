// 503 Schritt 1: Lernmodus (Antwortarten, Prüffrage, Leicht vor mittel, Neustart des Abstands, Fällig ab ⅔) – Vorgabe aus = bisheriges Verhalten
import { mitZuordnungMix } from "./abfrage.jsx";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LERN_ARTEN_STANDARD, eigenerSatz, satzFuer, MODI_REIHENFOLGE, aufstiegGesperrt, berechneNeuenScore, istFaellig, istPruefform, lernArten, lernModusSpalten, lernRegeln, loeseSpaltenModusAuf, reiseArten, reiseFolgeFilter, reiseTagesGrenze, setzeLetzteTastatur, setzeReiseBuch, steigendStufe, wiederholTage, einzelnesWort } from "../quiz.jsx";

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
    expect(lernRegeln()).toEqual({ an: true, arten: null, pruefform: "nurkarte", leichtMittel: false, planNeuZufall: false, reise: true, reiseMix: false, reiseSpiele: 25, reiseRampe: true, reiseBahn: "wild", reiseNebel: "zart", reiseRing: "gemischt", tastaturKurz: true });
    expect(lernArten()).toEqual(MODI_REIHENFOLGE.filter(m => m !== "tippen"));
  });
  it("602: Wörter je Spielstation – die alte Einstellung „an“ gilt als 25", () => {
    regeln({ reiseSpiele: true }); expect(lernRegeln().reiseSpiele).toBe(25);
    regeln({ reiseSpiele: 15 }); expect(lernRegeln().reiseSpiele).toBe(15);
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

// 592: Tastatur nur bei einzelnen Wörtern, nie zweimal hintereinander (Einstellung tastaturKurz)
describe("Tastatur nur einzelne Wörter (592)", () => {
  const v = (wert, f) => ({ id: "v", E1: { wert }, D1: { wert: "x" }, fortschritt: f });
  it("was ein einzelnes Wort ist", () => {
    expect(einzelnesWort("dog")).toBe(true);
    expect(einzelnesWort("l'école")).toBe(true);
    expect(einzelnesWort("to go")).toBe(true);
    expect(einzelnesWort("le chat", "fr")).toBe(true);
    expect(einzelnesWort("se laver", "fr")).toBe(true);
    expect(einzelnesWort("blow (out)")).toBe(true);
    expect(einzelnesWort("go/went/gone")).toBe(false);
    expect(einzelnesWort("I don't know")).toBe(false);
    expect(einzelnesWort("il fait beau; beau")).toBe(true);
  });
  it("aus: Tastatur auch bei Sätzen, aber nie zweimal hintereinander (603)", () => {
    regeln({ an: true, tastaturKurz: false }); setzeLetzteTastatur(false);
    const folge = Array.from({ length: 80 }, () => loeseSpaltenModusAuf({ E1: ["karte", "tippen"] }, v("I don't know"), "D1", "E1").E1);
    expect(folge.includes("tippen")).toBe(true);
    expect(folge.some((a, i) => a === "tippen" && folge[i + 1] === "tippen")).toBe(false);
  });
  it("an: bei Sätzen nie Tastatur, bei Wörtern nie zweimal hintereinander", () => {
    regeln({ an: true, tastaturKurz: true }); setzeLetzteTastatur(false);
    const satz = Array.from({ length: 60 }, () => loeseSpaltenModusAuf({ E1: ["karte", "tippen"] }, v("I don't know"), "D1", "E1").E1);
    expect(satz.includes("tippen")).toBe(false);
    const wort = Array.from({ length: 80 }, () => loeseSpaltenModusAuf({ E1: ["tippen", "mc"] }, v("dog"), "D1", "E1").E1);
    expect(wort.includes("tippen")).toBe(true);
    expect(wort.some((a, i) => a === "tippen" && wort[i + 1] === "tippen")).toBe(false);
  });
  it("an: zwei Antwortspalten in einer Frage – höchstens eine mit Tastatur", () => {
    regeln({ an: true, tastaturKurz: true });
    for (let i = 0; i < 40; i++) {
      setzeLetzteTastatur(false);
      const r = loeseSpaltenModusAuf({ E1: ["tippen", "mc"], E2: ["tippen", "mc"] }, { E1: { wert: "dog" }, E2: { wert: "cat" }, D1: { wert: "x" } }, "D1", "E1");
      expect(r.E1 === "tippen" && r.E2 === "tippen").toBe(false);
    }
  });
  it("an: Prüffrage „nur Tastatur“ – Satz bekommt die Karte und die zählt", () => {
    regeln({ an: true, tastaturKurz: true, pruefform: "tastatur" }); setzeLetzteTastatur(false);
    expect(loeseSpaltenModusAuf({ E1: ["karte", "tippen", "mc"] }, v("I don't know", { score: 2 }), "D1", "E1").E1).toBe("karte");
    expect(aufstiegGesperrt([["E1", "karte", true]])).toBe(false);
    expect(aufstiegGesperrt([["E1", "karte", false]])).toBe(true);
    // ein Wort: bleibt Tastatur, auch direkt nach einer Tastatur-Frage (geht nicht anders)
    setzeLetzteTastatur(true);
    expect(loeseSpaltenModusAuf({ E1: ["karte", "tippen", "mc"] }, v("dog", { score: 2 }), "D1", "E1").E1).toBe("tippen");
  });
  it("an: Reise je Planet eine Art – kein Tastatur-Planet", () => {
    regeln({ an: true, tastaturKurz: true });
    expect(reiseArten(v("dog"), "E1", "D1", ["karte", "tippen", "mc"])).not.toContain("tippen");
    regeln({ an: true });
    expect(reiseArten(v("dog"), "E1", "D1", ["karte", "tippen", "mc"])).not.toContain("tippen");   // 603: auch ohne die Einstellung
    expect(reiseArten(v("dog"), "E1", "D1", ["tippen"])).toEqual(["tippen"]);   // geht nicht anders
  });
});

// 593: alle Arten mit Eingabe (Tastatur, Puzzle, Lücken, Lückensatz) nie zweimal hintereinander
describe("Eingabe-Arten nie hintereinander (593)", () => {
  const v = { id: "v", E1: { wert: "dog" }, D1: { wert: "Hund" } };
  it("an: Puzzle, Lücken, Tastatur nie zweimal hintereinander", () => {
    regeln({ an: true, tastaturKurz: true }); setzeLetzteTastatur(false);
    const folge = Array.from({ length: 120 }, () => loeseSpaltenModusAuf({ E1: ["tippen", "puzzle", "luecke", "mc"] }, v, "D1", "E1").E1);
    const ein = a => ["tippen", "puzzle", "luecke", "lueckensatz"].includes(a);
    expect(folge.some(ein)).toBe(true);
    expect(folge.some((a, i) => ein(a) && ein(folge[i + 1]))).toBe(false);
  });
  it("603: ohne die Einstellung genauso; nur ohne Lernmodus wie früher", () => {
    const ein = a => a !== "mc"; regeln({ an: true }); setzeLetzteTastatur(false);
    const neu = Array.from({ length: 120 }, () => loeseSpaltenModusAuf({ E1: ["puzzle", "luecke", "mc"] }, v, "D1", "E1").E1);
    expect(neu.some(ein)).toBe(true); expect(neu.some((a, i) => ein(a) && i < neu.length - 1 && ein(neu[i + 1]))).toBe(false);
    regeln({ an: false }); setzeLetzteTastatur(false);
    const folge = Array.from({ length: 120 }, () => loeseSpaltenModusAuf({ E1: ["puzzle", "luecke", "mc"] }, v, "D1", "E1").E1);
    expect(folge.some((a, i) => a !== "mc" && folge[i + 1] !== "mc" && i < folge.length - 1)).toBe(true);
  });
  it("an: Reise je Planet eine Art – keine Planeten mit Eingabe-Art", () => {
    regeln({ an: true, tastaturKurz: true });
    expect(reiseArten(v, "E1", "D1", ["karte", "tippen", "puzzle", "luecke", "mc"])).toEqual(["karte", "mc"]);
  });
});

// 603: Puzzle und Lücken nur bei einzelnen Vokabeln; Vokabeln, die selbst Sätze sind, als „Satz bauen“
describe("Sätze bauen statt legen (603)", () => {
  const satz = { id: "s", E1: { wert: "How are you today?" }, D1: { wert: "Wie geht es dir heute?" } }, wort = { id: "w", E1: { wert: "dog" }, D1: { wert: "Hund" } };
  const zieh = (v, arten, n = 150) => { setzeLetzteTastatur(false); return new Set(Array.from({ length: n }, () => loeseSpaltenModusAuf({ E1: arten }, v, "D1", "E1").E1)); };
  it("eigener Satz: ab drei Wörtern in der fremden Spalte", () => {
    expect(eigenerSatz(satz, "E1")).toEqual({ s: "How are you today?", u: "" }); expect(eigenerSatz(satz, "D1")).toBe(null); expect(eigenerSatz(wort, "E1")).toBe(null);
    for (const w of ["give up", "go/went/gone away now", "go – went – gone"]) expect(eigenerSatz({ E1: { wert: w } }, "E1"), w).toBe(null);
    expect(satzFuer(satz, "x", eigenerSatz(satz, "E1")).woerter.map(w => w.text)).toEqual(["How", "are", "you", "today?"]);
  });
  it("Satz: nie Puzzle oder Lücken, dafür „Satz bauen“ ohne Beispielsätze", () => {
    regeln({ an: true }); const a = zieh(satz, ["mc", "puzzle", "luecke", "satzbauen", "satzfinden"]);
    expect([...a].sort()).toEqual(["mc", "satzbauen"]);
    regeln({ an: true, leichtMittel: true }); expect(zieh(satz, ["mc", "puzzle", "satzbauen"]).has("satzbauen")).toBe(true);   // auch neue Vokabeln
    regeln({ an: true }); expect(reiseArten(satz, "E1", "D1", ["karte", "puzzle", "satzbauen"])).toEqual(["karte", "satzbauen"]);
  });
  it("Wort: Puzzle ja, „Satz bauen“ nur mit Beispielsätzen; ohne Lernmodus bleibt das Puzzle für Sätze", () => {
    regeln({ an: true }); const a = zieh(wort, ["mc", "puzzle", "satzbauen"]); expect(a.has("puzzle")).toBe(true); expect(a.has("satzbauen")).toBe(false);
    regeln({ an: false }); expect(zieh(satz, ["mc", "puzzle"]).has("puzzle")).toBe(true);
  });
});

// 620: Satz-Frage ohne Satz – keine Art ziehen, die zum Wort nicht geht; am Ende einer Abfrage keine Runde mehr (Zuordnung, Memory)
describe("620 nur Arten, die zum Wort passen", () => {
  const wort = { id: "ohne__1", E1: { wert: "brother" }, D1: { wert: "Bruder" } };
  const zieh = (arten, rest, n = 400) => new Set(Array.from({ length: n }, () => loeseSpaltenModusAuf({ E1: arten }, wort, "D1", "E1", rest).E1));
  it("nur Satz-Arten, aber kein Beispielsatz: Karte", () => {
    for (const an of [true, false]) { regeln({ an });
      for (const arten of [["satzfinden"], ["lueckensatz"], ["satzfinden", "lueckensatz", "satzbauen"], "satzfinden"]) expect([...zieh(arten, 5, 40)]).toEqual(["karte"]); }
  });
  it("nur Artikel, aber kein Artikel: Karte", () => {
    regeln({ an: true });
    expect([...zieh(["artikel"], 5, 40)]).toEqual(["karte"]); expect([...zieh("artikel", 5, 40)]).toEqual(["karte"]);
  });
  it("letzte zwei Fragen: keine Runden-Art, und nur was zum Wort passt", () => {
    regeln({ an: true });
    const viele = zieh(LERN_ARTEN_STANDARD, 3), ende = zieh(LERN_ARTEN_STANDARD, 2);
    expect(viele.has("memory") || viele.has("zuordnung")).toBe(true);
    for (const x of ["memory", "zuordnung", "satzfinden", "lueckensatz", "satzbauen", "artikel", "akzent"]) expect(ende.has(x), x).toBe(false);
    expect(ende.size).toBeGreaterThan(2);
  });
  it("nur Runden-Arten angehakt: bleibt (die Abfrage macht daraus am Ende eine Karte)", () => {
    regeln({ an: false });
    expect([...zieh(["memory"], 1, 20)]).toEqual(["memory"]);
    const voks = [wort], q = { phase: "eingabe", zuordnungMix: { paare: 5, spalten: ["D1", "E1"] }, antwortTypen: ["E1"], frageTyp: "D1", index: 0, vokabeln: voks, spalteModusBasis: { E1: ["memory"] }, spalteModus: { E1: "memory" } };
    expect(mitZuordnungMix({}, q).spalteModus.E1).toBe("karte");
  });
});
