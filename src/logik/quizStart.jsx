import { durchlaufLesen, durchlaufPauseZurueck } from "./durchlauf.ts";
import { SATZ_PORTION, saetzeAusAntwort, saetzeLaden, saetzeSpeichern, satzPrompt } from "../saetze.js";
import { SK, TYPEN, lsGet, lsLesen, lsSet } from "../speicher.js";
import { GRUPPE, gruppe } from "../infoEreignisse.js";
import { listeSprache, sprachInfo } from "../sprache.js";
import { schulordnerVon } from "./schule.js";
import { schulwissen } from "./plan.js";
import { QUIZ_ARTEN, SCORE_FELD, lernProzent, ohneHinweis, statistikSicht, stufenRegeln } from "../quiz.jsx";

// Stufe 2 (Aufteilung): Logik aus App.jsx. app = die Namen der Komponente, die eine Funktion braucht
// (die Hülle in App.jsx baut das Objekt beim Aufruf).

// ── Beispielsätze ergänzen: Prompt für die nächste Portion, KI-Antwort einfügen, übernehmen ──
export async function oeffneSatzFenster(app, listeId) {
  const { setListenSaetze, setModal, setSatzFenster } = app;
    setListenSaetze({ listeId, saetze: await saetzeLaden(listeId) });
    setSatzFenster({ listeId, antwort: "", meldung: "" });
    setModal("saetze");
  }

export function satzPortion(app, listeId, saetze, n) {
  const { einstellungen } = app;
    const liste = lsGet(SK.liste(listeId));
    if (!liste) return null;
    const fremd = TYPEN.find(t => t.startsWith("E") && liste.spalten[t]?.aktiv), deutsch = TYPEN.find(t => t.startsWith("D") && liste.spalten[t]?.aktiv);
    const offen = liste.vokabeln.filter(v => v[fremd]?.wert && (saetze[`${listeId}__${v.id}`] || []).length < n);
    const alsDatei = einstellungen.satzWeg === "datei";
    const teil = offen.slice(0, alsDatei ? 2000 : SATZ_PORTION[n] || 30);
    const sprachName = sprachInfo(listeSprache(liste)).name;
    return { liste, offen: offen.length, gesamt: liste.vokabeln.length, teil, alsDatei,
      prompt: satzPrompt(sprachName, teil.map(v => `${v.id} // ${ohneHinweis(v[fremd].wert)} // ${ohneHinweis(v[deutsch]?.wert || "")}`), n, alsDatei) };
  }

// 343: quelle = Herkunft (Dateinamen / Zwischenablage) – die Meldung nennt Herkunft → Liste
export async function uebernehmeSaetze(app, text, quelle = "✍️ Textfeld") {
  const { ladeSatzStand, listenSaetze, satzFenster, setListenSaetze, setSatzFenster } = app;
    const f = satzFenster;
    if (!f) return;
    const neu = saetzeAusAntwort(typeof text === "string" ? text : f.antwort), liste = lsGet(SK.liste(f.listeId));
    const eintraege = {};
    let anzSaetze = 0;
    Object.entries(neu).forEach(([id, liste2]) => {
      if (!liste?.vokabeln.some(v => String(v.id) === id)) return;
      const key = `${f.listeId}__${id}`, alt = listenSaetze.saetze[key] || [];
      const zusammen = [...alt, ...liste2.filter(x => !alt.some(a => a.s === x.s))].slice(0, 10);
      anzSaetze += zusammen.length - alt.length;
      eintraege[key] = zusammen;
    });
    await saetzeSpeichern(eintraege);
    ladeSatzStand();   // 202
    const saetze = await saetzeLaden(f.listeId);
    setListenSaetze({ listeId: f.listeId, saetze });
    setSatzFenster({ ...f, antwort: "", meldung: `${quelle} → 📂 ${liste?.name || ""}\n` + (Object.keys(eintraege).length ? `${anzSaetze} Sätze für ${Object.keys(eintraege).length} Vokabeln übernommen.` : "Keine passenden Zeilen gefunden – Format „ID // Satz // Übersetzung“ mit *Wort*.") });
  }

