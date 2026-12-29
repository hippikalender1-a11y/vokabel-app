// 503 Schritt 3: Tagesplan im Schulordner – Heute-Karte („Los ▶“ / „Weiter ▶“, danach „Morgen vorziehen“),
// Säulen der Tage (Höhe = Menge; frei gestrichelt mit zzz, ★ Schulaufgabe; 541: vergangene Tage blau, rollbar) und das
// Einstellen eines Tages direkt darunter (530/539: Lerntag/frei durch erneutes Antippen, jede Woche per langem Druck, „Wörter pro Tag“).
// Plan-Daten am Schulordner (ordner.plan) – siehe logik/plan.js.
import { SK, lsLesen } from "../speicher.js";
import { heuteAbgefragt, lernRegeln, wiederholTage } from "../quiz.jsx";
import { WOCHENTAG, datumKurz, isoZuDatum, relativTag, tageAb, tagIso, tagVerschieben, testArtName, woerterMitDatum } from "../logik/schule.js";
import { NSym } from "../symbole.jsx";
import { istNebula } from "../farben.js";
import { tastaturAn } from "../Tastatur.jsx";
import { PLAN_SICHT_MAX, gemischt, istLerntag, kommendeTests, mehrNehmen, mehrWahl, minutenFuer, offeneKeys, ohneTag, restTag, planBerechnen, schulwissen, tagFesthalten, tagNorm, vorziehWahl, vorziehen } from "../logik/plan.js";

// Wörter des Schulwissens mit Lernstand (herausgenommene und gelöschte fehlen); 518: datum = Tag der frühesten Aufgabe
export function planWoerter(gespeichert, ordnerId) {
  const listen = new Map(), erg = [], datum = woerterMitDatum(gespeichert, ordnerId);
  for (const key of schulwissen(gespeichert, ordnerId)) {
    const [lid, vid] = key.split("__");
    if (!listen.has(lid)) listen.set(lid, lsLesen(SK.liste(lid)));
    const v = listen.get(lid)?.vokabeln?.find(x => String(x.id) === vid);
    if (v && !v.herausgenommen) erg.push({ key, f: v.fortschritt || null, datum: datum.get(key) || null });
  }
  return erg;
}
export function planRegeln(einst) {
  return { intervalle: wiederholTage(einst), faktor: 1, neustart: true };   // 538: Abstand beginnt immer neu, kein „fällig ab ⅔“
}
// alles, was Karte und Fenster brauchen; plan = Entwurf (Tag-Fenster) oder der gespeicherte
export function planFuer(app, ordner, plan = ordner?.plan || {}, bis = null) {
  const heute = tagIso(), gespeichert = app.getSlotsData().gespeichert;
  let woerter = planWoerter(gespeichert, ordner.id);
  if (lernRegeln(app.einstellungen).planNeuZufall) woerter = gemischt(woerter, ordner.id);   // 511
  const tests = kommendeTests(gespeichert, ordner.id, heute);
  // 700: „übrige fällige warten“ – bis zur Schulaufgabe kommen nur ihre Wörter dran
  const nur = plan.nurTest && tests[0]?.keys.length ? new Set(tests[0].keys) : null, dran = nur ? woerter.filter(w => nur.has(w.key)) : woerter;
  const erg = dran.length ? planBerechnen({ woerter: dran, heute, plan, tests, bis, regeln: planRegeln(app.einstellungen) }) : null;
  return { heute, woerter, tests, plan, erg };
}
export function speicherePlan(app, ordnerId, plan) {
  const d = app.getSlotsData(), heute = tagIso();
  // Vergangenes fällt weg; 526: frühere „neu: n“ je Tag – nur „Lerntag“ bleibt (an einem freien Wochentag), sonst weg
  const tage = Object.entries(plan.tage || {}).filter(([k]) => k >= heute).map(([k, t]) => [k, t && "neu" in t ? ((plan.freiWochentage || []).includes(isoZuDatum(k).getDay()) ? { lern: true } : null) : t]).filter(([, t]) => t);
  const p = { ...plan, tage: Object.fromEntries(tage) };
  if (p.tag && p.tag.datum !== heute) delete p.tag;
  if (p.neuHeute && p.neuHeute.datum !== heute) delete p.neuHeute;
  app.setSlotsData({ ...d, ordner: (d.ordner || []).map(o => o.id === ordnerId ? { ...o, plan: p } : o) });
}

// 697: Anteil neuer Wörter in Zehnerschritten; unter 10 % = Automatisch (nach Anteil gemischt)
export const mitAnteil = ({ neuAnteil, ...plan }, schritt) => { const n = Math.min(100, (neuAnteil || 0) + schritt * 10); return n >= 10 ? { ...plan, neuAnteil: n } : plan; };

