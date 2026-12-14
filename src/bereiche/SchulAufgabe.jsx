// 503 Schritt 2: „＋ Aufgegeben“ im Schulordner – einfache Wortauswahl (auch für Kinder): Datum ist eingetragen,
// Buch-Liste wählen, Wörter antippen (oder von–bis, ganze Liste). Wörter aus früheren Aufgaben tragen deren Datum.
// Ergebnis: ein gewöhnliches gespeichertes Quiz im Schulordner (Name = Datum), schule: { art: "aufgabe", datum }.
import { SK, TYPEN, lsLesen, neuerSlotId } from "../speicher.js";
import { AUFFRISCHEN_TAGE, SCHULAUFGABE_STANDARD, TEST_ARTEN, aktualisiereTests, aufgabeKonfiguration, datumKurz, datumLang, datumName, eintragDatum, istAufgabe, istTest, naechsteSchultage, relativTag, schulSprache, schwerpunktKeys, schwerpunktVorgabe, tagIso, tagVerschieben, testName, woerterMitDatum } from "../logik/schule.js";
import { sprachInfo } from "../sprache.js";
import { PlanTagFenster } from "./SchulPlan.jsx";

const spalteVon = (spalten, art) => TYPEN.find(t => t.startsWith(art) && spalten?.[t]?.aktiv) || `${art}1`;

// Fenster je nach Art: Schulaufgabe (typ "test") bzw. Aufgegeben
export function SchulAufgabeFenster(app) {
  const roh = app.schulFenster, x = roh.id ? app.getSlotsData().gespeichert.find(y => y.id === roh.id) : null;
  if (roh.typ === "tag") return PlanTagFenster(app);   // Schritt 3: Tag des Plans einstellen
  return roh.typ === "test" || istTest(x) ? SchulTestFenster(app) : AufgabeFenster(app);
}