// eslint-disable-line react-hooks/exhaustive-deps
// Menü einer Liste (lang drücken auf die Kachel bzw. auf den Namen im Listenkopf); imKopf: ohne Verschieben/Auswählen
export function oeffneListeDetail(app, id) {
  const { setAktiveListeId, setAnsicht, setListeNurAus, setListenBereich, setTab, vorigerListenBereich } = app;
    setListeNurAus(false);
    setAktiveListeId(id); setTab("listen"); setAnsicht("liste-detail"); window.scrollTo(0, 0); vorigerListenBereich.current = null; setListenBereich(null);
  }

export function listenMenue(app, l, imKopf = false) {
  const { waehleListenBereich, faelligVonListen, listenKopieName, listenOrdner, oeffneExport, oeffneListeDetail, oeffneSatzFenster, oeffneSynFenster, resetImport, setAnsicht, setImportBestehendId, setImportZielTyp, setInGruppe, setKlammerZiel, setListeMenueId, setListeNurAus, setListenAuswahl, setListenBereich, setListenSortModus, setListenWahl, setMergeQuelleId, setModal, setModalFehler, setModalInput, setTab, setZuruecksetzenArten, sichtbareListen, sprachFilter, verschiebeListenInOrdner } = app;
    const gefiltert = sprachFilter !== "alle";
    const herausN = (lsLesen(SK.liste(l.id))?.vokabeln || []).filter(v => v.herausgenommen).length;   // 176
    // 235: gruppiert – direkt Öffnen, dann Lernen / Ablage / Inhalt
    return [
      ...(imKopf ? [] : [{ label: "📂 Liste bearbeiten", fn: () => oeffneListeDetail(l.id) }]),   // 225: antippen fragt ab, öffnen über das Menü
      ...gruppe(GRUPPE.lernen, [
        herausN && { label: `🚫 Herausgenommene (${herausN})`, fn: () => { oeffneListeDetail(l.id); setListenBereich("vokabeln"); setListeNurAus(true); } },
        { label: "↺ Lernstand zurücksetzen", fn: () => { setListeMenueId(l.id); setZuruecksetzenArten(new Set(Object.keys(SCORE_FELD))); setModal("liste-zuruecksetzen"); } },
        { label: "＋ Quiz erstellen", fn: () => app.oeffneQuizErstellen([l.id]) },   // 364: unter Lernen; 514: statt „▦ In mehrere Quiz aufteilen“ – Ein Quiz oder aufteilen
      ]),
      ...(imKopf ? [] : gruppe(GRUPPE.ablage, [   // 327: im Kopf der geöffneten Liste ohne Ablage
        { label: "✎ Umbenennen", fn: () => { setListeMenueId(l.id); setModalInput(l.name); setModalFehler(""); setModal("umbenennen"); } },
        { label: "⧉ Duplizieren", fn: () => { setListeMenueId(l.id); setModalInput(listenKopieName(l.name)); setModalFehler(""); setModal("liste-duplizieren"); } },
        !gefiltert && !imKopf && { label: "⇄ Verschieben", fn: () => { setListenSortModus(true); setListenAuswahl([l.id]); } },
        { label: "📁 In Ordner…", fn: () => setInGruppe({ art: "liste", ids: [l.id], name: "" }) },   // 193
        l.ordner && listenOrdner.some(o => o.id === l.ordner) && { label: "↑ Aus dem Ordner", fn: () => verschiebeListenInOrdner([l.id], listenOrdner.find(o => o.id === l.ordner)?.ordner || null) },
        { label: "🗑 Löschen", gefahr: true, fn: () => { setListeMenueId(l.id); setModal("loeschen"); } },
      ])),
      ...gruppe(GRUPPE.inhalt, [
        { label: "＋ Vokabeln importieren", fn: () => { resetImport(); setImportZielTyp("bestehend"); setImportBestehendId(l.id); setTab("listen"); setAnsicht("import"); } },
        { label: "📤 Exportieren", fn: () => oeffneExport([l.id]) },
        imKopf && sichtbareListen.some(x => x.id !== l.id) && { label: "⇲ Zusammenführen", fn: () => { setMergeQuelleId(''); setModal('liste-zusammenfuehren'); } },
        { label: "✨ Beispielsätze ergänzen", fn: () => oeffneSatzFenster(l.id) },
        { label: "≈ Synonyme ergänzen", fn: () => oeffneSynFenster(l.id) },
        { label: "( ) → Info", fn: () => {   // Klammer-Inhalt in die Info-Spalte (verändert den Inhalt)
          const ll = lsGet(SK.liste(l.id));
          if (!imKopf) oeffneListeDetail(l.id);
          setKlammerZiel(ll?.spalten.i1?.aktiv && ll?.spalten.i2?.aktiv ? "i2" : "i1"); setModal("klammern");
        } },
      ]),
      ...(imKopf ? [] : [{ label: "☑ Auswählen", behalten: true, fn: () => { setListenSortModus(false); setListenWahl([l.id]); } }]),
    ];
  }