// Säulen der Tage – Teile von unten nach oben: heute erledigt (blau) | neu (537: Farbe „Gewusst“) | üben | wiederholen
const TEIL_ORDNUNG = ["erledigt", "neu", "ueben", "wdh"];
// n Wörter nach Anteil auf die Gruppen verteilen (Rest an die größten)
function aufteilen(n, mengen) {
  const s = mengen.reduce((a, x) => a + x, 0);
  if (!s || n <= 0) return mengen.map(() => 0);
  const erg = mengen.map(x => Math.floor(x / s * n));
  let rest = n - erg.reduce((a, x) => a + x, 0);
  [...mengen.keys()].sort((a, b) => mengen[b] - mengen[a]).forEach(i => { if (rest > 0 && erg[i] < mengen[i]) { erg[i]++; rest--; } });
  return erg;
}
// tag = festgehaltene Tagesaufgabe. 568: vorgezogene Tage wandern sofort in den Heute-Balken (blau = heute abgefragt), die vorgezogenen
// Tage sind bis „Fertig für heute“ leer, die übrigen zeigen den Vorher-Stand; nach „Fertig“ zeigt heute nur noch das Erledigte –
// Offenes ist auf die kommenden Tage zurückgerechnet
export function saeulenDaten(erg, heute, tag, fVon) {
  const aktiv = tag?.datum === heute, fertig = aktiv && !!tag.fertig;
  const vor = aktiv && !fertig ? (tag.vor || []).filter(v => !v.alt) : [];
  const vorher = vor.length && tag.vorher ? new Map(tag.vorher.map(v => [v.datum, v])) : null;
  const leer = new Map(); for (const v of vor) leer.set(v.datum, (leer.get(v.datum) || 0) + v.keys.length);
  return erg.tage.map(t => {
    const wdhT = t.n.faellig + t.n.auffrischen + t.n.probe;
    if (t.datum === heute) {
      const o = t.offen || { neu: 0, arbeit: 0, wdh: 0 }, gesamt = fertig ? t.erledigt : t.gesamt;
      return { t, gesamt, neu: t.n.neu, n: { neu: t.n.neu, arbeit: t.n.arbeit, wdh: wdhT },
        teile: fertig ? [["erledigt", t.erledigt]] : [["erledigt", t.erledigt], ["neu", o.neu], ["ueben", o.arbeit], ["wdh", o.wdh]] };
    }
    const teilweise = t.lerntag && leer.has(t.datum) && vorher?.get(t.datum), rest = teilweise && vor.every(x => x.datum !== t.datum || x.teil) ? restTag(teilweise, vor) : null;   // 698: nur ein Teil des Tages wurde geholt
    if (rest?.keys.length) return { t, gesamt: rest.keys.length, neu: rest.neu, n: { neu: rest.neu, arbeit: rest.arbeit, wdh: rest.wdh }, vorgezogen: leer.get(t.datum), teile: [["neu", rest.neu], ["ueben", rest.arbeit], ["wdh", rest.wdh]] };
    if (t.lerntag && leer.has(t.datum)) return { t, gesamt: 0, neu: 0, n: { neu: 0, arbeit: 0, wdh: 0 }, vorgezogen: leer.get(t.datum), teile: [] };
    const v = t.lerntag ? vorher?.get(t.datum) : null;
    if (v) return { t, gesamt: v.neu + v.arbeit + v.wdh, neu: v.neu, n: { neu: v.neu, arbeit: v.arbeit, wdh: v.wdh }, teile: [["neu", v.neu], ["ueben", v.arbeit], ["wdh", v.wdh]] };
    return { t, gesamt: t.gesamt, neu: t.n.neu, n: { neu: t.n.neu, arbeit: t.n.arbeit, wdh: wdhT }, teile: [["neu", t.n.neu], ["ueben", t.n.arbeit], ["wdh", wdhT]] };
  });
}
// 541: vergangene Tage – nur die Zahl der abgefragten Wörter (plan.verlauf), höchstens PLAN_SICHT_MAX Tage zurück
function vergangeneTage(verlauf, heute) {
  const erste = Object.keys(verlauf || {}).filter(k => k < heute).sort()[0];
  if (!erste) return [];
  let d = erste > tagVerschieben(heute, -PLAN_SICHT_MAX) ? erste : tagVerschieben(heute, -PLAN_SICHT_MAX);
  const erg = [];
  for (; d < heute; d = tagVerschieben(d, 1)) erg.push({ datum: d, n: verlauf[d] || 0 });
  return erg;
}
// Höhen in px: Säule 4 … 46 nach der Menge; Teile [unten, Höhe]
function saeulenMasse(daten, menge = null, vergangen = []) {
  const max = Math.max(1, menge || 0, ...daten.map(d => d.gesamt), ...vergangen.map(v => v.n)), geo = {};
  if (menge) geo._deckel = 4 + Math.round(menge / max * 42);   // 526: Höhe der Linie (Wunschmenge)
  for (const v of vergangen) geo[v.datum] = { h: v.n ? 4 + Math.round(v.n / max * 42) : 0, g: v.n, teile: {} };
  for (const d of daten) {
    if (d.t.frei) { geo[d.t.datum] = { h: 46, g: 0, teile: {} }; continue; }
    const h = 4 + Math.round(d.gesamt / max * 42), teile = {};
    let summe = 0;
    for (const [k, n] of d.teile) {
      if (n <= 0 || !d.gesamt) continue;
      const b = Math.round(summe / d.gesamt * h); summe += n;
      teile[k] = [b, Math.max(2, Math.round(summe / d.gesamt * h) - b)];
    }
    geo[d.t.datum] = { h, g: d.gesamt, teile };
  }
  return geo;
}
// 507: zuletzt gezeigte Säulen je Schulordner – ändert sich etwas, wächst bzw. schrumpft jede Säule vom alten zum neuen Stand
const gezeigt = new Map();
const ANIM_MS = 4000;
// 541: Scroll-Stand je Schulordner (bleibt beim Neuzeichnen); „Heute“-Knopf nur, wenn heute aus dem Blick gerollt ist
const rollStand = new Map();
function pruefeHeute(el) {
  const h = el?.querySelector(".plan-tag.heute"), rahmen = el?.parentElement;
  if (!h || !rahmen) return;
  const weg = h.offsetLeft + h.offsetWidth <= el.scrollLeft + 2 ? "links" : h.offsetLeft >= el.scrollLeft + el.clientWidth - 2 ? "rechts" : "";
  if ((rahmen.dataset.heuteWeg || "") !== weg) rahmen.dataset.heuteWeg = weg;
}
const zuHeute = (el, sanft) => { const h = el?.querySelector(".plan-tag.heute"); if (h) el.scrollTo({ left: Math.max(0, h.offsetLeft - 2), behavior: sanft ? "smooth" : "auto" }); };