function AufgabeFenster(app) {
  const { schulFenster, setSchulFenster, getSlotsData, setSlotsData, rasterEinordnen, listenIndex, leuchte, tt, aktiverSlot, ladeSlot } = app;
  const data = getSlotsData();
  const roh = schulFenster;
  const eintrag = roh.id ? data.gespeichert.find(x => x.id === roh.id) : null;
  const sprache = schulSprache(data.gespeichert, roh.ordnerId, listenIndex);
  // Listen: die der Ordner-Sprache zuerst
  const listen = [...listenIndex].sort((a, b) => (sprache ? ((b.sprache || "en") === sprache) - ((a.sprache || "en") === sprache) : 0));
  // zuletzt benutzte Liste des Ordners (neueste Aufgabe), sonst die erste passende
  const letzte = data.gespeichert.filter(x => x.ordner === roh.ordnerId).sort((a, b) => eintragDatum(b).localeCompare(eintragDatum(a)))[0];
  const f = {
    datum: eintrag ? eintragDatum(eintrag) : tagIso(),
    auswahl: eintrag?.konfiguration?.vokabelAuswahl || [],
    listeId: (eintrag || letzte)?.konfiguration?.listenIds?.find(id => listenIndex.some(l => l.id === id)) || listen[0]?.id || null,
    modus: "tippen", start: null,
    ...roh,
  };
  const setze = aenderung => setSchulFenster(x => ({ ...f, ...x, ...aenderung }));
  const gewaehlt = new Set(f.auswahl);
  const liste = f.listeId ? lsLesen(SK.liste(f.listeId)) : null;
  const e = spalteVon(liste?.spalten, "E"), d = spalteVon(liste?.spalten, "D");
  const voks = (liste?.vokabeln || []).map(v => ({ key: `${f.listeId}__${v.id}`, w: v[e]?.wert || "", u: v[d]?.wert || "" }));
  const frueher = woerterMitDatum(data.gespeichert, roh.ordnerId, roh.id || null);
  const alleHier = voks.length > 0 && voks.every(v => gewaehlt.has(v.key));

  const schalte = keys => {
    const an = !keys.every(k => gewaehlt.has(k));
    const neu = an ? [...f.auswahl, ...keys.filter(k => !gewaehlt.has(k))] : f.auswahl.filter(k => !keys.includes(k));
    setze({ auswahl: neu });
  };
  const tippe = (v, i) => {
    if (f.modus !== "vonbis") { schalte([v.key]); return; }
    if (f.start == null) { setze({ start: i }); return; }
    const [a, b] = [Math.min(f.start, i), Math.max(f.start, i)];
    const keys = voks.slice(a, b + 1).map(x => x.key);
    setze({ auswahl: [...f.auswahl, ...keys.filter(k => !gewaehlt.has(k))], start: null });
  };

  function fertig() {
    if (!f.auswahl.length) return;
    const d0 = getSlotsData();
    const spalten = lsLesen(SK.liste(f.auswahl[0].split("__")[0]))?.spalten;
    const name = datumName(f.datum);
    let id = roh.id, neu;
    if (eintrag) {
      const alt = eintragDatum(eintrag);
      const konf = { ...eintrag.konfiguration, ...(({ listenIds, vokabelAuswahl }) => ({ listenIds, vokabelAuswahl }))(aufgabeKonfiguration(f.auswahl, spalten)), bereichTyp: "bereich", quizBereichTyp: "bereich" };
      // Rundenstand passt nicht mehr zu den Wörtern – neu beginnen (der Lernstand der Wörter bleibt)
      neu = { ...d0, gespeichert: d0.gespeichert.map(x => x.id !== id ? x : (({ sessionFortschritt: _a, sessionFortschritte: _b, ...rest }) => ({
        ...rest, konfiguration: konf, name: x.name === datumName(alt) ? name : x.name, schule: { ...(x.schule || {}), art: x.schule?.art || "aufgabe", datum: f.datum } }))(x)) };
    } else {
      id = neuerSlotId("g");
      const x = { id, name, timestamp: Date.now(), konfiguration: aufgabeKonfiguration(f.auswahl, spalten), sessionFortschritt: null, ordner: roh.ordnerId, schule: { art: "aufgabe", datum: f.datum } };
      neu = rasterEinordnen({ ...d0, gespeichert: [...rasterEinordnen(d0).gespeichert, x] });
    }
    setSlotsData(aktualisiereTests(neu, roh.ordnerId));   // Schulaufgaben mit Schwerpunkt „seit der letzten“ nehmen neue Aufgaben auf
    setSchulFenster(null);
    if (eintrag && aktiverSlot?.typ === "gespeichert" && aktiverSlot.id === id) setTimeout(() => ladeSlot("gespeichert", id), 0);
    leuchte(`slot:${id}`);
  }

  const knopf = (an, extra = {}) => ({ className: `toggle-opt${an ? " aktiv" : ""}`, style: { flex: 1, ...extra.style }, ...extra });
  return (
    <div className="overlay" onClick={() => setSchulFenster(null)}>
      <div className="modal schul-fenster" data-schul-fenster={eintrag ? "aendern" : "neu"} onClick={ev => ev.stopPropagation()}>
        <div className="schul-fenster-kopf">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="modal-titel" style={{ marginBottom: 2 }}>{eintrag ? "Aufgabe ändern" : "Neue Aufgabe"}</div>
          </div>
          <select className="inp schul-liste" data-schul-liste value={f.listeId || ""} onChange={ev => setze({ listeId: ev.target.value, start: null })}
            {...tt("Buch-Liste wählen – Wörter aus mehreren Listen sind möglich")}>
            {listen.map(l => <option key={l.id} value={l.id}>{sprachInfo(l.sprache || "en").flagge} {l.name}</option>)}
          </select>
        </div>
        <div className="schul-datum" data-schul-datum-wahl={f.datum}>
          <button className="typ-btn" data-schul-tag="-1" onClick={() => setze({ datum: tagVerschieben(f.datum, -1) })} {...tt("Einen Tag früher")}>‹</button>
          <span style={{ flex: 1, textAlign: "center" }}><b>{datumLang(f.datum)}</b> <span className="schul-relativ">{relativTag(f.datum)}</span></span>
          <button className="typ-btn" data-schul-tag="+1" onClick={() => setze({ datum: tagVerschieben(f.datum, 1) })} {...tt("Einen Tag später")}>›</button>
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          <button {...knopf(f.modus === "tippen", { "data-schul-modus": "tippen", onClick: () => setze({ modus: "tippen", start: null }) })} {...tt("Wörter einzeln antippen")}>Antippen</button>
          <button {...knopf(f.modus === "vonbis", { "data-schul-modus": "vonbis", onClick: () => setze({ modus: "vonbis", start: null }) })} {...tt("Erstes und letztes Wort antippen – alles dazwischen kommt dazu")}>Von – bis</button>
          <button {...knopf(alleHier, { "data-schul-modus": "alle", onClick: () => schalte(voks.map(v => v.key)) })} {...tt("Alle Wörter dieser Liste an bzw. aus")}>Ganze Liste</button>
        </div>
        <div className="schul-woerter" data-schul-woerter>
          {voks.length === 0 && <div style={{ padding: 12, color: "var(--text3)" }}>Keine Wörter in dieser Liste.</div>}
          {voks.map((v, i) => {
            const an = gewaehlt.has(v.key), dat = frueher.get(v.key);
            return (
              <button key={v.key} className={`schul-wort${an ? " an" : ""}${f.start === i ? " start" : ""}`} data-schul-wort={v.key} data-an={an ? "" : undefined} onClick={() => tippe(v, i)}>
                <span className="schul-haken" aria-hidden="true">{an ? "✓" : ""}</span>
                <span className="schul-w">{v.w}</span><span className="schul-u">{v.u}</span>
                {dat && <span className="schul-frueher" data-schul-frueher={dat} title={`schon in der Aufgabe vom ${datumName(dat)}`}>{datumKurz(dat).slice(3)}</span>}
              </button>
            );
          })}
        </div>
        <div className="schul-fenster-fuss">
          <div style={{ flex: 1, minWidth: 0 }}>
            <b data-schul-anzahl={f.auswahl.length}>{f.auswahl.length} {f.auswahl.length === 1 ? "Wort" : "Wörter"}</b>
            <div style={{ fontSize: "0.78rem", opacity: 0.75 }}>Name: {eintrag && eintrag.name !== datumName(eintragDatum(eintrag)) ? eintrag.name : datumName(f.datum)}</div>
          </div>
          <button className="btn btn-ghost" data-schul-abbrechen onClick={() => setSchulFenster(null)}>Abbrechen</button>
          <button className="btn btn-primary" data-schul-fertig disabled={!f.auswahl.length} onClick={fertig}>Fertig</button>
        </div>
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
