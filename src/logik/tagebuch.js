// 630: Tagebuch eines Schulordners – was an welchem Tag gelernt wurde (für Startrampe und Tages-Statistik).
// { tage: { "JJJJ-MM-TT": { n, neu, ueb, wdh, gel, gesamt, sek?, k? } }, morgen: { datum, s: { key: Punkte | null } } }
//  · morgen = Punktestand aller Wörter, bevor an diesem Tag gelernt wurde; daraus ergibt sich, ob ein Wort neu, geübt oder wiederholt ist
//  · x = heute geübte Vokabeln derselben Sprache, die nicht zum Schulordner gehören (696) – sie zählen oben mit, verringern aber nicht das Pensum
//  · z = Tagesziel, p = geübte Aufgaben, wenn Wörter an dem Tag ein zweites Mal dran waren (698) – beides für die kleine Welt des Tages
//  · n = abgefragte Wörter (jedes einmal), neu / ueb (noch nicht gelernt) / wdh (schon gelernt), gel = an dem Tag gelernt geworden,
//    gesamt = gelernte Wörter am Ende des Tages, sek = Lernzeit, k = Wörter des Tages { key: "n" | "u" | "w", mit "+" = gelernt, mit "-" = Punkte verloren }
// Tage vor dem Tagebuch kennen nur n (aus plan.verlauf).
import { tagIso, tagVerschieben } from "./schule.js";

const SCHWELLE = 3;
export const WORTE_TAGE = 60;   // so lange bleiben die einzelnen Wörter eines Tages erhalten (die Zahlen bleiben immer)
const abgefragtAm = (f, tag) => !!f?.letzteAbfrage && tagIso(Date.parse(f.letzteAbfrage)) === tag;
const punkte = f => f?.score ?? null;