// Säulen der Tage; markiert = gewählter Tag (Einstellen); animId = Schulordner
// statistik (536): antippen zeigt die Auswertung des ganzen Schulordners; tagAktionen(datum) = Menü beim langen Druck
export function planSaeulen(erg, heute, onTag, markiert = null, tt = () => ({}), { tag = null, fVon = null, animId = null, statistik = false, verlauf = null, tagAktionen = null } = {}) {
  const daten = saeulenDaten(erg, heute, tag, fVon), vergangen = vergangeneTage(verlauf, heute);
  const geo = saeulenMasse(daten, erg.menge, vergangen), deckel = geo._deckel || 0;
  let alt = null, nr = 0;
  if (animId) {
    const sig = JSON.stringify(geo), m = gezeigt.get(animId);
    if (!m) gezeigt.set(animId, { sig, geo, nr: 0, alt: null, seit: 0 });
    else if (m.sig !== sig) gezeigt.set(animId, { sig, geo, nr: m.nr + 1, alt: m.geo, seit: Date.now() });
    const g = gezeigt.get(animId);
    nr = g.nr;
    if (g.alt && Date.now() - g.seit < ANIM_MS) alt = g.alt;
  }
  const rollId = animId || "_";
  const fuss = d => <><span className="plan-wt">{WOCHENTAG[d.getDay()]}</span><span className="plan-dt">{d.getDate()}.</span></>;
  return (
    <div className="plan-tage-rahmen">
      <div key={nr} className={`plan-tage${alt ? " plan-anim" : ""}`} data-plan-tage data-plan-anim={alt ? nr : undefined}
        ref={el => { if (!el || el.dataset.bereit) return; el.dataset.bereit = "1"; const s = rollStand.get(rollId); if (s == null) zuHeute(el); else el.scrollLeft = s; pruefeHeute(el); }}
        onScroll={e => { rollStand.set(rollId, e.currentTarget.scrollLeft); pruefeHeute(e.currentTarget); }}>
        {vergangen.map(v => {
          const g = geo[v.datum];
          return (
            <div key={v.datum} className="plan-tag vergangen" data-plan-tag={v.datum} data-plan-vergangen={v.n} {...tt(`${datumKurz(v.datum)} – ${v.n} Wörter abgefragt`)}>
              <span className="plan-oben" />
              <span className="plan-zahl">{v.n || ""}</span>
              <span className="plan-saeule-platz" style={{ height: Math.max(g.h, deckel) }}>
                {g.h ? <span className="plan-saeule" style={{ height: g.h }}><span className="plan-teil plan-erledigt" style={{ bottom: 0, height: g.h }} /></span> : null}
              </span>
              {fuss(isoZuDatum(v.datum))}
            </div>);
        })}
        {daten.map(dt => {
          const t = dt.t, d = isoZuDatum(t.datum), istHeute = t.datum === heute, g = geo[t.datum], a = alt?.[t.datum];
          const titel = `${datumKurz(t.datum)} – ${t.frei ? "frei" : istHeute
            ? `${t.gesamt} Wörter (${t.erledigt} erledigt, ${t.gesamt - t.erledigt} offen)`
            : `${dt.gesamt} Wörter (${dt.n.neu} neu, ${dt.n.arbeit} üben, ${dt.n.wdh} wiederholen)${dt.vorgezogen ? ` · ${dt.vorgezogen} vorgezogen auf heute` : ""}`}${t.test ? ` · ${testArtName(t.test)}` : ""}${t.probe ? " · Generalprobe" : ""}${t.ueber && !t.frei ? ` · mehr als ${erg.menge} – die Schulaufgabe braucht es` : ""}`;
          const hinweis = statistik ? " – antippen: Auswertung des ganzen Schulordners"
            : !onTag ? "" : t.datum === markiert ? " – nochmal antippen: Lerntag / frei; lang drücken: jede Woche" : " – antippen: Tag einstellen";
          const teile = t.frei ? [] : TEIL_ORDNUNG.filter(k => g.teile[k] || a?.teile[k]);
          const aktionen = tagAktionen?.(t.datum) || undefined;
          return (
            <button key={t.datum} className={`plan-tag${t.frei ? " frei" : ""}${istHeute ? " heute" : ""}${t.datum === markiert ? " markiert" : ""}${t.test ? " testtag" : ""}${t.ueber && !t.frei ? " ueber" : ""}${a && JSON.stringify(a) !== JSON.stringify(g) ? " geaendert" : ""}`}
              data-plan-tag={t.datum} data-plan-gesamt={dt.gesamt} data-plan-neu={dt.neu} data-plan-frei={t.frei ? "" : undefined} data-plan-fest={t.fest ? "" : undefined}
              data-plan-vorgezogen={dt.vorgezogen || undefined} data-plan-ueber={t.ueber && !t.frei ? "" : undefined}
              onClick={onTag ? () => onTag(t.datum) : undefined} {...tt(`${titel}${hinweis}`, aktionen)}>
              <span className="plan-oben">{t.test ? "★" : t.frei ? <NSym name="frei" groesse="0.8rem" className="plan-zzz" /> : t.probe ? "◆" : ""}</span>
              <span className="plan-zahl">{t.frei ? "" : dt.gesamt}</span>
              <span className="plan-saeule-platz" style={{ height: Math.max(g.h, t.frei ? 0 : deckel) }}>
                {deckel > 0 && !t.frei ? <span className="plan-deckel" data-plan-deckel={erg.menge} style={{ bottom: deckel }} /> : null}
                <span className="plan-saeule" style={{ height: g.h, ...(a ? { "--s0": `${a.h}px` } : {}) }}>
                  {teile.map(k => {
                    const [b, h] = g.teile[k] || [Math.min(a.teile[k][0], g.h), 0];
                    const [b0, h0] = a ? (a.teile[k] || [b, 0]) : [b, h];
                    return <span key={k} className={`plan-teil plan-${k}`} data-plan-teil={k} style={{ bottom: b, height: h, "--b0": `${b0}px`, "--h0": `${h0}px` }} />;
                  })}
                </span>
              </span>
              {fuss(d)}
            </button>);
        })}
      </div>
      <button className="plan-heute-knopf links" data-plan-zu-heute="links" onClick={e => zuHeute(e.currentTarget.parentElement.querySelector(".plan-tage"), true)} {...tt("Zurück zu heute")}>‹ Heute</button>
      <button className="plan-heute-knopf rechts" data-plan-zu-heute="rechts" onClick={e => zuHeute(e.currentTarget.parentElement.querySelector(".plan-tage"), true)} {...tt("Zurück zu heute")}>Heute ›</button>
    </div>);
}

