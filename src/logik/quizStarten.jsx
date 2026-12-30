import { BLITZ_SEKUNDEN, PAKET_ALLE, STANDARD_ANTWORT_MODUS, antwortSpaltenFuer, generiereButtons, inReise, istMC, istRunde, lernModusSpalten, loeseSpaltenModusAuf, modiVon, ordneVokabeln, zuordnungEinst } from "../quiz.jsx";
import { TYPEN } from "../speicher.js";
import { antwortTeileVon } from "./antworten.js";
import { durchlaufLesen } from "./durchlauf.ts";

// 445: Quiz und Diktat starten (aus App.jsx, Aufteilung Schritt 3). Welche Vokabeln dazugehören, zählt die zentrale Berechnung
// (quizMengeFuer → logik/quizMenge.js); der Durchlauf läuft über durchlaufZumPaket (logik/durchlauf.js). app = die Namen der Komponente.

export function starteDiktat(app, force = false, overrideSlot = null, gruppe = null) {
  const { aktiveListe, aktiverSlot, diktatPlayCountRef, durchlaufZumPaket, einstellungen, flashTimerRef, getKombinierteListe, merkeRundeImVerlauf, nochmalRef, paketVerlaufId, quizBereichTyp, quizCheckboxAuswahl, quizDiktatSpalte, quizDiktatUebersetzung, quizMengeFuer, quizPaketGroesse, quizReihenfolge, quizSessionModus, quizTabListen, quizUnbeantwortetZuerst, sessionSlotAktiv, sessionSlotKonflikt, setAnsicht, setDiktatListeAufgeklappt, setDiktatManualPlays, setGruppenAenderungsDialog, setQuiz, setSessionUeberschreibenModal, speichereListenKonfig, vokabelgruppeGeaendert } = app;
  // gruppe (Set von Vokabel-IDs, Quiz aus der Statistik): einmalige Runde nur mit diesen Vokabeln –
  // Auswahl, Konfiguration und Quiz-Fortschritt bleiben unberührt; schlechteste zuerst, ohne Score-Grenze
  const reihenfolgeQ = gruppe ? "schlechteste" : quizReihenfolge;
  const unbeantwortetQ = gruppe ? { schlechteste: true } : quizUnbeantwortetZuerst;
  const kombiListe = quizTabListen.length > 0 ? getKombinierteListe(quizTabListen) : aktiveListe;
  if (!kombiListe) return;
  const isPakete = !gruppe && quizSessionModus === "pakete";
  if (isPakete && quizPaketGroesse == null) return;
  const effSlot = overrideSlot !== null ? overrideSlot : aktiverSlot;
  if (effSlot?.typ === "listen") speichereListenKonfig(effSlot.id);   // 217: Einstellungen der Liste merken
  if (!force && isPakete && sessionSlotAktiv && sessionSlotKonflikt() && effSlot?.typ !== 'gespeichert' && effSlot?.typ !== "listen") {
    setSessionUeberschreibenModal(true); return;
  }
  let voks = kombiListe.vokabeln.filter(v => v[quizDiktatSpalte]);
  if (gruppe) voks = voks.filter(v => gruppe.has(v.id));
  else if (quizBereichTyp === "bereich" && quizCheckboxAuswahl.size > 0) {
    voks = voks.filter(v => quizCheckboxAuswahl.has(v.id));
  }
  const listenSlot = effSlot?.typ === 'gespeichert' || effSlot?.typ === "listen";   // 217: Liste wie gespeichertes Quiz
  if (isPakete && listenSlot && !force && vokabelgruppeGeaendert) { setGruppenAenderungsDialog(true); return; }
  const existingSlot = isPakete ? durchlaufLesen() : null;
  const laufend = existingSlot && !sessionSlotKonflikt() && (listenSlot || (effSlot && overrideSlot === null)) ? existingSlot : null;
  // 440: dieselbe zentrale Berechnung wie beim Quiz (Diktat ohne Fällige)
  const heuteDazu = nochmalRef.current; nochmalRef.current = false;   // 441
  const menge = gruppe ? null : quizMengeFuer(voks, { feld: "diktatFortschritt", laufend, heuteDazu });
  if (menge) voks = menge.neue;
  const quizGesamt = isPakete && menge ? menge.gesamt : 0;   // 440: Gesamtzahl des ganzen Quiz
  const sessionIds = isPakete ? voks.map(v => v.id) : null;
  if (isPakete) durchlaufZumPaket(laufend, () => listenSlot ? { slotTyp: effSlot.typ, slotId: effSlot.id }
    : { slotTyp: "verlauf", slotId: overrideSlot?.typ === "verlauf" ? overrideSlot.id : paketVerlaufId(effSlot) }, { gesamt: quizGesamt, voks, feld: "diktatFortschritt" });   // 244: ein Paket behält seinen Eintrag
  voks = ordneVokabeln(voks, "diktatFortschritt", reihenfolgeQ, unbeantwortetQ);
  if (isPakete) voks = voks.slice(0, quizPaketGroesse);
  if (voks.length === 0) return;
  if (!isPakete && !gruppe) merkeRundeImVerlauf(effSlot, Object.fromEntries(voks.map(v => [v.id, v.fortschritt?.score ?? null])));
  if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
  setDiktatListeAufgeklappt(false);
  setDiktatManualPlays(0);
  diktatPlayCountRef.current = 0;
  setQuiz({
    modus: "diktat",
    diktatSpalte: quizDiktatSpalte,
    diktatUeberspalte: quizDiktatUebersetzung,
    liste: kombiListe, vokabeln: voks, index: 0,
    phase: "eingabe", eingabe: "", flash: false,
    diktatAufgedeckt: 0, diktatErgebnisse: [], feedback: "",
    sessionVokIds: isPakete ? voks.map(v => v.id) : null,
    istSessionModus: isPakete,
    ausStatistik: !!gruppe,   // Gruppen-Runde aus der Statistik: danach dorthin zurück
    quizGesamt, sessionIds, scoreFeld: "diktatFortschritt", rundeStartZeit: Date.now(), heuteGesperrt: isPakete && menge ? menge.heuteAus : 0,
    rundeStartScores: Object.fromEntries(voks.map(v => [v.id, v.diktatFortschritt?.score ?? null])),
  });
  setAnsicht("quiz");
}