/** woerter: [{ key, f }] (f = Lernstand jetzt); verlauf: { datum: n } der Zeit davor. Gibt dasselbe Objekt zurück, wenn sich nichts geändert hat. */
export function schreibeTag(buch, woerter, heute, verlauf = {}, andere = 0, stand = null) {
  const alt = buch || { tage: {} };
  let tage = alt.tage || {}, morgen = alt.morgen;
  if (!buch) for (const [d, n] of Object.entries(verlauf)) if (d < heute && n > 0) tage = { ...tage, [d]: { n } };
  if (morgen?.datum !== heute) {
    // heute schon Abgefragtes hat keinen bekannten Stand vom Morgen: nach dem ersten Mal war es neu, sonst schon in Arbeit
    morgen = { datum: heute, s: Object.fromEntries(woerter.map(w => { const p = punkte(w.f); return [w.key, !abgefragtAm(w.f, heute) ? p : p === 1 || p === -1 ? null : p == null ? null : p - 1]; })) };
  }
  const e = { n: 0, neu: 0, ueb: 0, wdh: 0, gel: 0, gesamt: 0 }, k = {};
  for (const w of woerter) {
    const p = punkte(w.f); if (p != null && p >= SCHWELLE) e.gesamt++;
    if (!abgefragtAm(w.f, heute)) continue;
    const vor = morgen.s[w.key] ?? null, art = vor == null ? "neu" : vor < SCHWELLE ? "ueb" : "wdh", gel = p >= SCHWELLE && (vor == null || vor < SCHWELLE);
    e.n++; e[art]++; if (gel) e.gel++;
    k[w.key] = { neu: "n", ueb: "u", wdh: "w" }[art] + (gel ? "+" : p < (vor ?? 0) ? "-" : "");
  }
  const bisher = tage[heute], neu = e.n || andere ? { ...e, ...(andere ? { x: andere } : {}), ...(stand?.ziel ? { z: stand.ziel, ...(stand.getan > e.n ? { p: stand.getan } : {}) } : bisher?.z ? { z: bisher.z } : {}), ...(bisher?.sek ? { sek: bisher.sek } : {}), k } : bisher?.sek ? { ...e, sek: bisher.sek } : null;
  const gleich = JSON.stringify(bisher || null) === JSON.stringify(neu);
  if (buch && gleich && morgen === alt.morgen) return buch;
  const grenze = tagVerschieben(heute, -WORTE_TAGE), erg = {};
  for (const [d, x] of Object.entries(tage)) if (d !== heute) erg[d] = x.k && d < grenze ? (({ k: _k, ...r }) => r)(x) : x;
  if (neu) erg[heute] = neu;
  return { tage: erg, morgen };
}
export function zaehleZeit(buch, heute, sek) {
  const b = buch || { tage: {} }, t = b.tage?.[heute] || { n: 0, neu: 0, ueb: 0, wdh: 0, gel: 0, gesamt: 0 };
  return { ...b, tage: { ...(b.tage || {}), [heute]: { ...t, sek: (t.sek || 0) + sek } } };
}
/** lückenlose Reihe vom ersten bekannten Tag bis heute: [{ datum, n, neu, ueb, wdh, … , nur }] – nur = keine Aufteilung bekannt (vor dem Tagebuch) */
export function tageReihe(buch, heute, verlauf = {}, bilder = []) {
  const T = { ...Object.fromEntries(Object.entries(verlauf || {}).filter(([d, n]) => n > 0 && d <= heute).map(([d, n]) => [d, { n }])), ...(buch?.tage || {}) };
  const jeTag = new Map(); for (const b of bilder) if (b?.d) jeTag.set(b.d, [...(jeTag.get(b.d) || []), b]);
  const erste = [...Object.keys(T).filter(d => T[d].n || T[d].x), ...jeTag.keys()].filter(d => d <= heute).sort()[0] || heute, erg = [];
  let gesamt = null;
  for (let d = erste; d <= heute; d = tagVerschieben(d, 1)) {
    const t = T[d] || { n: 0 }, b = jeTag.get(d) || []; if (t.gesamt != null) gesamt = t.gesamt;
    erg.push({ datum: d, neu: 0, ueb: 0, wdh: 0, gel: 0, ...t, n: t.n || 0, mehr: t.x || 0, gesamt: t.gesamt ?? gesamt, nur: t.n > 0 && t.neu == null, bilder: b, anhieb: b.some(x => x.c) ? b.reduce((s, x) => s + (x.c?.a || 0), 0) : null });
  }
  return erg;
}
/** 698: so viele Wörter zeigt der Tag oben an (eigene, zweimal geübte und andere derselben Sprache) */
export const tagZahl = x => Math.max(x.n || 0, x.p || 0) + (x.mehr || 0);
/** 696: so viele Vokabeln der Sprachen wurden heute geübt, ohne dass ihr Lernstand schon beim Schulordner zählt (andere Listen; Diktat und Akzente).
 * listen = Listenverzeichnis, lies(id) = gespeicherter Text der Liste (nur Listen mit einer Abfrage von heute werden ausgepackt) */
export function andereHeute(listen, sprachen, eigene, heute, lies) {
  const tagTexte = [0, 1].map(i => `Abfrage":"${new Date(Date.parse(`${heute}T00:00:00`) + i * 86399000).toISOString().slice(0, 10)}`); let n = 0;
  for (const l of listen) {
    if (!sprachen.has(l.sprache)) continue; const text = lies(l.id); if (!text || !tagTexte.some(t => text.includes(t))) continue;
    let d; try { d = JSON.parse(text); } catch { continue; }
    for (const v of d.vokabeln || []) { const key = `${l.id}__${v.id}`, frei = !eigene.has(key) && abgefragtAm(v.fortschritt, heute), neben = (abgefragtAm(v.diktatFortschritt, heute) || abgefragtAm(v.akzentFortschritt, heute)) && !abgefragtAm(v.fortschritt, heute); if (frei || neben) n++; }
  }
  return n;
}
