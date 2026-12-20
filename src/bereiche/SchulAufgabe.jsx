// 503 Schritt 2: „＋ Aufgegeben“ im Schulordner – 516: im Quiz-Tab mit der normalen Vokabel-Auswahl; Datum ist eingetragen,
// Wörter aus früheren Aufgaben tragen dort deren Datum.
// Ergebnis: ein gewöhnliches gespeichertes Quiz im Schulordner (Name = Datum), schule: { art: "aufgabe", datum }.
import { SK, lsDel, lsLesen, neuerSlotId } from "../speicher.js";
import { AUFFRISCHEN_TAGE, SCHULAUFGABE_STANDARD, TEST_ARTEN, aktualisiereTests, aufgabeKonfiguration, datumKurz, datumLang, datumName, eintragDatum, istAufgabe, istTest, naechsteSchultage, relativTag, schulSprache, schwerpunktKeys, schwerpunktVorgabe, tagIso, tagVerschieben, testName, woerterMitDatum } from "../logik/schule.js";
import { sprachInfo } from "../sprache.js";
import { mitSymbolen } from "../symbole.jsx";

// Fenster je nach Art: Schulaufgabe (typ "test") bzw. Aufgegeben
export function SchulAufgabeFenster(app) {
  const roh = app.schulFenster, x = roh.id ? app.getSlotsData().gespeichert.find(y => y.id === roh.id) : null;
  if (roh.typ === "tag") return null;   // 530: der Tag wird direkt unter den Säulen eingestellt (SchulPlan)
  return roh.typ === "test" || istTest(x) ? SchulTestFenster(app) : null;   // 516: Aufgaben im Quiz-Tab (starteAufgabe)
}

// 516: Aufgabe im Quiz-Tab – dieselbe Vokabel-Auswahl wie beim Quiz (Antippen, lang drücken = Von–Bis, Suche, Nummern),
// dazu oben ein Kasten mit Schulordner, Datum, Listen und „Fertig“; die Einstellungen des Quiz sind ausgeblendet.
// aufteilen = { art: "aufgabe", listenIds, ordner, datum, eintragId, vorher }
export function starteAufgabe(app, { ordnerId, listen = null, id = null }) {
  const { aktiverSlot, auswahlStufe, slotSektionAufgeklappt, auswahlTafelRef, getSlotsData, listenIndex, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, schliesseQuizBereiche, setAktiverSlot, setAufteilen,
    setGespeicherteVokabelgruppe, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizListeAufgeklappt, setQuizTabListen, setQuizVonBisErster, setQuizVonBisModus,
    setSlotSektionAufgeklappt, setTab, zurUebersetzung } = app;
  const data = getSlotsData();
  const eintrag = id ? data.gespeichert.find(x => x.id === id) : null;
  const gibt = l => listenIndex.some(x => x.id === l);
  const ids = (eintrag?.konfiguration?.listenIds || listen || []).filter(gibt);
  if (!ids.length) { oeffneAufgabeListen(app, ordnerId); return; }   // 518: ohne Listen erst die Listenauswahl
  const vorher = { slot: aktiverSlot || null, stand: { quizTabListen, quizBereichTyp, quizCheckboxAuswahl }, ausSchule: auswahlStufe === 3 && !!slotSektionAufgeklappt };   // 527
  if (auswahlTafelRef) auswahlTafelRef.current = null;
  setAktiverSlot(null); setGespeicherteVokabelgruppe(null); lsDel(SK.letzterSlot); zurUebersetzung();
  setQuizTabListen(ids);
  setQuizBereichTyp("bereich"); setQuizCheckboxAuswahl(new Set(eintrag?.konfiguration?.vokabelAuswahl || []));
  setQuizVonBisModus(false); setQuizVonBisErster(null);
  setSlotSektionAufgeklappt(false);
  schliesseQuizBereiche("einzel"); setQuizListeAufgeklappt(true);   // gleich die Wörter
  setAufteilen({ art: "aufgabe", listenIds: ids, ordner: ordnerId, datum: eintrag ? eintragDatum(eintrag) : tagIso(), eintragId: eintrag?.id || null, vorher });
  setTab("quiz");
  window.scrollTo(0, 0);
}

