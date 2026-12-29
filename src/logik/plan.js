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
// 697: Anteil neuer Wörter (plan.neuAnteil, 10 … 100 %; ohne: nach Anteil gemischt wie bisher). So viel Prozent der Tagesaufgabe sind neu, solange es neue
//     gibt; zu wenig neue → der Rest sind Wiederholungen, zu wenig Wiederholungen → mehr neue. Die Wörter der nächsten Schulaufgabe gehen weiter vor.
//     Ohne Wunschmenge: so viele neue, dass der Anteil stimmt, mindestens die gleichmäßige Rate. plan.neuHeute = { datum, keys }: heute schon abgefragte
//     neue Wörter, wenn die Tagesaufgabe neu bestimmt wird (zählen beim Anteil mit)
// Plan-Daten am Schulordner: plan: { menge?, neuAnteil?, neuHeute?, freiWochentage: [0 … 6], tage: { "JJJJ-MM-TT": { frei } | { lern } }, tag: { datum, keys, neu, fertig?, vor?: [{ datum, keys, zeit, alt? }], vorher?: [{ datum, neu, arbeit, wdh, keys }] } }
// 568: Vorziehen holt den nächsten Lerntag komplett (vor[].keys, zählen heute zusätzlich; erledigt = seit zeit abgefragt). Bis „Fertig für
// heute“ zeigen die übrigen Tage den Vorher-Stand, die vorgezogenen sind leer; „Fertig“ rechnet Offenes auf die kommenden Tage zurück.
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
const artKurz = a => a === "neu" ? "n" : a === "arbeit" ? "a" : "w";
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
  const anteil = plan?.neuAnteil > 0 ? Math.min(100, plan.neuAnteil) / 100 : null;   // 697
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
  const roh = plan?.tag?.datum === heute ? tagNorm(plan.tag) : null;   // heute festgehaltene Tagesaufgabe
  const gespeichert = roh && mitGeuebtem(roh, woerter, heute, mengeAm(heute), test && heute < test.termin ? fokus : undefined);   // 696: im normalen Quiz Geübtes zählt mit
  const geuebt = new Set(woerter.filter(w => heuteAbgefragt(w.f, heute) && !(roh && (roh.keys.includes(w.key) || roh.vor?.some(v => v.keys.includes(w.key))))).map(w => w.key));
  const fertig = !!gespeichert?.fertig;   // 568: Tag abgeschlossen – Offenes gilt nicht als erledigt, es kommt an den nächsten Tagen
  const heuteNeu = new Set(fertig ? [] : [...(gespeichert?.neu || []), ...(gespeichert?.vor || []).flatMap(v => v.keys)]);
  const neuPool = woerter.filter(w => zust.get(w.key).score == null && !heuteNeu.has(w.key)).map(w => w.key)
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
    // 696: heute schon frei Geübtes ist erledigt und nimmt der Wunschmenge Platz weg
    if (istHeute) for (const k of geuebt) art.set(k, (zust.get(k).score ?? 0) >= SCHWELLE ? "faellig" : "arbeit");
    for (const [k, z] of zust) {
      if (z.score == null || (istHeute && geuebt.has(k))) continue;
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
      const neuSchon = istHeute && anteil && plan.neuHeute?.datum === heute ? plan.neuHeute.keys.filter(k => geuebt.has(k)).length : 0;
      const mische = (g, neuListe, mind = 0) => {   // nach Anteil; neue mindestens mind (Termin gewinnt)
        const frei = Math.max(0, platz), wdhN = g.arbeit.length + g.faellig.length;
        let [nA, nF, nN] = anteile(frei, [g.arbeit.length, g.faellig.length, neuListe.length]);
        if (anteil) {   // 697: der eingestellte Anteil; was die eine Seite nicht füllt, füllt die andere
          nN = Math.min(neuListe.length, frei, Math.max(frei - wdhN, Math.round(anteil * mengeAm(d)) - neuSchon - neuHeute.length, 0));
          [nA, nF] = anteile(frei - nN, [g.arbeit.length, g.faellig.length]);
        }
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
    } else neuHeute = neuPool.splice(0, Math.max(0, noetigAm(d), !anteil ? 0 : anteil >= 1 ? neuPool.length : Math.ceil(art.size * anteil / (1 - anteil) - 1e-9)));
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
    if (menge && tag.gesamt > menge && !tag.probe) tag.ueber = true;   // 526: die Generalprobe fragt absichtlich alle ab (566: ohne Vorgezogenes)
    tag.arten = keys.map(k => artKurz(art.get(k))).join("");   // 698: n neu, a in Arbeit, w wiederholen – je Wort ein Buchstabe
    tag.keys = keys;   // 568: auch an den kommenden Tagen – Vorziehen holt genau diese Wörter
    // Wirkung (angenommen: erledigt und richtig); heute schon Abgefragtes steht schon im Lernstand; 568: nach „Fertig“ nichts Offenes
    const wirkung = keys.filter(k => !(istHeute && (heuteAbgefragt(fVon.get(k), heute) || fertig))), artVon = new Map(art);
    if (istHeute) {
      tag.erledigt = keys.filter(k => heuteAbgefragt(fVon.get(k), heute)).length;
      const offen = { neu: 0, arbeit: 0, wdh: 0 }, zaehle = a => { offen[a === "neu" || a === "arbeit" ? a : "wdh"]++; };
      keys.forEach(k => { if (!heuteAbgefragt(fVon.get(k), heute)) zaehle(art.get(k)); });
      // 568: vorgezogene Tage zählen heute mit – erledigt, sobald seit dem Vorziehen abgefragt
      const drin = new Set(wirkung);
      for (const v of gespeichert?.vor || []) for (const k of v.keys) {
        const z = zust.get(k);
        if (!z) continue;
        const a = z.score == null ? "neu" : z.score < SCHWELLE ? "arbeit" : "faellig";
        tag.gesamt++; tag.n[a]++;
        if (!nochmalOffen(fVon.get(k), v.zeit)) { tag.erledigt++; continue; }
        zaehle(a);
        if (!fertig && !drin.has(k)) { drin.add(k); wirkung.push(k); artVon.set(k, a); }
      }
      tag.offen = offen; tag.gesamtOhneVor = keys.length; tag.fertig = fertig;
    }
    for (const k of wirkung) {
      const z = zust.get(k), a = artVon.get(k);
      z.zuletzt = d;
      if (a === "neu" || a === "arbeit") {
        z.score = z.score == null || z.score < 0 ? (z.score == null ? 1 : 0) : z.score + 1;
        if (z.score >= SCHWELLE) { z.score = SCHWELLE; z.stufe = 1; z.seit = d; }
      } else if (a === "faellig") { z.stufe = Math.min(MAX_STUFE, (z.stufe || 1) + 1); z.score = SCHWELLE + z.stufe - 1; z.seit = d; }
      else { aufgefrischt.add(k); if (regeln?.neustart) z.seit = d; }
    }
  }
  const sicht = tage.filter(t => t.datum <= ende);
  // 696: was erst nach den gerechneten Tagen fällig wird, nach Tagen – damit Vorziehen immer die nächsten Wörter findet, egal wie weit weg
  const nachEnde = tagVerschieben(tage[tage.length - 1]?.datum || heute, 1), fern = new Map();
  for (const [k, z] of zust) { if (z.score == null || z.score < SCHWELLE) continue; const ab = faelligAb(z); if (!ab) continue; const d = ab < nachEnde ? nachEnde : ab; if (!fern.has(d)) fern.set(d, []); fern.get(d).push(k); }
  const spaeter = [...fern].sort((a, b) => a[0].localeCompare(b[0])).map(([datum, keys]) => ({ datum, keys }));
  const braucht = Math.max(0, ...sicht.filter(t => t.ueber && t.lerntag).map(t => t.gesamtOhneVor ?? t.gesamt)) || null;   // 526: so viele bräuchte der Termin am vollsten Tag
  return { tage: sicht, heute: sicht[0], ziel, phase, probeTag, menge, neuAnteil: anteil ? Math.round(anteil * 100) : null, braucht, neuBis: neuPool.length ? null : neuBis, spaeter, heuteTag: gespeichert };
}