// 541: heute abgefragte Wörter des Schulordners am Plan merken (einmal je Stand, nach dem Zeichnen)
const verlaufGemerkt = new Set();
export function merkeVerlauf(app, ordnerId, heute, n) {
  const k = `${ordnerId}|${heute}|${n}`;
  if (verlaufGemerkt.has(k)) return;
  verlaufGemerkt.add(k);
  setTimeout(() => {
    const d = app.getSlotsData(), grenze = tagVerschieben(heute, -2 * PLAN_SICHT_MAX);
    app.setSlotsData({ ...d, ordner: (d.ordner || []).map(o => {
      if (o.id !== ordnerId) return o;
      const verlauf = Object.fromEntries(Object.entries({ ...(o.plan?.verlauf || {}), [heute]: n }).filter(([t]) => t >= grenze));
      return { ...o, plan: { ...(o.plan || {}), verlauf } };
    }) });
  }, 0);
}

// Was man mit der Tagesaufgabe tun kann (630: gemeinsam für die Plan-Karte und die Startrampe): abfragen, neue Wörter ansehen, vorziehen, abschließen
export const WDH_RUNDE = 20;
export function planHandlungen(app, ordner, { heute, woerter, plan, erg, fVon }) {
  const tag = plan.tag?.datum === heute ? tagNorm(plan.tag) : null;
  const tagJetzt = () => tagFesthalten(erg, woerter, heute, plan.tag);
  // 509: der Knopf nennt den Tag, aus dem die Wörter kommen (Morgen, Übermorgen, sonst Wochentag und Datum); 568: er holt den ganzen Tag
  const ziel = vorziehWahl(erg, woerter, tag || tagJetzt(), heute);
  const vorN = ziel ? ziel.keys.length : 0;
  const zielName = !ziel ? "" : (n => n === 1 ? "Morgen" : n === 2 ? "Übermorgen" : n > 13 ? datumKurz(ziel.datum) : `${WOCHENTAG[isoZuDatum(ziel.datum).getDay()]} ${isoZuDatum(ziel.datum).getDate()}.`)(tageAb(ziel.datum, heute));
  const starte = tg => {
    if (tg !== plan.tag) speicherePlan(app, ordner.id, { ...plan, tag: tg });
    const keys = offeneKeys(tg, woerter, heute);   // 568: festgehaltene und vorgezogene, noch offene Wörter
    const opt = { heute: keys.some(k => heuteAbgefragt(fVon.get(k))) };
    if (istNebula(app.einstellungen) && lernRegeln(app.einstellungen).reise) app.starteReise(ordner.id, keys, opt);   // 587 (Test): Tagesplan als Reise
    else app.startePlanRunde(keys, opt);
  };
  const weiter = () => starte(tagJetzt());
  // 557: Lerndurchgang vorab – nur die neuen Wörter, die die Abfrage jetzt bringen würde; danach „Weiter ▶“ = diese Abfrage
  const neuOffen = keys => keys.filter(k => fVon.get(k)?.score == null);
  const heuteKeys = offeneKeys(tag || tagJetzt(), woerter, heute), lernNeu = neuOffen(heuteKeys);
  const lerne = () => {
    const tg = tagJetzt();
    if (tg !== plan.tag) speicherePlan(app, ordner.id, { ...plan, tag: tg });
    app.startePlanRunde(neuOffen(offeneKeys(tg, woerter, heute)), { lernen: () => starte(tg) });
  };
  // 568: Vorziehen holt den Tag in die heutige Aufgabe (die Säulen zeigen es sofort) – abgefragt wird mit „Weiter ▶“
  const zieheVor = () => speicherePlan(app, ordner.id, { ...plan, tag: vorziehen(erg, woerter, tagJetzt(), heute) });
  // 698: selbst gewählte Zahl dazunehmen (Startrampe); mehr(n) rechnet nur vor, nimmMehr(n) legt sie in die heutige Aufgabe
  const anteil = plan.neuAnteil ? plan.neuAnteil / 100 : null, mehr = n => mehrWahl(erg, woerter, tag || tagJetzt(), n, heute, anteil), nimmMehr = n => speicherePlan(app, ordner.id, { ...plan, tag: mehrNehmen(erg, woerter, tagJetzt(), n, heute, anteil) });
  const mehrStarten = n => starte(mehrNehmen(erg, woerter, tagJetzt(), n, heute, anteil));   // 700: noch ein Flug mit n Wörtern – dazunehmen und gleich los
  // 571: Tag abschließen – Offenes wird auf die kommenden Tage zurückgerechnet; gesperrt wird nichts
  const fertigMachen = () => speicherePlan(app, ordner.id, { ...plan, tag: { ...tagJetzt(), fertig: true } });
  // 696: trotzdem wiederholen – die unsichersten zuerst, bei gleichem Stand die am längsten nicht geübten, je Runde WDH_RUNDE
  const wdhKeys = woerter.map(w => [w.f?.score ?? -9, w.f?.letzteAbfrage || "", w.key]).sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])).slice(0, WDH_RUNDE).map(x => x[2]);
  const wiederhole = () => { const opt = { heute: true }; if (istNebula(app.einstellungen) && lernRegeln(app.einstellungen).reise) app.starteReise(ordner.id, wdhKeys, opt); else app.startePlanRunde(wdhKeys, opt); };
  return { tag, ziel, vorN, zielName, weiter, heuteKeys, lernNeu, lerne, zieheVor, mehr, nimmMehr, mehrStarten, fertigMachen, wdhKeys, wiederhole };
}

