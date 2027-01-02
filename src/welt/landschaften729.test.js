// 729 Fünf Landschaften je Planet: dieselben Dinge, Berge und Farben, nur anders angeordnet
import { expect, it } from "vitest";
import { THEMEN } from "./themen.js";
import { LANDSCHAFTEN, weltVon } from "./tag.js";
import { bauplan } from "./welt.js";
const sortiert = b => [...b.arten].sort().join();
it("729 weltVon: fünf Anordnungen, derselbe Planet", () => {
  const l = Array.from({ length: LANDSCHAFTEN }, (_, nr) => weltVon("o1", "2027-01-02", nr)); expect(new Set(l.map(x => x.saat)).size).toBe(5); expect(l[0].saat).toBe(l[0].stamm);
  for (const x of l) expect([x.thema, x.ton, x.ring, x.stamm]).toEqual([l[0].thema, l[0].ton, l[0].ring, l[0].stamm]);
});
it("729 jede Anordnung hat genau dieselben Dinge und Berge an anderen Stellen", () => {
  let dinge = 0, weg = 0, berge = 0, bergeWeg = 0;
  for (const thema of Object.keys(THEMEN)) for (const n of [12, 60, 150]) { const stamm = 4711 + n, a = bauplan({ thema, saat: stamm }, n, 0);
    for (const saat of [81, 5050]) { const b = bauplan({ thema, saat, stamm }, n, 0); dinge += a.arten.length; weg += a.arten.length - b.arten.length; berge += a.relief.berge; bergeWeg += a.relief.berge - b.relief.berge; if (a.arten.length === b.arten.length) expect(sortiert(b), `${thema} ${n}`).toBe(sortiert(a)); else console.log(thema, n, saat, a.arten.length, b.arten.length); if (a.relief.berge !== b.relief.berge) console.log("Berge", thema, n, saat, a.relief.berge, b.relief.berge); expect(b.orte).not.toEqual(a.orte); expect(b.ding.some(Number.isNaN)).toBe(false); } }
  console.log({ dinge, weg, berge, bergeWeg }); expect(weg).toBe(0); expect(bergeWeg).toBe(0);
}, 60000);
