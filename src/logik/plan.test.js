import { describe, expect, it } from "vitest";
import { anteile, gemischt, istLerntag, offeneKeys, planBerechnen, schulwissen, tagFesthalten, tagNorm, vorziehWahl, vorziehen } from "./plan.js";

const R = { intervalle: [3, 10, 30, 60], faktor: 1, neustart: false };
const neu = n => Array.from({ length: n }, (_, i) => ({ key: `l__${i + 1}`, f: undefined }));
const iso = s => new Date(`${s}T10:00:00`).toISOString();

describe("503 Tagesplan", () => {
  it("Schulwissen: Wörter der Aufgaben, ältere zuerst, jedes einmal; Schulaufgaben zählen nicht", () => {
    const g = [
      { id: "b", ordner: "s", schule: { art: "aufgabe", datum: "2026-12-09" }, konfiguration: { vokabelAuswahl: ["l__3", "l__1"] } },
      { id: "a", ordner: "s", schule: { art: "aufgabe", datum: "2026-12-02" }, konfiguration: { vokabelAuswahl: ["l__1", "l__2"] } },
      { id: "t", ordner: "s", schule: { art: "ex", termin: "2026-12-18" }, konfiguration: { vokabelAuswahl: ["l__9"] } },
    ];
    expect(schulwissen(g, "s")).toEqual(["l__1", "l__2", "l__3"]);
  });
  it("ohne Schulaufgabe: neue Wörter gleichmäßig auf 7 Lerntage, begonnene jeden Tag weiter", () => {
    const p = planBerechnen({ woerter: neu(14), heute: "2026-12-14", regeln: R });
    expect(p.tage[0].n.neu).toBe(2);
    expect(p.tage[1].n).toMatchObject({ neu: 2, arbeit: 2 });   // gestern eingeführte: in Arbeit
    expect(p.tage[2].n).toMatchObject({ neu: 2, arbeit: 4 });
    expect(p.tage[3].n).toMatchObject({ neu: 2, arbeit: 4 });   // die ersten sind nach 3 Lerntagen gelernt
    expect(p.tage.slice(0, 7).reduce((a, t) => a + t.n.neu, 0)).toBe(14);
  });
  it("freie Tage: Wochentag und einzelner Tag zählen nicht, der Rest verteilt sich", () => {
    const plan = { freiWochentage: [0, 6], tage: { "2026-12-15": { frei: true } } };
    expect(istLerntag("2026-12-19", plan)).toBe(false);   // Samstag
    const p = planBerechnen({ woerter: neu(12), heute: "2026-12-14", plan, regeln: R });
    expect(p.tage[1]).toMatchObject({ lerntag: false, fest: true, gesamt: 0 });
    const lt = p.tage.filter(t => t.lerntag).slice(0, 7);   // Mo 14., Mi 16., Do, Fr, Mo 21., Di, Mi
    expect(lt.map(t => t.n.neu)).toEqual([2, 2, 2, 2, 2, 1, 1]);
  });
  it("526: frühere Festlegung „neu: n“ je Tag gilt nicht mehr – der Tag bleibt nur Lerntag", () => {
    const p = planBerechnen({ woerter: neu(14), heute: "2026-12-14", plan: { tage: { "2026-12-15": { neu: 8 } } }, regeln: R });
    expect(p.tage[1]).toMatchObject({ fest: true, lerntag: true });
    expect(p.tage[1].n.neu).toBe(2);
    expect(p.tage[0].n.neu).toBe(2);
  });
  it("fällige Wiederholung nach dem Abstand der Stufe", () => {
    const w = [{ key: "l__1", f: { score: 3, stufeSeit: iso("2026-12-13"), letzteAbfrage: iso("2026-12-13") } }];
    const p = planBerechnen({ woerter: w, heute: "2026-12-14", regeln: R });
    expect(p.tage.map(t => t.n.faellig).slice(0, 4)).toEqual([0, 0, 1, 0]);   // gelernt am 13., fällig am 16.
    const p2 = planBerechnen({ woerter: w, heute: "2026-12-14", regeln: { ...R, faktor: 2 / 3 } });
    expect(p2.tage.map(t => t.n.faellig).slice(0, 3)).toEqual([0, 1, 0]);    // ab ⅔: am 15.
  });
  it("Schulaufgabe: Auffrischen in den letzten Lerntagen, Generalprobe am Vortag mit allen Wörtern des Schwerpunkts", () => {
    const w = Array.from({ length: 6 }, (_, i) => ({ key: `l__${i + 1}`, f: { score: 4, stufeSeit: iso("2026-12-13"), letzteAbfrage: iso("2026-12-13") } }));
    const tests = [{ art: "ex", termin: "2026-12-24", auffrischen: 3, generalprobe: true, keys: w.map(x => x.key) }];
    const p = planBerechnen({ woerter: w, heute: "2026-12-14", tests, regeln: { ...R, intervalle: [3, 30, 60, 90] } });
    const t = d => p.tage.find(x => x.datum === d);
    expect(p.phase).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
    expect(t("2026-12-21").n.auffrischen).toBe(2);
    expect(t("2026-12-22").n.auffrischen).toBe(2);
    expect(t("2026-12-23")).toMatchObject({ probe: true });
    expect(t("2026-12-23").n.auffrischen + t("2026-12-23").n.probe).toBe(6);   // Generalprobe: alle
    expect(t("2026-12-24").test).toBe("ex");
  });
  it("Schulaufgabe: neue Wörter müssen 2 Lerntage vor dem Auffrischen eingeführt sein", () => {
    const tests = [{ art: "ex", termin: "2026-12-24", auffrischen: 3, generalprobe: false, keys: neu(10).map(w => w.key) }];
    const p = planBerechnen({ woerter: neu(10), heute: "2026-12-14", tests, regeln: R });
    expect(p.ziel).toBe("2026-12-19");   // Auffrischen ab 21., zwei Lerntage davor
    expect(p.tage.filter(t => t.datum <= "2026-12-19").reduce((a, t) => a + t.n.neu, 0)).toBe(10);
  });
  it("heute festgehalten: Liste bleibt, erledigt zählt; 568: vorziehen holt morgen komplett dazu (ohne heute noch Offenes)", () => {
    const w = neu(14), Z = "2026-12-14T15:00:00.000Z";
    const p = planBerechnen({ woerter: w, heute: "2026-12-14", regeln: R });
    const tag = tagFesthalten(p, w, "2026-12-14");
    expect(tag.keys).toEqual(["l__1", "l__2"]);
    w[0].f = { score: 1, letzteAbfrage: iso("2026-12-14") };   // eins erledigt
    const p2 = planBerechnen({ woerter: w, heute: "2026-12-14", plan: { tag }, regeln: R });
    expect(p2.tage[0]).toMatchObject({ gesamt: 2, erledigt: 1 });
    const mehr = vorziehen(p2, w, tag, "2026-12-14", Z);
    expect(mehr.keys).toEqual(["l__1", "l__2"]);   // die festgehaltene Liste bleibt
    expect(mehr.vor).toEqual([{ datum: "2026-12-15", keys: ["l__1", "l__3", "l__4"], zeit: Z }]);   // l__2 ist heute noch offen
    const p3 = planBerechnen({ woerter: w, heute: "2026-12-14", plan: { tag: mehr }, regeln: R });
    expect(p3.tage[0]).toMatchObject({ gesamt: 5, erledigt: 1, offen: { neu: 3, arbeit: 1, wdh: 0 } });
    expect(p3.tage.slice(1, 7).reduce((a, t) => a + t.n.neu, 0)).toBe(10);   // morgen und danach werden leichter
    expect(offeneKeys(mehr, w, "2026-12-14")).toEqual(["l__2", "l__1", "l__3", "l__4"]);
  });
  it("568: Vorziehen holt den ganzen Tag, merkt Vorher-Stand; das zweite Mal kommt übermorgen; „Fertig“ rechnet Offenes zurück", () => {
    const w = neu(14), H = "2026-12-14", Z = "2026-12-14T15:00:00.000Z";
    const p = planBerechnen({ woerter: w, heute: H, regeln: R });
    const tag = tagFesthalten(p, w, H);
    w[0].f = { score: 1, letzteAbfrage: iso(H) }; w[1].f = { score: 1, letzteAbfrage: iso(H) };   // heute beide gelernt (neu → 1)
    const p1 = planBerechnen({ woerter: w, heute: H, plan: { tag }, regeln: R });
    const wahl = vorziehWahl(p1, w, tag, H);
    expect([wahl.datum, wahl.keys]).toEqual(["2026-12-15", ["l__1", "l__2", "l__3", "l__4"]]);   // genau die Säule von morgen
    expect(wahl.keys.length).toBe(p1.tage[1].gesamt);
    const t1 = vorziehen(p1, w, tag, H, Z);
    expect(t1.vor).toEqual([{ datum: "2026-12-15", keys: ["l__1", "l__2", "l__3", "l__4"], zeit: Z }]);
    expect(t1.vorher.slice(0, 2).map(v => [v.datum, v.neu, v.arbeit, v.keys.length])).toEqual([["2026-12-15", 2, 2, 4], ["2026-12-16", 2, 4, 6]]);
    const p2 = planBerechnen({ woerter: w, heute: H, plan: { tag: t1 }, regeln: R });
    expect(p2.tage[0]).toMatchObject({ gesamt: 6, erledigt: 2, offen: { neu: 2, arbeit: 2, wdh: 0 } });
    expect(p2.braucht).toBe(null);
    // Runde: alle vier richtig
    const spaeter = "2026-12-14T15:30:00.000Z";
    w[0].f = { score: 2, letzteAbfrage: spaeter }; w[1].f = { score: 2, letzteAbfrage: spaeter };
    w[2].f = { score: 1, letzteAbfrage: spaeter }; w[3].f = { score: 1, letzteAbfrage: spaeter };
    const p3 = planBerechnen({ woerter: w, heute: H, plan: { tag: t1 }, regeln: R });
    expect(p3.tage[0]).toMatchObject({ gesamt: 6, erledigt: 6 });
    const t2 = vorziehen(p3, w, t1, H, spaeter);
    expect(t2.vor.map(v => [v.datum, v.keys])).toEqual([["2026-12-15", ["l__1", "l__2", "l__3", "l__4"]], ["2026-12-16", ["l__5", "l__6"]]]);
    expect(t2.vorher).toBe(t1.vorher);   // Vorher-Stand bleibt der vom ersten Vorziehen
    // Fertig für heute: l__5/l__6 offen – sie kommen an den nächsten Tagen wieder
    const t3 = { ...t2, fertig: true };
    const p4 = planBerechnen({ woerter: w, heute: H, plan: { tag: t3 }, regeln: R });
    expect(p4.tage[0].fertig).toBe(true);
    expect(p4.tage.slice(1).flatMap(t => t.keys).filter(k => k === "l__5" || k === "l__6").length).toBeGreaterThan(0);
    expect(p4.tage.slice(1).reduce((a, t) => a + t.n.neu, 0)).toBe(10);
    // danach vorziehen geht wieder – neuer Vorher-Stand, der Tag ist wieder offen
    const t4 = vorziehen(p4, w, t3, H, "2026-12-14T16:00:00.000Z");
    expect(t4.fertig).toBeUndefined();
    expect(t4.vorher).not.toBe(t3.vorher);
    expect(t4.vor.slice(0, 2).every(v => v.alt)).toBe(true);
    expect(t4.vor[2].keys.length).toBeGreaterThan(0);
  });
  it("vorziehen ohne weitere Wörter ändert nichts; 568: altes Format wird umgestellt", () => {
    const w = neu(1);   // heute 1 neues, danach keine mehr
    const p = planBerechnen({ woerter: w, heute: "2026-12-14", regeln: R });
    const tag = tagFesthalten(p, w, "2026-12-14");
    expect(vorziehWahl(p, w, tag, "2026-12-14")).toBe(null);
    expect(vorziehen(p, w, tag, "2026-12-14")).toBe(tag);
    const alt = { datum: "2026-12-14", keys: ["a", "b", "c"], neu: ["c"], vorgezogen: 1, vorher: [{ datum: "2026-12-15", neu: 1, arbeit: 1, wdh: 0 }],
      vor: [{ datum: "2026-12-15", keys: ["c"], ueben: ["a"], zeit: "Z" }] };
    expect(tagNorm(alt)).toEqual({ datum: "2026-12-14", keys: ["a", "b"], neu: [], vor: [{ datum: "2026-12-15", keys: ["c", "a"], zeit: "Z" }] });
  });
  it("511: gemischt – feste Reihenfolge je Startwert, alle Wörter bleiben", () => {
    const w = neu(30);
    const a = gemischt(w, "o1"), b = gemischt(w, "o1"), c = gemischt(w, "o2");
    expect(a.map(x => x.key)).toEqual(b.map(x => x.key));
    expect(a.map(x => x.key)).not.toEqual(w.map(x => x.key));
    expect(c.map(x => x.key)).not.toEqual(a.map(x => x.key));
    expect([...a.map(x => x.key)].sort()).toEqual([...w.map(x => x.key)].sort());
  });
});