// Listen-Übersicht als Raster wie bei den gespeicherten Konfigurationen: Lang-Druck → Menü
// (Umbenennen, Duplizieren, Verschieben, Löschen), Lang-Druck und ziehen → verschieben; belegter Platz: tauschen.
// Mit Sprachfilter rücken die sichtbaren Listen zusammen (Verschieben dann nur unter „Alle“).
// Aktionen für eine Listen-Auswahl (Lang-Druck auf eine Kachel der Auswahl oder auf den Auswahl-Kopf)
export function listenWahlMenue(app, ids) {
  const { faelligVonListen, listenOrdner, listenOrdnerOffen, loeseListenOrdnerAuf, oeffneExport, setAuswahlLoeschen, setInGruppe, setListenAuswahl, setListenSortModus, setListenWahl, setVonBis, sprachFilter, verschiebeListenInOrdner, wahlListenIds } = app;
    // 234: Ordner in der Auswahl zählen mit ihrem ganzen Inhalt; Löschen löst sie nur auf
    const istOrdner = id => listenOrdner.some(o => o.id === id);
    const listen = wahlListenIds(ids), ordner = ids.filter(istOrdner), eintraege = ids.filter(id => !istOrdner(id));
    return [   // 235: direkt Export, Fällige; Ablage gruppiert
      ...(listen.length ? [{ label: `📤 Exportieren (${listen.length})`, behalten: true, fn: () => oeffneExport(listen) }] : []),
      ...gruppe(GRUPPE.ablage, [
        sprachFilter === "alle" && { label: "⇄ Verschieben", fn: () => { setListenWahl(null); setListenSortModus(true); setListenAuswahl(ids); } },
        { label: `📁 In Ordner… (${ids.length})`, fn: () => setInGruppe({ art: "liste", ids, name: "" }) },   // 193
        listenOrdnerOffen && { label: `↑ Aus dem Ordner (${ids.length})`, fn: () => verschiebeListenInOrdner(ids, listenOrdner.find(o => o.id === listenOrdnerOffen)?.ordner || null) },
        eintraege.length ? { label: `🗑 Löschen (${eintraege.length})${ordner.length ? ` · ${ordner.length} Ordner auflösen` : ""}`, gefahr: true, fn: () => setAuswahlLoeschen({ art: "liste", ids: eintraege, ordner }) }
          : { label: `📤 Ordner auflösen (${ordner.length})`, fn: () => { setListenWahl(null); ordner.forEach(o => loeseListenOrdnerAuf(o)); } },
      ]),
      { label: "↔ Von–Bis", behalten: true, fn: () => setVonBis({ art: "liste", id: ids[ids.length - 1] }) },
    ];
  }

