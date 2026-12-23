import { describe, expect, it } from "vitest";
import { WORTE_TAGE, schreibeTag, tageReihe, zaehleZeit } from "./tagebuch.js";
import { tagIso, tagVerschieben } from "./schule.js";

const HEUTE = "2026-12-23", am = (tag, score) => ({ score, letzteAbfrage: new Date(`${tag}T12:00:00`).toISOString() });
describe("630: Tagebuch", () => {
  const morgens = [{ key: "a", f: null }, { key: "b", f: am("2026-12-22", 2) }, { key: "c", f: am("2026-12-01", 3) }, { key: "d", f: am("2026-12-22", 1) }, { key: "e", f: null }];
  it("teilt die Wörter nach dem Stand vom Morgen auf", () => {
    const b0 = schreibeTag(null, morgens, HEUTE);
    expect(b0.tage[HEUTE]).toBeUndefined();
    const b1 = schreibeTag(b0, [{ key: "a", f: am(HEUTE, 1) }, { key: "b", f: am(HEUTE, 3) }, { key: "c", f: am(HEUTE, 4) }, { key: "d", f: am(HEUTE, 0) }, { key: "e", f: null }], HEUTE);
    expect(b1.tage[HEUTE]).toMatchObject({ n: 4, neu: 1, ueb: 2, wdh: 1, gel: 1, gesamt: 2 });
    expect(b1.tage[HEUTE].k).toEqual({ a: "n", b: "u+", c: "w", d: "u-" });
    // mehrmals am Tag: ein neues Wort bleibt neu
    expect(schreibeTag(b1, [{ key: "a", f: am(HEUTE, 2) }], HEUTE).tage[HEUTE]).toMatchObject({ n: 1, neu: 1 });
  });
  it("gibt dasselbe Objekt zurück, wenn sich nichts geändert hat", () => { const b = schreibeTag(null, morgens, HEUTE); expect(schreibeTag(b, morgens, HEUTE)).toBe(b); });
  it("nächster Tag: neuer Morgenstand, der alte Tag bleibt; alte Wortlisten fallen weg, die Zahlen nicht", () => {
    const w = [{ key: "a", f: am(HEUTE, 1) }], b = schreibeTag(schreibeTag(null, [{ key: "a", f: null }], HEUTE), w, HEUTE), m = tagVerschieben(HEUTE, 1);
    const c = schreibeTag(schreibeTag(b, w, m), [{ key: "a", f: am(m, 2) }], m);
    expect(c.tage[HEUTE].neu).toBe(1); expect(c.tage[m]).toMatchObject({ n: 1, neu: 0, ueb: 1 });
    const spaet = schreibeTag(c, w, tagVerschieben(HEUTE, WORTE_TAGE + 5)); expect(spaet.tage[HEUTE].k).toBeUndefined(); expect(spaet.tage[HEUTE].n).toBe(1);
  });
  it("übernimmt die Tage davor nur mit ihrer Zahl", () => {
    const b = schreibeTag(null, morgens, HEUTE, { "2026-12-20": 12, [HEUTE]: 5 }), r = tageReihe(b, HEUTE, { "2026-12-20": 12 });
    expect(r.map(x => [x.datum, x.n, x.nur])).toEqual([["2026-12-20", 12, true], ["2026-12-21", 0, false], ["2026-12-22", 0, false], [HEUTE, 0, false]]);
  });
  it("Lernzeit bleibt beim Weiterschreiben erhalten", () => {
    const b = zaehleZeit(zaehleZeit(schreibeTag(null, morgens, HEUTE), HEUTE, 5), HEUTE, 5);
    expect(schreibeTag(b, [{ key: "a", f: am(HEUTE, 1) }, ...morgens.slice(1)], HEUTE).tage[HEUTE]).toMatchObject({ n: 1, sek: 10 });
  });
  it("Sternbilder und „auf Anhieb“ kommen aus dem Himmel", () => {
    const r = tageReihe({ tage: { [HEUTE]: { n: 3, neu: 3, ueb: 0, wdh: 0, gel: 0, gesamt: 0 } } }, HEUTE, {}, [{ d: HEUTE, c: { a: 2 } }, { d: "2026-12-22" }]);
    expect(r).toHaveLength(2); expect(r[1].anhieb).toBe(2); expect(r[0].bilder).toHaveLength(1); expect(tagIso(Date.parse(`${HEUTE}T12:00:00`))).toBe(HEUTE);
  });
});