export function starteQuiz(app, force = false, overrideSlot = null, gruppe = null, stufe = null) {
  const { abfrageZielAnzahl, abfrageZielModus, abfrageZielScore, abfrageZielScoreTyp, abfrageZielWiederholung, aktiveListe, aktiverSlot, durchlaufZumPaket, einstellungen, faelligePool, flashTimerRef, getKombinierteListe, merkeRundeImVerlauf, mitZuordnungMix, nochmalRef, nurFaelligRef, paketVerlaufId, quizAntwortTypenGeordnet, quizAusgewaehlt, quizBereichTyp, quizCheckboxAuswahl, quizFaellig, quizFrageTyp, quizInfoTypenSession, quizMengeFuer, quizModus, quizPaketGroesse, quizRegeln, quizReihenfolge, quizSessionModus, quizSpalteModus: spalteModusEinst, quizStufeRef, quizTabListen, quizUnbeantwortetZuerst, quizZeigeInfo, sessionSlotAktiv, sessionSlotKonflikt, setAnsicht, setGruppenAenderungsDialog, setQuiz, setSessionUeberschreibenModal, speichereListenKonfig, starteDiktat, verteileOhneAkzent, vokabelgruppeGeaendert, zuordnungRunde } = app;
  quizStufeRef.current = stufe;
  // 503 Lernmodus: Antwortarten kommen aus dem Modus (nicht bei reinen Akzent-Quiz)
  const quizSpalteModus = lernModusSpalten(spalteModusEinst, quizModus === "rotierend" ? quizAusgewaehlt : quizAntwortTypenGeordnet,
    quizModus !== "rotierend" && quizAntwortTypenGeordnet.length > 0 && quizAntwortTypenGeordnet.every(t => spalteModusEinst[t] === "akzent"));
  // gruppe (Set von Vokabel-IDs, Quiz aus der Statistik): einmalige Runde nur mit diesen Vokabeln –
  // Auswahl, Konfiguration und Quiz-Fortschritt bleiben unberührt; schlechteste zuerst, ohne Score-Grenze
  const reihenfolgeQ = gruppe ? "schlechteste" : quizReihenfolge;
  const unbeantwortetQ = gruppe ? { schlechteste: true } : quizUnbeantwortetZuerst;
  if (quizModus === "diktat") { starteDiktat(force, overrideSlot, gruppe); return; }
  const kombiListe = quizTabListen.length > 0 ? getKombinierteListe(quizTabListen) : aktiveListe;
  if (!kombiListe) return;
  const isPakete = !gruppe && quizSessionModus === "pakete";
  if (isPakete && quizPaketGroesse == null) return;
  const effSlot = overrideSlot !== null ? overrideSlot : aktiverSlot;
  if (effSlot?.typ === "listen") speichereListenKonfig(effSlot.id);   // 217: Einstellungen der Liste merken
  if (!force && isPakete && sessionSlotAktiv && sessionSlotKonflikt() && effSlot?.typ !== 'gespeichert' && effSlot?.typ !== "listen") {
    setSessionUeberschreibenModal(true); return;
  }
  const alleAbfragbar = quizModus === "rotierend"
    ? quizAusgewaehlt
    : [quizFrageTyp, ...quizAntwortTypenGeordnet].filter(Boolean);
  const sitzungsInfoTypen = [
    ...quizInfoTypenSession,
    ...TYPEN.filter(t => t.startsWith('i') && kombiListe.spalten[t].aktiv && quizZeigeInfo[t]),
  ];

  let voks = kombiListe.vokabeln.filter(v => !v.herausgenommen && alleAbfragbar.every(t => v[t]));

  if (gruppe) voks = voks.filter(v => gruppe.has(v.id));
  else if (quizBereichTyp === "bereich" && quizCheckboxAuswahl.size > 0) {
    voks = voks.filter(v => quizCheckboxAuswahl.has(v.id));
  }
  // Akzent-Spalten: Wörter ohne Akzent nur auf Wunsch – sonst wird für sie nur die Akzent-Spalte
  // übersprungen; ganz raus nur, wenn keine andere Antwortspalte bleibt. Reine Akzent-Abfrage nutzt den Akzent-Score
  const akzentOhneAuslassen = !quizRegeln().akzentOhneMischen;
  voks = voks.filter(v => antwortSpaltenFuer(v, quizModus === "rotierend" ? quizAusgewaehlt : quizAntwortTypenGeordnet,
    quizSpalteModus, akzentOhneAuslassen).length > 0);
  const scoreFeld = quizModus !== "rotierend" && quizAntwortTypenGeordnet.length > 0
    && quizAntwortTypenGeordnet.every(t => quizSpalteModus[t] === "akzent") ? "akzentFortschritt" : "fortschritt";
  const gruppeVokIds = voks.map(v => v.id);   // ganze Vokabelgruppe inkl. Gelernter (für Lern-Bilanz)
  const schwelleQ = einstellungen.gelerntSchwelle ?? 0;
  // 440: welche Vokabeln dazugehören, zählt die zentrale Berechnung (logik/quizMenge.js) – dieselbe wie die Übersicht
  const nurFaellig = nurFaelligRef.current; nurFaelligRef.current = false;
  const faelligGeht = !gruppe && scoreFeld === "fortschritt" && schwelleQ > 0;
  const fremdeAn = faelligGeht && quizFaellig.modus === "sprache";
  const heuteDazu = nochmalRef.current; nochmalRef.current = false;   // 441
  const fp = faelligGeht ? faelligePool(voks) : { eigene: [], fremde: [] };
  const nurAkzentQ = scoreFeld === "akzentFortschritt";
  const isPaketeQ = isPakete && !nurFaellig;   // „Nur Fällige“: eine Runde, der Quiz-Fortschritt bleibt
  const listenSlot = effSlot?.typ === 'gespeichert' || effSlot?.typ === "listen";   // 217: Liste wie gespeichertes Quiz
  if (isPaketeQ && listenSlot && !force && vokabelgruppeGeaendert) { setGruppenAenderungsDialog(true); return; }
  const existingSlot = isPaketeQ ? durchlaufLesen() : null;
  const konflikt = existingSlot && sessionSlotKonflikt();
  const laufend = existingSlot && !konflikt && (listenSlot || (effSlot && overrideSlot === null)) ? existingSlot : null;
  let faelligQ = [], menge = null;
  if (nurFaellig) {   // eine Runde nur mit Fälligen (höchstens eine Paketgröße)
    const pool = [...fp.eigene, ...(fremdeAn ? fp.fremde : [])];
    faelligQ = pool.slice(0, quizPaketGroesse && quizPaketGroesse < PAKET_ALLE ? quizPaketGroesse : pool.length);
    voks = [];
  } else if (!gruppe) {
    menge = quizMengeFuer(voks, { feld: scoreFeld, laufend, fp, heuteDazu });
    voks = menge.neue; faelligQ = menge.faelligQ;
  }
  const zuLernenIds = new Set(menge ? menge.k.zuLernen.map(v => v.id) : []);
  const quizGesamt = isPaketeQ && menge ? menge.gesamt : 0;   // 440: Gesamtzahl des ganzen Quiz (samt Fälliger)
  const sessionIds = isPaketeQ ? voks.map(v => v.id) : null;

  if (isPaketeQ) durchlaufZumPaket(laufend, () => listenSlot ? { slotTyp: effSlot.typ, slotId: effSlot.id }
    : { slotTyp: "verlauf", slotId: overrideSlot?.typ === "verlauf" ? overrideSlot.id : paketVerlaufId(effSlot) }, { gesamt: quizGesamt, voks, feld: scoreFeld });   // 244: ein Paket behält seinen Eintrag
  const restNeu = voks.length;   // 267: noch offene reguläre Vokabeln des Quiz (für die Verteilung der Fälligen)
  voks = ordneVokabeln(voks, scoreFeld, reihenfolgeQ, unbeantwortetQ);

  if (nurAkzentQ && quizRegeln().akzentOhneMischen) voks = verteileOhneAkzent(voks, quizAntwortTypenGeordnet);
  // 267: Fällige zufällig dazwischen streuen – je Platz mit Wahrscheinlichkeit offen-fällig / (offen-fällig + offen-neu),
  // so stimmt die Gesamtzahl über das ganze Quiz; ein Paket behält seine Größe
  if (faelligQ.length) {
    const plaetze = isPaketeQ ? Math.min(quizPaketGroesse, voks.length + faelligQ.length) : voks.length + faelligQ.length;
    let rn = Math.max(restNeu, voks.length), rf = faelligQ.length, iN = 0, iF = 0;
    const erg = [];
    for (let i = 0; i < plaetze; i++) {
      const nimmF = iF < faelligQ.length && (iN >= voks.length || Math.random() < rf / (rf + rn));
      if (nimmF) { erg.push(faelligQ[iF++]); rf--; } else if (iN < voks.length) { erg.push(voks[iN++]); rn--; } else break;
    }
    faelligQ = faelligQ.slice(0, iF);
    voks = erg;
  } else if (isPaketeQ) voks = voks.slice(0, quizPaketGroesse);
  if (voks.length === 0) return;
  // Fällige aus anderen Listen: für diese Runde mit in die Liste (Score landet über _listeId in ihrer Liste)
  const fremdeF = faelligQ.filter(v => !kombiListe.vokabeln.some(x => x.id === v.id));
  const listeQ = fremdeF.length ? { ...kombiListe, vokabeln: [...kombiListe.vokabeln, ...fremdeF] } : kombiListe;
  if (!isPaketeQ && !gruppe) merkeRundeImVerlauf(effSlot, Object.fromEntries(voks.map(v => [v.id, v[scoreFeld]?.score ?? null])));

  function getFA(idx) {
    if (quizModus === "rotierend") {
      const ft = alleAbfragbar[idx % alleAbfragbar.length];
      return { frageTyp: ft, antwortTypen: alleAbfragbar.filter(t => t !== ft) };
    }
    return { frageTyp: quizFrageTyp, antwortTypen: quizAntwortTypenGeordnet };
  }

  const basisFA = getFA(0);   // ungefiltert; je Vokabel werden Akzent-Spalten ohne Akzent ggf. ausgelassen
  const frageTyp = basisFA.frageTyp;
  const antwortTypen = antwortSpaltenFuer(voks[0], basisFA.antwortTypen, quizSpalteModus, akzentOhneAuslassen, true);
  const erstesTeile = antwortTeileVon(voks[0][antwortTypen[0]]?.wert, antwortTypen[0]);
  const spalteModus0 = loeseSpaltenModusAuf(quizSpalteModus, voks[0], frageTyp, antwortTypen[0], voks.length);
  const ersterModusTyp0 = spalteModus0[antwortTypen[0]] || STANDARD_ANTWORT_MODUS;
  const erstesMC = istMC(ersterModusTyp0)
    ? generiereButtons(voks, voks[0], antwortTypen[0], ersterModusTyp0) : null;

  const startScoresZiel = abfrageZielModus === "score" && abfrageZielScoreTyp === "session"
    ? Object.fromEntries(voks.map(v => [v.id, v[scoreFeld]?.score ?? 0]))
    : null;
  const abfrageZiel = abfrageZielModus !== "anzahl" || abfrageZielAnzahl > 1
    ? { modus: abfrageZielModus, anzahl: abfrageZielAnzahl, wiederholung: abfrageZielWiederholung,
        score: abfrageZielScore, scoreTyp: abfrageZielScoreTyp, runde: 0, startScoresZiel,
        ...(abfrageZielModus === "blitz" ? { sek: BLITZ_SEKUNDEN, ende: Date.now() + BLITZ_SEKUNDEN * 1000 } : {}) }
    : null;

  if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
  const neuQuiz = {
    sitzungsInfoTypen, modus: quizModus, spalteModus: spalteModus0, spalteModusBasis: quizSpalteModus,
    liste: listeQ, vokabeln: voks, index: 0, faelligIds: faelligQ.map(v => v.id),   // 267
    zuLernenIds: voks.filter(v => zuLernenIds.has(v.id)).map(v => v.id),   // 440: „Zu lernen“ dieses Pakets (Grundlage des Fälligen-Anteils)
    heuteGesperrt: isPaketeQ && menge ? menge.heuteAus : 0,   // 440: heute schon abgefragte (Heute aus) – kommen morgen wieder
    frageTyp, antwortTypen, antwortTypIndex: 0, basisFA, akzentOhneAuslassen,
    phase: "eingabe", eingabe: "", flash: false, infoSichtbar: false, synSichtbar: false, infoSeite: 0,
    antwortTeile: erstesTeile, weitereIndices: [], weiterePos: 0,
    mcButtons: erstesMC?.buttons || [], mcRichtig: erstesMC?.richtig || [],
    vorigeAntworten: [], sessionFalsch: {}, feedback: "", mcWechsel: false,
    aktuelleFehlversuche: 0, falschFlash: false, richtigMap: {}, spaltenErgebnisse: {}, vokErgebnis: null, gewertet: {},
    quizRichtigAnzahl: 0, quizFalschAnzahl: 0,
    sessionVokIds: isPaketeQ ? voks.map(v => v.id) : null,
    istSessionModus: isPaketeQ,
    ausStatistik: !!gruppe,   // Gruppen-Runde aus der Statistik: danach dorthin zurück
    quizGesamt, sessionIds, abfrageZiel,
    rundeStartScores: Object.fromEntries(voks.map(v => [v.id, v[scoreFeld]?.score ?? null])), rundeStartZeit: Date.now(),
    gruppeVokIds, scoreFeld,
    ...(abfrageZiel?.modus === "blitz" || abfrageZiel?.modus === "serie" ? { spielZaehler: 0, spielBeantwortet: [], spielBasis: voks } : {}),
  };
  // Zuordnung: Runden zu mehreren Vokabeln (Frage-Spalte + Antwort-Spalten, höchstens 4)
  const wechselnd = quizModus === "rotierend";
  const zuoTypen = wechselnd ? alleAbfragbar : quizAntwortTypenGeordnet;
  const mitZuo = !gruppe ? zuoTypen.filter(t => modiVon(quizSpalteModus[t]).some(istRunde)) : [];
  const nurZuordnung = mitZuo.length > 0 && zuoTypen.every(t => modiVon(quizSpalteModus[t]).every(istRunde));
  const rundenArten = mitZuo.length ? modiVon(quizSpalteModus[mitZuo[0]]).filter(istRunde) : [];
  if (mitZuo.length) {
    const ze = zuordnungEinst(einstellungen), r = quizRegeln();
    const grenze = Math.max(3, Math.min(window.innerWidth > 700 ? 12 : 10, Math.floor((window.innerHeight - 200) / (Math.max(52, Math.min(70, window.innerHeight * .082)) + 9))));
    const basis = { spalten: (wechselnd ? alleAbfragbar : [quizFrageTyp, ...quizAntwortTypenGeordnet]).slice(0, 4), wechselnd, paare: Math.max(3, Math.min(ze.paare, grenze)), zeit: ze.zeit, sek: ze.sek,
      amEnde: !!r.zuordnungAmEnde && !inReise(), abzug: !!r.zuordnungAbzug, runde: 0, arten: rundenArten };
    if (nurZuordnung) {
      neuQuiz.abfrageZiel = null;
      neuQuiz.zuordnung = { ...basis, queue: voks.map(v => v.id), beantwortet: [] };
      setQuiz(zuordnungRunde(neuQuiz));
    } else setQuiz(mitZuordnungMix({ ...neuQuiz, zuordnungMix: basis }));
  } else setQuiz(neuQuiz);
  setAnsicht("quiz");
}
