// 503 Schritt 3: Tagesplan des Schulordners.
// Schulwissen = alle Wörter der Aufgegeben-Quiz (jedes einmal, ältere Aufgaben zuerst). Je Lerntag eine Tagesaufgabe aus
//  · fällig      – gelernte Wörter, deren Abstand um ist (wie überall, ggf. ab ⅔)
//  · in Arbeit   – schon begonnene, noch nicht gelernte Wörter (jeden Lerntag, bis sie gelernt sind)
//  · neu         – noch nie abgefragte Wörter, gleichmäßig verteilt bis zum Zieltag
//  · auffrischen – vor einer Schulaufgabe: die Wörter des Schwerpunkts, gleichmäßig auf die letzten n Lerntage verteilt
//  · Generalprobe – am letzten Lerntag vor dem Termin alle Wörter des Schwerpunkts
// Die kommenden Tage sind eine Schätzung: angenommen, jede Tagesaufgabe wird erledigt und richtig beantwortet
// (neu → 1, jeden Lerntag +1, ab 3 gelernt; fällig → eine Stufe höher). Ein Wort zählt je Tag einmal (Tagessperre).
// Plan-Daten am Schulordner: plan: { freiWochentage: [0 … 6], tage: { "JJJJ-MM-TT": { frei } | { neu: n } }, tag: { datum, keys, neu, fertig?, vorgezogen?, vor?: [{ datum, keys, ueben?, zeit? }], vorher?: [{ datum, neu, arbeit, wdh }] } }
import { eintragDatum, istAufgabe, istTest, isoZuDatum, schwerpunktKeys, tagIso, tagVerschieben } from "./schule.js";

const SCHWELLE = 3, MAX_STUFE = 4;
export const PLAN_OHNE_TEST_LERNTAGE = 7;   // ohne Schulaufgabe: alle neuen Wörter in 7 Lerntagen
export const SEK_JE_WORT = 30;                // für „ca. … Min.“

// Schulwissen: Wörter aller Aufgaben des Ordners, ältere Aufgaben zuerst, jedes einmal
export function schulwissen(gespeichert, ordnerId) {
  const aufgaben = gespeichert.filter(x => x.ordner === ordnerId && istAufgabe(x))
    .sort((a, b) => eintragDatum(a).localeCompare(eintragDatum(b)) || (a.timestamp || 0) - (b.timestamp || 0));
  return schwerpunktKeys(gespeichert, aufgaben.map(x => x.id));
}
// kommende Schulaufgaben des Ordners (Termin heute oder später), die nächste zuerst
export function kommendeTests(gespeichert, ordnerId, heute) {
  return gespeichert.filter(x => x.ordner === ordnerId && istTest(x) && x.schule.termin >= heute)
    .sort((a, b) => a.schule.termin.localeCompare(b.schule.termin))
    .map(x => ({ id: x.id, art: x.schule.art, termin: x.schule.termin, auffrischen: x.schule.auffrischen ?? 5, generalprobe: x.schule.generalprobe !== false, keys: x.konfiguration?.vokabelAuswahl || [] }));
}

export function istLerntag(iso, plan) {
  const t = plan?.tage?.[iso];
  if (t?.frei) return false;
  if (t && ("neu" in t || t.lern)) return true;
  return !(plan?.freiWochentage || []).includes(isoZuDatum(iso).getDay());
}
const festNeu = (iso, plan) => { const t = plan?.tage?.[iso]; return t && typeof t.neu === "number" ? t.neu : null; };
// n-ter Lerntag ab start (start mitgezählt, n ≥ 1)
function nterLerntag(start, n, plan) {
  let d = start, k = 0;
  for (let i = 0; i < 400; i++, d = tagVerschieben(d, 1)) if (istLerntag(d, plan) && ++k >= n) return d;
  return d;
}
// die letzten n Lerntage vor dem Termin (ohne den Termin), früheste zuerst
function lerntageVor(termin, n, plan, heute) {
  const erg = [];
  for (let d = tagVerschieben(termin, -1); erg.length < n && d >= heute; d = tagVerschieben(d, -1)) if (istLerntag(d, plan)) erg.unshift(d);
  return erg;
}

