// Schnelle Tests: Export-Text, Import-Parser, JSON-Erkennung und Gesamtsicherung (npm test) – ohne Browser
import { beforeEach, describe, expect, it } from "vitest";
import { dateiVorschau, entferneLautsprache, findeJsonListen, generiereExportText, istBinaer, parseKolumne, parseKopfZeile, parseZeile } from "./importexport.js";
import { SK, TYPEN, erstelleSicherung, istSicherung, listenAusSicherung, stelleSicherungWiederHer } from "./speicher.js";

// Browser-Speicher nachgebaut (Node hat keinen)
function speicherAttrappe() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => m.clear() };
}

const spalten = (aktiv, namen = {}) => Object.fromEntries(TYPEN.map(t => [t, { name: namen[t] || "", aktiv: aktiv.includes(t) }]));
const liste = (extra = {}) => ({ id: "l_1", name: "Unit 1", sprache: "en", spalten: spalten(["E1", "D1"], { E1: "Englisch", D1: "Deutsch" }), naechste_id: 3,
  vokabeln: [{ id: 1, E1: { wert: "to go", falsch: ["to went", "to gone"] }, D1: { wert: "gehen", falsch: [] } },
    { id: 2, E1: { wert: "house", falsch: [] }, D1: { wert: "Haus", falsch: [] } }], ...extra });

describe("Export-Text", () => {
  it("Name, Kopfzeile mit Spalten-Kennung, Zeilen mit falschen Antworten", () => {
    const t = generiereExportText(liste()).split("\n");
    expect(t[0]).toBe("# Unit 1");
    expect(t[1]).toBe("Englisch [E1] // Deutsch [D1]");
    expect(t[2]).toBe("to go || to went | to gone // gehen");
    expect(t[3]).toBe("house // Haus");
  });
  it("andere Sprache steht in geschweiften Klammern hinter dem Namen", () => {
    expect(generiereExportText(liste({ sprache: "fr" })).split("\n")[0]).toBe("# Unit 1 {fr}");
  });
  it("hin und zurück: der Parser liest den eigenen Export wieder", () => {
    const [, kopf, z1] = generiereExportText(liste()).split("\n");
    expect(parseKopfZeile(kopf).map(k => k.wert)).toEqual(["Englisch [E1]", "Deutsch [D1]"]);   // Kennung bleibt trotz Lautschrift-Filter
    expect(parseZeile(z1)).toEqual([{ wert: "to go", falsch: ["to went", "to gone"] }, { wert: "gehen", falsch: [] }]);
  });
});

describe("Import-Parser", () => {
  it("Lautschrift in eckigen Klammern fällt weg", () => {
    expect(entferneLautsprache("word [wɜːrd]")).toBe("word");
    expect(parseKolumne(" begin [bɪˈɡɪn] || began [x] | begun ")).toEqual({ wert: "begin", falsch: ["began", "begun"] });
  });
  it("leere falsche Antworten werden übergangen", () => {
    expect(parseKolumne("a || | b |")).toEqual({ wert: "a", falsch: ["b"] });
  });
  it("Datei-Erkennung: Binärdaten und Vorschau", () => {
    expect(istBinaer("hallo\nwelt")).toBe(false);
    expect(istBinaer("%PDF\u0001\u0002\u0003\u0004\u0005\u0006\u0007")).toBe(true);
    expect(dateiVorschau("")).toBe("(leer)");
    expect(dateiVorschau("x".repeat(70))).toBe(`„${"x".repeat(60)}…“`);
  });
});

describe("JSON-Listen finden", () => {
  it("eine Liste, auch mit Text davor/danach und BOM", () => {
    const l = liste();
    expect(findeJsonListen("﻿" + JSON.stringify(l))).toHaveLength(1);
    expect(findeJsonListen(`Hier ist die Liste:\n${JSON.stringify([l, l])}\nViel Spaß!`)).toHaveLength(2);
  });
  it("kein JSON → null; Einträge ohne Name/Vokabeln fallen weg", () => {
    expect(findeJsonListen("nur Text // ohne Listen")).toBeNull();
    expect(findeJsonListen(JSON.stringify([{ name: "x" }, liste()]))).toHaveLength(1);
  });
  it("kaputtes JSON wirft (die Ansicht meldet den Fehler)", () => {
    expect(() => findeJsonListen('{"name": "x", "vokabeln": [')).toThrow();
  });
});

describe("Gesamtsicherung", () => {
  beforeEach(() => { globalThis.localStorage = speicherAttrappe(); });

  it("enthält alle Daten der App und stellt sie genau wieder her", () => {
    const l = liste();
    localStorage.setItem(SK.liste(l.id), JSON.stringify(l));
    localStorage.setItem(SK.listenIndex, JSON.stringify([{ id: l.id, name: l.name }]));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3 }));
    localStorage.setItem("fremd_schluessel", "bleibt draußen");
    const sich = erstelleSicherung();
    expect(istSicherung(sich)).toBe(true);
    expect(Object.keys(sich.daten)).not.toContain("fremd_schluessel");
    expect(listenAusSicherung(sich).map(x => x.name)).toEqual(["Unit 1"]);

    // alles weg, dann zurück
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 0 }));
    localStorage.setItem("vokabel_liste_alt", JSON.stringify({ id: "alt" }));
    stelleSicherungWiederHer(JSON.parse(JSON.stringify(sich)));   // wie aus einer Datei
    expect(JSON.parse(localStorage.getItem(SK.liste(l.id)))).toEqual(l);
    expect(JSON.parse(localStorage.getItem("vokabel_einstellungen"))).toEqual({ gelerntSchwelle: 3 });
    expect(localStorage.getItem("vokabel_liste_alt")).toBeNull();   // alter Stand ersetzt, nicht gemischt
  });
  it("die JSON-Erkennung liefert die Listen einer Sicherung samt der Sicherung selbst", () => {
    const l = liste();
    localStorage.setItem(SK.liste(l.id), JSON.stringify(l));
    localStorage.setItem(SK.listenIndex, JSON.stringify([{ id: l.id }]));
    const gefunden = findeJsonListen(JSON.stringify(erstelleSicherung()));
    expect(gefunden).toHaveLength(1);
    expect(istSicherung(gefunden.sicherung)).toBe(true);
  });
});
