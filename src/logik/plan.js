// 503 Schritt 3: Tagesplan des Schulordners.
// Schulwissen = alle Wörter der Aufgegeben-Quiz (jedes einmal, ältere Aufgaben zuerst). Je Lerntag eine Tagesaufgabe aus
//  · fällig      – gelernte Wörter, deren Abstand um ist (wie überall, ggf. ab ⅔)
//  · in Arbeit   – schon begonnene, noch nicht gelernte Wörter (jeden Lerntag, bis sie gelernt sind)
//  · neu         – noch nie abgefragte Wörter, gleichmäßig verteilt bis zum Zieltag
//  · auffrischen – vor einer Schulaufgabe: die Wörter des Schwerpunkts, gleichmäßig auf die letzten n Lerntage verteilt
//  · Generalprobe – am letzten Lerntag vor dem Termin alle Wörter des Schwerpunkts
// Die kommenden Tage sind eine Schätzung: angenommen, jede Tagesaufgabe wird erledigt und richtig beantwortet
// (neu → 1, jeden Lerntag +1, ab 3 gelernt; fällig → eine Stufe höher). Ein Wort zählt je Tag einmal (Tagessperre).
// 518: Ziel der neuen Wörter je Aufgabe fest – Datum der Aufgabe + 7 Lerntage (nicht jeden Tag neu ab heute).
// 526/529: Wunschmenge (plan.menge): so viele Wörter am Tag (neu + üben + wiederholen) – möglichst jeden Lerntag erreicht:
//  1. bis zum Termin zuerst die Wörter der nächsten Schulaufgabe: üben, fällige, auffrischen, Generalprobe und so viele neue, wie
//     Platz ist – mindestens so viele, wie der Termin braucht (Termin gewinnt: mehr als die Menge → ueber, erg.braucht)
//  2. die übrigen nach Anteil gemischt: üben, fällig und neu je etwa so viel, wie ansteht (keine Gruppe hat Vorrang, Übe-Tage
//     müssen nicht zusammenhängen – der Rest kommt an den nächsten Tagen)
// 556: reicht die Menge bis zum Termin nicht, rechnet der Plan mit der kleinsten gleichmäßigen Menge, die reicht (erg.braucht) –
//     statt alles auf den ersten Tag zu legen; die übrigen Wörter bekommen bis zum Termin weiter nur die Wunschmenge
//  3. 550: steht nichts mehr an, bleibt der Tag unter der Menge – keine früheren Wiederholungen zum Auffüllen
// Ohne Schulaufgabe sind alle Wörter gleich wichtig (ältere Aufgaben zuerst). Ohne Höchstmenge: alles, neue nach ihrem Ziel.
// Plan-Daten am Schulordner: plan: { menge?, freiWochentage: [0 … 6], tage: { "JJJJ-MM-TT": { frei } | { lern } }, tag: { datum, keys, neu, fertig?, vorgezogen?, vor?: [{ datum, keys, ueben?, zeit? }], vorher?: [{ datum, neu, arbeit, wdh }] } }
import { eintragDatum, istAufgabe, istTest, isoZuDatum, schwerpunktKeys, tagIso, tagVerschieben } from "./schule.js";

const SCHWELLE = 3, MAX_STUFE = 4;
export const PLAN_OHNE_TEST_LERNTAGE = 7;   // ohne Schulaufgabe: die neuen Wörter einer Aufgabe in 7 Lerntagen ab ihrem Datum
export const PLAN_SICHT_MAX = 45;           // so weit rechnet der Plan höchstens voraus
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
// 526: festgelegte Tage nur noch Lerntag/frei (frühere „neu: n“ je Tag gelten nicht mehr)
const festTag = (iso, plan) => { const t = plan?.tage?.[iso]; return !!(t?.frei || t?.lern || (t && "neu" in t)); };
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
 * woerter: [{ key, f, datum? }] (f = fortschritt, datum = Tag der frühesten Aufgabe mit dem Wort; ohne: heute), heute: "JJJJ-MM-TT", plan: Plan-Daten des Ordners, tests: kommendeTests(…),
 * regeln: { intervalle: [3, 10, 30, 60], faktor: 1 | ⅔, neustart }, bis: letzter Tag (sonst Termin bzw. 13 Tage)
 * → { tage: [{ datum, lerntag, fest, frei, test, phase, probe, n: { faellig, arbeit, neu, auffrischen, probe }, gesamt, erledigt, keys?, ueber? }], heute,
 *     menge, neuBis (letzter Tag mit neuen Wörtern, null = keine bzw. später als PLAN_SICHT_MAX) }
 */
