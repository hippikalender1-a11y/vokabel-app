// 634/651 Sprechen: was eignet sich für die Spracherkennung, und wurde es verstanden? Rein rechnend.
// Erfahrung des Nutzers am Handy: kurze Einzelwörter werden schlecht erkannt – deshalb nur lange Wörter, Wendungen und ganze Sätze.
export const LANG_AB = 7, SATZ_WOERTER = [4, 12], SATZ_QUOTE = .7;
const PLATZHALTER = /(^|[^\p{L}])(sb|sth|sbdy|somebody|something|jdn|jdm|jd|etw|qqn|qqch|qn|qc)(?![\p{L}])\.?/giu;
export const glatt = s => String(s).toLowerCase().normalize("NFC").replace(/\([^)]*\)/g, " ").replace(PLATZHALTER, "$1 ").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim().replace(/^(to|the|an?)\s+/, "");
const formen = soll => String(soll).split("/").map(glatt).filter(Boolean);
/** passt eine der Vermutungen? auch ohne Artikel, getrennt geschrieben oder mitten in einem längeren Satz */
export const verstanden = (soll, gehoert) => { const s = formen(soll); return gehoert.some(g => { const x = glatt(g); return s.some(w => x === w || x.replace(/ /g, "") === w.replace(/ /g, "") || ` ${x} `.includes(` ${w} `)); }); };
/** langes Wort (ohne Artikel und „to“) oder Wendung aus mehreren Wörtern; jede angegebene Form muss lang genug sein */
export const langGenug = a => { const f = formen(a); return f.length > 0 && f.every(w => w.replace(/ /g, "").length >= LANG_AB); };

/** Satz „I like my *garden*.“ in { text, luecke, wort }; null, wenn er zu kurz, zu lang oder ohne markiertes Wort ist */
export function zerlegeSatz(s) {
  const m = String(s || "").match(/\*([^*]+)\*/); if (!m) return null;
  const text = String(s).replace(/\*/g, "").trim(), n = text.split(/\s+/).length; if (n < SATZ_WOERTER[0] || n > SATZ_WOERTER[1]) return null;
  return { text, wort: m[1].trim(), luecke: String(s).replace(/\*[^*]+\*/g, "____").trim() };
}
/** längste gemeinsame Wortfolge: welche Wörter des Satzes wurden (in dieser Reihenfolge) gehört? */
function abgleich(soll, ist) {
  const n = soll.length, m = ist.length, t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = soll[i] === ist[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const ok = new Array(n).fill(false); for (let i = 0, j = 0; i < n && j < m;) if (soll[i] === ist[j]) { ok[i] = true; i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
  return ok;
}
const einzeln = s => String(s).toLowerCase().normalize("NFC").replace(/[’`´]/g, "'").replace(/[^\p{L}\p{N}' ]/gu, " ").split(/\s+/).filter(Boolean);
/**
 * Satz geprüft: ok, wenn das gesuchte Wort dabei ist und mindestens 70 % der Wörter ankamen (kleine Hörfehler sind erlaubt).
 * satz = { text, wort }. Ergebnis der besten Vermutung: { ok, wortDa, quote, teile: [{ t, ok }] }
 */
export function pruefeSatz(satz, gehoert) {
  const teile = satz.text.split(/\s+/), soll = teile.map(t => einzeln(t).join("")); let best = null;
  for (const g of gehoert) {
    const ist = einzeln(g), ok = abgleich(soll, ist).map((x, i) => x || !soll[i]), quote = ok.filter(Boolean).length / (ok.length || 1), wortDa = ` ${ist.join(" ")} `.includes(` ${einzeln(satz.wort).join(" ")} `), e = { ok: wortDa && quote >= SATZ_QUOTE, wortDa, quote, teile: teile.map((t, i) => ({ t, ok: ok[i] })) };
    const rang = q => q.ok * 4 + q.wortDa * 2 + q.quote; if (!best || rang(e) > rang(best)) best = e;
  }
  return best || { ok: false, wortDa: false, quote: 0, teile: teile.map(t => ({ t, ok: false })) };
}
/**
 * Aufgaben: Sätze und lange Wörter etwa halb und halb, gemischt; fehlt das eine, gibt es mehr vom anderen. Kein Wort kommt doppelt vor.
 * woerter: [{ key, f, a, sprache }], saetze: { key: [{ s, u }] }. Ergebnis: [{ art: "satz" | "wort", key, sprache, frage, … }]
 */
export function sprechAufgaben(woerter, saetze = {}, anzahl = 10, zuf = Math.random) {
  const misch = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const S = misch(woerter).map(w => { const l = misch((saetze[w.key] || []).filter(x => x?.u).map(x => ({ ...zerlegeSatz(x.s), u: x.u })).filter(x => x.text)); return l.length ? { art: "satz", key: w.key, sprache: w.sprache, frage: l[0].u, ...l[0] } : null; }).filter(Boolean);
  const da = new Set(S.slice(0, Math.ceil(anzahl / 2)).map(x => x.key)), W = misch(woerter.filter(w => langGenug(w.a))).map(w => ({ art: "wort", key: w.key, sprache: w.sprache, frage: w.f, a: w.a }));
  const worte = W.filter(w => !da.has(w.key)).slice(0, anzahl - da.size), drin = new Set(worte.map(w => w.key)), mehr = S.filter(s => !drin.has(s.key)).slice(0, anzahl - worte.length);
  return misch([...mehr, ...worte]);
}