/**
 * 696: heute im normalen Quiz geübte Wörter des Schulordners, die nicht auf der Tagesliste stehen, kommen als erledigt dazu. Mit Wunschmenge machen
 * sie ebenso viele noch offene Wörter frei (30 am Tag, 10 frei geübt → noch 20); die rücken auf die nächsten Tage. schutz = Wörter, die bleiben (Schulaufgabe).
 * 697: zuerst weichen Wiederholungen, die neuen Wörter erst zuletzt.
 */
export function mitGeuebtem(tag, woerter, heute, menge = null, schutz = new Set()) {
  const drin = new Set([...tag.keys, ...(tag.vor || []).flatMap(v => v.keys)]), dazu = woerter.filter(w => !drin.has(w.key) && heuteAbgefragt(w.f, heute)).map(w => w.key);
  if (!dazu.length) return tag;
  const fVon = new Map(woerter.map(w => [w.key, w.f])), zuviel = menge ? Math.min(dazu.length, Math.max(0, tag.keys.length + dazu.length - menge)) : 0;
  const nie = new Set(tag.neu || []), kann = zuviel ? tag.keys.filter(k => fVon.has(k) && !heuteAbgefragt(fVon.get(k), heute) && !schutz.has(k)) : [];
  const weg = new Set(zuviel ? [...kann.filter(k => nie.has(k)), ...kann.filter(k => !nie.has(k))].slice(-zuviel) : []);
  return { ...tag, keys: [...tag.keys.filter(k => !weg.has(k)), ...dazu], neu: (tag.neu || []).filter(k => !weg.has(k)) };
}
// 697: Tagesaufgabe verwerfen (Menge, Anteil oder freie Tage geändert) – heute schon abgefragte neue Wörter bleiben für den Anteil gemerkt
export function ohneTag({ tag, ...plan }) {
  if (!tag?.neu?.length) return plan;
  const alt = plan.neuHeute?.datum === tag.datum ? plan.neuHeute.keys : [];
  return { ...plan, neuHeute: { datum: tag.datum, keys: [...new Set([...alt, ...tag.neu])] } };
}
// Tagesaufgabe festhalten (beim ersten Start des Tages): die Wörter von heute; neu = die noch nie abgefragten darunter
export function tagFesthalten(ergebnis, woerter, heute, alt = null) {
  if (alt?.datum === heute) return ergebnis.heuteTag || tagNorm(alt);
  const keys = [...(ergebnis.tage[0]?.keys || [])], nie = new Set(woerter.filter(w => w.f?.score == null).map(w => w.key));
  return { datum: heute, keys, neu: keys.filter(k => nie.has(k)) };
}
// 568: altes Format (510/512: vorgezogene Wörter in keys, Übe-Wörter in vor[].ueben) auf das neue umstellen
export function tagNorm(tag) {
  if (!tag?.vor?.some(v => v.ueben)) return tag;
  const vorKeys = new Set(tag.vor.flatMap(v => v.keys || []));
  const { vorher: _v, vorgezogen: _g, ...rest } = tag;
  return { ...rest, keys: (tag.keys || []).filter(k => !vorKeys.has(k)), neu: (tag.neu || []).filter(k => !vorKeys.has(k)),
    vor: tag.vor.map(v => ({ datum: v.datum, keys: [...new Set([...(v.keys || []), ...(v.ueben || [])])], zeit: v.zeit || "" })) };
}
// 510/568: Vorher-Stand der kommenden Lerntage (beim Vorziehen festgehalten) – bis „Fertig für heute“ zeigen die übrigen Tage diesen
// Stand, die vorgezogenen sind leer; keys = genau die Wörter, die das Vorziehen des Tages holt
export function vorherStand(ergebnis) {
  return ergebnis.tage.slice(1).filter(t => t.lerntag)
    .map(t => ({ datum: t.datum, neu: t.n.neu, arbeit: t.n.arbeit, wdh: t.n.faellig + t.n.auffrischen + t.n.probe, keys: t.keys || [], arten: t.arten || "" }));
}
// 568: was „<Tag> vorziehen“ holt – den nächsten noch nicht vorgezogenen Lerntag komplett (neu, üben, wiederholen), ohne Wörter,
// die heute noch offen oder schon vorgezogen sind (heute schon abgefragte dürfen ein zweites Mal) → { datum, keys, vorher } oder null.
// Nach „Fertig für heute“ gilt ein neuer Vorher-Stand (die früheren Vorzieh-Einträge werden alt)
export function vorziehWahl(ergebnis, woerter, tag, heute = tagIso()) {
  const neuStand = !tag?.vorher || !!tag.fertig || !tag.vorher.every(v => v.keys);
  const vorher = neuStand ? vorherStand(ergebnis) : tag.vorher;
  const fVon = new Map(woerter.map(w => [w.key, w.f]));
  const schonTage = new Set(neuStand ? [] : (tag?.vor || []).filter(v => !v.alt && !v.teil).map(v => v.datum));   // 698: nur zum Teil geholte Tage (teil) haben noch etwas
  const weg = new Set([...(tag?.vor || []).flatMap(v => v.keys), ...(tag?.keys || []).filter(k => !heuteAbgefragt(fVon.get(k), heute))]);
  for (const v of vorher) {
    if (schonTage.has(v.datum)) continue;
    const keys = v.keys.filter(k => fVon.has(k) && !weg.has(k));
    if (keys.length) return { datum: v.datum, keys, vorher };
  }
  for (const s of ergebnis.spaeter || []) {   // 696: in den nächsten Wochen steht nichts mehr an
    const keys = schonTage.has(s.datum) ? [] : s.keys.filter(k => fVon.has(k) && !weg.has(k) && !heuteAbgefragt(fVon.get(k), heute));
    if (keys.length) return { datum: s.datum, keys, vorher };
  }
  return null;
}
export function vorziehen(ergebnis, woerter, tag, heute = tagIso(), jetzt = new Date().toISOString()) {
  tag = tagNorm(tag);
  const w = vorziehWahl(ergebnis, woerter, tag, heute);
  if (!w) return tag;
  const neuStand = w.vorher !== tag.vorher;
  const { fertig: _f, ...rest } = tag;   // 571: Vorziehen öffnet einen abgeschlossenen Tag wieder
  return { ...rest, vorher: w.vorher, vor: [...(tag.vor || []).map(v => neuStand && !v.alt ? { ...v, alt: true } : v), { datum: w.datum, keys: w.keys, zeit: jetzt }] };
}
/** 698: was von einem Tag des Vorher-Stands noch übrig ist, wenn man daraus Wörter geholt hat → { neu, arbeit, wdh, keys }; null = Aufteilung unbekannt (alter Stand) */
export function restTag(v, vor) {
  if (!v.keys || v.arten?.length !== v.keys.length) return null;
  const weg = new Set((vor || []).filter(x => !x.alt && x.datum === v.datum).flatMap(x => x.keys)), r = { neu: 0, arbeit: 0, wdh: 0, keys: [] };
  v.keys.forEach((k, i) => { if (weg.has(k)) return; r.keys.push(k); r[{ n: "neu", a: "arbeit", w: "wdh" }[v.arten[i]]]++; });
  return r;
}
/**
 * 698: nach dem Tagesziel eine selbst gewählte Zahl Wörter dazunehmen. Sie kommen aus den nächsten Tagen (der Reihe nach), zuerst solche, die heute noch
 * nicht dran waren. anteil (0 … 1) = eingestellter Anteil neuer Wörter, sonst so gemischt, wie sie anstehen.
 * → { eintraege: [{ datum, keys }], neu, wdh, anzahl, verfuegbar, vorher }
 */