// Chips "Gespeichert" (sortierbar) und "Verlauf" (automatisch, letzte 5) – Quiz- und Statistik-Tab
// Kopfzeile Verlauf & Gespeichert (Quiz- und Statistik-Tab): zu und auf gleich aufgebaut – Name + Ü/D/A;
// aufgeklappt zusätzlich eine Info-Zeile (Listen · Nr. · Anzahl). Langer Druck (Quiz): Speichern.
// Mehrfach-Auswahl übernehmen: mehrere → Multiquiz einstellen, eine → laden, keine → Auswahl beenden
export function beendeMultiAuswahl(app, ids, onLaden) {
  const { setMultiAuswahl, stelleMultiquizEin } = app;
    if (ids.length >= 2) stelleMultiquizEin(ids);
    else { setMultiAuswahl(null); if (ids.length === 1) onLaden("gespeichert", ids[0]); }
  }

// Speichern-Menü des Quiz (lang drücken auf den Quiz-Namen bzw. den Start-Knopf)
export function sessionSpeicherAktionen(app) {
  const { aktiverSlot, getSlotEintrag, ladeSlot, oeffneModal, quizKombiListe, setModal, setModalInput, slotNamenVorschlag, ueberspeichereSession, vokabelgruppeGeaendert } = app;
    if (!quizKombiListe) return null;
    if (vokabelgruppeGeaendert && aktiverSlot?.typ === "gespeichert") {
      const name = getSlotEintrag("gespeichert", aktiverSlot.id)?.name || "";
      return [
        { label: `💾 Überspeichern „${name}“`, fn: ueberspeichereSession },
        { label: "💾 Als neues Quiz speichern", fn: () => { setModalInput(slotNamenVorschlag()); setModal("slot-speichern"); } },
        { label: "↺ Verwerfen", fn: () => ladeSlot(aktiverSlot.typ, aktiverSlot.id) },
      ];
    }
    return [{ label: "💾 Speichern", fn: () => oeffneModal("slot-speichern") }];
  }

// Lernfortschritt je Art (Mini-Kreise) für eine Vokabelmenge; aus = keine passenden Vokabeln
export function lernstandJeArt(app, voks, listeId = null) {
  const { einstellungen } = app;
    const schwelle = einstellungen.gelerntSchwelle ?? 0;
    voks = voks.filter(v => !v.herausgenommen);   // 176: zählen nicht mit
    return Object.fromEntries(QUIZ_ARTEN.map(a => {
      const sicht = statistikSicht(voks, a, listeId);
      return [a, { pct: lernProzent(sicht.map(v => v.fortschritt?.score), schwelle), aus: sicht.length === 0 }];
    }));
  }

// 217: Listen als Quiz-Kacheln – antippen fragt die Liste ab, kurz halten wählt nur (Blätter-Modus), Ordner antippen öffnet
export function uebernimmListe(app, id) {
  const { ladeSlot, leuchte, setBlaettern, setQuizBereichTyp, setQuizCheckboxAuswahl, setSlotVorschau, setSlotVorschauListe } = app;
    setBlaettern(false); setSlotVorschau(null); setSlotVorschauListe(false);
    ladeSlot("listen", id); leuchte("slotkopf");
    setQuizBereichTyp("alle"); setQuizCheckboxAuswahl(new Set());   // 298: antippen lädt die ganze Liste
  }