// Heute-Karte samt Säulen (544): Zeile 1 Tag + Wörter pro Tag, Zeile 2 Phase bzw. Aufteilung + nächste Schulaufgabe,
// Zeile 3 Fortschritt, dann „Los ▶“. 530/539: ein Tag wird direkt unter den Säulen eingestellt (schulFenster typ "tag" als Entwurf).
// 522: nurAnsehen (Statistik-Tab) – dieselbe Karte ohne Knöpfe; die Säulen zeigen die Auswertung des Schulordners (536)
export function SchulPlan(app, ordner, nurAnsehen = false) {
  const { tt } = app;
  const fen = !nurAnsehen && app.schulFenster?.typ === "tag" && app.schulFenster.ordnerId === ordner.id ? app.schulFenster : null;
  const gespeichertPlan = ordner.plan || {}, heute0 = tagIso();
  const p = fen?.entwurf || gespeichertPlan;
  // so wird der Plan gespeichert: heute bzw. die Wunschmenge geändert – die festgehaltene Tagesaufgabe wird neu bestimmt
  const alsGespeichert = q => {
    const mengeNeu = (q.menge || null) !== (gespeichertPlan.menge || null) || (q.neuAnteil || null) !== (gespeichertPlan.neuAnteil || null);   // 518, 697
    let neu = fen?.datum === heute0 || mengeNeu ? ohneTag(q) : q;
    if (fen?.entwurf && neu.tag?.vorher) { const { vorher: _v, vor: _w, ...rest } = neu.tag; neu = { ...neu, tag: rest }; }   // 510
    return neu;
  };
  const { heute, woerter, tests, plan, erg } = planFuer(app, ordner, fen?.entwurf ? alsGespeichert(p) : gespeichertPlan, tagVerschieben(heute0, PLAN_SICHT_MAX));
  if (!erg) return null;
  const t = erg.heute, test = tests[0] || null, offen = t.gesamt - t.erledigt;
  const geschafft = t.lerntag && offen <= 0;
  const fVon = new Map(woerter.map(w => [w.key, w.f]));
  const abgefragt = woerter.filter(w => heuteAbgefragt(w.f)).length;
  if (abgefragt !== (gespeichertPlan.verlauf?.[heute] || 0)) merkeVerlauf(app, ordner.id, heute, abgefragt);
  const { tag, ziel, vorN, zielName, weiter, lernNeu, lerne, zieheVor, fertigMachen } = planHandlungen(app, ordner, { heute, woerter, plan, erg, fVon });

  // Einstellen (530/539): Entwurf im schulFenster; antippen = Tag wählen, nochmal antippen = Lerntag/frei, lang = jede Woche
  const setze = entwurf => app.setSchulFenster(x => ({ ...x, entwurf }));
  const oeffne = datum => app.setSchulFenster(x => x?.typ === "tag" && x.ordnerId === ordner.id ? { ...x, datum } : { typ: "tag", ordnerId: ordner.id, datum });
  // 555: freie Tage gelten sofort (gespeichert, nicht erst mit „Übernehmen“) – sonst gingen sie verloren, wenn vorher etwas anderes geöffnet wird
  const setzeTage = (tage, freiWochentage = p.freiWochentage) => {
    const fw = freiWochentage ? { freiWochentage } : {};
    setze({ ...p, tage, ...fw });
    const g = { ...gespeichertPlan, tage, ...fw };
    speicherePlan(app, ordner.id, fen?.datum === heute0 ? ohneTag(g) : g);
  };
  const schalteTag = datum => {
    const wtFrei = (p.freiWochentage || []).includes(isoZuDatum(datum).getDay()), tage = { ...(p.tage || {}) };
    if (istLerntag(datum, p)) { if (wtFrei) delete tage[datum]; else tage[datum] = { frei: true }; }
    else if (wtFrei) tage[datum] = { lern: true }; else delete tage[datum];
    setzeTage(tage);
  };
  const onTag = nurAnsehen ? () => app.zeigeSchulStatistik(ordner.id) : datum => (fen?.datum === datum ? schalteTag(datum) : oeffne(datum));
  const tagAktionen = nurAnsehen || !fen ? null : datum => {
    if (datum !== fen.datum) return null;
    const wd = isoZuDatum(datum).getDay(), wtFrei = (p.freiWochentage || []).includes(wd);
    return [{ label: wtFrei ? `Jeden ${WOCHENTAG[wd]} wieder Lerntag` : `Jeden ${WOCHENTAG[wd]} frei`, fn: () => {
      const tage = { ...(p.tage || {}) }; delete tage[datum];
      setzeTage(tage, wtFrei ? (p.freiWochentage || []).filter(x => x !== wd) : [...(p.freiWochentage || []), wd]);
    } }];
  };
  const uebernehmen = () => { speicherePlan(app, ordner.id, alsGespeichert(p)); app.setSchulFenster(null); };

  // gezeigter Tag: der gewählte (beim Einstellen) oder heute
  const datum = fen?.datum || heute;
  const tz = erg.tage.find(x => x.datum === datum) || { datum, n: { neu: 0, arbeit: 0, faellig: 0, auffrischen: 0, probe: 0 }, gesamt: 0, erledigt: 0, lerntag: istLerntag(datum, p), frei: !istLerntag(datum, p) };
  const wdh = tz.n.faellig + tz.n.auffrischen + tz.n.probe;
  // 567: heute nur das noch Offene (Summe = Zahl am Los-Knopf), andere Tage alles
  const zt = datum === heute && !fen && tz.offen ? [tz.offen.neu, tz.offen.arbeit, tz.offen.wdh] : [tz.n.neu, tz.n.arbeit, wdh];
  const aufteilung = [[zt[0], "neu"], [zt[1], "üben"], [zt[2], "wiederholen"]].filter(([n]) => n > 0).map(([n, w]) => `${n} ${w}`).join(" · ");
  const mengeText = `${erg.menge} Wörter pro Tag (möglichst jeden Lerntag) – ${erg.neuAnteil ? `davon ${erg.neuAnteil} % neue, solange es welche gibt` : "neu, üben und wiederholen mischt der Plan nach Anteil"}; steht weniger an, bleibt es weniger; ${erg.braucht ? `bis zur Schulaufgabe reicht das nicht – der Plan nimmt dann gleichmäßig ${erg.braucht} pro Lerntag (der Termin geht vor)` : erg.neuBis ? `alle neuen Wörter bis ${datumKurz(erg.neuBis)}` : woerter.some(w => w.f?.score == null) ? `die neuen Wörter reichen über ${datumKurz(erg.tage[erg.tage.length - 1].datum)} hinaus` : "keine neuen Wörter offen"}`;
  const mengeInhalt = <>{erg.menge}/Tag{erg.braucht ? <span className="plan-braucht" data-plan-braucht={erg.braucht}> · braucht {erg.braucht}</span> : null}</>;
  const offenNeu = t.erledigt === 0 && t.n.neu === offen, neb = istNebula(app.einstellungen);
  // 561: Zahlenfeld der App für „Wörter pro Tag“ (erste Ziffer ersetzt die Zahl, ⌫ löscht die letzte)
  const eigeneZiffern = !nurAnsehen && tastaturAn(app.einstellungen);
  const tippeZiffer = z => {
    const alt = fen?.ziffernFrisch ? "" : String(p.menge || "");
    const txt = z === "⌫" ? alt.slice(0, -1) : (alt + z).replace(/^0+/, "").slice(0, 3), n = parseInt(txt, 10);
    app.setSchulFenster(x => ({ ...x, ziffernFrisch: false, entwurf: n > 0 ? { ...p, menge: n } : (({ menge: _m, ...r }) => r)(p) }));
  };
  return (
    <div className={`plan-karte${fen ? " einstellen" : ""}`} data-plan-heute={!t.lerntag ? "frei" : geschafft ? "geschafft" : "offen"} data-plan-nur-ansehen={nurAnsehen ? "" : undefined}>
      <div className="plan-kopf">
        <b data-plan-tag-titel={datum}>{datum === heute ? "Heute" : datumKurz(datum)}</b>
        {datum !== heute && <span className="schul-relativ">{relativTag(datum, heute)}</span>}
        {app.himmelBilder?.(ordner.id).length > 0 && <button className="plan-himmel" data-plan-himmel={app.himmelBilder(ordner.id).length} onClick={() => app.oeffneHimmel(ordner.id)}
          {...tt("Sternenhimmel: alle Sternbilder dieses Schulordners")}>✦</button>}
        <span style={{ flex: 1 }} />
        {erg.menge ? (nurAnsehen ? <span className="plan-menge" data-plan-menge={erg.menge} data-plan-neu-bis={erg.neuBis || undefined} {...tt(`${mengeText} – ändern im Quiz-Tab`)}>{mengeInhalt}</span>
          : <button className="plan-menge" data-plan-menge={erg.menge} data-plan-neu-bis={erg.neuBis || undefined} onClick={() => oeffne(datum)} {...tt(`${mengeText} – antippen: ändern`)}>{mengeInhalt}</button>) : null}
      </div>
      <div className="plan-zeile2">
        {tz.frei ? <span className="plan-frei-text" data-plan-frei-text {...tt("An diesem Tag wird nicht gelernt – die Wörter verteilen sich auf die anderen Tage")}><NSym name="frei" groesse="1.05em" className="plan-zzz" /> frei</span>
          : tz.probe ? <span className="plan-phase" data-plan-phase="probe" {...tt("Generalprobe: an diesem Tag kommen alle Wörter der Schulaufgabe dran")}>Generalprobe</span>
          : tz.phase ? <span className="plan-phase" data-plan-phase="auffrischen" {...tt("Auffrischen: vor der Schulaufgabe kommen die gelernten Wörter des Schwerpunkts noch einmal dran")}>Auffrischen</span>
          : aufteilung ? <span className="plan-teile" data-plan-teile>{aufteilung}</span> : null}
        <span style={{ flex: 1 }} />
        {test && <span className="plan-test" data-plan-test={test.termin} {...tt(`Nächste Schulaufgabe: ${datumKurz(test.termin)}`)}>★ {testArtName(test.art)} {relativTag(test.termin, heute)}</span>}
      </div>
      {/* 552: der Heute-Teil behält beim Einstellen seinen Platz (unsichtbar) – die Balken springen nicht */}
      {t.lerntag && (<div className="plan-heute-teil" data-plan-verdeckt={fen ? "" : undefined} aria-hidden={fen ? "true" : undefined}>
        {t.gesamt > 0 && (
          <div className="plan-fortschritt">
            <div className="kachel-balken plan-balken"><span style={{ width: `${Math.round(t.erledigt / t.gesamt * 100)}%` }} /></div>
            <b data-plan-zahl={`${t.erledigt}/${t.gesamt}`}>{t.erledigt}/{t.gesamt}</b>
          </div>)}
        {nurAnsehen ? (geschafft && <div className="plan-geschafft" data-plan-geschafft>✓ {t.gesamt ? "Tagesziel geschafft" : "Heute nichts zu tun"}</div>)
        : (<>
          {!geschafft && (
            <div className="plan-los-zeile">
              {/* 569/572: Lernknopf mit Zahl und „neu“ – gelernt werden nur die neuen Wörter */}
              {lernNeu.length > 0 && <button className="lernen-knopf mit-text" data-plan-lernen={lernNeu.length} onClick={lerne}
                {...tt(`Lernen: nur die ${lernNeu.length} neuen Wörter von heute ansehen – Wort, dann Übersetzung, ohne Score; danach „Weiter ▶“ zur Abfrage`)}>
                {neb ? <NSym name="lernmodus"/> : <span aria-hidden="true">📖</span>}<span className="lernen-knopf-text">{lernNeu.length} neu</span></button>}
              {/* 564: wie der Start-Knopf im Quiz */}
              <button className="btn btn-primary start-knopf" data-plan-weiter onClick={weiter} {...tt(`Die Wörter von heute abfragen (ca. ${minutenFuer(offen)} Min.) – Pausieren oder Beenden geht jederzeit, „Weiter“ macht später mit den offenen weiter`)}>
                {neb && <NSym name="start"/>}<b>{t.erledigt ? "Weiter" : "Los"}{neb ? "" : " ▶"}</b><span className="plan-min" data-plan-offen={offen}>{offen} {offenNeu ? "neu" : "Wörter"}</span>
              </button>
            </div>)}
          {geschafft && <div className="plan-geschafft" data-plan-geschafft>✓ {t.gesamt ? "Tagesziel geschafft" : "Heute nichts zu tun"}</div>}
          {t.fertig && !geschafft && <div className="plan-geschafft" data-plan-abgeschlossen>✓ Tag abgeschlossen</div>}
          {((vorN > 0 && (geschafft || t.fertig)) || (!t.fertig && t.erledigt > 0)) && (
            <div className="plan-zeile">
              {vorN > 0 && (geschafft || t.fertig) && <button className="typ-btn" data-plan-vorziehen={vorN} data-plan-vorziehen-tag={ziel.datum} onClick={zieheVor}
                {...tt(`Den ganzen ${datumKurz(ziel.datum)} schon heute: ${vorN} Wörter kommen zur heutigen Aufgabe – der Tag ist bis „Fertig für heute“ leer; abgefragt wird mit „Weiter ▶“`)}>{zielName} vorziehen (+{vorN})</button>}
              {!t.fertig && t.erledigt > 0 && <button className="typ-btn" data-plan-fertig onClick={fertigMachen}
                {...tt("Tag abschließen – was heute offen ist, wird auf die kommenden Tage verteilt; weiterüben und vorziehen geht trotzdem")}>Fertig für heute</button>}
            </div>)}
        </>)}
      </div>)}
      {planSaeulen(erg, heute, onTag, fen?.datum || null, tt, { tag, fVon, animId: ordner.id, statistik: nurAnsehen, verlauf: gespeichertPlan.verlauf, tagAktionen })}
      {fen && (
        <div className="plan-einstellen" data-plan-fenster={fen.datum}>
          <div className="plan-menge-zeile" data-plan-menge-feld>
            <span className="schul-feld-name">Wörter pro Tag</span>
            <span style={{ flex: 1 }} />
            <button className="typ-btn" data-plan-menge-schritt="-1" disabled={!p.menge} onClick={() => setze({ ...p, menge: Math.max(1, p.menge - 1) })}
              {...tt("Weniger Wörter pro Tag – die neuen Wörter verteilen sich auf mehr Tage")}>−</button>
            <input className="plan-menge-eingabe" type="text" inputMode={eigeneZiffern ? "none" : "numeric"} pattern="[0-9]*" data-plan-menge-wert={p.menge || 0} value={p.menge || ""} placeholder="–"
              onFocus={e => { e.target.select(); if (eigeneZiffern) app.setSchulFenster(x => ({ ...x, ziffern: true, ziffernFrisch: true })); }}
              onChange={e => { const n = parseInt(e.target.value.replace(/\D/g, ""), 10); setze(n > 0 ? { ...p, menge: Math.min(999, n) } : (({ menge: _m, ...r }) => r)(p)); }}
              {...tt("Wörter pro Tag – gilt für diesen Schulordner an allen Lerntagen; antippen: Zahl eingeben")} />
            <button className="typ-btn" data-plan-menge-schritt="+1" onClick={() => setze({ ...p, menge: p.menge ? p.menge + 1 : Math.max(3, tz.gesamt || 9) })}
              {...tt("Mehr Wörter pro Tag – die neuen Wörter sind früher gelernt")}>＋</button>
            {p.menge > 0 && <button className="typ-btn" data-plan-menge-aus onClick={() => setze((({ menge: _m, ...r }) => r)(p))}
              {...tt("Ohne Wörter pro Tag: wieder 7 Lerntage je Aufgabe")}>Aus</button>}
          </div>
          <div className="plan-menge-zeile" data-plan-neu-anteil={p.neuAnteil || "auto"}>
            <span className="schul-feld-name">Davon neue</span>
            <span style={{ flex: 1 }} />
            <button className="typ-btn" data-plan-anteil-schritt="-1" disabled={!p.neuAnteil} onClick={() => setze(mitAnteil(p, -1))} {...tt("Weniger neue Wörter, mehr Üben und Wiederholen")}>−</button>
            <b className="plan-anteil-wert">{p.neuAnteil ? `${p.neuAnteil} %` : "Auto"}</b>
            <button className="typ-btn" data-plan-anteil-schritt="+1" disabled={p.neuAnteil >= 100} onClick={() => setze(mitAnteil(p, 1))} {...tt("Mehr neue Wörter – solange es welche gibt")}>＋</button>
          </div>
          {eigeneZiffern && fen.ziffern && (   /* 561: eigenes Zahlenfeld – keine Handy-Tastatur, nichts wird hochgeschoben */
            <div className="ziffern-feld" data-ziffern-feld>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].map(z => (
                <button key={z} className={`typ-btn ziffer${z === "OK" ? " ok" : ""}`} data-ziffer={z} onMouseDown={e => e.preventDefault()}
                  onClick={() => z === "OK" ? app.setSchulFenster(x => ({ ...x, ziffern: false })) : tippeZiffer(z)}>{z}</button>))}
            </div>)}
          <div className="plan-einstellen-fuss">
            {p.tage?.[fen.datum] && <button className="typ-btn" data-plan-zuruecksetzen onClick={() => { const tage = { ...(p.tage || {}) }; delete tage[fen.datum]; setzeTage(tage); }} {...tt("Der Tag folgt wieder dem Plan")}>Zurücksetzen</button>}
            <span style={{ flex: 1 }} />
            <button className="typ-btn" data-plan-abbrechen onClick={() => app.setSchulFenster(null)}>Abbrechen</button>
            <button className="typ-btn aktiv" data-plan-uebernehmen onClick={uebernehmen}>Übernehmen</button>
          </div>
        </div>)}
    </div>);
}