export function mehrWahl(ergebnis, woerter, tag, anzahl, heute = tagIso(), anteil = null) {
  const neuStand = !tag?.vorher || !!tag.fertig || !tag.vorher.every(v => v.keys && v.arten?.length === v.keys.length), vorher = neuStand ? vorherStand(ergebnis) : tag.vorher;
  const fVon = new Map(woerter.map(w => [w.key, w.f])), ganz = new Set(neuStand ? [] : (tag?.vor || []).filter(v => !v.alt && !v.teil).map(v => v.datum));
  const weg = new Set([...(tag?.vor || []).flatMap(v => v.keys), ...(tag?.keys || []).filter(k => !heuteAbgefragt(fVon.get(k), heute))]), da = [];
  for (const v of [...vorher.filter(v => !ganz.has(v.datum)), ...(ergebnis.spaeter || []).filter(v => !ganz.has(v.datum))]) v.keys.forEach((k, i) => { if (!fVon.has(k) || weg.has(k)) return; weg.add(k); da.push({ k, datum: v.datum, neu: v.arten?.[i] === "n" && fVon.get(k)?.score == null, frisch: !heuteAbgefragt(fVon.get(k), heute) }); });
  const l = [...da.filter(x => x.frisch), ...da.filter(x => !x.frisch)], N = Math.max(0, Math.min(anzahl, l.length)), neue = l.filter(x => x.neu), rest = l.filter(x => !x.neu);
  const soll = anteil ? Math.round(N * anteil) : l.slice(0, N).filter(x => x.neu).length, nNeu = Math.min(neue.length, N, Math.max(soll, N - rest.length)), wahl = new Set([...neue.slice(0, nNeu), ...rest.slice(0, N - nNeu)]), jeTag = new Map();
  for (const x of da) if (wahl.has(x)) jeTag.set(x.datum, [...(jeTag.get(x.datum) || []), x.k]);
  return { eintraege: [...jeTag].map(([datum, keys]) => ({ datum, keys })), neu: nNeu, wdh: N - nNeu, anzahl: N, verfuegbar: l.length, vorher };
}
export function mehrNehmen(ergebnis, woerter, tag, anzahl, heute = tagIso(), anteil = null, jetzt = new Date().toISOString()) {
  tag = tagNorm(tag); const w = mehrWahl(ergebnis, woerter, tag, anzahl, heute, anteil); if (!w.anzahl) return tag;
  const neuStand = w.vorher !== tag.vorher, { fertig: _f, ...rest } = tag;
  return { ...rest, vorher: w.vorher, vor: [...(tag.vor || []).map(v => neuStand && !v.alt ? { ...v, alt: true } : v), ...w.eintraege.map(e => ({ ...e, zeit: jetzt, teil: true }))] };
}
/** 698: { ziel, getan } eines festgehaltenen Tages – getan zählt auch, was heute ein zweites Mal geübt wurde */
export function tagStand(tag, woerter, heute = tagIso()) {
  if (tag?.datum !== heute) return null; const t = tagNorm(tag), da = new Set(woerter.map(w => w.key)), alle = (t.keys || []).filter(k => da.has(k)).length + (t.vor || []).reduce((s, v) => s + v.keys.filter(k => da.has(k)).length, 0);
  const fVon = new Map(woerter.map(w => [w.key, w.f])), offen = (t.keys || []).filter(k => fVon.has(k) && !heuteAbgefragt(fVon.get(k), heute)).length + (t.vor || []).reduce((s, v) => s + v.keys.filter(k => fVon.has(k) && nochmalOffen(fVon.get(k), v.zeit)).length, 0);
  return { ziel: (t.keys || []).length, getan: alle - offen };
}
// 568: heute noch offene Wörter der Tagesaufgabe (festgehaltene, dann vorgezogene) – für „Weiter ▶“ und den Lernknopf
export function offeneKeys(tag, woerter, heute = tagIso()) {
  const fVon = new Map(woerter.map(w => [w.key, w.f])), t = tagNorm(tag);
  return [...new Set([...(t?.keys || []).filter(k => fVon.has(k) && !heuteAbgefragt(fVon.get(k), heute)),
    ...(t?.vor || []).flatMap(v => v.keys.filter(k => fVon.has(k) && nochmalOffen(fVon.get(k), v.zeit)))])];
}
// 511: neue Wörter in fester, gemischter Reihenfolge (je Ordner gleich, damit die Auswahl nicht bei jedem Neuberechnen wechselt)
export function gemischt(woerter, startwert) {
  const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  return woerter.map(w => [h(startwert + "|" + w.key), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
export const minutenFuer = n => Math.max(1, Math.round(n * SEK_JE_WORT / 60));