function zustandAus(f) {
  const sc = f?.score;
  if (sc == null) return { score: null };
  if (sc >= SCHWELLE) {
    const s = f.stufeSeit || f.letzteAbfrage;
    return { score: sc, stufe: Math.min(MAX_STUFE, sc - SCHWELLE + 1), seit: s ? tagIso(Date.parse(s)) : null };
  }
  return { score: sc };
}
const heuteAbgefragt = (f, heute) => !!f?.letzteAbfrage && tagIso(Date.parse(f.letzteAbfrage)) === heute;
// 512: vorgezogenes Übe-Wort seit dem Vorziehen (zeit) noch nicht wieder abgefragt
export const nochmalOffen = (f, zeit) => !(f?.letzteAbfrage && f.letzteAbfrage > zeit);

/**
 * woerter: [{ key, f }] (f = fortschritt), heute: "JJJJ-MM-TT", plan: Plan-Daten des Ordners, tests: kommendeTests(…),
 * regeln: { intervalle: [3, 10, 30, 60], faktor: 1 | ⅔, neustart }, bis: letzter Tag (sonst Termin bzw. 13 Tage)
 * → { tage: [{ datum, lerntag, fest, frei, test, phase, probe, n: { faellig, arbeit, neu, auffrischen, probe }, gesamt, erledigt, keys? }], heute }
 */