describe("518 Ziel fest, Wunschmenge", () => {
  const mitDatum = (n, datum, ab = 1) => Array.from({ length: n }, (_, i) => ({ key: `l__${ab + i}`, f: undefined, datum }));
  const summe = (p, bis) => p.tage.filter(t => t.datum <= bis).reduce((a, t) => a + t.n.neu, 0);
  it("Ziel bleibt am Tag der Aufgabe + 7 Lerntage – zwei Tage später kommen mehr neue, nicht weniger", () => {
    const w = mitDatum(14, "2026-12-14");
    expect(planBerechnen({ woerter: w, heute: "2026-12-14", regeln: R }).tage[0].n.neu).toBe(2);
    const p = planBerechnen({ woerter: w, heute: "2026-12-16", regeln: R });   // Ziel 20.12.: 5 Lerntage übrig
    expect(p.tage[0].n.neu).toBe(3);
    expect(summe(p, "2026-12-20")).toBe(14);
  });
  it("vergangenes Ziel: alle noch neuen Wörter heute", () => {
    const p = planBerechnen({ woerter: mitDatum(5, "2026-12-01"), heute: "2026-12-14", regeln: R });
    expect(p.tage[0].n.neu).toBe(5);
  });
  it("zwei Aufgaben: jede hält ihr eigenes Ziel", () => {
    const w = [...mitDatum(7, "2026-12-14"), ...mitDatum(7, "2026-12-17", 8)];
    const p = planBerechnen({ woerter: w, heute: "2026-12-14", regeln: R });
    expect(summe(p, "2026-12-20")).toBeGreaterThanOrEqual(7);
    expect(summe(p, "2026-12-23")).toBe(14);
  });
  it("529: Wunschmenge ohne Schulaufgabe – jeder Tag genau die Menge, gleich am ersten Tag (keine ⅓-Regel, kein Anlauf)", () => {
    const p = planBerechnen({ woerter: mitDatum(40, "2026-12-14"), heute: "2026-12-14", plan: { menge: 9 }, regeln: R });
    expect(p.menge).toBe(9);
    expect(p.tage[0].n.neu).toBe(9);
    expect(p.tage.every(t => t.gesamt === 9)).toBe(true);
    expect(p.neuBis).toBeTruthy();
    const klein = planBerechnen({ woerter: mitDatum(40, "2026-12-14"), heute: "2026-12-14", plan: { menge: 3 }, regeln: R });
    expect(klein.neuBis === null || klein.neuBis > p.neuBis).toBe(true);   // kleinere Menge – späteres Ende
  });
  it("Wunschmenge mit Schulaufgabe: der Termin gewinnt, der Tag zeigt ueber", () => {
    const tests = [{ art: "ex", termin: "2026-12-24", auffrischen: 3, generalprobe: false, keys: mitDatum(20, "2026-12-14").map(w => w.key) }];
    const p = planBerechnen({ woerter: mitDatum(20, "2026-12-14"), heute: "2026-12-14", plan: { menge: 3 }, tests, regeln: R });
    expect(summe(p, "2026-12-19")).toBe(20);
    expect(p.tage.some(t => t.ueber)).toBe(true);
    const gross = planBerechnen({ woerter: mitDatum(20, "2026-12-14"), heute: "2026-12-14", plan: { menge: 30 }, tests, regeln: R });
    expect(gross.tage[0].n.neu).toBe(20);   // 529: genug Platz – alle am ersten Tag
    expect(gross.tage.some(t => t.ueber)).toBe(false);
  });
  it("ohne Wunschmenge bleibt alles wie vorher (keine ueber-Marke)", () => {
    const p = planBerechnen({ woerter: neu(14), heute: "2026-12-14", regeln: R });
    expect(p.menge).toBe(null);
    expect(p.tage.some(t => t.ueber)).toBe(false);
  });
});