// Info-Fläche unter dem Quiz-Kopf: immer das Quiz, die oben steht (angetippt, sonst die geladene bzw. die aktuelle Auswahl)
export function infoEintrag(app, statistik) {
  const { getSlotsData, wahlQuizIds, aktiverSlot, getSlotEintrag, multiAuswahl, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, sichtbareListen, slotVorschau, statistikAktiverSlot, statistikBereichTyp, statistikCheckboxAuswahl, statistikListenIds } = app;
    // 234: Ordner in der Auswahl zählen mit ihrem Inhalt
    const ordnerVon = id => (getSlotsData().ordner || []).find(o => o.id === id);
    if (multiAuswahl?.length === 1 && !ordnerVon(multiAuswahl[0])) return getSlotEintrag("gespeichert", multiAuswahl[0]);   // eine gewählt: ihre Info (voller Name)
    if (multiAuswahl?.length) return { id: "_wahl", name: multiAuswahl.length === 1 ? `📁 ${ordnerVon(multiAuswahl[0]).name}` : `${multiAuswahl.length}${multiAuswahl.some(ordnerVon) ? "" : " Quiz"} ausgewählt`,
      multi: wahlQuizIds(multiAuswahl).map(id => ({ id, name: getSlotEintrag("gespeichert", id)?.name || id })) };
    const mitKonfig = e => e?.istListe && !e.konfiguration ? { ...e, konfiguration: { listenIds: [e.id], bereichTyp: "alle" } } : e;   // 217
    if (slotVorschau) return mitKonfig(getSlotEintrag(slotVorschau.typ, slotVorschau.id));
    // 545: offener Schulordner unter Schule – die Info wertet den ganzen Schulordner aus (alle Wörter seiner Aufgaben)
    const so = app.auswahlStufe === 3 && app.slotSektionAufgeklappt ? schulordnerVon(getSlotsData().ordner || [], app.slotOrdner) : null;
    if (so) {
      const keys = schulwissen(getSlotsData().gespeichert, so.id);
      return { id: "_schule", name: `🎓 ${so.name}`, konfiguration: { listenIds: [...new Set(keys.map(k => k.split("__")[0]))], bereichTyp: "bereich", vokabelAuswahl: keys } };
    }
    const slot = statistik ? statistikAktiverSlot : aktiverSlot;
    const e = slot ? mitKonfig(getSlotEintrag(slot.typ, slot.id)) : null;
    // 389: geladene Liste → die Info zählt das tatsächlich Geladene (z. B. nur die heute abgefragten bzw. gefilterten)
    if (e?.istListe) {
      const ids = statistik ? (statistikListenIds ? [...statistikListenIds] : null) : quizTabListen;   // 436: in der Statistik ein Set (hat kein .length) – sonst zeigte die Info immer die ganze Liste
      if (ids?.length) return { ...e, konfiguration: { ...e.konfiguration, listenIds: [...ids], bereichTyp: statistik ? statistikBereichTyp : quizBereichTyp,
        vokabelAuswahl: [...(statistik ? statistikCheckboxAuswahl : quizCheckboxAuswahl)] } };
    }
    if (e) return e;
    if (statistik) return { id: "_auswahl", name: statistikListenIds ? "Auswahl" : "▦ Alle Listen",
      konfiguration: { listenIds: statistikListenIds ? [...statistikListenIds] : sichtbareListen.map(l => l.id), bereichTyp: statistikBereichTyp, vokabelAuswahl: [...statistikCheckboxAuswahl] } };
    return { id: "_auswahl", name: "Neues Quiz", konfiguration: { listenIds: quizTabListen, bereichTyp: quizBereichTyp, vokabelAuswahl: [...quizCheckboxAuswahl] } };
  }

// Nach dem Quiz direkt zur Statistik: mit Quiz → deren Eintrag (ganze Vokabelgruppe),
// sonst genau die Vokabeln dieser Runde
// Nach einer Gruppen-Runde aus der Statistik: zurück in genau diese Statistik (Auswahl, Art, Filter unverändert)
export function zurueckZurStatistik(app) {
  const { setAnsicht, setQuiz, setTab } = app;
    setQuiz(null);
    setAnsicht("uebersicht");
    setTab("statistik");
  }

// Runde verlassen: zurück ins Lernen, in die Statistik (Gruppen-Runde) oder zur Übersicht
export function verlasseRunde(app) {
  const { beendeQuiz, quiz, zurueckZumLernen, zurueckZurStatistik } = app; if (quiz?.ausLernen) zurueckZumLernen(); else if (quiz?.ausStatistik) zurueckZurStatistik();
  else if (quiz?.ausPlan) app.zurueckZumPlan();   // 503: zurück in den Schulordner (Tagesplan)
  else beendeQuiz(); }

export function zurueckZumLernen(app) {
  const { naechstesLernPaket, quizStufeRef, setAnsicht, setLernen, setQuiz } = app;
    quizStufeRef.current = null;
    setQuiz(null);
    setAnsicht("uebersicht");
    setLernen(l => l && naechstesLernPaket(l));
  }

