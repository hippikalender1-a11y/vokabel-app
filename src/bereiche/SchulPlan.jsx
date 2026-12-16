// 503 Schritt 3: Tagesplan im Schulordner – Heute-Karte („Los ▶“ / „Weiter ▶“, danach „Morgen vorziehen“),
// Säulen der kommenden Tage (Höhe = Menge; frei gestrichelt, 🔒 festgelegt, ★ Schulaufgabe) und das Tag-Fenster
// (Lerntag/frei, Wochentag immer frei, Höchstmenge je Schulordner (526), Vorschau der Verteilung).
// Plan-Daten am Schulordner (ordner.plan) – siehe logik/plan.js.
import { SK, lsLesen } from "../speicher.js";
import { heuteAbgefragt, lernRegeln, wiederholTage } from "../quiz.jsx";
import { WOCHENTAG, datumKurz, isoZuDatum, relativTag, tageAb, tagIso, testArtName, woerterMitDatum } from "../logik/schule.js";
import { gemischt, istLerntag, kommendeTests, minutenFuer, nochmalOffen, planBerechnen, schulwissen, tagFesthalten, uebenVorziehbar, vorziehZiel, vorziehen } from "../logik/plan.js";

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
  const r = lernRegeln(einst);
  return { intervalle: wiederholTage(einst), faktor: r.an && r.fastFaellig ? 2 / 3 : 1, neustart: r.an && r.neustart };
}
// alles, was Karte und Fenster brauchen; plan = Entwurf (Tag-Fenster) oder der gespeicherte
export function planFuer(app, ordner, plan = ordner?.plan || {}) {
  const heute = tagIso(), gespeichert = app.getSlotsData().gespeichert;
  let woerter = planWoerter(gespeichert, ordner.id);
  if (lernRegeln(app.einstellungen).planNeuZufall) woerter = gemischt(woerter, ordner.id);   // 511
  const tests = kommendeTests(gespeichert, ordner.id, heute);
  const erg = woerter.length ? planBerechnen({ woerter, heute, plan, tests, regeln: planRegeln(app.einstellungen) }) : null;
  return { heute, woerter, tests, plan, erg };
}
function speicherePlan(app, ordnerId, plan) {
  const d = app.getSlotsData(), heute = tagIso();
  // Vergangenes fällt weg; 526: frühere „neu: n“ je Tag – nur „Lerntag“ bleibt (an einem freien Wochentag), sonst weg
  const tage = Object.entries(plan.tage || {}).filter(([k]) => k >= heute).map(([k, t]) => [k, t && "neu" in t ? ((plan.freiWochentage || []).includes(isoZuDatum(k).getDay()) ? { lern: true } : null) : t]).filter(([, t]) => t);
  const p = { ...plan, tage: Object.fromEntries(tage) };
  if (p.tag && p.tag.datum !== heute) delete p.tag;
  app.setSlotsData({ ...d, ordner: (d.ordner || []).map(o => o.id === ordnerId ? { ...o, plan: p } : o) });
}