describe("526 Höchstmenge", () => {
  const H = "2026-12-14";
  const gelernt = (n, ab = 1, seit = "2026-12-01") => Array.from({ length: n }, (_, i) => ({ key: `l__${ab + i}`, f: { score: 3, stufeSeit: iso(seit), letzteAbfrage: iso(seit) } }));
  const neuAb = (n, ab) => Array.from({ length: n }, (_, i) => ({ key: `l__${ab + i}`, f: undefined, datum: H }));
  const summe = (p, bis, feld = "neu") => p.tage.filter(t => t.datum <= bis).reduce((a, t) => a + t.n[feld], 0);
  it("ohne Schulaufgabe: auch Wiederholungen höchstens X am Tag – der Rest kommt an den nächsten Tagen", () => {
    const p = planBerechnen({ woerter: gelernt(20), heute: H, plan: { menge: 9 }, regeln: R });
    expect(p.tage.slice(0, 3).map(t => t.n.faellig)).toEqual([9, 9, 2]);
    expect(p.tage.some(t => t.ueber)).toBe(false);
    expect(p.braucht).toBe(null);
  });
  it("529: mit Schulaufgabe – deren Wörter zuerst, die übrigen nur bei Platz (kein ⅕ mehr), nie über die Menge, wenn sie reicht", () => {
    const fokus = neuAb(12, 1), andereNeu = neuAb(10, 101), andereAlt = gelernt(10, 201);
    const tests = [{ art: "ex", termin: "2026-12-24", auffrischen: 3, generalprobe: false, keys: fokus.map(w => w.key) }];
    const p = planBerechnen({ woerter: [...fokus, ...andereNeu, ...andereAlt], heute: H, plan: { menge: 10 }, tests, regeln: R });
    expect(summe(p, "2026-12-19")).toBeGreaterThanOrEqual(12);   // der Termin bekommt seine Wörter rechtzeitig
    const t0 = p.tage[0];
    expect(t0.n.neu).toBe(10);   // nur Wörter der Schulaufgabe
    expect(t0.n.faellig).toBe(0);   // die übrigen fälligen warten
    expect(p.tage.every(t => t.gesamt <= 10)).toBe(true);   // 550: nie über die Menge; steht nichts an, auch weniger
    expect(p.tage.slice(0, 3).every(t => t.gesamt === 10)).toBe(true);
    expect(p.tage.some(t => t.ueber)).toBe(false);
    expect(p.braucht).toBe(null);
  });
  it("529: nach Anteil gemischt – keine Gruppe hat Vorrang", () => {
    expect(anteile(24, [0, 20, 25])).toEqual([0, 11, 13]);
    expect(anteile(30, [3, 4, 5])).toEqual([3, 4, 5]);
    expect(anteile(5, [10, 0, 0])).toEqual([5, 0, 0]);
    const p = planBerechnen({ woerter: [...gelernt(20, 1, "2026-12-08"), ...neuAb(25, 101)], heute: H, plan: { menge: 24 }, regeln: R });
    expect([p.tage[0].n.faellig, p.tage[0].n.neu]).toEqual([11, 13]);
    expect(p.tage.every(t => t.gesamt <= 24)).toBe(true);
  });
  it("550: bleibt Platz, wird nicht mit früheren Wiederholungen aufgefüllt", () => {
    const p = planBerechnen({ woerter: gelernt(25, 1, "2026-12-13"), heute: H, plan: { menge: 10 }, regeln: R });
    expect(p.tage[0].n.auffrischen).toBe(0);
    expect(p.tage[0].gesamt).toBe(0);   // nichts fällig – der Tag bleibt leer
    expect(p.tage.every(t => t.gesamt <= 10)).toBe(true);
    const ohne = planBerechnen({ woerter: gelernt(25, 1, "2026-12-13"), heute: H, regeln: R });
    expect(ohne.tage[0].gesamt).toBe(0);   // ohne Menge wie bisher
  });
  it("529: 25 neue, Menge 24 – am ersten Tag 24 neue", () => {
    const p = planBerechnen({ woerter: neuAb(25, 1), heute: H, plan: { menge: 24 }, regeln: R });
    expect(p.tage[0].n.neu).toBe(24);
    expect(p.tage.slice(0, 3).map(t => t.gesamt)).toEqual([24, 24, 24]);   // danach steht weniger an (550: kein Auffüllen)
    expect(p.tage.every(t => t.gesamt <= 24)).toBe(true);
  });
  it("mit Schulaufgabe: reicht X nicht, gewinnt der Termin – ueber und braucht", () => {
    const fokus = neuAb(30, 1);
    const tests = [{ art: "ex", termin: "2026-12-18", auffrischen: 1, generalprobe: false, keys: fokus.map(w => w.key) }];
    const p = planBerechnen({ woerter: fokus, heute: H, plan: { menge: 5 }, tests, regeln: R });
    expect(summe(p, p.ziel)).toBe(30);
    expect(p.tage.some(t => t.ueber)).toBe(true);
    expect(p.braucht).toBeGreaterThan(5);
    const vorTermin = p.tage.filter(t => t.datum < "2026-12-18").reduce((a, t) => a + t.n.neu + t.n.arbeit, 0);
    expect(vorTermin).toBe(90);   // jedes Wort dreimal geübt – vor dem Termin gelernt
  });
  it("556: reicht X nicht – gleichmäßige Menge bis zum Termin statt alles am ersten Tag", () => {
    const w = Array.from({ length: 143 }, (_, i) => ({ key: `l__${i}`, f: undefined, datum: "2027-01-02" }));
    const tests = [{ art: "ex", termin: "2027-01-08", auffrischen: 5, generalprobe: true, keys: w.map(x => x.key) }];
    const p = planBerechnen({ woerter: w, heute: "2027-01-02", plan: { menge: 20 }, tests, regeln: R });
    expect(p.menge).toBe(20);
    expect(p.braucht).toBeGreaterThan(20);
    expect(p.braucht).toBeLessThan(143);
    const vor = p.tage.filter(t => t.datum < "2027-01-08" && t.lerntag && !t.probe);
    expect(vor.every(t => t.gesamt <= p.braucht)).toBe(true);
    expect(vor.slice(0, 4).every(t => t.gesamt === p.braucht)).toBe(true);   // gleich hohe Balken
    expect(p.tage[0].n.neu).toBeLessThan(143);
    expect(p.tage.filter(t => t.datum >= "2027-01-08").every(t => t.gesamt <= 20)).toBe(true);   // danach wieder die Wunschmenge
    expect(vor.reduce((a, t) => a + t.n.neu, 0)).toBe(143);
  });
  it("nach dem Termin sind alle Wörter wieder gleich wichtig", () => {
    const fokus = neuAb(3, 1), andere = neuAb(30, 101);
    const tests = [{ art: "ex", termin: "2026-12-16", auffrischen: 1, generalprobe: false, keys: fokus.map(w => w.key) }];
    const p = planBerechnen({ woerter: [...fokus, ...andere], heute: H, plan: { menge: 9 }, tests, regeln: R });
    expect(summe(p, p.tage[p.tage.length - 1].datum)).toBeGreaterThan(10);   // danach kommen die übrigen neuen
  });
});

describe("632 übersprungene Tage", () => {
  it("was an einem Tag liegen bleibt, steht wieder in den kommenden Tagen – und jeder Tag bleibt bei der Wunschmenge", () => {
    const woerter = Array.from({ length: 60 }, (_, i) => ({ key: `l__${i + 1}`, f: i < 20 ? { score: 3, letzteAbfrage: iso("2026-12-01"), stufeSeit: iso("2026-12-01") } : i < 40 ? { score: 1, letzteAbfrage: iso("2026-12-12") } : undefined }));
    const plan = { menge: 10 }, a = planBerechnen({ woerter, heute: "2026-12-14", plan, regeln: R, bis: "2027-01-20" }), b = planBerechnen({ woerter, heute: "2026-12-17", plan, regeln: R, bis: "2027-01-20" });
    const verpasst = a.tage.slice(0, 3).flatMap(t => t.keys || []), spaeter = new Set(b.tage.flatMap(t => t.keys || []));
    expect(verpasst.length).toBeGreaterThan(20); expect(verpasst.filter(k => !spaeter.has(k))).toEqual([]);
    expect(b.tage[0].datum).toBe("2026-12-17"); expect(b.tage[0].gesamt).toBe(10);
  });
});