export function planBerechnen({ woerter, heute, plan = {}, tests = [], regeln, bis = null }) {
  const I = regeln?.intervalle?.length ? regeln.intervalle : [3, 10, 30, 60], fak = regeln?.faktor || 1;
  const faelligAb = z => z.seit ? tagVerschieben(z.seit, Math.max(1, Math.ceil(I[Math.min(z.stufe, I.length) - 1] * fak))) : null;
  const test = tests[0] || null;
  let ende = bis || (tests.length ? tests[tests.length - 1].termin : tagVerschieben(heute, 13));
  if (ende < tagVerschieben(heute, 6)) ende = tagVerschieben(heute, 6);
  if (ende > tagVerschieben(heute, 45)) ende = tagVerschieben(heute, 45);
  // Auffrisch-Phase und Generalprobe der nächsten Schulaufgabe; Zieltag für neue Wörter: 2 Lerntage vor der Phase (damit sie bis dahin gelernt sind)
  const phase = test ? lerntageVor(test.termin, test.auffrischen, plan, heute) : [];
  const probeTag = test?.generalprobe ? lerntageVor(test.termin, 1, plan, heute)[0] || null : null;
  let ziel;
  if (test) {
    const vor = lerntageVor(phase[0] || test.termin, 2, plan, heute);
    ziel = vor.length === 2 ? vor[0] : vor[0] || (phase[0] || heute);
    if (ziel < heute) ziel = heute;
  } else ziel = nterLerntag(heute, PLAN_OHNE_TEST_LERNTAGE, plan);
  const fokus = new Set(test?.keys || []);

  const zust = new Map(woerter.map(w => [w.key, zustandAus(w.f)]));
  const fVon = new Map(woerter.map(w => [w.key, w.f]));
  const gespeichert = plan?.tag?.datum === heute ? plan.tag : null;   // heute festgehaltene Tagesaufgabe
  const neuPool = woerter.filter(w => zust.get(w.key).score == null && !(gespeichert?.neu || []).includes(w.key)).map(w => w.key);
  const aufgefrischt = new Set();
  const tage = [];

  for (let d = heute; d <= ende; d = tagVerschieben(d, 1)) {
    const tag = { datum: d, lerntag: istLerntag(d, plan), fest: !!plan?.tage?.[d], frei: !istLerntag(d, plan), test: tests.find(t => t.termin === d)?.art || null,
      phase: phase.includes(d), probe: d === probeTag, n: { faellig: 0, arbeit: 0, neu: 0, auffrischen: 0, probe: 0 }, gesamt: 0, erledigt: 0 };
    tage.push(tag);
    if (!tag.lerntag) continue;
    const art = new Map();   // key → Kategorie (je Wort eine)
    const istHeute = d === heute;
    // Grundlage: gespeicherte Tagesaufgabe (heute) bzw. Schätzung
    for (const [k, z] of zust) {
      if (z.score == null) continue;
      if (z.score >= SCHWELLE) { const ab = faelligAb(z); if (ab && ab <= d) art.set(k, "faellig"); }
      else art.set(k, "arbeit");
    }
    // neue Wörter
    let neuHeute;
    if (istHeute && gespeichert) neuHeute = gespeichert.neu || [];
    else {
      let quote = festNeu(d, plan);
      if (quote == null) {
        if (d > ziel) quote = neuPool.length;
        else {
          let freiTage = 0, festSumme = 0;
          for (let x = d; x <= ziel; x = tagVerschieben(x, 1)) {
            if (!istLerntag(x, plan)) continue;
            const fq = x === d ? null : festNeu(x, plan);
            if (fq == null) freiTage++; else festSumme += fq;
          }
          quote = Math.max(0, Math.ceil((neuPool.length - festSumme) / Math.max(1, freiTage)));
        }
      }
      neuHeute = neuPool.splice(0, Math.max(0, quote));
    }
    neuHeute.forEach(k => { if (!art.has(k)) art.set(k, "neu"); });
    // Auffrischen (Schwerpunkt, gelernt, nicht fällig) und Generalprobe
    if (tag.phase) {
      const offen = [...fokus].filter(k => !art.has(k) && !aufgefrischt.has(k) && (zust.get(k)?.score ?? -1) >= SCHWELLE);
      const rest = phase.filter(x => x >= d).length;
      offen.slice(0, Math.ceil(offen.length / Math.max(1, rest))).forEach(k => art.set(k, "auffrischen"));
    }
    if (tag.probe) [...fokus].forEach(k => { if (!art.has(k) && zust.has(k)) art.set(k, "probe"); });
    // heute: festgehaltene Liste gilt (zusätzliche Wörter der Schätzung nur, wenn noch nichts festgehalten ist)
    let keys = [...art.keys()];
    if (istHeute && gespeichert) {
      keys = gespeichert.keys.filter(k => zust.has(k));
      keys.forEach(k => { if (!art.has(k)) art.set(k, zust.get(k).score == null ? "neu" : "arbeit"); });
    }
    keys.forEach(k => { tag.n[art.get(k)]++; });
    tag.gesamt = keys.length;
    if (istHeute) {
      tag.keys = keys; tag.erledigt = keys.filter(k => heuteAbgefragt(fVon.get(k), heute)).length;
      // 512: vorgezogene Übe-Wörter kommen heute ein zweites Mal dran
      for (const v of gespeichert?.vor || []) for (const k of v.ueben || []) {
        if (!zust.has(k)) continue;
        tag.gesamt++; tag.n.arbeit++;
        if (!nochmalOffen(fVon.get(k), v.zeit)) tag.erledigt++;
      }
    }
    // Wirkung (angenommen: erledigt und richtig); heute schon Abgefragtes steht schon im Lernstand
    for (const k of keys) {
      if (istHeute && heuteAbgefragt(fVon.get(k), heute)) continue;
      const z = zust.get(k), a = art.get(k);
      if (a === "neu" || a === "arbeit") {
        z.score = z.score == null || z.score < 0 ? (z.score == null ? 1 : 0) : z.score + 1;
        if (z.score >= SCHWELLE) { z.score = SCHWELLE; z.stufe = 1; z.seit = d; }
      } else if (a === "faellig") { z.stufe = Math.min(MAX_STUFE, (z.stufe || 1) + 1); z.score = SCHWELLE + z.stufe - 1; z.seit = d; }
      else { aufgefrischt.add(k); if (regeln?.neustart) z.seit = d; }
    }
  }
  return { tage, heute: tage[0], ziel, phase, probeTag };
}