export function zurRundenStatistik(app, abschluss) {
  const { setSlotSektionAufgeklappt, aktiveListeId, aktiverSlot, getSlotEintrag, ladeSlotStatistik, quiz, setStatistikArt, setStatistikFilter, setStatistikVollbild, setTab, zurueckZurStatistik } = app;
    const q = quiz;
    if (q?.ausStatistik) { zurueckZurStatistik(); return; }
    abschluss();
    
    
    setStatistikVollbild(false);
    
    setStatistikFilter(new Set(['negativ', 'nie', 'arbeit', 'gelernt']));
    setStatistikArt(q?.modus === "diktat" ? "diktat" : q?.scoreFeld === "akzentFortschritt" ? "akzente" : "uebersetzung");
    setSlotSektionAufgeklappt(false);   // 332: offen zeigt die Statistik nur die Auswahl
    setTab("statistik");
  }

export function brecheQuizAb(app) {
  const { beendeQuiz, quiz, setQuiz, updateSessionSlotFortschritt } = app;
    if (!quiz) { beendeQuiz(); return; }
    if (quiz.istSessionModus) {
      // In der Wiederholung wurde das ganze Paket bereits einmal abgefragt
      const answeredIds = quiz.zuordnung ? [...new Set(quiz.zuordnung.beantwortet || [])] : quiz.wiederholungDurchgang ? (quiz.sessionVokIds || []) : [...new Set(
        (quiz.vokabeln || []).slice(0, quiz.index || 0).map(v => v.id)
      )];
      if (answeredIds.length > 0) updateSessionSlotFortschritt(answeredIds, false);
    }
    const gezaehlt = !!quiz.istSessionModus && !!durchlaufLesen() && ((quiz.zuordnung ? (quiz.zuordnung.beantwortet || []).length : quiz.wiederholungDurchgang ? (quiz.sessionVokIds || []).length : (quiz.index || 0)) > 0);
    const ges = (quiz.quizRichtigAnzahl || 0) + (quiz.quizFalschAnzahl || 0);
    if (ges > 0) {
      // 253: Zustand vor der Pause merken – „▶ Fortsetzen“ macht weiter, wo pausiert wurde
      setQuiz(prev => ({...prev, phase: "fertig", abgebrochen: true, pause: { phase: prev.phase, gezaehlt }}));
    } else {
      beendeQuiz("pause");   // 420
    }
  }

// 253: Pause zurücknehmen – weiter mit der Vokabel, bei der pausiert wurde. Das Pausieren hat das Paket im
// Session-Slot schon einmal gezählt; beim Paket-Ende wird es erneut gezählt, daher hier wieder abziehen.
export function setzeQuizFort(app) {
  const { durchlaufSpeichern, quiz, setQuiz, setSessionSlotAktiv } = app;
    const p = quiz?.pause;
    if (!p) return;
    if (p.gezaehlt) {
      const d = durchlaufLesen();
      if (d && d.pakete > 0) durchlaufSpeichern(durchlaufPauseZurueck(d));   // 365/444: Teil-Paket der Pause wieder heraus
    }
    setQuiz(prev => { if (!prev?.pause) return prev; const { pause, ...rest } = prev; return { ...rest, phase: pause.phase, abgebrochen: false }; });
  }

// Regeln der laufenden Runde: Stufe der Einstellungen; Quiz nach dem Lernen ("lernen"): Regeln wie Leicht,
// wie Schwer oder ohne Hilfen (Standard; „Lernen einstellen“), aber nie ein Punktabzug –
// eine einmalige Gelegenheit, den Score zu verbessern
export function quizRegeln(app) {
  const { einstellungen, lernEinstellungen, quizStufeRef } = app;
    if (quizStufeRef.current !== "lernen") return stufenRegeln(einstellungen);
    const qs = lernEinstellungen().quizStufe;
    const r = { ...stufenRegeln({ ...einstellungen, modus: qs === "einfach" ? "einfach" : "schwer" }), falschAbzug: false, aufdeckenAbzug: false };
    return qs === "ohne" ? { ...r, akzentHervorheben: false, akzentZaehler: false, akzenteTolerant: false } : r;
  }
