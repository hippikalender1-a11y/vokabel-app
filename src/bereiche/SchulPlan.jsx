// 503 Schritt 3: Tagesplan im Schulordner – Heute-Karte („Los ▶“ / „Weiter ▶“, danach „Morgen vorziehen“),
// Säulen der kommenden Tage (Höhe = Menge; frei gestrichelt, 🔒 festgelegt, ★ Schulaufgabe) und das Tag-Fenster
// (Lerntag/frei, neue Wörter −/+, Wochentag immer frei, Vorschau der Verteilung).
// Plan-Daten am Schulordner (ordner.plan) – siehe logik/plan.js.
import { SK, lsLesen } from "../speicher.js";
import { heuteAbgefragt, lernRegeln, wiederholTage } from "../quiz.jsx";
import { WOCHENTAG, datumKurz, isoZuDatum, relativTag, tagIso, testArtName } from "../logik/schule.js";
import { istLerntag, kommendeTests, minutenFuer, planBerechnen, schulwissen, tagFesthalten, vorziehen } from "../logik/plan.js";

// Wörter des Schulwissens mit Lernstand (herausgenommene und gelöschte fehlen)
export function planWoerter(gespeichert, ordnerId) {
  const listen = new Map(), erg = [];
  for (const key of schulwissen(gespeichert, ordnerId)) {
    const [lid, vid] = key.split("__");
    if (!listen.has(lid)) listen.set(lid, lsLesen(SK.liste(lid)));
    const v = listen.get(lid)?.vokabeln?.find(x => String(x.id) === vid);
    if (v && !v.herausgenommen) erg.push({ key, f: v.fortschritt || null });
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
  const woerter = planWoerter(gespeichert, ordner.id), tests = kommendeTests(gespeichert, ordner.id, heute);
  const erg = woerter.length ? planBerechnen({ woerter, heute, plan, tests, regeln: planRegeln(app.einstellungen) }) : null;
  return { heute, woerter, tests, plan, erg };
}
function speicherePlan(app, ordnerId, plan) {
  const d = app.getSlotsData(), heute = tagIso();
  const p = { ...plan, tage: Object.fromEntries(Object.entries(plan.tage || {}).filter(([k]) => k >= heute)) };   // Vergangenes fällt weg
  if (p.tag && p.tag.datum !== heute) delete p.tag;
  app.setSlotsData({ ...d, ordner: (d.ordner || []).map(o => o.id === ordnerId ? { ...o, plan: p } : o) });
}

// Säulen der Tage; markiert = Tag des Fensters
export function planSaeulen(erg, heute, onTag, markiert = null, tt = () => ({})) {
  const max = Math.max(1, ...erg.tage.map(t => t.gesamt));
  return (
    <div className="plan-tage" data-plan-tage>
      {erg.tage.map(t => {
        const d = isoZuDatum(t.datum), istHeute = t.datum === heute;
        const wdh = t.n.faellig + t.n.auffrischen + t.n.probe;
        const teile = istHeute ? [["erledigt", t.erledigt], ["lernen", t.gesamt - t.erledigt]] : [["lernen", t.n.neu + t.n.arbeit], ["wdh", wdh]];
        const titel = `${datumKurz(t.datum)} – ${t.frei ? "frei" : `${t.gesamt} Wörter (${t.n.neu} neu, ${t.n.arbeit} üben, ${wdh} wiederholen)`}${t.test ? ` · ${testArtName(t.test)}` : ""}${t.fest ? " · festgelegt" : ""}`;
        return (
          <button key={t.datum} className={`plan-tag${t.frei ? " frei" : ""}${istHeute ? " heute" : ""}${t.datum === markiert ? " markiert" : ""}${t.test ? " testtag" : ""}`}
            data-plan-tag={t.datum} data-plan-gesamt={t.gesamt} data-plan-neu={t.n.neu} data-plan-frei={t.frei ? "" : undefined} data-plan-fest={t.fest ? "" : undefined}
            onClick={onTag ? () => onTag(t.datum) : undefined} {...tt(`${titel}${onTag ? " – antippen: Tag einstellen" : ""}`)}>
            <span className="plan-oben">{t.test ? "★" : t.fest ? "🔒" : t.probe ? "◆" : ""}</span>
            <span className="plan-zahl">{t.frei ? "" : t.gesamt}</span>
            <span className="plan-saeule" style={{ height: t.frei ? 46 : 4 + Math.round(t.gesamt / max * 42) }}>
              {!t.frei && teile.filter(([, n]) => n > 0).map(([k, n]) => <span key={k} className={`plan-teil plan-${k}`} style={{ flexGrow: n }} />)}
            </span>
            <span className="plan-wt">{WOCHENTAG[d.getDay()]}</span>
            <span className="plan-dt">{d.getDate()}.</span>
          </button>);
      })}
    </div>);
}

// Heute-Karte samt Säulen – über den Knöpfen „＋ Aufgegeben“ / „＋ Schulaufgabe“
export function SchulPlan(app, ordner) {
  const { tt } = app;
  const { heute, woerter, tests, plan, erg } = planFuer(app, ordner);
  if (!erg) return null;
  const t = erg.heute, test = tests[0] || null, offen = t.gesamt - t.erledigt;
  const geschafft = t.lerntag && offen <= 0;
  const fVon = new Map(woerter.map(w => [w.key, w.f]));
  const naechster = erg.tage.find((x, i) => i > 0 && x.lerntag);
  const vorN = Math.min(naechster?.n.neu || 0, woerter.filter(w => w.f?.score == null && !(t.keys || []).includes(w.key)).length);
  const starte = tag => {
    if (tag !== plan.tag) speicherePlan(app, ordner.id, { ...plan, tag });
    app.startePlanRunde(tag.keys.filter(k => !heuteAbgefragt(fVon.get(k))));
  };
  const weiter = () => starte(tagFesthalten(erg, woerter, heute, plan.tag));
  const zieheVor = () => starte(vorziehen(erg, woerter, tagFesthalten(erg, woerter, heute, plan.tag)));
  const teile = [[t.n.neu, "neu"], [t.n.arbeit, "üben"], [t.n.faellig + t.n.auffrischen + t.n.probe, "wiederholen"]].filter(([n]) => n > 0);
  const oeffneTag = datum => app.setSchulFenster({ typ: "tag", ordnerId: ordner.id, datum });
  return (
    <div className="plan-karte" data-plan-heute={!t.lerntag ? "frei" : geschafft ? "geschafft" : "offen"}>
      <div className="plan-kopf">
        <b>Heute</b>
        {t.probe ? <span className="plan-phase" data-plan-phase="probe" {...tt("Generalprobe: heute kommen alle Wörter der Schulaufgabe dran")}>Generalprobe</span>
          : t.phase ? <span className="plan-phase" data-plan-phase="auffrischen" {...tt("Auffrischen: vor der Schulaufgabe kommen die gelernten Wörter des Schwerpunkts noch einmal dran")}>Auffrischen</span> : null}
        <span style={{ flex: 1 }} />
        {test && <span className="plan-test" data-plan-test={test.termin} {...tt(`Nächste Schulaufgabe: ${datumKurz(test.termin)}`)}>★ {testArtName(test.art)} {relativTag(test.termin, heute)}</span>}
      </div>
      {!t.lerntag ? (
        <div className="plan-zeile">
          <span className="plan-frei-text">Heute frei</span>
          <button className="typ-btn" data-plan-doch onClick={() => oeffneTag(heute)} {...tt("Den freien Tag doch zum Lerntag machen")}>Doch lernen</button>
        </div>
      ) : (<>
        {t.gesamt > 0 && (
          <div className="plan-fortschritt">
            <div className="kachel-balken plan-balken"><span style={{ width: `${Math.round(t.erledigt / t.gesamt * 100)}%` }} /></div>
            <b data-plan-zahl={`${t.erledigt}/${t.gesamt}`}>{t.erledigt}/{t.gesamt}</b>
          </div>)}
        {teile.length > 0 && !geschafft && <div className="plan-teile" data-plan-teile>{teile.map(([n, w]) => `${n} ${w}`).join(" · ")}</div>}
        {!geschafft ? (
          <button className="plan-weiter" data-plan-weiter onClick={weiter} {...tt("Die Wörter von heute abfragen – zwischendurch aufhören geht, „Weiter“ macht später dort weiter")}>
            {t.erledigt ? "Weiter" : "Los"} ▶ <span className="plan-min">ca. {minutenFuer(offen)} Min.</span>
          </button>
        ) : (<>
          <div className="plan-geschafft" data-plan-geschafft>✓ {t.gesamt ? "Tagesziel geschafft" : "Heute nichts zu tun"}</div>
          {!plan.tag?.fertig && (
            <div className="plan-zeile">
              {vorN > 0 && <button className="typ-btn" data-plan-vorziehen={vorN} onClick={zieheVor}
                {...tt(`${vorN} neue Wörter von morgen schon heute – die folgenden Tage werden dadurch leichter`)}>Morgen vorziehen (+{vorN})</button>}
              <button className="typ-btn" data-plan-fertig onClick={() => speicherePlan(app, ordner.id, { ...plan, tag: { ...tagFesthalten(erg, woerter, heute, plan.tag), fertig: true } })}
                {...tt("Für heute ist Schluss")}>Fertig für heute</button>
            </div>)}
        </>)}
      </>)}
      {planSaeulen(erg, heute, oeffneTag, null, tt)}
    </div>);
}

// Tag-Fenster: schulFenster = { typ: "tag", ordnerId, datum, entwurf? }
export function PlanTagFenster(app) {
  const { schulFenster: roh, setSchulFenster, getSlotsData, tt } = app;
  const ordner = (getSlotsData().ordner || []).find(o => o.id === roh.ordnerId);
  if (!ordner) return null;
  const p = roh.entwurf || ordner.plan || {};
  const { heute, erg } = planFuer(app, ordner, p);
  if (!erg) return null;
  const datum = roh.datum, wd = isoZuDatum(datum).getDay();
  const tag = erg.tage.find(x => x.datum === datum) || { n: { neu: 0 }, gesamt: 0, lerntag: istLerntag(datum, p) };
  const eintrag = p.tage?.[datum];
  const wtFrei = (p.freiWochentage || []).includes(wd);
  const setze = entwurf => setSchulFenster(x => ({ ...x, entwurf }));
  const setzeTag = obj => { const tage = { ...(p.tage || {}) }; if (obj) tage[datum] = obj; else delete tage[datum]; setze({ ...p, tage }); };
  const neuWert = typeof eintrag?.neu === "number" ? eintrag.neu : tag.n.neu;
  const schalteWochentag = () => {
    const fw = wtFrei ? (p.freiWochentage || []).filter(x => x !== wd) : [...(p.freiWochentage || []), wd];
    const tage = { ...(p.tage || {}) }; delete tage[datum];
    setze({ ...p, freiWochentage: fw, tage });
  };
  const uebernehmen = () => {
    const neu = datum === heute ? (({ tag: _t, ...r }) => r)(p) : p;   // heute geändert: die Tagesaufgabe wird neu bestimmt
    speicherePlan(app, ordner.id, neu); setSchulFenster(null);
  };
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
          {tag.lerntag && (
            <div className="schul-feld">
              <div className="schul-feld-name">Neue Wörter</div>
              <div className="schul-datum" style={{ marginBottom: 0 }}>
                <button className="typ-btn" data-plan-neu-schritt="-1" onClick={() => setzeTag({ neu: Math.max(0, neuWert - 1) })} {...tt("Weniger neue Wörter an diesem Tag")}>−</button>
                <b style={{ flex: 1, textAlign: "center" }} data-plan-neu-wert={neuWert}>{neuWert} {eintrag && typeof eintrag.neu === "number" ? "🔒" : ""}</b>
                <button className="typ-btn" data-plan-neu-schritt="+1" onClick={() => setzeTag({ neu: neuWert + 1 })} {...tt("Mehr neue Wörter an diesem Tag")}>＋</button>
              </div>
            </div>)}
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