// 518: Listenauswahl vor einer neuen Aufgabe (Dialog „Quiz erstellen“, Schritt „liste“) – die Listen der letzten Aufgabe
// des Ordners sind angehakt; ein leerer Ordner beginnt ohne Haken. zurueck: Schritt für „Zurück“ (null = keiner)
export function aufgabeListenVorschlag(app, ordnerId) {
  const { getSlotsData, listenIndex } = app;
  const data = getSlotsData();
  const gibt = l => listenIndex.some(x => x.id === l);
  const letzte = data.gespeichert.filter(x => x.ordner === ordnerId && istAufgabe(x)).sort((a, b) => eintragDatum(b).localeCompare(eintragDatum(a)))[0];
  return { wahl: (letzte?.konfiguration?.listenIds || []).filter(gibt), sprache: schulSprache(data.gespeichert, ordnerId, listenIndex) };
}
export function oeffneAufgabeListen(app, ordnerId, zurueck = null) {
  const { setModal, setNeuQuiz, setNeueSessionSchritt } = app;
  setNeuQuiz({ listen: null, art: "aufgabe", ordnerId, wahl: aufgabeListenVorschlag(app, ordnerId).wahl, zurueck });
  setNeueSessionSchritt("liste"); setModal("neue-session");
}

// gewählte Wörter in der Reihenfolge der Listen
const aufgabeKeys = app => {
  const { getKombinierteListe, quizCheckboxAuswahl, quizTabListen } = app;
  return (getKombinierteListe(quizTabListen)?.vokabeln || []).map(v => v.id).filter(k => quizCheckboxAuswahl.has(k));
};

// „Fertig“: ein gewöhnliches gespeichertes Quiz im Schulordner (Name = Datum), schule: { art: "aufgabe", datum }
export function legeAufgabeAn(app) {
  const { aufteilen: a, brecheErstellenAb, getSlotsData, leuchte, rasterEinordnen, setSlotsData, zeigeSlotOrdner } = app;
  const keys = aufgabeKeys(app);
  if (!a || !keys.length) return;
  const d0 = getSlotsData();
  const eintrag = a.eintragId ? d0.gespeichert.find(x => x.id === a.eintragId) : null;
  const spalten = lsLesen(SK.liste(keys[0].split("__")[0]))?.spalten;
  const name = datumName(a.datum);
  let id = eintrag?.id, neu;
  if (eintrag) {
    const alt = eintragDatum(eintrag);
    const konf = { ...eintrag.konfiguration, ...(({ listenIds, vokabelAuswahl }) => ({ listenIds, vokabelAuswahl }))(aufgabeKonfiguration(keys, spalten)), bereichTyp: "bereich", quizBereichTyp: "bereich" };
    // Rundenstand passt nicht mehr zu den Wörtern – neu beginnen (der Lernstand der Wörter bleibt)
    neu = { ...d0, gespeichert: d0.gespeichert.map(x => x.id !== id ? x : (({ sessionFortschritt: _a, sessionFortschritte: _b, ...rest }) => ({
      ...rest, konfiguration: konf, name: x.name === datumName(alt) ? name : x.name, schule: { ...(x.schule || {}), art: x.schule?.art || "aufgabe", datum: a.datum } }))(x)) };
  } else {
    id = neuerSlotId("g");
    const x = { id, name, timestamp: Date.now(), konfiguration: aufgabeKonfiguration(keys, spalten), sessionFortschritt: null, ordner: a.ordner, schule: { art: "aufgabe", datum: a.datum } };
    neu = rasterEinordnen({ ...d0, gespeichert: [...rasterEinordnen(d0).gespeichert, x] });
  }
  setSlotsData(aktualisiereTests(neu, a.ordner));   // Schulaufgaben mit Schwerpunkt „seit der letzten“ nehmen neue Aufgaben auf
  // das vorher Geladene zurück (war es diese Aufgabe: mit den neuen Wörtern), dann den Schulordner zeigen
  // 527: das vorher Geladene klappt die Auswahl sonst verzögert zu – der Schulordner mit Tagesplan bleibt sichtbar
  setTimeout(() => { brecheErstellenAb(); app.setMultiAuswahl(null); clearTimeout(app.slotZuTimerRef?.current); zeigeSlotOrdner(a.ordner); leuchte(`slot:${id}`); }, 0);   // 584: Fertig beendet jede Auswahl
}