// Tagesaufgabe festhalten (beim ersten Start des Tages): die Wörter von heute; neu = die noch nie abgefragten darunter
export function tagFesthalten(ergebnis, woerter, heute, alt = null) {
  if (alt?.datum === heute) return alt;
  const keys = [...(ergebnis.tage[0]?.keys || [])], nie = new Set(woerter.filter(w => w.f?.score == null).map(w => w.key));
  return { datum: heute, keys, neu: keys.filter(k => nie.has(k)) };
}
// 510: Vorher-Stand der kommenden Lerntage (beim ersten Vorziehen festgehalten) – bis „Fertig für heute“ zeigen die Säulen
// diesen Stand, der vorgezogene Teil füllt sich darin als „vorgelernt“; erst danach gilt die neu berechnete Schätzung
export function vorherStand(ergebnis) {
  return ergebnis.tage.slice(1).filter(t => t.lerntag)
    .map(t => ({ datum: t.datum, neu: t.n.neu, arbeit: t.n.arbeit, wdh: t.n.faellig + t.n.auffrischen + t.n.probe }));
}
// 512: Übe-Wörter, die beim Vorziehen heute noch einmal drankommen dürfen – begonnen, heute schon abgefragt und nach einem
// weiteren Schritt noch unter der Gelernt-Schwelle (gelernt erst an einem neuen Tag); ohne die schon vorgezogenen, noch offenen
export function uebenVorziehbar(woerter, tag, heute) {
  const fVon = new Map(woerter.map(w => [w.key, w.f])), offen = new Set();
  for (const v of tag?.vor || []) for (const k of v.ueben || []) if (nochmalOffen(fVon.get(k), v.zeit)) offen.add(k);
  return woerter.filter(w => w.f?.score != null && w.f.score + 1 < SCHWELLE && heuteAbgefragt(w.f, heute) && !offen.has(w.key)).map(w => w.key);
}
// Tag, der als nächster vorgezogen wird: der nächste noch nicht vorgezogene Lerntag mit neuen Wörtern (oder mit Übe-Wörtern,
// wenn welche vorziehbar sind) – mit Vorher-Stand nach diesem, sonst nach der Schätzung → { datum, n: neue } oder null
export function vorziehZiel(ergebnis, tag = null, uebenN = 0) {
  const passt = (neu, arbeit) => neu > 0 || (arbeit > 0 && uebenN > 0);
  if (tag?.vorher) {
    const schon = new Set((tag.vor || []).map(v => v.datum));
    const z = tag.vorher.find(v => passt(v.neu, v.arbeit) && !schon.has(v.datum));
    return z ? { datum: z.datum, n: z.neu } : null;
  }
  const x = ergebnis.tage.find((t, i) => i > 0 && t.lerntag && passt(t.n.neu, t.n.arbeit));
  return x ? { datum: x.datum, n: x.n.neu } : null;
}
// Tag vorziehen (512: ganzer Tag): seine neuen Wörter kommen zur heutigen Aufgabe, dazu die Übe-Wörter, die heute noch eine
// Stufe steigen dürfen; vor: [{ datum, keys (neue), ueben, zeit }] – woher und seit wann; vorher: Vorher-Stand (510)
export function vorziehen(ergebnis, woerter, tag, heute = tagIso(), jetzt = new Date().toISOString()) {
  const vorher = tag.vorher || vorherStand(ergebnis);
  const ueben = uebenVorziehbar(woerter, tag, heute);
  const ziel = vorziehZiel(ergebnis, { ...tag, vorher }, ueben.length);
  if (!ziel) return tag;
  const schon = new Set([...(tag.keys || []), ...(tag.neu || [])]);
  const dazu = woerter.filter(w => w.f?.score == null && !schon.has(w.key)).slice(0, ziel.n).map(w => w.key);
  if (!dazu.length && !ueben.length) return tag;
  return { ...tag, keys: [...tag.keys, ...dazu], neu: [...(tag.neu || []), ...dazu], vorgezogen: (tag.vorgezogen || 0) + dazu.length,
    vorher, vor: [...(tag.vor || []), { datum: ziel.datum, keys: dazu, ueben, zeit: jetzt }] };
}
// 511: neue Wörter in fester, gemischter Reihenfolge (je Ordner gleich, damit die Auswahl nicht bei jedem Neuberechnen wechselt)
export function gemischt(woerter, startwert) {
  const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  return woerter.map(w => [h(startwert + "|" + w.key), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
export const minutenFuer = n => Math.max(1, Math.round(n * SEK_JE_WORT / 60));
