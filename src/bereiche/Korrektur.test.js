import { describe, expect, it } from "vitest";
import { gegenueber, gelegtVon, lege, nimm, verwandt } from "./Korrektur.jsx";
const zeige = (e, l) => { const s = gegenueber(e, l); return [s.map(x => x.e ?? "·").join(""), s.map(x => x.l ?? "·").join(""), s.filter(x => !x.gut).length]; };
describe("716 Eingabe gegen Lösung", () => {
  it("steht Buchstabe unter Buchstabe", () => {
    expect(zeige("shutlecock", "shuttlecock")[2]).toBe(1); expect(zeige("shutlecock", "shuttlecock")[1]).toBe("shuttlecock"); expect(zeige("shutlecock", "shuttlecock")[0].length).toBe(11);
    expect(zeige("bridje", "bridge")).toEqual(["bridje", "bridge", 1]); expect(zeige("riverr", "river")[2]).toBe(1); expect(zeige("Bridge", "bridge")[2]).toBe(0);
  });
  it("behält alle Zeichen beider Seiten", () => { for (const [a, b] of [["to giv up", "to give up"], ["", "abc"], ["xyz", "ab"]]) { const s = gegenueber(a, b); expect(s.map(x => x.e ?? "").join("")).toBe(a); expect(s.map(x => x.l ?? "").join("")).toBe(b); } });
  it("erkennt ganz andere Wörter", () => { expect(verwandt("shutlecock", "shuttlecock")).toBe(true); expect(verwandt("racket", "shuttlecock")).toBe(false); expect(verwandt("a", "bridge")).toBe(false); });
});
describe("718 Kacheln zurücknehmen", () => {
  it("nur die eine Stelle wird frei und als Nächstes gefüllt", () => {
    const w = nimm([3, 1, 4], 1); expect(w).toEqual([3, null, 4]); expect(gelegtVon(w)).toBe(2); expect(lege(w, 7)).toEqual([3, 7, 4]);
    expect(nimm([3, 1], 1)).toEqual([3]); expect(nimm([null, 1], 1)).toEqual([]); expect(lege([3], 2)).toEqual([3, 2]);
  });
});