// 529: platz nach Anteil auf die Gruppen verteilen (größte Reste zuerst); passt alles, bekommt jede Gruppe alles
export function anteile(platz, zahlen) {
  const summe = zahlen.reduce((x, y) => x + y, 0);
  if (summe <= platz) return [...zahlen];
  const roh = zahlen.map(n => n * platz / summe), erg = roh.map(Math.floor);
  let rest = platz - erg.reduce((x, y) => x + y, 0);
  roh.map((r, i) => [r - erg[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).forEach(([, i]) => { if (rest > 0 && erg[i] < zahlen[i]) { erg[i]++; rest--; } });
  return erg;
}
export function planBerechnen(args) {
  const erg = planKern(args, null), test = args.tests?.[0];
  if (!erg.menge || !test) return erg;
  // 556: zu voll = ein Lerntag vor dem Termin über m (Generalprobe zählt nicht, heute festgehaltene Aufgabe auch nicht)
  const fest = args.plan?.tag?.datum === args.heute;
  const zuViel = (e, m) => e.tage.some(t => t.lerntag && !t.probe && t.datum < test.termin && !(fest && t.datum === args.heute) && t.gesamt > m);
  if (!zuViel(erg, erg.menge)) return erg;
  let lo = erg.menge, hi = Math.max(erg.menge + 1, args.woerter.length * (SCHWELLE + 1)), best = null;
  while (lo + 1 < hi) { const m = (lo + hi) >> 1, e = planKern(args, m); if (zuViel(e, m)) lo = m; else { hi = m; best = e; } }
  best = best || planKern(args, hi);
  return { ...best, braucht: hi, mengeVorTermin: hi };
}
function planKern({ woerter, heute, plan = {}, tests = [], regeln, bis = null }, mVor) {
  const I = regeln?.intervalle?.length ? regeln.intervalle : [3, 10, 30, 60], fak = regeln?.faktor || 1;
  const faelligAb = z => z.seit ? tagVerschieben(z.seit, Math.max(1, Math.ceil(I[Math.min(z.stufe, I.length) - 1] * fak))) : null;
  const test = tests[0] || null;
  let ende = bis || (tests.length ? tests[tests.length - 1].termin : tagVerschieben(heute, 13));
  if (ende < tagVerschieben(heute, 6)) ende = tagVerschieben(heute, 6);
  if (ende > tagVerschieben(heute, PLAN_SICHT_MAX)) ende = tagVerschieben(heute, PLAN_SICHT_MAX);
  const menge = plan?.menge > 0 ? plan.menge : null;
  const mengeAm = d => mVor && test && d < test.termin ? mVor : menge;   // 556: bis zum Termin ggf. die gleichmäßige Menge
  // Auffrisch-Phase und Generalprobe der nächsten Schulaufgabe; Zieltag für neue Wörter: 2 Lerntage vor der Phase (damit sie bis dahin gelernt sind)
  const phase = test ? lerntageVor(test.termin, test.auffrischen, plan, heute) : [];
  const probeTag = test?.generalprobe ? lerntageVor(test.termin, 1, plan, heute)[0] || null : null;
  let ziel;
  if (test) {
    const vor = lerntageVor(phase[0] || test.termin, 2, plan, heute);
    ziel = vor.length === 2 ? vor[0] : vor[0] || (phase[0] || heute);
    if (ziel < heute) ziel = heute;
    // 556: lässt die Auffrisch-Phase kaum Zeit (weniger als 3 Lerntage für die neuen), dürfen sie bis zum drittletzten Lerntag vor dem Termin beginnen
    const spaetest = lerntageVor(test.termin, SCHWELLE, plan, heute)[0];
    let bisZiel = 0;
    for (let x = heute; x <= ziel; x = tagVerschieben(x, 1)) if (istLerntag(x, plan)) bisZiel++;
    if (bisZiel < SCHWELLE && spaetest && spaetest > ziel) ziel = spaetest;
  } else ziel = nterLerntag(heute, PLAN_OHNE_TEST_LERNTAGE, plan);
  const fokus = new Set(test?.keys || []);
  const vorTest = d => !!test && d < test.termin;   // 526: bis zum Termin haben die Wörter der Schulaufgabe Vorrang
  // 518: Ziel je Wort – Wörter der Schulaufgabe: deren Zieltag (526: nur diese), sonst fest ab dem Tag der Aufgabe (vergangene Ziele: heute)
  const zielVon = new Map(woerter.map(w => {
    const z = test && fokus.has(w.key) ? ziel : nterLerntag(w.datum && w.datum < heute ? w.datum : heute, PLAN_OHNE_TEST_LERNTAGE, plan);
    return [w.key, z < heute ? heute : z];
  }));

  const zust = new Map(woerter.map(w => [w.key, zustandAus(w.f)]));
  const fVon = new Map(woerter.map(w => [w.key, w.f]));
  for (const w of woerter) zust.get(w.key).zuletzt = w.f?.letzteAbfrage ? tagIso(Date.parse(w.f.letzteAbfrage)) : "";   // 529: zuletzt abgefragt
  const gespeichert = plan?.tag?.datum === heute ? plan.tag : null;   // heute festgehaltene Tagesaufgabe
  const neuPool = woerter.filter(w => zust.get(w.key).score == null && !(gespeichert?.neu || []).includes(w.key)).map(w => w.key)
    .sort((a, b) => (test ? +fokus.has(b) - +fokus.has(a) : 0) || zielVon.get(a).localeCompare(zielVon.get(b)));   // 526: Schulaufgabe zuerst; früheres Ziel zuerst (stabil: sonst Reihenfolge der Aufgaben)
  // nötige neue Wörter am Tag d: über alle Ziele D die gleichmäßige Rate bis D, die größte gilt (nurFokus: nur die der Schulaufgabe)
  const noetigAm = (d, nurFokus = false) => {
    const pool = nurFokus ? neuPool.filter(k => fokus.has(k)) : neuPool;
    let q = 0;
    for (const D of [...new Set(pool.map(k => zielVon.get(k)))]) {
      const rest = pool.filter(k => zielVon.get(k) <= D).length;
      if (D < d) { q = Math.max(q, rest); continue; }
      let lt = 0;
      for (let x = d; x <= D; x = tagVerschieben(x, 1)) if (istLerntag(x, plan)) lt++;
      // 529: mit Wunschmenge nur so viele, wie die übrigen Lerntage bis zum Ziel (je höchstens die Menge) nicht mehr schaffen
      const m = mengeAm(d);
      q = Math.max(q, m ? rest - (lt - 1) * m : Math.ceil(rest / Math.max(1, lt)));
    }
    return Math.max(0, q);
  };
  let neuBis = null;
  const aufgefrischt = new Set();
  const tage = [];

  // mit Wunschmenge weiter rechnen, bis alle neuen Wörter eingeführt sind (gezeigt werden die Tage bis ende)
  const rechenEnde = menge ? tagVerschieben(heute, PLAN_SICHT_MAX) : ende;
  for (let d = heute; d <= ende || (d <= rechenEnde && neuPool.length); d = tagVerschieben(d, 1)) {
    const tag = { datum: d, lerntag: istLerntag(d, plan), fest: festTag(d, plan), frei: !istLerntag(d, plan), test: tests.find(t => t.termin === d)?.art || null,
      phase: phase.includes(d), probe: d === probeTag, n: { faellig: 0, arbeit: 0, neu: 0, auffrischen: 0, probe: 0 }, gesamt: 0, erledigt: 0 };
    tage.push(tag);
    if (!tag.lerntag) continue;
    const art = new Map();   // key → Kategorie (je Wort eine)
    const istHeute = d === heute;
    // 529: Wunschmenge – jeder Lerntag möglichst bis zur Menge; bis zum Termin zuerst die Wörter der Schulaufgabe, die übrigen
    // nach Anteil gemischt (üben, fällig, neu je etwa so viel, wie ansteht – keine Gruppe hat Vorrang), Rest mit früheren Wiederholungen
    const gruppen = { arbeit: [], faellig: [] }, fokusG = { arbeit: [], faellig: [] };   // übrige bzw. Wörter der Schulaufgabe
    for (const [k, z] of zust) {
      if (z.score == null) continue;
      let a = null, ab = "";
      if (z.score >= SCHWELLE) { ab = faelligAb(z); if (ab && ab <= d) a = "faellig"; }
      else a = "arbeit";
      if (!a) continue;
      if (!menge) art.set(k, a);
      else (vorTest(d) && fokus.has(k) ? fokusG : gruppen)[a].push({ k, s: a === "arbeit" ? z.zuletzt : ab });
    }
    for (const g of [gruppen, fokusG]) { g.arbeit.sort((x, y) => x.s.localeCompare(y.s)); g.faellig.sort((x, y) => x.s.localeCompare(y.s)); }   // am längsten nicht geübte bzw. fällige zuerst
    if (tag.probe) for (const a of ["arbeit", "faellig"]) fokusG[a].splice(0).forEach(x => art.set(x.k, a));   // Generalprobe: alle Wörter der Schulaufgabe
    const inFokusG = new Set([...fokusG.arbeit, ...fokusG.faellig].map(x => x.k));
    // Auffrischen (Schwerpunkt, gelernt, nicht fällig) – vor den neuen, damit die Wunschmenge sie mitzählt
    if (tag.phase) {
      const offen = [...fokus].filter(k => !art.has(k) && !inFokusG.has(k) && !aufgefrischt.has(k) && (zust.get(k)?.score ?? -1) >= SCHWELLE);
      const rest = phase.filter(x => x >= d).length;
      offen.slice(0, Math.ceil(offen.length / Math.max(1, rest))).forEach(k => art.set(k, "auffrischen"));
    }
    const probeN = menge && tag.probe ? [...fokus].filter(k => !art.has(k) && zust.has(k) && zust.get(k).score != null).length : 0;
    // neue Wörter
    let neuHeute;
    if (istHeute && gespeichert) neuHeute = gespeichert.neu || [];
    else if (menge) {
      let platz = mengeAm(d) - art.size - probeN;
      neuHeute = [];
      const mische = (g, neuListe, mind = 0) => {   // nach Anteil; neue mindestens mind (Termin gewinnt)
        const [nA, nF, nN] = anteile(Math.max(0, platz), [g.arbeit.length, g.faellig.length, neuListe.length]);
        const nNeu = Math.min(neuListe.length, Math.max(nN, mind));
        g.arbeit.slice(0, nA).forEach(x => art.set(x.k, "arbeit"));
        g.faellig.slice(0, nF).forEach(x => art.set(x.k, "faellig"));
        neuHeute.push(...neuListe.slice(0, nNeu));
        platz -= nA + nF + nNeu;
      };
      // Schulaufgabe zuerst (die Generalprobe fragt ohnehin alle ihre Wörter ab), dann die übrigen
      if (vorTest(d) && !tag.probe) {
        // Termin gewinnt: angefangene Wörter der Schulaufgabe, deren Übe-Schritte die Lerntage bis zum Termin sonst nicht mehr schaffen
        let lt = 0;
        for (let x = d; x < test.termin; x = tagVerschieben(x, 1)) if (istLerntag(x, plan)) lt++;
        fokusG.arbeit = fokusG.arbeit.filter(x => {
          const z = zust.get(x.k), schritte = z.score < 0 ? SCHWELLE + 1 : SCHWELLE - z.score;
          if (schritte < lt) return true;
          art.set(x.k, "arbeit"); platz--; return false;
        });
        mische(fokusG, neuPool.filter(k => fokus.has(k)), noetigAm(d, true));
        if (mengeAm(d) > menge) platz = Math.max(0, platz - (mengeAm(d) - menge));   // 556: die übrigen nur im Rahmen der Wunschmenge
      }
      mische(gruppen, neuPool.filter(k => !(vorTest(d) && fokus.has(k))));
      const weg = new Set(neuHeute);
      for (let i = neuPool.length - 1; i >= 0; i--) if (weg.has(neuPool[i])) neuPool.splice(i, 1);
    } else neuHeute = neuPool.splice(0, Math.max(0, noetigAm(d)));
    neuHeute.forEach(k => { if (!art.has(k)) art.set(k, "neu"); });
    if (neuHeute.length) neuBis = d;
    // 550: kein Auffüllen mit früheren Wiederholungen mehr (529 Regel 3 entfällt) – viel lernen nur, wenn viel ansteht
    // Generalprobe
    if (tag.probe) [...fokus].forEach(k => { if (!art.has(k) && zust.has(k)) art.set(k, "probe"); });
    // heute: festgehaltene Liste gilt (zusätzliche Wörter der Schätzung nur, wenn noch nichts festgehalten ist)
    let keys = [...art.keys()];
    if (istHeute && gespeichert) {
      keys = gespeichert.keys.filter(k => zust.has(k));
      keys.forEach(k => { if (!art.has(k)) art.set(k, zust.get(k).score == null ? "neu" : "arbeit"); });
    }
    keys.forEach(k => { tag.n[art.get(k)]++; });
    tag.gesamt = keys.length;
    if (menge && tag.gesamt > menge && !tag.probe) tag.ueber = true;   // 526: die Generalprobe fragt absichtlich alle ab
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
      z.zuletzt = d;
      if (a === "neu" || a === "arbeit") {
        z.score = z.score == null || z.score < 0 ? (z.score == null ? 1 : 0) : z.score + 1;
        if (z.score >= SCHWELLE) { z.score = SCHWELLE; z.stufe = 1; z.seit = d; }
      } else if (a === "faellig") { z.stufe = Math.min(MAX_STUFE, (z.stufe || 1) + 1); z.score = SCHWELLE + z.stufe - 1; z.seit = d; }
      else { aufgefrischt.add(k); if (regeln?.neustart) z.seit = d; }
    }
  }
  const sicht = tage.filter(t => t.datum <= ende);
  const braucht = Math.max(0, ...sicht.filter(t => t.ueber && t.lerntag).map(t => t.gesamt)) || null;   // 526: so viele bräuchte der Termin am vollsten Tag
  return { tage: sicht, heute: sicht[0], ziel, phase, probeTag, menge, braucht, neuBis: neuPool.length ? null : neuBis };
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
// 512: Übe-Wörter, die beim Vorziehen heute noch einmal drankommen – begonnen, noch nicht gelernt und heute schon abgefragt
// (513: auch der Schritt zu „gelernt“ darf heute sein); ohne die schon vorgezogenen, noch offenen
export function uebenVorziehbar(woerter, tag, heute) {
  const fVon = new Map(woerter.map(w => [w.key, w.f])), offen = new Set();
  for (const v of tag?.vor || []) for (const k of v.ueben || []) if (nochmalOffen(fVon.get(k), v.zeit)) offen.add(k);
  return woerter.filter(w => w.f?.score != null && w.f.score < SCHWELLE && heuteAbgefragt(w.f, heute) && !offen.has(w.key)).map(w => w.key);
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