// Kasten oben im Quiz-Tab (statt der Einstellungen): Schulordner, Datum ‹ ›, Listen, Wörter wählen, Abbrechen, Fertig
export function renderAufgabeKasten(app) {
  const { aufteilen: a, brecheErstellenAb, getSlotsData, listenIndex, quizTabListen, schliesseQuizBereiche, setAufteilen, setQuizBereichTyp, setQuizListeAufgeklappt, toggleQuizTabListe, tt } = app;
  const data = getSlotsData();
  const ordner = (data.ordner || []).find(o => o.id === a.ordner);
  const n = aufgabeKeys(app).length;
  const sprache = schulSprache(data.gespeichert, a.ordner, listenIndex);
  const andere = listenIndex.filter(l => !quizTabListen.includes(l.id))
    .sort((x, y) => (sprache ? ((y.sprache || "en") === sprache) - ((x.sprache || "en") === sprache) : 0));
  const setzeDatum = d => setAufteilen(x => ({ ...x, datum: d }));
  const woerter = () => { setQuizBereichTyp("bereich"); schliesseQuizBereiche("einzel"); setQuizListeAufgeklappt(true); };
  return (
    <div data-aufgabe-kasten={a.eintragId ? "aendern" : "neu"} style={{background:"var(--gelb-flaeche)", border:"1.5px solid var(--gelb-zart)", borderRadius:12, padding:"12px 14px", margin:"12px 0 4px"}}>
      <div style={{fontWeight:700, color:"var(--gelb-dunkel)", marginBottom:8}} data-aufgabe-ordner={a.ordner}
        {...tt("Hausaufgabe für diesen Schulordner – vor Schulaufgaben wird sie gezielt geübt")}>{mitSymbolen(`🎓 ${a.eintragId ? "Aufgabe ändern" : "Neue Aufgabe"} · ${ordner?.name || ""}`)}</div>
      <div className="schul-datum" data-schul-datum-wahl={a.datum}>
        <button className="typ-btn" data-schul-tag="-1" onClick={() => setzeDatum(tagVerschieben(a.datum, -1))} {...tt("Einen Tag früher")}>‹</button>
        <span style={{ flex: 1, textAlign: "center" }}><b>{datumLang(a.datum)}</b> <span className="schul-relativ">{relativTag(a.datum)}</span></span>
        <button className="typ-btn" data-schul-tag="+1" onClick={() => setzeDatum(tagVerschieben(a.datum, 1))} {...tt("Einen Tag später")}>›</button>
      </div>
      <div data-aufgabe-listen style={{display:"flex", flexWrap:"wrap", gap:6, alignItems:"center", margin:"8px 0 10px"}}>
        {quizTabListen.map(id => { const l = listenIndex.find(x => x.id === id); return (
          <span key={id} data-aufgabe-liste={id} style={{display:"inline-flex", alignItems:"center", gap:4, padding:"3px 8px", border:"1.5px solid var(--rahmen)", borderRadius:8, fontSize:"0.85rem"}}>
            {sprachInfo(l?.sprache || "en").flagge} {l?.name}
            {quizTabListen.length > 1 && <button className="btn btn-ghost btn-sm" style={{padding:"0 4px", minHeight:0}} data-aufgabe-liste-weg={id} onClick={() => toggleQuizTabListe(id)}
              {...tt(`„${l?.name}“ nicht mehr verwenden – ihre gewählten Wörter fallen weg`)}>✕</button>}
          </span>
        ); })}
        {andere.length > 0 && (
          <select className="inp" data-aufgabe-liste-dazu value="" style={{width:"auto", maxWidth:"100%", minWidth:0, textOverflow:"ellipsis", padding:"4px 8px"}} onChange={e => { if (e.target.value) toggleQuizTabListe(e.target.value); }}
            {...tt("Weitere Buch-Liste dazunehmen – Wörter aus mehreren Listen sind möglich")}>
            <option value="">＋ Liste</option>
            {andere.map(l => <option key={l.id} value={l.id}>{sprachInfo(l.sprache || "en").flagge} {l.name}</option>)}
          </select>
        )}
      </div>
      <div style={{display:"flex", alignItems:"center", gap:8}}>
        <button className="btn btn-ghost" data-aufgabe-woerter={n} onClick={woerter} {...tt("Wörter wählen: antippen, lang drücken für Von–Bis")}>
          {n} {n === 1 ? "Wort" : "Wörter"} ›
        </button>
        <span style={{flex:1}}/>
        <button className="btn btn-ghost btn-sm" data-aufgabe-abbrechen onClick={() => { const aus = a.vorher?.ausSchule, o = a.ordner; brecheErstellenAb(); app.setMultiAuswahl(null); if (aus) setTimeout(() => { clearTimeout(app.slotZuTimerRef?.current); app.zeigeSlotOrdner(o); }, 0); }} {...tt("Nichts speichern – das vorher Geladene kommt zurück")}>Abbrechen</button>
        <button className="btn btn-primary" data-aufgabe-fertig disabled={!n} onClick={() => legeAufgabeAn(app)}
          {...tt(`Aufgabe „${datumName(a.datum)}“ im Schulordner speichern`)}>Fertig</button>
      </div>
    </div>
  );
}

