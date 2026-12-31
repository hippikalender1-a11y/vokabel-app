// 671 Mahjong: Stapelformen in halben Steinen (ein Stein ist 2 × 2), z = Lage. Regel: ein höherer Stein verdeckt immer nur die obere ODER die untere Hälfte eines Steins,
// so bleibt auf jedem Stein ein Streifen für das Wort frei.
export const M_PAARE = 12, M_MIN = 6;
const zl = (z, ...zeilen) => zeilen.flatMap(([y, ...x]) => x.map(q => ({ x: q, y, z })));
/** Fächer: n Steine, jeder deckt die untere Hälfte des vorigen */
const faecher = (x, y, n, s = 1.12, dx = 0) => Array.from({ length: n }, (_, i) => ({ x: x + dx * i, y: y + s * i, z: i }));
export const STAPEL = {
  saeulen: [...zl(0, [0, 2, 4], [1, 0, 6], [2, 2, 4], [3, 0, 6], [4, 2, 4], [5, 0, 6], [6, 2, 4], [7, 0, 6], [8, 2, 4], [9, 0, 6]), ...zl(1, [1, 3], [5, 3]), ...zl(1, [9, 2, 4])],
  faecher: [[0, .5], [2.9, 0], [5.8, .5]].flatMap(([x, y]) => [...faecher(x, y, 4), ...faecher(x, y + 6.3, 4)]),
  ring: [...zl(0, [0, 0, 2, 4, 6], [2, 0, 6], [4, 0, 6], [6, 0, 6], [8, 0, 6], [10, 0, 2, 4, 6]), ...zl(1, [1, 1, 5], [5, 0, 6], [9, 1, 5]), ...zl(1, [1, 3], [9, 3])],
  fluegel: [0, 1].flatMap(r => { const X = x => r ? 6.6 - x : x, y = r ? 1 : 0; return [...zl(0, [0, X(1)], [2, X(0), X(2)], [4, X(0), X(2)], [6, X(0), X(2)], [8, X(0), X(2)], [10, X(1)]), ...zl(1, [3, X(1)], [7, X(1)])].map(s => ({ ...s, y: s.y + y })); }),
  inseln: [[0, 0, 0], [4.5, .8, 1], [0, 4.7, 1], [4.5, 5.5, 0], [0, 9.4, 0], [4.5, 10.2, 1]].flatMap(([x, y, k]) => [...(k ? zl(0, [0, 1], [2, 0, 2]) : zl(0, [0, 0, 2], [2, 1])), ...zl(1, [1, 1])].map(s => ({ ...s, x: s.x + x, y: s.y + y }))),
  pfote: [...[[0, 1.7], [2.2, 0], [4.4, 0], [6.6, 1.7]].flatMap(([x, y]) => faecher(x, y, 3)), ...zl(0, [6.4, 2.3, 4.3], [8.4, 1.3, 3.3, 5.3], [10.4, 1.3, 3.3, 5.3]), ...zl(1, [7.4, 3.3], [9.4, 1.3, 5.3], [11.4, 3.3])],
};
for (const k in STAPEL) STAPEL[k].sort((a, b) => a.z - b.z);
const E = 1e-6; export const ueber = (a, b) => Math.abs(a.x - b.x) < 2 - E && Math.abs(a.y - b.y) < 2 - E;
/** frei = nichts darüber und links oder rechts offen */
export function istFrei(s, alle) { let li = false, re = false; for (const q of alle) { if (q === s) continue; if (q.z > s.z && ueber(q, s)) return false; if (q.z === s.z && Math.abs(q.y - s.y) < 2 - E) { if (q.x < s.x && s.x - q.x <= 2 + E) li = true; if (q.x > s.x && q.x - s.x <= 2 + E) re = true; } } return !(li && re); }
/** rückwärts gelegt: immer zwei freie Plätze zusammen, der Stapel geht also auf */
export function legePaare(plaetze, zuf = Math.random, versuche = 300) { for (let v = 0; v < versuche; v++) { const da = [...plaetze], l = []; while (da.length) { const f = da.filter(s => istFrei(s, da)); if (f.length < 2) break; const a = f.splice(zuf() * f.length | 0, 1)[0], b = f[zuf() * f.length | 0]; l.push([a, b]); da.splice(da.indexOf(a), 1); da.splice(da.indexOf(b), 1); } if (!da.length) return l; } return null; }
/**
 * 716: Die Formen sind für 12 Paare gebaut. Für weniger wird die Form von unten her abgebaut statt oben abgeschnitten: weg dürfen nur Steine, auf denen nichts liegt,
 * und nur so, dass etwa ein Drittel oben bleibt (soweit die Form so viele hat). Vorher waren viele Formen bei 6 bis 9 Paaren ganz flach.
 */
export function plaetzeFuer(form, n) {
  if (n < 4) return STAPEL[form].slice(0, 2 * n).map(p => ({ ...p }));
  const da = STAPEL[form].map(p => ({ ...p })), hoch = () => da.filter(s => s.z > 0).length;
  while (da.length > 2 * n) {
    const kahl = da.filter(s => !da.some(q => q.z > s.z && ueber(q, s))), unten = kahl.filter(s => !s.z), oben = kahl.filter(s => s.z), l = unten.length && (hoch() <= da.length * .36 || !oben.length) ? unten : oben;
    const weg = l.reduce((a, s) => s.y + s.z * .01 > a.y + a.z * .01 || (s.y === a.y && Math.abs(s.x - 3) > Math.abs(a.x - 3)) ? s : a); da.splice(da.indexOf(weg), 1);
  }
  return da;
}
/** Formen, bei denen mit n Paaren genug Steine oben liegen (mindestens ein Fünftel) */
export const formenFuer = n => { const l = Object.keys(STAPEL).filter(f => plaetzeFuer(f, n).filter(s => s.z > 0).length >= n * .4); return l.length ? l : Object.keys(STAPEL); };
export const flach = n => Array.from({ length: n }, (_, i) => ({ x: i % 2 ? 4.4 : 1.6, y: 2 * (i >> 1), z: 0 }));
