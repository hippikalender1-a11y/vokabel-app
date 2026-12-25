// 663 Domino: wohin darf der nächste Stein? Freie Fläche aus Zellen; ein Stein belegt zwei. Neben fremden Hälften wird nie angelegt, und es werden nur Plätze angeboten,
// nach denen sich beide Enden noch bis zum letzten Stein verlängern lassen – man kann sich also nicht festlegen.
const key = (x, y) => x + "," + y, NACHBAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const quer = ([x, y]) => [[-y, x], [y, -x]];
/** ist die Zelle frei und berührt außer „erlaubt“ keine belegte? */
const frei = (belegt, x, y, ex, ey) => !belegt.has(key(x, y)) && NACHBAR.every(([a, b]) => (x + a === ex && y + b === ey) || !belegt.has(key(x + a, y + b)));
/** ein Stein vom Ende E in Richtung d: erste Zelle davor, zweite geradeaus oder abgewinkelt (v); null, wenn es nicht geht */
export function stein(belegt, E, d, v) { const a = [E[0] + d[0], E[1] + d[1]], b = [a[0] + v[0], a[1] + v[1]]; return frei(belegt, a[0], a[1], E[0], E[1]) && frei(belegt, b[0], b[1], a[0], a[1]) ? { a, b, v } : null; }
/** Weg für len weitere Steine; belegt wird dabei ergänzt. Liste der Steine oder null */
export function weg(belegt, E, d, len, vorrat = { n: 3000 }) {
  if (!len) return []; if (vorrat.n-- <= 0) return null;
  for (const v of [d, ...quer(d)]) { const s = stein(belegt, E, d, v); if (!s) continue; belegt.add(key(...s.a)); belegt.add(key(...s.b)); const w = weg(belegt, s.b, v, len - 1, vorrat); if (w) return [s, ...w]; belegt.delete(key(...s.a)); belegt.delete(key(...s.b)); }
  return null;
}
/** Enden: [{ E, d, len }] (vorn, hinten; len = wie viele Steine dort noch kommen). Plan mit einem Weg für jedes Ende oder null */
export function plan(belegt, enden) {
  for (const folge of [[0, 1], [1, 0]]) { const b = new Set(belegt), w = [null, null]; let gut = true; for (const i of folge) { w[i] = weg(b, enden[i].E, enden[i].d, enden[i].len); if (!w[i]) { gut = false; break; } } if (gut) return w; }
  return null;
}
/** alle erlaubten Plätze für den nächsten Stein: [{ ende, a, b, v, plan }]; notfalls der Schritt aus dem alten Plan */
export function plaetze(belegt, enden, alt) {
  const l = []; enden.forEach((e, i) => { if (!e.len) return; for (const v of [e.d, ...quer(e.d)]) { const s = stein(belegt, e.E, e.d, v); if (!s) continue; const b = new Set(belegt); b.add(key(...s.a)); b.add(key(...s.b)); const neu = enden.map((q, j) => j === i ? { E: s.b, d: v, len: e.len - 1 } : q), p = plan(b, neu); if (p) l.push({ ende: i, ...s, plan: p }); } if (!l.some(q => q.ende === i) && alt?.[i]?.[0]) l.push({ ende: i, ...alt[i][0], plan: alt.map((w, j) => j === i ? w.slice(1) : w) }); });
  return l;
}
export { key };