// 503 (2b): „＋ Schulaufgabe“ – Termin, Art, Schwerpunkt (Vorgabe: alle Aufgaben seit der letzten Schulaufgabe),
// gezielt auffrischen ab n Lerntagen vorher, Generalprobe am Vortag. Ergebnis: ein Quiz mit den Wörtern des Schwerpunkts.
function SchulTestFenster(app) {
  const { schulFenster, setSchulFenster, getSlotsData, setSlotsData, rasterEinordnen, leuchte, tt, aktiverSlot, ladeSlot } = app;
  const data = getSlotsData();
  const roh = schulFenster;
  const eintrag = roh.id ? data.gespeichert.find(x => x.id === roh.id) : null;
  const heute = tagIso();
  const vorschlaege = naechsteSchultage(heute, 5);
  const f = {
    termin: eintrag?.schule?.termin || vorschlaege[4],
    art: eintrag?.schule?.art || SCHULAUFGABE_STANDARD.art,
    auffrischen: eintrag?.schule?.auffrischen ?? SCHULAUFGABE_STANDARD.auffrischen,
    generalprobe: eintrag?.schule?.generalprobe ?? SCHULAUFGABE_STANDARD.generalprobe,
    schwerpunkt: eintrag?.schule?.schwerpunkt || "seit",
    aufgaben: eintrag?.schule?.schwerpunkt === "eigen" ? eintrag.schule.aufgaben || [] : null,
    offen: false,
    ...roh,
  };
  const setze = aenderung => setSchulFenster(x => ({ ...f, ...x, ...aenderung }));
  const alleAufgaben = data.gespeichert.filter(x => x.ordner === roh.ordnerId && istAufgabe(x)).sort((a, b) => eintragDatum(b).localeCompare(eintragDatum(a)));
  const ids = f.schwerpunkt === "eigen" && f.aufgaben ? f.aufgaben : schwerpunktVorgabe(data.gespeichert, roh.ordnerId, f.termin, roh.id || null);
  const anzahl = schwerpunktKeys(data.gespeichert, ids).length;
  const schalteAufgabe = id => setze({ schwerpunkt: "eigen", aufgaben: ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id] });

  function anlegen() {
    const d0 = getSlotsData();
    const schule = { art: f.art, termin: f.termin, auffrischen: f.auffrischen, generalprobe: f.generalprobe, schwerpunkt: f.schwerpunkt, aufgaben: ids };
    const name = testName(f.art, f.termin);
    let id = roh.id, neu;
    if (eintrag) {
      const alterName = testName(eintrag.schule.art, eintrag.schule.termin);
      neu = { ...d0, gespeichert: d0.gespeichert.map(x => x.id !== id ? x : { ...x, schule, name: x.name === alterName ? name : x.name }) };
    } else {
      id = neuerSlotId("g");
      const keys = schwerpunktKeys(d0.gespeichert, ids);
      const spalten = keys.length ? lsLesen(SK.liste(keys[0].split("__")[0]))?.spalten : null;
      const x = { id, name, timestamp: Date.now(), konfiguration: aufgabeKonfiguration(keys, spalten), sessionFortschritt: null, ordner: roh.ordnerId, schule };
      neu = rasterEinordnen({ ...d0, gespeichert: [...rasterEinordnen(d0).gespeichert, x] });
    }
    setSlotsData(aktualisiereTests(neu, roh.ordnerId));
    setSchulFenster(null);
    if (eintrag && aktiverSlot?.typ === "gespeichert" && aktiverSlot.id === id) setTimeout(() => ladeSlot("gespeichert", id), 0);
    leuchte(`slot:${id}`);
  }

  const chip = (an, attr, onClick, text, tipp) => (
    <button className={`typ-btn${an ? " aktiv" : ""}`} {...attr} onClick={onClick} {...(tipp ? tt(tipp) : {})}>{text}</button>);
  return (
    <div className="overlay" onClick={() => setSchulFenster(null)}>
      <div className="modal schul-fenster schul-test-fenster" data-schul-test-fenster={eintrag ? "aendern" : "neu"} onClick={ev => ev.stopPropagation()}>
        <div className="modal-titel" style={{ marginBottom: 10 }}>{eintrag ? "Schulaufgabe ändern" : "Neue Schulaufgabe"}</div>
        <div className="schul-test-inhalt">
          <div className="schul-feld">
            <div className="schul-feld-name">Termin</div>
            <div className="schul-chips">
              {vorschlaege.map(t => chip(f.termin === t, { key: t, "data-schul-termin": t }, () => setze({ termin: t }), datumKurz(t)))}
            </div>
            <div className="schul-datum" style={{ marginTop: 6, marginBottom: 0 }}>
              <button className="typ-btn" data-schul-termin-tag="-1" onClick={() => setze({ termin: tagVerschieben(f.termin, -1) })} {...tt("Einen Tag früher")}>‹</button>
              <span style={{ flex: 1, textAlign: "center" }} data-schul-termin-wahl={f.termin}><b>{datumLang(f.termin)}</b> <span className="schul-relativ">{relativTag(f.termin, heute)}</span></span>
              <button className="typ-btn" data-schul-termin-tag="+1" onClick={() => setze({ termin: tagVerschieben(f.termin, 1) })} {...tt("Einen Tag später")}>›</button>
            </div>
          </div>
          <div className="schul-feld">
            <div className="schul-feld-name">Art</div>
            <div className="schul-chips">{TEST_ARTEN.map(([k, n]) => chip(f.art === k, { key: k, "data-schul-art": k }, () => setze({ art: k }), n))}</div>
          </div>
          <div className="schul-feld">
            <button className="schul-schwerpunkt" data-schul-schwerpunkt={f.schwerpunkt} onClick={() => setze({ offen: !f.offen })}
              {...tt("Diese Wörter werden vor dem Termin bevorzugt geübt – antippen zeigt die Aufgaben")}>
              <span className="schul-feld-name" style={{ display: "block" }}>Schwerpunkt</span>
              <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <b style={{ flex: 1 }}>{f.schwerpunkt === "eigen" ? `${ids.length} ${ids.length === 1 ? "Aufgabe" : "Aufgaben"} gewählt` : "Seit letzter Schulaufgabe"}</b>
                <b data-schul-schwerpunkt-anzahl={anzahl}>{anzahl} V. {f.offen ? "▴" : "▾"}</b>
              </span>
            </button>
            {f.offen && (
              <div className="schul-aufgaben" data-schul-aufgaben>
                {alleAufgaben.length === 0 && <div style={{ padding: 8, opacity: 0.7 }}>Noch keine Aufgaben im Ordner.</div>}
                {alleAufgaben.map(x => {
                  const an = ids.includes(x.id);
                  return (
                    <button key={x.id} className={`schul-wort${an ? " an" : ""}`} data-schul-aufgabe={x.id} data-an={an ? "" : undefined} onClick={() => schalteAufgabe(x.id)}>
                      <span className="schul-haken" aria-hidden="true">{an ? "✓" : ""}</span>
                      <span className="schul-w">{datumKurz(eintragDatum(x))}</span>
                      <span className="schul-u">{x.name !== datumName(eintragDatum(x)) ? x.name : ""}</span>
                      <span className="schul-frueher">{(x.konfiguration?.vokabelAuswahl || []).length} V.</span>
                    </button>
                  );
                })}
                {f.schwerpunkt === "eigen" && (
                  <button className="typ-btn" data-schul-schwerpunkt-vorgabe style={{ margin: 6 }} onClick={() => setze({ schwerpunkt: "seit", aufgaben: null })}
                    {...tt("Zurück zur Vorgabe: alle Aufgaben seit der letzten Schulaufgabe – neue Aufgaben kommen dann von selbst dazu")}>Seit letzter Schulaufgabe</button>
                )}
              </div>
            )}
          </div>
          <div className="schul-feld">
            <div className="schul-feld-name">Gezielt auffrischen ab</div>
            <div className="schul-chips">
              {AUFFRISCHEN_TAGE.map(n => chip(f.auffrischen === n, { key: n, "data-schul-auffrischen": n }, () => setze({ auffrischen: n }), String(n)))}
              <span style={{ alignSelf: "center", fontSize: "0.82rem", opacity: 0.8 }}>Lerntagen vorher</span>
            </div>
          </div>
          <div className="schul-feld">
            <div className="schul-feld-name">Generalprobe am Vortag</div>
            <div className="schul-chips">
              {chip(f.generalprobe, { "data-schul-generalprobe": "an" }, () => setze({ generalprobe: true }), "An", "Am Tag vor dem Termin alle Wörter des Schwerpunkts einmal abfragen")}
              {chip(!f.generalprobe, { "data-schul-generalprobe": "aus" }, () => setze({ generalprobe: false }), "Aus")}
            </div>
          </div>
        </div>
        <div className="schul-fenster-fuss">
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{testName(f.art, f.termin)}</b>
            <div style={{ fontSize: "0.78rem", opacity: 0.75 }}>{anzahl} Vokabeln im Schwerpunkt</div>
          </div>
          <button className="btn btn-ghost" data-schul-abbrechen onClick={() => setSchulFenster(null)}>Abbrechen</button>
          <button className="btn btn-primary" data-schul-anlegen onClick={anlegen}>{eintrag ? "Speichern" : "Anlegen"}</button>
        </div>
      </div>
    </div>
  );
}