// Säulen der Tage – Teile von unten nach oben: heute erledigt | vorgelernt (510) | neu + üben | wiederholen
const TEIL_ORDNUNG = ["erledigt", "vorgelernt", "lernen", "wdh"];
// tag = festgehaltene Tagesaufgabe: nach dem Vorziehen zeigen die kommenden Tage bis „Fertig für heute“ den Vorher-Stand,
// der vorgezogene Teil füllt sich darin, sobald die Wörter heute abgefragt sind (510)
function saeulenDaten(erg, heute, tag, fVon) {
  const vorher = tag?.datum === heute && tag.vorher && !tag.fertig ? new Map(tag.vorher.map(v => [v.datum, v])) : null;
  return erg.tage.map(t => {
    if (t.datum === heute) return { t, gesamt: t.gesamt, neu: t.n.neu, teile: [["erledigt", t.erledigt], ["lernen", t.gesamt - t.erledigt]] };
    const v = t.lerntag ? vorher?.get(t.datum) : null;
    if (v) {
      const von = (tag.vor || []).filter(x => x.datum === t.datum);   // 512: neue (heute abgefragt) + Übe-Wörter (seit dem Vorziehen wieder abgefragt)
      const vg = Math.min(v.neu + v.arbeit, von.flatMap(x => x.keys).filter(k => heuteAbgefragt(fVon?.get(k))).length
        + von.reduce((a, x) => a + (x.ueben || []).filter(k => !nochmalOffen(fVon?.get(k), x.zeit)).length, 0));
      return { t, gesamt: v.neu + v.arbeit + v.wdh, neu: v.neu, n: { neu: v.neu, arbeit: v.arbeit, wdh: v.wdh }, vorgelernt: vg,
        teile: [["vorgelernt", vg], ["lernen", v.neu + v.arbeit - vg], ["wdh", v.wdh]] };
    }
    const wdh = t.n.faellig + t.n.auffrischen + t.n.probe;
    return { t, gesamt: t.gesamt, neu: t.n.neu, n: { neu: t.n.neu, arbeit: t.n.arbeit, wdh }, teile: [["lernen", t.n.neu + t.n.arbeit], ["wdh", wdh]] };
  });
}
// Höhen in px: Säule 4 … 46 nach der Menge; Teile [unten, Höhe]
function saeulenMasse(daten, menge = null) {
  const max = Math.max(1, menge || 0, ...daten.map(d => d.gesamt)), geo = {};
  if (menge) geo._deckel = 4 + Math.round(menge / max * 42);   // 526: Höhe der Linie „höchstens“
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
// 507: zuletzt gezeigte Säulen je Schulordner – ändert sich etwas, wächst bzw. schrumpft jede Säule vom alten zum neuen Stand,
// geänderte Mengen stehen kurz als +n / −n darüber (509)
const gezeigt = new Map();
const ANIM_MS = 4000;

// Säulen der Tage; markiert = Tag des Fensters; animId = Schulordner (nur die Heute-Karte animiert)
export function planSaeulen(erg, heute, onTag, markiert = null, tt = () => ({}), { tag = null, fVon = null, animId = null } = {}) {
  const daten = saeulenDaten(erg, heute, tag, fVon), geo = saeulenMasse(daten, erg.menge), deckel = geo._deckel || 0;
  let alt = null, nr = 0;
  if (animId) {
    const sig = JSON.stringify(geo), m = gezeigt.get(animId);
    if (!m) gezeigt.set(animId, { sig, geo, nr: 0, alt: null, seit: 0 });
    else if (m.sig !== sig) gezeigt.set(animId, { sig, geo, nr: m.nr + 1, alt: m.geo, seit: Date.now() });
    const g = gezeigt.get(animId);
    nr = g.nr;
    if (g.alt && Date.now() - g.seit < ANIM_MS) alt = g.alt;
  }
  return (
    <div key={nr} className={`plan-tage${alt ? " plan-anim" : ""}`} data-plan-tage data-plan-anim={alt ? nr : undefined}>
      {daten.map(dt => {
        const t = dt.t, d = isoZuDatum(t.datum), istHeute = t.datum === heute, g = geo[t.datum], a = alt?.[t.datum];
        const delta = a && !t.frei ? g.g - a.g : 0;
        const titel = `${datumKurz(t.datum)} – ${t.frei ? "frei" : istHeute
          ? `${t.gesamt} Wörter (${t.erledigt} erledigt, ${t.gesamt - t.erledigt} offen) – Säule: unten erledigt, oben offen`
          : `${dt.gesamt} Wörter (${dt.n.neu} neu, ${dt.n.arbeit} üben, ${dt.n.wdh} wiederholen)${dt.vorgelernt ? ` · ${dt.vorgelernt} schon heute vorgelernt` : ""} – Säule: ${dt.vorgelernt ? "ganz unten vorgelernt, darüber " : "unten "}neu und üben, oben wiederholen`}${t.test ? ` · ${testArtName(t.test)}` : ""}${t.fest ? " · festgelegt" : ""}${t.ueber && !t.frei ? ` · mehr als höchstens ${erg.menge} – sonst reicht es nicht bis zur Schulaufgabe` : ""}${erg.menge && !t.frei && !t.ueber && dt.gesamt < erg.menge && !istHeute ? ` · höchstens ${erg.menge} (Linie) – mehr ist an diesem Tag nicht sinnvoll` : ""}`;
        const teile = t.frei ? [] : TEIL_ORDNUNG.filter(k => g.teile[k] || a?.teile[k]);
        return (
          <button key={t.datum} className={`plan-tag${t.frei ? " frei" : ""}${istHeute ? " heute" : ""}${t.datum === markiert ? " markiert" : ""}${t.test ? " testtag" : ""}${t.ueber && !t.frei ? " ueber" : ""}${a && (delta || JSON.stringify(a) !== JSON.stringify(g)) ? " geaendert" : ""}`}
            data-plan-tag={t.datum} data-plan-gesamt={dt.gesamt} data-plan-neu={dt.neu} data-plan-frei={t.frei ? "" : undefined} data-plan-fest={t.fest ? "" : undefined}
            data-plan-vorgelernt={dt.vorgelernt || undefined} data-plan-ueber={t.ueber && !t.frei ? "" : undefined}
            onClick={onTag ? () => onTag(t.datum) : undefined} {...tt(`${titel}${onTag ? " – antippen: Tag einstellen" : ""}`)}>
            <span className="plan-oben">{t.test ? "★" : t.fest ? "🔒" : t.probe ? "◆" : ""}</span>
            {delta ? <span className={`plan-delta${delta > 0 ? " mehr" : " weniger"}`} data-plan-delta={delta}>{delta > 0 ? `+${delta}` : `−${-delta}`}</span> : null}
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
            <span className="plan-wt">{WOCHENTAG[d.getDay()]}</span>
            <span className="plan-dt">{d.getDate()}.</span>
          </button>);
      })}
    </div>);
}

// Heute-Karte samt Säulen – über den Knöpfen „＋ Aufgegeben“ / „＋ Schulaufgabe“
// 522: nurAnsehen (Statistik-Tab) – dieselbe Karte ohne Knöpfe; die Säulen öffnen kein Tag-Fenster
export function SchulPlan(app, ordner, nurAnsehen = false) {
  const { tt } = app;
  const { heute, woerter, tests, plan, erg } = planFuer(app, ordner);
  if (!erg) return null;
  const t = erg.heute, test = tests[0] || null, offen = t.gesamt - t.erledigt;
  const geschafft = t.lerntag && offen <= 0;
  const fVon = new Map(woerter.map(w => [w.key, w.f]));
  const tag = plan.tag?.datum === heute ? plan.tag : null;
  // 509: der Knopf nennt den Tag, aus dem die Wörter kommen (Morgen, Übermorgen, sonst Wochentag und Datum)
  const ueben = uebenVorziehbar(woerter, tag, heute);   // 512: ganzer Tag – neue und Übe-Wörter
  const ziel = vorziehZiel(erg, tag, ueben.length);
  const vorN = ziel ? Math.min(ziel.n, woerter.filter(w => w.f?.score == null && !(t.keys || []).includes(w.key)).length) + ueben.length : 0;
  const zielName = !ziel ? "" : (n => n === 1 ? "Morgen" : n === 2 ? "Übermorgen" : `${WOCHENTAG[isoZuDatum(ziel.datum).getDay()]} ${isoZuDatum(ziel.datum).getDate()}.`)(tageAb(ziel.datum, heute));
  const starte = tag => {
    if (tag !== plan.tag) speicherePlan(app, ordner.id, { ...plan, tag });
    const nochmal = (tag.vor || []).flatMap(v => (v.ueben || []).filter(k => nochmalOffen(fVon.get(k), v.zeit)));   // 512: vorgezogene Übe-Wörter
    app.startePlanRunde([...new Set([...tag.keys.filter(k => !heuteAbgefragt(fVon.get(k))), ...nochmal])], { heute: nochmal.length > 0 });
  };
  const weiter = () => starte(tagFesthalten(erg, woerter, heute, plan.tag));
  const zieheVor = () => starte(vorziehen(erg, woerter, tagFesthalten(erg, woerter, heute, plan.tag)));
  const teile = [[t.n.neu, "neu"], [t.n.arbeit, "üben"], [t.n.faellig + t.n.auffrischen + t.n.probe, "wiederholen"]].filter(([n]) => n > 0);
  const oeffneTag = datum => app.setSchulFenster({ typ: "tag", ordnerId: ordner.id, datum });
  return (
    <div className="plan-karte" data-plan-heute={!t.lerntag ? "frei" : geschafft ? "geschafft" : "offen"} data-plan-nur-ansehen={nurAnsehen ? "" : undefined}>
      <div className="plan-kopf">
        <b>Heute</b>
        {t.probe ? <span className="plan-phase" data-plan-phase="probe" {...tt("Generalprobe: heute kommen alle Wörter der Schulaufgabe dran")}>Generalprobe</span>
          : t.phase ? <span className="plan-phase" data-plan-phase="auffrischen" {...tt("Auffrischen: vor der Schulaufgabe kommen die gelernten Wörter des Schwerpunkts noch einmal dran")}>Auffrischen</span> : null}
        <span style={{ flex: 1 }} />
        {erg.menge && (() => {   // 526: Höchstmenge; reicht sie nicht für den Termin – „braucht n“ orange
          const bis = erg.neuBis ? ` · bis ${WOCHENTAG[isoZuDatum(erg.neuBis).getDay()]} ${isoZuDatum(erg.neuBis).getDate()}.` : "";
          const text = `Höchstens ${erg.menge} Wörter am Tag – neu, üben und wiederholen teilt der Plan selbst auf; ${erg.braucht ? `für die Schulaufgabe braucht es an manchen Tagen bis zu ${erg.braucht} (der Termin geht vor)` : erg.neuBis ? `alle neuen Wörter bis ${datumKurz(erg.neuBis)}` : woerter.some(w => w.f?.score == null) ? `die neuen Wörter reichen über ${datumKurz(erg.tage[erg.tage.length - 1].datum)} hinaus` : "keine neuen Wörter offen"}`;
          const inhalt = <>{erg.menge}/Tag{erg.braucht ? <span className="plan-braucht" data-plan-braucht={erg.braucht}> · braucht {erg.braucht}</span> : bis}</>;
          return nurAnsehen ? <span className="plan-menge" data-plan-menge={erg.menge} data-plan-neu-bis={erg.neuBis || undefined} {...tt(`${text} – ändern im Quiz-Tab`)}>{inhalt}</span>
            : <button className="plan-menge" data-plan-menge={erg.menge} data-plan-neu-bis={erg.neuBis || undefined} onClick={() => oeffneTag(heute)} {...tt(`${text} – antippen: ändern`)}>{inhalt}</button>;
        })()}
        {test && <span className="plan-test" data-plan-test={test.termin} {...tt(`Nächste Schulaufgabe: ${datumKurz(test.termin)}`)}>★ {testArtName(test.art)} {relativTag(test.termin, heute)}</span>}
      </div>
      {!t.lerntag ? (
        <div className="plan-zeile">
          <span className="plan-frei-text">Heute frei</span>
          {!nurAnsehen && <button className="typ-btn" data-plan-doch onClick={() => oeffneTag(heute)} {...tt("Den freien Tag doch zum Lerntag machen")}>Doch lernen</button>}
        </div>
      ) : (<>
        {t.gesamt > 0 && (
          <div className="plan-fortschritt">
            <div className="kachel-balken plan-balken"><span style={{ width: `${Math.round(t.erledigt / t.gesamt * 100)}%` }} /></div>
            <b data-plan-zahl={`${t.erledigt}/${t.gesamt}`}>{t.erledigt}/{t.gesamt}</b>
          </div>)}
        {teile.length > 0 && !geschafft && <div className="plan-teile" data-plan-teile>{teile.map(([n, w]) => `${n} ${w}`).join(" · ")}</div>}
        {nurAnsehen ? (geschafft && <div className="plan-geschafft" data-plan-geschafft>✓ {t.gesamt ? "Tagesziel geschafft" : "Heute nichts zu tun"}</div>)
        : !geschafft ? (
          <button className="plan-weiter" data-plan-weiter onClick={weiter} {...tt("Die Wörter von heute abfragen – zwischendurch aufhören geht, „Weiter“ macht später dort weiter")}>
            {t.erledigt ? "Weiter" : "Los"} ▶ <span className="plan-min">ca. {minutenFuer(offen)} Min.</span>
          </button>
        ) : (<>
          <div className="plan-geschafft" data-plan-geschafft>✓ {t.gesamt ? "Tagesziel geschafft" : "Heute nichts zu tun"}</div>
          {!plan.tag?.fertig && (
            <div className="plan-zeile">
              {vorN > 0 && <button className="typ-btn" data-plan-vorziehen={vorN} data-plan-vorziehen-tag={ziel.datum} onClick={zieheVor}
                {...tt(`${vorN} Wörter von ${datumKurz(ziel.datum)} schon heute (neue und Übe-Wörter) – die Säule dieses Tages füllt sich; nach „Fertig für heute“ wird der Plan neu verteilt`)}>{zielName} vorziehen (+{vorN})</button>}
              <button className="typ-btn" data-plan-fertig onClick={() => speicherePlan(app, ordner.id, { ...plan, tag: { ...tagFesthalten(erg, woerter, heute, plan.tag), fertig: true } })}
                {...tt("Für heute ist Schluss – vorgezogene Wörter verteilen den Plan der kommenden Tage neu")}>Fertig für heute</button>
            </div>)}
        </>)}
      </>)}
      {planSaeulen(erg, heute, nurAnsehen ? null : oeffneTag, null, tt, { tag, fVon, animId: ordner.id })}
    </div>);
}

// Tag-Fenster: schulFenster = { typ: "tag", ordnerId, datum, entwurf? }
export function PlanTagFenster(app) {
  const { schulFenster: roh, setSchulFenster, getSlotsData, tt } = app;
  const ordner = (getSlotsData().ordner || []).find(o => o.id === roh.ordnerId);
  if (!ordner) return null;
  const p = roh.entwurf || ordner.plan || {}, datum = roh.datum;
  // so wird der Plan gespeichert: heute bzw. die Wunschmenge geändert – die festgehaltene Tagesaufgabe wird neu bestimmt
  const alsGespeichert = q => {
    const mengeNeu = (q.menge || null) !== (ordner.plan?.menge || null);   // 518
    let neu = datum === tagIso() || mengeNeu ? (({ tag: _t, ...r }) => r)(q) : q;
    if (roh.entwurf && neu.tag?.vorher) { const { vorher: _v, vor: _w, ...rest } = neu.tag; neu = { ...neu, tag: rest }; }   // 510: Plan geändert – Vorher-Stand gilt nicht mehr
    return neu;
  };
  // 519: die Vorschau zeigt gleich, was „Übernehmen“ speichert (auch wenn heute schon begonnen ist)
  const { heute, erg } = planFuer(app, ordner, roh.entwurf ? alsGespeichert(p) : p);
  if (!erg) return null;
  const wd = isoZuDatum(datum).getDay();
  const tag = erg.tage.find(x => x.datum === datum) || { n: { neu: 0 }, gesamt: 0, lerntag: istLerntag(datum, p) };
  const eintrag = p.tage?.[datum];
  const wtFrei = (p.freiWochentage || []).includes(wd);
  const setze = entwurf => setSchulFenster(x => ({ ...x, entwurf }));
  const setzeTag = obj => { const tage = { ...(p.tage || {}) }; if (obj) tage[datum] = obj; else delete tage[datum]; setze({ ...p, tage }); };
  const schalteWochentag = () => {
    const fw = wtFrei ? (p.freiWochentage || []).filter(x => x !== wd) : [...(p.freiWochentage || []), wd];
    const tage = { ...(p.tage || {}) }; delete tage[datum];
    setze({ ...p, freiWochentage: fw, tage });
  };
  const uebernehmen = () => { speicherePlan(app, ordner.id, alsGespeichert(p)); setSchulFenster(null); };
  return (
    <div className="overlay" onClick={() => setSchulFenster(null)}>
      <div className="modal schul-fenster plan-fenster" data-plan-fenster={datum} onClick={ev => ev.stopPropagation()}>
        <div className="modal-titel" style={{ marginBottom: 10 }}>{datumKurz(datum)} <span className="schul-relativ">{relativTag(datum, heute)}</span>
          {tag.test && <span className="plan-test" style={{ marginLeft: 8 }}>★ {testArtName(tag.test)}</span>}</div>
        <div className="schul-test-inhalt">
          <div className="schul-feld">
            <div className="schul-chips">
              <button className={`typ-btn${tag.lerntag ? " aktiv" : ""}`} data-plan-tagart="lern" onClick={() => setzeTag(wtFrei ? { lern: true } : null)}>Lerntag</button>
              <button className={`typ-btn${!tag.lerntag ? " aktiv" : ""}`} data-plan-tagart="frei" onClick={() => setzeTag(wtFrei ? null : { frei: true })}
                {...tt("An diesem Tag wird nicht gelernt – die Wörter verteilen sich auf die anderen Tage")}>Frei</button>
              <span style={{ flex: 1 }} />
              <button className={`typ-btn${wtFrei ? " aktiv" : ""}`} data-plan-wochentag={wd} onClick={schalteWochentag}
                {...tt(`Jeden ${WOCHENTAG[wd]} frei (z. B. Training, Wochenende)`)}>Jeden {WOCHENTAG[wd]} frei</button>
            </div>
          </div>
          <div className="schul-feld" data-plan-menge-feld>
            <div className="schul-feld-name">Höchstens am Tag</div>
            <div className="schul-datum" style={{ marginBottom: 0 }}>
              <button className="typ-btn" data-plan-menge-schritt="-1" disabled={!p.menge} onClick={() => setze({ ...p, menge: Math.max(1, p.menge - 1) })}
                {...tt("Weniger Wörter am Tag – die neuen Wörter verteilen sich auf mehr Tage")}>−</button>
              <b style={{ flex: 1, textAlign: "center" }} data-plan-menge-wert={p.menge || 0}
                {...tt(p.menge ? `Höchstens ${p.menge} Wörter am Tag (gilt für diesen Schulordner, nicht nur für diesen Tag) – wie viele davon neu sind und wie viele wiederholt werden, entscheidet der Plan: zuerst die Wörter der nächsten Schulaufgabe, die übrigen bei Platz${erg.braucht ? `; für die Schulaufgabe braucht es an manchen Tagen bis zu ${erg.braucht} – der Termin geht vor` : erg.neuBis ? ` – alle neuen bis ${datumKurz(erg.neuBis)}` : ""}` : "Ohne Höchstmenge: die neuen Wörter einer Aufgabe verteilen sich auf 7 Lerntage (mit Schulaufgabe bis kurz davor), alles Fällige kommt dran")}>
                {p.menge ? <>{p.menge}{erg.braucht ? <span className="plan-braucht" data-plan-braucht={erg.braucht}> · braucht {erg.braucht}</span> : erg.neuBis && <span className="schul-relativ"> · bis {datumKurz(erg.neuBis)}</span>}</> : "–"}</b>
              <button className="typ-btn" data-plan-menge-schritt="+1" onClick={() => setze({ ...p, menge: p.menge ? p.menge + 1 : Math.max(3, tag.gesamt || 9) })}
                {...tt("Mehr Wörter am Tag – die neuen Wörter sind früher gelernt")}>＋</button>
              {p.menge > 0 && <button className="typ-btn" data-plan-menge-aus onClick={() => setze((({ menge: _m, ...r }) => r)(p))}
                {...tt("Ohne Höchstmenge: wieder 7 Lerntage je Aufgabe")}>Aus</button>}
            </div>
          </div>
          <div className="schul-feld">
            <div className="schul-feld-name">Vorschau</div>
            {planSaeulen(erg, heute, d => setSchulFenster(x => ({ ...x, datum: d })), datum, tt)}
          </div>
        </div>
        <div className="schul-fenster-fuss">
          {eintrag && <button className="typ-btn" data-plan-zuruecksetzen onClick={() => setzeTag(null)} {...tt("Der Tag folgt wieder dem Plan")}>Zurücksetzen</button>}
          <span style={{ flex: 1 }} />
          <button className="typ-btn" data-plan-abbrechen onClick={() => setSchulFenster(null)}>Abbrechen</button>
          <button className="typ-btn aktiv" data-plan-uebernehmen onClick={uebernehmen}>Übernehmen</button>
        </div>
      </div>
    </div>);
}
