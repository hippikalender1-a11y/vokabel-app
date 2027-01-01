import { useState, useCallback, useEffect, useLayoutEffect, useRef, useMemo, Fragment } from "react";
import { createPortal } from "react-dom";
import { GRUPPE, gruppe, zeigeInfo, schliesseInfo, schalteInfoModus, setzeFarbeImMenue } from "./infoEreignisse.js";
import { F, FARB_BASIS, FARB_ROLLEN, FLAECHEN, STUFE_VON, TEXT_FLAECHEN, flaecheVon, flaechenRegeln, kontrast, kontrastText, FARB_VORLAGEN, TEIL_EIGENSCHAFT, elementCSS, elementName, elementSchluessel, farbVariablen, farbeZuHex, farbenAus, fv, hervorgehoben, mische, mitFestenSchriften, schemaVon, setzeSystemLeiste, teilName, zufallsFarben, setzeF, farbenImTon } from "./farben.js";
import { SPALTEN_TAG, dateiVorschau, findeJsonListen, generiereExportText, generierePrompt, istBinaer, parseKolumne, parseKopfZeile, parseZeile } from "./importexport.js";
import { FarbRad, GelerntSterne, IcoCollapse, IcoDown, IcoExpand, IcoPencil, IcoSpk, IcoSpkOn, IcoUp, IcoX, MiniKreis } from "./komponenten.jsx";
import { durchlaufLesen, durchlaufFuerEintrag, neuerDurchlauf, durchlaufPaketStart } from "./logik/durchlauf.ts";
import { useImportZustand, useExportZustand, useStatistikZustand, useDialogZustand, useBearbeitenZustand, useAbfrageZielZustand, useFarbZustand, useEinstellungenAnsichtZustand } from "./zustand/bereiche.js";
import { useStatistikAuswahl, statistikVokabeln } from "./zustand/statistik.js";
import { quizFeldJetzt as quizFeldJetztTeil, quizMengeFuer as quizMengeFuerTeil, faelligePool as faelligePoolTeil, schalterZaehlung as schalterZaehlungTeil, faelligJeSprache as faelligJeSpracheTeil } from "./logik/quizZaehlung.ts";
import { starteQuiz as starteQuizTeil, starteDiktat as starteDiktatTeil } from "./logik/quizStarten.jsx";
import { useKachelGesten } from "./zustand/kachelGesten.js";
import { useRasterZiehen } from "./zustand/rasterZiehen.js";
import { useLernenAblauf } from "./zustand/lernenAblauf.js";
import { useSpaltenAnListen } from "./zustand/spaltenAnListen.js";
import { quizMenge } from "./logik/quizMenge.ts";
import { aehnlicheFalsche, antwortText, flugText, ohneVerrat } from "./logik/antworten.js";
import { ABFRAGE_ART_NAMEN, AKZENTE_FUER_LISTE, AKZENT_HINWEIS, AKZENT_OHNE_ANTEILE, ANTWORT_MODUS_NAMEN, ART_KURZ, BLITZ_SEKUNDEN, FAELLIG_ANTEIL_WAHL, FESTES_ZEICHEN, FORTSCHRITT_BALKEN, GELERNT_SCHWELLE, GRUPPE_BALKEN, LERNEN_STANDARD, LERNEN_TIPPEN, LIGATUR_TEILE, MAX_STUFE, MC_FEHLKLICK_HINWEIS, MODI_REIHENFOLGE, PAKET_ALLE, QUIZ_ARTEN, REKORDE_KEY, SATZ_ARTEN, SATZ_CACHE, SCORE_FELD, STANDARD_ABFRAGE_ZIEL, STANDARD_ANTWORT_GEWICHTE, STANDARD_ANTWORT_MODUS, STANDARD_MAX_SCORE, STANDARD_PAKET_GROESSE, STANDARD_REIHENFOLGE, STANDARD_SESSION_MODUS, STANDARD_UNBEANTWORTET_ZUERST, START_TEXT, STATISTIK_ARTEN, STUFEN_REGELN, WIEDERHOL_TAGE_WAHL, ZUORDNUNG_FARBEN, ZUORDNUNG_SEKUNDEN, ZUORDNUNG_ZEITEN, ZUORDNUNG_ZEITFAKTOR, akzentKacheln, akzentOhneAnteil, akzentVarianten, alternativen, antwortSpaltenFuer, antwortStatus, artBereinigt, artFelderAus, artVonKonfig, artikelInfo, berechneDiktatScore, berechneNeuenScore, clampScore, diktatHint, ersteAlt, faelligAnteil, gelerntScore, generiereButtons, getQuizFeedback, gewichtetWaehlen, hatAkzentWort, hatAkzente, heuteAbgefragt, heuteAnteil, hinweiseAus, istFaellig, istMC, istRichtigeAntwort, istRichtigeEinzeln, istRunde, jubelText, lernLesezeit, lernProzent, loeseSpaltenModusAuf, lueckenPositionen, mischeFaellige, mitHinweis, modiVon, modusErlaubt, negativUmstellen, nrText, ohneAkzent, ohneHinweis, ordneVokabeln, puzzleKacheln, satzFuer, schalterGruppe, scoreSymbole, slotKonfigArt, slotSFAlle, speichereAkzentScore, speichereDiktatScore, speichereScore, standardArtEinstellungen, statistikSicht, stufenRegeln, stufenUmstellen, tagesSperre, umbruch, vokSprache, wiederholTage, zufallMitSeed, zuordnungEinst, setzeAKZENTE_FUER_LISTE, setzeANTWORT_GEWICHTE, imFilter, LERN_GRUPPEN, LERN_GRUPPEN_NAMEN, zuLernenAnzahl, langStufeVon, nurArtikel } from "./quiz.jsx";
import { ansichtVon, anzeigeReihe, ebeneNachReihe, reiheEinsetzen, FREI_ANGEBOTEN, RASTER_MAX_SPALTEN, AUFTEILEN_GROESSEN, GRUPPE_VERWEILEN_MS, haltenHaptik, KACHEL_WAEHLEN_MS, KACHEL_ZIEHEN_MS, KACHEL_LASSO_FREI, MISCH_ARTEN, ORDNER_KNOPF, ORDNER_TIEFE_MAX, RASTER_FREI_ZEILEN, SUCHE_LEER, SUCH_SPALTEN, aufteilenGruppen, ebeneVon, ebenenSpalten, eintraegeImOrdner, gruppenName, nachPlatz, legeInOrdner, loeseOrdnerDaten, nachOrdnerBaum, nameVergleich, neuerOrdnerIn, ordneEbeneAn, ordneRaster, ordnerBereinigen, ordnerPasst, ordnerPfad, ordnerUnter, platziereGruppe, belegteZeilen, rasterGroesse, setzeEbene, sucheVokabeln, zahlDe, zielUnter } from "./raster.js";
import { SATZ_ANZAHLEN, SATZ_BEGLEITSATZ, SATZ_PORTION, istSynonymSpalte, listenInhalt, saetzeAusAntwort, saetzeLaden, saetzeSpeichern, satzPrompt, satzStandAlle, synPrompt, synonymeAus, synonymeAusAntwort } from "./saetze.js";
import { APP_VERSION, AUSBLEND_MS, KOPF_WECHSEL_MS, KOPF_WECHSEL_ZU_MS, LEUCHT_MS, SICHERUNG_TAGE, SICHERUNG_TAG_MS, SK, SLOT_ZU_VERZOEGERUNG, TYPEN, WAHL_ZU_MS, defaultEinstellungen, defaultSlots, ergaenzeSpalten, erstelleSicherung, formatDatum, formatSlotDatum, formatTag, istSicherung, leseDateiAlsText, listenAusSicherung, lsDel, lsGet, lsSet, neueListeObjekt, neuerSlotId, splitInSeiten, stelleSicherungWiederHer, lsLesen } from "./speicher.js";
import { willZurRakete } from "./testmodus.js";
import { SPRACHEN, SPRACH_KUERZEL, mitKuerzel, sprachKuerzelFuer, STIMMEN_PROBE, STIMMEN_WAHL, aeusserung, aktiveStimmen, erkenneSprache, gewaehlteStimme, listeSprache, naechsteStimme, normLang, setzeStimmenWahl, spalteLang, sprachInfo, sprich, sprichAuto, stimmeFuer, stimmeGeschlecht, stimmenFuerSprache, stimmenVarianten, varianteText, vorleseTeile } from "./sprache.js";
import { NSym } from "./symbole.jsx";
import { merkeTag, zeigeHeute } from "./reise/RampeAnsicht.jsx";
import { BEREICHE, BereichLeiste, KopfBereiche } from "./bereiche/BereichLeiste.jsx";
import { CSS, CSS_BASIS, CSS_NEBULA, setzeCSS } from "./stil.js";
import { CSS_SPIEL } from "./stilSpiel.js";
import { ImportAnsicht } from "./bereiche/ImportAnsicht.jsx";
import { QuizTab } from "./bereiche/QuizTab.jsx";
import { ListeDetail } from "./bereiche/ListeDetail.jsx";
import { StatistikTab, StatistikArtZeile } from "./bereiche/StatistikTab.jsx";
import { EinstellungenTab } from "./bereiche/EinstellungenTab.jsx";
import { LernenAnsicht } from "./bereiche/LernenAnsicht.jsx";
import { DiktatAnsicht } from "./bereiche/DiktatAnsicht.jsx";
import { AbfrageAnsicht } from "./bereiche/AbfrageAnsicht.jsx";
import { renderAufteilenKasten as renderAufteilenKastenTeil, renderExportArtWahl as renderExportArtWahlTeil, renderKopfFortschritt as renderKopfFortschrittTeil, renderPaketLeiste as renderPaketLeisteTeil, renderLernBilanz as renderLernBilanzTeil, renderMiniKreise as renderMiniKreiseTeil, renderModusKnoepfe as renderModusKnoepfeTeil, renderRueckblick as renderRueckblickTeil, renderRundenErgebnis as renderRundenErgebnisTeil, renderSessionAuswertung as renderSessionAuswertungTeil, renderSuchleiste as renderSuchleisteTeil, renderVokabelEditor as renderVokabelEditorTeil } from "./bereiche/teile.jsx";
import { gruppenKurz as gruppenKurzTeil, listeOeffnenKopf as listeOeffnenKopfTeil, listenWahlKopf as listenWahlKopfTeil, renderListeInfo as renderListeInfoTeil, renderSlotInfo as renderSlotInfoTeil, renderSlotKopf as renderSlotKopfTeil, renderVollbildKopf as renderVollbildKopfTeil } from "./bereiche/koepfe.jsx";
import { renderFarbschemata as renderFarbschemataTeil } from "./bereiche/farbenAnsicht.jsx";
import { auswahlOrdnerZelle as auswahlOrdnerZelleTeil, listenAuswahlPfad as listenAuswahlPfadTeil, listenNavi as listenNaviTeil, listenRasterPlaetze as listenRasterPlaetzeTeil, ordnerNavi as ordnerNaviTeil, pfadTeile as pfadTeileTeil, quizListenUmschalter as quizListenUmschalterTeil, renderListenRaster as renderListenRasterTeil, renderSlotBereiche as renderSlotBereicheTeil, wahlLeiste as wahlLeisteTeil, schalterRaster as schalterRasterTeil } from "./bereiche/kacheln.jsx";
import { DialogErstellenFenster, DialogGruppenAenderungsDialog, DialogInGruppe, DialogJsonExport, DialogKlammern, DialogLernenEinst, DialogListeZuruecksetzen, DialogListeZusammenfuehren, DialogNeueSession, DialogSaetze, DialogSlotSpeichern, DialogSlotUmbenennen, DialogStimmenHilfe, DialogStufenRegeln, DialogSynonyme, KiPromptAnsicht } from "./bereiche/dialoge.jsx";
import { SchulAufgabeFenster, starteAufgabe as starteAufgabeTeil, renderAufgabeKasten as renderAufgabeKastenTeil } from "./bereiche/SchulAufgabe.jsx";   // 503, 516
import { ordneAn as ordneAnTeil, setzeMinSpalten as setzeMinSpaltenTeil, tt as ttTeil, ttFeld as ttFeldTeil, wechsleStimme as wechsleStimmeTeil } from "./logik/allgemein.jsx";
import { auswahlTafel as auswahlTafelTeil, benenneListenOrdnerUm as benenneListenOrdnerUmTeil, dupliziereListe as dupliziereListeTeil, erstelleListe as erstelleListeTeil, gruppiereListen as gruppiereListenTeil, importOrdnerWahl as importOrdnerWahlTeil, importZielOrdner as importZielOrdnerTeil, legeGezogenAb as legeGezogenAbTeil, listenKopieName as listenKopieNameTeil, listenOrdnerDaten as listenOrdnerDatenTeil, loeschen as loeschenTeil, loeseListenOrdnerAuf as loeseListenOrdnerAufTeil, loescheListenOrdnerKomplett as loescheListenOrdnerKomplettTeil, oeffneModal as oeffneModalTeil, oeffneSynFenster as oeffneSynFensterTeil, setzeListeZurueck as setzeListeZurueckTeil, setzeListenSprache as setzeListenSpracheTeil, setzeSpaltenArt as setzeSpaltenArtTeil, speichereEinst as speichereEinstTeil, speichereIndex as speichereIndexTeil, speichereSpaltenname as speichereSpaltennameTeil, synPortion as synPortionTeil, synZiel as synZielTeil, uebernehmeSynonyme as uebernehmeSynonymeTeil, umbenennen as umbenennenTeil, verweilGeht as verweilGehtTeil, wechsleSprache as wechsleSpracheTeil, zeigeAuswahlTafel as zeigeAuswahlTafelTeil } from "./logik/listen.jsx";
import { fuehreListenZusammen as fuehreListenZusammenTeil, loescheVokabel as loescheVokabelTeil, nimmVokabelHeraus as nimmVokabelHerausTeil, setzeMarkiert as setzeMarkiertTeil, markiereVokabel as markiereVokabelTeil, entferneMarkierungen as entferneMarkierungenTeil, schliesseVokabelBearbeiten as schliesseVokabelBearbeitenTeil, setzeHerausgenommen as setzeHerausgenommenTeil, speichereVokabelBearbeitung as speichereVokabelBearbeitungTeil } from "./logik/vokabeln.jsx";
import { bestaetigeDateiExport as bestaetigeDateiExportTeil, exportStandardName as exportStandardNameTeil, generiereKombiniertenExport as generiereKombiniertenExportTeil, gruppenQuizPasst as gruppenQuizPasstTeil, handleTabWechsel as handleTabWechselTeil, kopiereListen as kopiereListenTeil, oeffneDateiExport as oeffneDateiExportTeil, starteGruppenQuiz as starteGruppenQuizTeil, teileAlsDatei as teileAlsDateiTeil } from "./logik/export.jsx";
import { analysiereImport as analysiereImportTeil, autoMappeKolumnen as autoMappeKolumnenTeil, bestaetigeWiederherstellen as bestaetigeWiederherstellenTeil, exportiereAlsJson as exportiereAlsJsonTeil, exportiereAlsJsonBestaetigt as exportiereAlsJsonBestaetigtTeil, fuehreImportDurch as fuehreImportDurchTeil, getBestehendZielOptionen as getBestehendZielOptionenTeil, getBestehendeListe as getBestehendeListeTeil, importiereAlleListen as importiereAlleListenTeil, importiereAusJsonDaten as importiereAusJsonDatenTeil, ladeSicherungsDatei as ladeSicherungsDateiTeil, resetImport as resetImportTeil, schalteEinstBereich as schalteEinstBereichTeil, setzeMapping as setzeMappingTeil, sichereAlles as sichereAllesTeil, speichereSicherung as speichereSicherungTeil } from "./logik/import.jsx";
import { aendereListenEintrag as aendereListenEintragTeil, aktiviereSlotFortschritt as aktiviereSlotFortschrittTeil, aktuelleKonfiguration as aktuelleKonfigurationTeil, applyKonfiguration as applyKonfigurationTeil, artEinstellungenJetzt as artEinstellungenJetztTeil, benenneOrdnerUm as benenneOrdnerUmTeil, erstelleQuiz as erstelleQuizTeil, erstelleVerlaufEintrag as erstelleVerlaufEintragTeil, faelligeSchluessel as faelligeSchluesselTeil, getSlotEintrag as getSlotEintragTeil, getSlotsData as getSlotsDataTeil, gruppiere as gruppiereTeil, ladeFaellige as ladeFaelligeTeil, ladeSlot as ladeSlotTeil, ladeSlotStatistik as ladeSlotStatistikTeil, listeAlsQuizVorbereiten as listeAlsQuizVorbereitenTeil, loeseOrdnerAuf as loeseOrdnerAufTeil, loescheOrdnerKomplett as loescheOrdnerKomplettTeil, merkeRundeImVerlauf as merkeRundeImVerlaufTeil, rasterEinordnen as rasterEinordnenTeil, schliesseSlotsVerzoegert as schliesseSlotsVerzoegertTeil, setSlotsData as setSlotsDataTeil, setzeSlotPlaetze as setzeSlotPlaetzeTeil, speichereListenKonfig as speichereListenKonfigTeil, toggleInfoSpalte as toggleInfoSpalteTeil, toggleQuizSpalte as toggleQuizSpalteTeil, toggleSpalteRolle as toggleSpalteRolleTeil, toggleVokCheckbox as toggleVokCheckboxTeil, verschiebeInOrdner as verschiebeInOrdnerTeil, wendeArtEinstellungenAn as wendeArtEinstellungenAnTeil, zurUebersetzung as zurUebersetzungTeil } from "./logik/slots.jsx";
import { istSchulordner, schulordnerVon, tagIso } from "./logik/schule.js";
import { lernArten, lernRegeln, reiseArten, reiseTagesGrenze, setzeReiseArt, setzeReiseBuch, steigendStufe } from "./quiz.jsx";
import { ausgleich, fuegeFluegeEin, fuegeSpieleEin, istFlug, istSpiel, teileFluege, nachholen, planeStrecke, pruefeStrecke, waehleArten } from "./logik/strecke.js";
import { merkeSpiel, passendeSpiele, spielWertung, waehleSpiel, zerlegeWort } from "./logik/spielstation.js";
import { FlugStation, ReiseAnsicht, SpielStation } from "./reise/ReiseAnsicht.jsx";
import { HimmelAnsicht } from "./reise/HimmelAnsicht.jsx";
import { RampeAnsicht } from "./reise/RampeAnsicht.jsx";
import { andereHeute, schreibeTag, zaehleZeit } from "./logik/tagebuch.js";
import { planWoerter } from "./bereiche/SchulPlan.jsx";
import { bildKennung, himmelEintrag, merkeImHimmel, schliesseLuecke } from "./reise/himmel.js";
import { reiseFarbe } from "./reise/buehne.js";
import { sternZustaende, spielKey, verteileReise } from "./reise/sterne.js";
import { schulwissen, tagStand } from "./logik/plan.js";
import { beendeLernen as beendeLernenTeil, beendeQuiz as beendeQuizTeil, benenneSlotUm as benenneSlotUmTeil, dupliziereSlot as dupliziereSlotTeil, erstAusQuiz as erstAusQuizTeil, getKombinierteListe as getKombinierteListeTeil, initQuizDefaults as initQuizDefaultsTeil, klappeUebersichtEin as klappeUebersichtEinTeil, kopieName as kopieNameTeil, legeAufteilenAn as legeAufteilenAnTeil, lernEinstellungen as lernEinstellungenTeil, lernInfoZeigen as lernInfoZeigenTeil, lernPause as lernPauseTeil, lernStandVon as lernStandVonTeil, lernenVor as lernenVorTeil, lernenWeiter as lernenWeiterTeil, lernenZurueck as lernenZurueckTeil, loescheAuswahl as loescheAuswahlTeil, loescheSessionSlot as loescheSessionSlotTeil, loescheSlotEintrag as loescheSlotEintragTeil, multiZusammenstellung as multiZusammenstellungTeil, naechstesLernPaket as naechstesLernPaketTeil, schliesseQuizBereiche as schliesseQuizBereicheTeil, sessionStandImQuiz as sessionStandImQuizTeil, setzeLernEinst as setzeLernEinstTeil, setzeLernStand as setzeLernStandTeil, setzeQuizEinstellungenZurueck as setzeQuizEinstellungenZurueckTeil, speichereAlsGespeichert as speichereAlsGespeichertTeil, starteAufteilen as starteAufteilenTeil, brecheErstellenAb as brecheErstellenAbTeil, starteLernQuiz as starteLernQuizTeil, starteLernen as starteLernenTeil, toggleAbfrageModus as toggleAbfrageModusTeil, toggleEinstellungen as toggleEinstellungenTeil, toggleEinzelauswahl as toggleEinzelauswahlTeil, toggleQuizTabListe as toggleQuizTabListeTeil, toggleReihenfolge as toggleReihenfolgeTeil, toggleSessionBereich as toggleSessionBereichTeil, toggleSlotSektion as toggleSlotSektionTeil, ueberspeichereSession as ueberspeichereSessionTeil, updateSessionSlotFortschritt as updateSessionSlotFortschrittTeil, updateSlotSF as updateSlotSFTeil } from "./logik/lernenSessions.jsx";
import { auswahlStuecke as auswahlStueckeTeil, einListenName as einListenNameTeil, sessionAuswertungDaten as sessionAuswertungDatenTeil, sessionAuswertungSeite as sessionAuswertungSeiteTeil, sichtbarHalten as sichtbarHaltenTeil, slotNamenVorschlag as slotNamenVorschlagTeil, springeZuTreffer as springeZuTrefferTeil, sprungKnopf as sprungKnopfTeil, suchInfo as suchInfoTeil, suchMarke as suchMarkeTeil, vonBisLangDruck as vonBisLangDruckTeil, zeileImBlick as zeileImBlickTeil, zuEinstListen as zuEinstListenTeil } from "./logik/auswertung.jsx";
import { kontrastVon, lesbarkeitPruefen, mitArbeit, aendereEigenesSchema as aendereEigenesSchemaTeil, beendeFarbModus as beendeFarbModusTeil, dupliziereSchema as dupliziereSchemaTeil, entferneElementFarbe as entferneElementFarbeTeil, farbRadAbbrechen as farbRadAbbrechenTeil, farbRadAnwenden as farbRadAnwendenTeil, farbRollenBei as farbRollenBeiTeil, klammerAenderungen as klammerAenderungenTeil, loescheSchema as loescheSchemaTeil, oeffneElementFarbRad as oeffneElementFarbRadTeil, oeffneFarbRad as oeffneFarbRadTeil, starteFarbModus as starteFarbModusTeil, uebernehmeFarben as uebernehmeFarbenTeil, verschiebeKlammern as verschiebeKlammernTeil, zufallsSchema as zufallsSchemaTeil } from "./logik/farbmodus.jsx";
import { beendeMultiAuswahl as beendeMultiAuswahlTeil, brecheQuizAb as brecheQuizAbTeil, setzeQuizFort as setzeQuizFortTeil, infoEintrag as infoEintragTeil, lernstandJeArt as lernstandJeArtTeil, listenMenue as listenMenueTeil, listenWahlMenue as listenWahlMenueTeil, oeffneListeDetail as oeffneListeDetailTeil, oeffneSatzFenster as oeffneSatzFensterTeil, quizRegeln as quizRegelnTeil, satzPortion as satzPortionTeil, sessionSpeicherAktionen as sessionSpeicherAktionenTeil, uebernehmeSaetze as uebernehmeSaetzeTeil, uebernimmListe as uebernimmListeTeil, verlasseRunde as verlasseRundeTeil, zurRundenStatistik as zurRundenStatistikTeil, zurueckZumLernen as zurueckZumLernenTeil, zurueckZurStatistik as zurueckZurStatistikTeil } from "./logik/quizStart.jsx";
import { akzentFehlgriff as akzentFehlgriffTeil, akzentStand as akzentStandTeil, beendeVerzoegerung as beendeVerzoegerungTeil, begrenzeOhneAkzent as begrenzeOhneAkzentTeil, bewerteKarte as bewerteKarteTeil, brecheWiederholungAb as brecheWiederholungAbTeil, deckeKarteAuf as deckeKarteAufTeil, geheZurueck as geheZurueckTeil, getAktVok as getAktVokTeil, karteWeiter as karteWeiterTeil, klickeButton as klickeButtonTeil, memoryTippe as memoryTippeTeil, mitFlash as mitFlashTeil, mitRueckblick as mitRueckblickTeil, mitVerzoegerung as mitVerzoegerungTeil, mitZuordnungMix as mitZuordnungMixTeil, naechsteDiktatVokabel as naechsteDiktatVokabelTeil, naechsteVokabel as naechsteVokabelTeil, naechsteVokabelState as naechsteVokabelStateTeil, naechsteVokabelState0 as naechsteVokabelState0Teil, pruefeAkzente as pruefeAkzenteTeil, pruefeAntwort as pruefeAntwortTeil, pruefeDiktatAntwort as pruefeDiktatAntwortTeil, rueckblickWischen as rueckblickWischenTeil, schliesseAkzenteAb as schliesseAkzenteAbTeil, setzeAkzentVariante as setzeAkzentVarianteTeil, spaltenAbschluss as spaltenAbschlussTeil, spielBeenden as spielBeendenTeil, sprichDiktatNochmal as sprichDiktatNochmalTeil, starteWiederholung as starteWiederholungTeil, ueberspringeWeitere as ueberspringeWeitereTeil, umwerten as umwertenTeil, verteileOhneAkzent as verteileOhneAkzentTeil, waehleAkzentKachel as waehleAkzentKachelTeil, wechsleZuMC as wechsleZuMCTeil, weiterNachSpalte as weiterNachSpalteTeil, zeigeDiktatLoesung as zeigeDiktatLoesungTeil, zeigeLosung as zeigeLosungTeil, zuordnungGruppeTippe as zuordnungGruppeTippeTeil, zuordnungMixWeiter as zuordnungMixWeiterTeil, zuordnungPruefe as zuordnungPruefeTeil, zuordnungRunde as zuordnungRundeTeil, zuordnungRundeAus as zuordnungRundeAusTeil, zuordnungRundeEnde as zuordnungRundeEndeTeil, zuordnungTippe as zuordnungTippeTeil, zuordnungWerte as zuordnungWerteTeil, zuordnungZeitBis as zuordnungZeitBisTeil } from "./logik/abfrage.jsx";

// 386: heutiges Datum (Ortszeit) als „JJJJ-MM-TT“
const tagHeute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// 359: einmalig – Listen- und Quiz-Ansicht auf den neuen Standard (automatisch, nach Name, 2 Spalten): eigene Werte entfernen
const ANSICHT_FELDER = ["spalten", "anordnung", "sortierung"];
function ansichtUmstellen() {
  try { if (localStorage.getItem("vokabel_ansicht_v359")) return; localStorage.setItem("vokabel_ansicht_v359", "1"); } catch { return; }
  const ohne = o => Object.fromEntries(Object.entries(o).filter(([k]) => !ANSICHT_FELDER.includes(k)));
  const lo = lsGet(SK.listenOrdner, null);
  if (Array.isArray(lo) && lo.length) lsSet(SK.listenOrdner, lo.map(ohne));
  const sd = lsGet(SK.slots, null);
  if (sd?.ordner?.length) lsSet(SK.slots, { ...sd, ordner: sd.ordner.map(ohne) });
  const e = lsGet(SK.einstellungen, null);
  if (e) { const { lueckenlos, ebenenSpalten, ebenenAnordnung, ebenenSortierung, ...rest } = e; lsSet(SK.einstellungen, rest); }   // eslint-disable-line no-unused-vars
}
export default function VokabelApp() {
  const [tab, setTab] = useState("quiz");
  const [listenIndex, setListenIndex] = useState([]);
  const [einstellungen, setEinstellungen] = useState(defaultEinstellungen());   // gelerntSchwelle ist fest 3 (157)
  const { schemaBearbeiten, setSchemaBearbeiten, farbModus, setFarbModus, farbVorschau, setFarbVorschau, elementVorschau, setElementVorschau, farbFeld, setFarbFeld, farbMarke, setFarbMarke, pruefung, setPruefung, farbName, setFarbName, farbRad, setFarbRad, klammerZiel, setKlammerZiel, schemaMenueId, setSchemaMenueId, farbTab, setFarbTab, wechselFarben, setWechselFarben } = useFarbZustand();   // 445: zustand/bereiche.js
  // Farbmodus: Farben direkt am Element ändern (Vorschau bis „Farben übernehmen“)
  const [tabGleiten, setTabGleiten] = useState(null);   // "links" | "rechts": Tab per Wischen gewechselt – Inhalt gleitet herein
  useEffect(() => { if (!tabGleiten) return; const x = setTimeout(() => setTabGleiten(null), 320); return () => clearTimeout(x); }, [tabGleiten]);
  const farbModusRef = useRef(false);
  const arbeitRef = useRef(null);   // 265: Flächen-Editor – { werte, stapel (Rückgängig), zeit }
  farbModusRef.current = farbModus;
  // Farbschema: Farben je Rolle (CSS-Variablen + F für SVG); vor dem Laden der Einstellungen aus dem Speicher
  const farbSchema = schemaVon(einstellungen.farbschemaNebula || einstellungen.eigeneSchemata || einstellungen.oberflaeche ? einstellungen : lsGet(SK.einstellungen, {}));
  const [reiseTon, setReiseTon] = useState(null);   // 587: Abfrage eines Reise-Abschnitts im Farbton seines Planeten
  setzeF(farbenAus(farbModus && farbVorschau ? farbVorschau : reiseTon != null ? farbenImTon(farbSchema.farben, reiseTon) : farbSchema.farben));
  setzeCSS(farbVariablen(F, farbSchema.dunkel) + CSS_BASIS + flaechenRegeln(CSS_BASIS) + elementCSS(farbModus && elementVorschau ? elementVorschau : farbSchema.elemente));
  setzeFarbeImMenue(einstellungen.farbeImMenue !== false && !farbModus);
  setzeANTWORT_GEWICHTE({ ...STANDARD_ANTWORT_GEWICHTE, ...(einstellungen.antwortGewichte || {}) });
  useEffect(() => { setzeSystemLeiste(F.leiste); });
  const [infoModus, setInfoModus] = useState("uebersicht");
  const [ansicht, setAnsicht] = useState("uebersicht");
  const [aktiveListeId, setAktiveListeId] = useState(null);
  const [aktiveListe, setAktiveListe] = useState(null);
  const [schulFenster, setSchulFenster] = useState(null);   // 503: Fenster im Schulordner (Schulaufgabe, Plan-Tag); 516: Aufgaben im Quiz-Tab
  const { modal, setModal, modalInput, setModalInput, modalFehler, setModalFehler, inGruppe, setInGruppe, ordnerUmbenennen, setOrdnerUmbenennen, mergeQuelleId, setMergeQuelleId, satzFenster, setSatzFenster, synFenster, setSynFenster, erstellenFenster, setErstellenFenster, sessionUeberschreibenModal, setSessionUeberschreibenModal, loescheSlotNr, setLoescheSlotNr, slotUmbenennen, setSlotUmbenennen, auswahlLoeschen, setAuswahlLoeschen, sessionResetFrage, setSessionResetFrage, lernResetFrage, setLernResetFrage, gruppenAenderungsDialog, setGruppenAenderungsDialog, zuruecksetzenArten, setZuruecksetzenArten } = useDialogZustand();   // 445: zustand/bereiche.js
  const { jsonExportIds, setJsonExportIds, exportName, setExportName, dateiExport, setDateiExport, jsonExportOptionen, setJsonExportOptionen, promptThema, setPromptThema, promptAnzahl, setPromptAnzahl, promptBeispiele, setPromptBeispiele, promptFalsch, setPromptFalsch, promptModus, setPromptModus, promptSynonyme, setPromptSynonyme, promptKopiert, setPromptKopiert, promptSprache, setPromptSprache, letzterPrompt, setLetzterPrompt, exportKopiert, setExportKopiert, kopierExportIds, setKopierExportIds } = useExportZustand();   // 445: zustand/bereiche.js
  const { editSpalteTyp, setEditSpalteTyp, bearbeiteVokabel, setBearbeiteVokabel, bearbeiteEingaben, setBearbeiteEingaben, bearbeiteListe, setBearbeiteListe, bearbeiteNur, setBearbeiteNur, bearbeiteFalsch, setBearbeiteFalsch } = useBearbeitenZustand();   // 445: zustand/bereiche.js

  const [neueSessionSchritt, setNeueSessionSchritt] = useState("art");
  const [neuQuiz, setNeuQuiz] = useState(null);   // 514: Quiz erstellen – { listen: vorgegebene Listen | null, art, wahl: [] }
  const [umfangAuf, setUmfangAuf] = useState(false);
  const [listeWerkzeuge, setListeWerkzeuge] = useState(false);   // 330: Vorlesen · Bearbeiten · Löschen in der Vokabelliste   // 316: Kasten „Anzahl je Runde“ unter dem Start-Knopf
  const [slotOrdner, setSlotOrdner] = useState(() => lsGet("vokabel_schul_anker", null));   // geöffnete Quiz-Gruppe (Quiz- und Statistik-Tab); 506: Start im Schulordner-Anker
  const slotOrdnerRef = useRef(null); slotOrdnerRef.current = slotOrdner;
  const [listenOrdner, setListenOrdner] = useState(() => { ansichtUmstellen(); return lsGet(SK.listenOrdner, []); });   // 359: vorher einmal umstellen   // 193: Listen-Ordner
  const [listenOrdnerOffen, setListenOrdnerOffen] = useState(null);                    // geöffneter Listen-Ordner (Listen-Tab und Listenauswahl)
  const listenOrdnerOffenRef = useRef(null); listenOrdnerOffenRef.current = listenOrdnerOffen;

  const { importText, setImportText, importDateiname, setImportDateiname, importParsed, setImportParsed, importMehrfachListen, setImportMehrfachListen, importJsonData, setImportJsonData, importNeuerOrdner, setImportNeuerOrdner, speicherDauerhaft, setSpeicherDauerhaft, letzteSicherung, setLetzteSicherung, sicherungLaden, setSicherungLaden, sicherungFehler, setSicherungFehler, sicherungSpaeter, setSicherungSpaeter, importMapping, setImportMapping, importZielTyp, setImportZielTyp, importNeuName, setImportNeuName, importBestehendId, setImportBestehendId, importFehler, setImportFehler, importSprache, setImportSprache } = useImportZustand();   // 445: zustand/bereiche.js

  const [quizAusgewaehlt, setQuizAusgewaehlt] = useState(["D1", "E1"]);
  const [quizFrageTyp, setQuizFrageTyp] = useState("D1");
  const [quizAntwortTypenGeordnet, setQuizAntwortTypenGeordnet] = useState(["E1"]);
  // Mehrfach-Auswahl der Antwort-Arten (lang drücken wählt die Art und startet sie, weiteres Antippen nimmt dazu/weg) – für alle Spalten;
  // „Bestätigen“ im Zeilen-Knopf übernimmt und klappt zu
  const [artenMehrfach, setArtenMehrfach] = useState(null);
  const [antwortMehrfach, setAntwortMehrfach] = useState(false);
  const [quizInfoTypenSession, setQuizInfoTypenSession] = useState([]);
  const [quizSpalteModus, setQuizSpalteModus] = useState({ E1: "karte" });
  const [quizZeigeInfo, setQuizZeigeInfo] = useState({ i1: true, i2: true });
  const [quizModus, setQuizModus] = useState("sequenziell");
  const [quizArt, setQuizArt] = useState("uebersetzung");      // Abfrageart: uebersetzung / diktat / akzente (Ü|D|A)
  const [quizArtStash, setQuizArtStash] = useState({});        // Einstellungen der gerade nicht gewählten Arten
  const [quizModusInfoAufgeklappt, setQuizModusInfoAufgeklappt] = useState(false);
  const [quizAbfrageModusAufgeklappt, setQuizAbfrageModusAufgeklappt] = useState(false);
  const [quizReihenfolgeAufgeklappt, setQuizReihenfolgeAufgeklappt] = useState(false);
  const [quizStufeAufgeklappt, setQuizStufeAufgeklappt] = useState(false);   // Stufe: Lernen | Leicht | Schwer + Regeln
  const [quizLernTeileAufgeklappt, setQuizLernTeileAufgeklappt] = useState(false);   // 404: Teile von „Zu lernen“ (lang auf den Knopf)
  const [quizEinstellungenAufgeklappt, setQuizEinstellungenAufgeklappt] = useState(false);
  const [quizDiktatSpalte, setQuizDiktatSpalte] = useState("E1");
  const [quizDiktatUebersetzung, setQuizDiktatUebersetzung] = useState("D1");
  const [quizListeAufgeklappt, setQuizListeAufgeklappt] = useState(false);
  const [quizCheckboxAuswahl, setQuizCheckboxAuswahl] = useState(new Set());
  const [quizVonBisModus, setQuizVonBisModus] = useState(false);
  const [quizVonBisErster, setQuizVonBisErster] = useState(null);
  const [listenSaetze, setListenSaetze] = useState({ listeId: null, saetze: {} });   // Beispielsätze der geöffneten Liste
  const { statistikArt, setStatistikArt, statistikFilter, setStatistikFilter, statistikVollbild, setStatistikVollbild, statistikGesamt, setStatistikGesamt } = useStatistikZustand();   // 445: zustand/bereiche.js
  // Lang-Druck auf eine Vokabel startet Von–Bis (sie ist der Anfang); die Tafel unten bleibt offen, bis das Ende angetippt ist
  const vonBisTafelRef = useRef(null);   // "quiz" | "statistik" | null
  useEffect(() => {
    const art = vonBisTafelRef.current;
    if (art === "quiz" && !quizVonBisModus) { vonBisTafelRef.current = null; schliesseInfo(); }
  }, [quizVonBisModus]);
  useEffect(() => {
    if (quizVonBisErster == null || !sucheQuiz.text) return;
    setSucheQuiz(x => ({ ...x, text: "", nr: 0 }));
  }, [quizVonBisErster]);
  const [slots, setSlots] = useState(defaultSlots());          // {verlauf:[], gespeichert:[]}
  const [aktiverSlot, setAktiverSlot] = useState(null);        // {typ:"verlauf"|"gespeichert", id:string} | null
  const [quizSessionModus, setQuizSessionModus] = useState(STANDARD_SESSION_MODUS);
  const [quizPaketGroesse, setQuizPaketGroesse] = useState(STANDARD_PAKET_GROESSE);
  const [quizSessionAufgeklappt, setQuizSessionAufgeklappt] = useState(false);
  // Gespeicherte Konfiguration geladen: Listen-/Vokabel-Auswahl ausgeblendet – außer nach „Listen/Vokabeln ändern“
  const slotSichtbarRef = useRef([]);
  const [, setSprungTick] = useState(0);
  const [faelligTick, setFaelligTick] = useState(0);
  const ausListeRef = useRef(null);       // 204: { listeId, ziel: "liste" | "raster" } – Quiz aus einer Liste gestartet → am Ende dorthin zurück
  // 203: Mindest-Spalten je Ebene – oberste Ebene in den Einstellungen (ebenenSpalten.slot / .liste), Ordner am Ordner (spalten)
  const minSpalten = (art, ordnerId) => ansichtVon(einstellungen, art === "liste" ? listenOrdner : slots.ordner, art, ordnerId).spalten;   // 359: Standard 2
  const ebenenAnsicht = (art, ordnerId) => ansichtVon(einstellungen, art === "liste" ? listenOrdner : slots.ordner, art, ordnerId);
  function setzeMinSpalten(...args) { return setzeMinSpaltenTeil(app, ...args); }
  const [spaltenWahl, setSpaltenWahl] = useState(null);
  const [anordnen, setAnordnen] = useState(null);
  const [listenPaket, setListenPaket] = useState(null);           // 230: Listen-Ids eines aus der Mehrfach-Auswahl übernommenen Quiz (festes Paket)
  // 385: Umschalter in drei Stufen – 0 = Quiz, 1 = Listen, 2 = Heute (je Liste nur die heute abgefragten Vokabeln); 517: 3 = Schule (nur Quiz-Tab)
  const [auswahlStufe, setAuswahlStufe] = useState(0);
  const [schulListe, setSchulListe] = useState(false);   // 548/549: im Schulordner Aufgabenliste statt Tagesansicht
  const auswahlListen = auswahlStufe === 1 || auswahlStufe === 2, auswahlHeute = auswahlStufe === 2;
  const schulRubrik = auswahlStufe === 3 && (tab === "quiz" || tab === "statistik");   // 522: auch in der Statistik
  const [schulNeu, setSchulNeu] = useState(null);   // 517: Name für einen neuen Schulordner (null = Knopf)
  // Listen zeigen: „Heute“ bleibt, falls schon gewählt; kam das Geladene aus „Heute“, geht die Auswahl dort wieder auf
  // 386: was aus „Heute“ geladen wurde ({ ids, n, tag }) – gespeichert, damit der Kopf es auch nach dem Neuladen vermerkt
  const [heuteGeladen, setHeuteGeladenRoh] = useState(() => lsGet("vokabel_heute_geladen", null));
  const setHeuteGeladen = h => { setHeuteGeladenRoh(h); lsSet("vokabel_heute_geladen", h); };
  // 387: Filter der Stufe „Heute“ – Negativ · Auf einem guten Weg · Gelernt (gespeichert)
  const HEUTE_GRUPPEN = ["negativ", "arbeit", "gelernt"];
  const [heuteFilter, setHeuteFilterRoh] = useState(() => { const f = lsGet("vokabel_heute_filter", HEUTE_GRUPPEN); return Array.isArray(f) && f.length ? f : HEUTE_GRUPPEN; });
  const setHeuteFilter = f => { setHeuteFilterRoh(f); lsSet("vokabel_heute_filter", f); };
  const setAuswahlListen = v => {
    const ausHeute = !!heuteMarke;
    setAuswahlStufe(s => { const neu = typeof v === "function" ? v(s > 0) : v; return ausHeute ? 2 : neu ? (s === 1 || s === 2 ? s : 1) : (s === 3 ? 3 : 0); });   // 517: Schule bleibt
  };
  const listenAuswahlErzwingenRef = useRef(false);   // 225: beim Öffnen der Auswahl die Listen zeigen (Rückweg aus einer Liste, Import)
  // 223: Höhen der feststehenden Zeilen über der Pfad-Zeile (Info-Fläche bzw. Listen-Kopfbereich) – die Pfad-Zeile klebt darunter
  const [slotInfoH, setSlotInfoH] = useState(0);
  const [listenKopfH, setListenKopfH] = useState(0);
  const hoeheBeobachten = setH => { let obs = null; return el => { obs?.disconnect(); obs = null; if (!el) { setH(0); return; } obs = new ResizeObserver(() => setH(el.offsetHeight)); obs.observe(el); setH(el.offsetHeight); }; };
  const slotInfoRefCb = useMemo(() => hoeheBeobachten(setSlotInfoH), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const listenKopfRefCb = useMemo(() => hoeheBeobachten(setListenKopfH), []);   // eslint-disable-line react-hooks/exhaustive-deps       // 217: Quiz-Auswahl zeigt die Listen (Umschalter „Quiz | Listen“)   // 208: { art, ordner } – Fenster „Anordnen“
  // 208: anordnen nach name | datum | lernstand | luecken (Spalten = gewählte bzw. belegte)
  function ordneAn(...args) { return ordneAnTeil(app, ...args); }   // 203: { art, ordner } – Fenster „Spalten“ (Quiz)
  const [satzStand, setSatzStand] = useState({});   // 202: { listeId: { vokId: Anzahl Sätze } }
  const ladeSatzStand = () => satzStandAlle().then(setSatzStand);
  useEffect(() => { ladeSatzStand(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const neuPlatzRef = useRef(null);       // 199: { ordner, platz } – „＋ Neues Quiz“ auf einem freien Platz begonnen
  const neuListePlatzRef = useRef(null);  // 199: { ordner, platz } – „＋ Neue Liste“ auf einem freien Platz begonnen
  const neuImOrdnerRef = useRef(null);   // „Neues Quiz“ in einer geöffneten Gruppe begonnen → beim Speichern/Aufteilen dort anlegen   // sichtbare Quiz-Kacheln (für „Alle“ in der Mehrfach-Auswahl)
  const [slotVorschau, setSlotVorschau] = useState(null);           // Quiz-Auswahl: angetippte Quiz { typ, id } – Info darunter, laden über den Kopf
  const [slotVorschauListe, setSlotVorschauListe] = useState(false); // … deren Vokabeln als Liste
  // 192: Blätter-Modus – nach einem Lang-Druck wechselt Antippen nur die Kachel; sonst übernimmt Antippen sofort
  // (Quiz laden bzw. Liste öffnen). Endet, wenn die Auswahl zugeht (Übernehmen, Tab-Wechsel, Ordner bleibt).
  const [blaettern, setBlaettern] = useState(false);
  const kachelLangRef = useRef(null);   // (art, id, stufe) – Touch-Lang-Druck ohne Bewegung losgelassen (Gesten-Effekt)
  const [verlaufOffen, setVerlaufOffen] = useState(false);
  const [infoZu, setInfoZu] = useState(true);   // Info-Fläche: anfangs zu, beim Tab-Wechsel wieder zu (165)
  useEffect(() => { setInfoZu(true); }, [tab]);           // Verlauf (letzte Abfragen) aufgeklappt – selten gebraucht, anfangs zu
  const [multiAuswahl, setMultiAuswahl] = useState(null);
  // lang drücken in der Mehrfach-Auswahl beendet sie: die Auswahl bleibt (grüner Kopf bestätigt, Kontextmenü offen), das nächste Antippen wählt wieder einzeln
  const wahlBeendenRef = useRef(null);
  const wahlUmschaltenRef = useRef(null);
  const [vonBis, setVonBis] = useState(null);   // { art, id }: „↔ Von–Bis“ gewählt – der nächste Lang-Druck wählt alles dazwischen
  const plaetzeRef = useRef({ slot: [], liste: [] });   // sichtbare Kacheln mit Platz (für Von–Bis: spaltenweise)   // Multiquiz: gewählte Kacheln (Reihenfolge = Nummern), null = aus
  const [multiStart, setMultiStart] = useState(null);
  const slotZuTimerRef = useRef(null);   // Auswahl klappt nach dem Laden kurz verzögert zu (neue Kachel sichtbar markiert)       // Verlauf-Id des eben gebildeten Multiquiz – startet nach dem Laden
  const { abfrageZielModus, setAbfrageZielModus, abfrageZielAnzahl, setAbfrageZielAnzahl, abfrageZielWiederholung, setAbfrageZielWiederholung, abfrageZielScore, setAbfrageZielScore, abfrageZielScoreTyp, setAbfrageZielScoreTyp } = useAbfrageZielZustand();   // 445: zustand/bereiche.js
  const [sessionSlotAktiv, setSessionSlotAktiv] = useState(null);
  const [slotH, setSlotH] = useState(0);
  const [listenauswahlHeaderH, setListenauswahlHeaderH] = useState(0);
  const [slotSektionAufgeklappt, setSlotSektionAufgeklappt] = useState(true);
  const [quizGelerntEinschliessen, setQuizGelerntEinschliessen] = useState(false);
  const [quizHeuteEinschliessen, setQuizHeuteEinschliessen] = useState(false);
  const [quizGrund, setQuizGrund] = useState(true);       // 274: reguläre Vokabeln (nie abgefragt, Score 0…2)
  // 400: Teile von „Zu lernen“ (Lang-Druck auf den Knopf): Neu · Negativ · Auf einem guten Weg – gespeichert, mindestens einer an
  const [quizLernFilter, setQuizLernFilterRoh] = useState(() => { const f = lsGet("vokabel_lern_filter", LERN_GRUPPEN); return Array.isArray(f) && f.length ? f : LERN_GRUPPEN; });
  const setQuizLernFilter = f => { setQuizLernFilterRoh(f); lsSet("vokabel_lern_filter", f); };
  const [quizNegativ, setQuizNegativ] = useState(true);   // 274: negative Vokabeln
  // 267: Fällige (Langzeit-Wiederholung) je Quiz: an/aus, Herkunft (alle Listen der Sprache bzw. dieses Quiz), Anteil in %
  const faelligStandard = () => ({ an: true, modus: "sprache", anteil: faelligAnteil() });
  const [quizFaellig, setQuizFaellig] = useState(faelligStandard);
  const nurFaelligRef = useRef(false);   // 267: Start „🔁 Nur Fällige“
  const nochmalRef = useRef(false);   // 441: Start über „Nochmal!“ – heute abgefragte gehören dazu
  const [startLeerHinweis, setStartLeerHinweis] = useState(false);   // 188: Start-Knopf mit 0 angetippt → Zeile unter den Knöpfen   // 180: vorübergehend (nicht gespeichert; andere Quiz → aus)
  const [gruppenQuiz, setGruppenQuiz] = useState(null);   // {name, art, ids, listenIds} – Rückfrage "Quiz mit dieser Gruppe starten?"
  const gruppenQuizStartRef = useRef(0);                 // >0: nach dem Tab-Wechsel automatisch starten
  const [listenGelerntAusblenden, setListenGelerntAusblenden] = useState(false);
  const [listeNurAus, setListeNurAus] = useState(false);   // 176: Listenansicht zeigt nur die herausgenommenen Vokabeln
  const [updateStatus, setUpdateStatus] = useState(null);
  const [sprachMenuOffen, setSprachMenuOffen] = useState(false);
  const [slotSortModus, setSlotSortModus] = useState(false);   // "Verschieben"-Modus des Rasters
  const [slotDragId, setSlotDragId] = useState(null);         // wird gerade gezogen
  const [slotAuswahl, setSlotAuswahl] = useState([]);         // im Verschieben-Modus markiert (Reihenfolge = Nummern)
  const [slotDragZiel, setSlotDragZiel] = useState(null);     // "z|s" unter dem Finger
  const slotZiehenRef = useRef(null);                         // {id, x, y, aktiv, art: "liste" für das Listen-Raster}
  const [listenSortModus, setListenSortModus] = useState(false);   // "Verschieben"-Modus des Listen-Rasters
  const [listenAuswahl, setListenAuswahl] = useState([]);          // im Verschieben-Modus markiert
  // Auswahl-Modus (Lang-Druck → „☑ Auswählen“): antippen wählt, Lang-Druck zeigt die Aktionen für die Auswahl.
  // Listen: listenWahl; Konfigurationen: multiAuswahl (Reihenfolge = Nummern); null = aus
  const [listenWahl, setListenWahl] = useState(null);
  // 297/298: Bereich der Auswahl-Tafel (lang drücken auf „Vokabeln“) – { ids: Listen-IDs, auswahl: Set }; gilt, solange die Tafel dieser Listen offen ist
  const [tafelBereich, setTafelBereich] = useState(null);
  // 298: laufende Bereichswahl – { wahl: Tafel-Auswahl, ids, stand: was vorher geladen war (kommt bei „Bestätigen“ zurück) }
  const [bereichWahl, setBereichWahl] = useState(null);
  const bereichGesehenRef = useRef(false);
  const bereichZielRef = useRef(null);   // 299: Bereich des Geladenen – „Bestätigen“ führt zurück in den Quiz- bzw. Statistik-Tab
  const [listeVorschau, setListeVorschau] = useState(null);   // Einstellungen › Listen: angetippte Liste (Info oben, öffnen über den grünen Knopf)
  const rasterAuswahlRef = useRef({ slot: [], liste: [] });          // für die Zieh-Logik (Effekte ohne Abhängigkeiten)
  rasterAuswahlRef.current = { slot: slotAuswahl, liste: listenAuswahl, slotWahl: multiAuswahl, listeWahl: listenWahl,
    slotEinzel: slotVorschau?.typ === "gespeichert" ? slotVorschau.id : null, listeEinzel: slotVorschau?.typ === "listen" ? slotVorschau.id : null };   // 225/228
  const [listeMenueId, setListeMenueId] = useState(null);          // Liste aus dem Lang-Druck-Menü (Umbenennen, Duplizieren, Zurücksetzen, Löschen)
  // 514: Quiz erstellen (Quiz-Tab): { art: "eins" | "mehrere" (aufteilen), listenIds, listeId (erste), name, groesse, von, bis, restAnhaengen, gruppe, vorher, ordner }
  const [aufteilen, setAufteilen] = useState(null);
  // Vokabel-Suche je Stelle: { text, nr (aktueller Treffer), nurTreffer }; Aufteilen: { feld: "von"|"bis", text } oder null
  const [sucheQuiz, setSucheQuiz] = useState(SUCHE_LEER);
  const [sucheStatistik, setSucheStatistik] = useState(SUCHE_LEER);
  const [sucheListe, setSucheListe] = useState(SUCHE_LEER);
  const [aufteilenSuche, setAufteilenSuche] = useState(null);
  const listeDetailKopfRef = useRef(null);
  const [listeDetailKopfH, setListeDetailKopfH] = useState(48);
  const slotGezogenRef = useRef(false);                       // Klick nach dem Ziehen schlucken
  // Auswahl-Tafel (Lang-Druck auf eine Kachel): bleibt unten offen, weitere Kacheln antippen wählt mit aus
  const auswahlTafelRef = useRef(null);                       // "slot" | "liste" solange offen
  const auswahlTafelZeigenRef = useRef(false);                // 399: Auswahl-Tafel (Panel) nur nach einem Lang-Druck – ein Tipp wählt/lädt nur
  const auswahlTafelDaten = useRef({});                       // je Art: () => { text, aktionen } aus dem letzten Render
  const [gruppenZiel, setGruppenZiel] = useState(null);       // "z|s": lange genug darüber gehalten – Loslassen bildet eine Gruppe
  const gruppenZielRef = useRef(null);
  const lassoRef = useRef(null);                              // Lang-Druck auf freie Stelle + ziehen: Kacheln einsammeln
  const [lasso, setLasso] = useState(null);
  const kachelGesteRef = useRef(null);                        // Haltestufen auf einer Kachel (Touch)
  // 231: Verschieben per Finger – die freie Spalte rechts erst, wenn der Finger den rechten Rand erreicht
  // (null = kein Finger-Zug, false = Zug ohne Rand, true = Rand erreicht)
  const [zugRand, setZugRand] = useState(null);
  // 239: Stand vor dem letzten Verschieben (Quiz- und Listen-Plätze samt Ordner) – „↶ Rückgängig“ unten rechts,
  // nur bis zur nächsten Berührung
  const [rueckgaengig, setRueckgaengig] = useState(null);
  const haptikRef = useRef("doppel");                         // 232: Rückmeldung beim langen Halten (Einstellung)
  haptikRef.current = einstellungen.haltenHaptik || "doppel";
  const [angehoben, setAngehoben] = useState(null);           // Id der angehobenen Kachel (bereit zum Ziehen)
  const auswahlTafelStelle = useRef(null);                    // { x, y } für „🎨 Farbe ändern“, wenn die Tafel nach dem Einsammeln aufgeht                   // { art, ids } während des Einsammelns (erst beim Loslassen übernommen – Raster springt nicht)
  // Rückfrage "Abgefragt-Stand löschen?" in der Fortschrittszeile; ohne Antwort nach 6 s wieder weg
  useEffect(() => {
    if (!sessionResetFrage) return;
    const t = setTimeout(() => setSessionResetFrage(false), 6000);
    return () => clearTimeout(t);
  }, [sessionResetFrage]);
  const [gespeicherteVokabelgruppe, setGespeicherteVokabelgruppe] = useState(null);
  const [quizBereichTyp, setQuizBereichTyp] = useState("alle");
  const [quizReihenfolge, setQuizReihenfolge] = useState(STANDARD_REIHENFOLGE);
  const [quizSchlechtesteMaxScore, setQuizSchlechtesteMaxScore] = useState(STANDARD_MAX_SCORE);
  const [quizUnbeantwortetZuerst, setQuizUnbeantwortetZuerst] = useState(STANDARD_UNBEANTWORTET_ZUERST);
  const [quiz, setQuizRoh] = useState(null);
  // 693: ein verspäteter Zeitgeber (Aufblinken nach einer falschen Antwort) trifft auf ein schon geschlossenes Quiz – dann nichts tun statt abzustürzen
  const setQuiz = useCallback(neu => setQuizRoh(typeof neu === "function" ? prev => prev == null ? prev : neu(prev) : neu), []);
  const [lernen, setLernen] = useState(null);
  const quizStufeRef = useRef(null);   // Stufe der laufenden Runde, falls abweichend ("lernen": Quiz nach dem Lernen)   // Lernen-Film: { voks, index, phase 0|1, pausiert, fertig, lauf, zuerst, danach, info, liste }
  const [diktatListeAufgeklappt, setDiktatListeAufgeklappt] = useState(false);
  const [listenBereich, setListenBereich] = useState(null);   // offener Bereich einer Liste: sprache | saetze | spalten | vokabeln
  const vokabelAufgeklappt = listenBereich === "vokabeln";
  const listenZeileRef = useRef(null);
  const [listenZeileH, setListenZeileH] = useState(0);
  const [ansichtSpaltenAn, setAnsichtSpaltenAn] = useState(() => lsGet(SK.ansichtSpalten, {}));
  const [diktatManualPlays, setDiktatManualPlays] = useState(0);
  const [quizTabListen, setQuizTabListen] = useState([]);
  // Statistik zeigt, was im Quiz-Tab geladen ist (zustand/statistik.js)
  const { statistikListenIds, statistikBereichTyp, statistikCheckboxAuswahl, statistikAktiverSlot } =
    useStatistikAuswahl({ statistikGesamt, setStatistikGesamt, quizTabListen, quizBereichTyp, quizCheckboxAuswahl, aktiverSlot });
  const eingabeRef = useRef(null);
  const flashTimerRef = useRef(null);
  const flashWeiterRef = useRef(null);   // was nach der Verzögerung passiert (Antippen beendet sie sofort)
  const akzentBlinkRef = useRef(null);
  const diktatPlayCountRef = useRef(0);
  const fileInputRef = useRef(null);
  const sicherungInputRef = useRef(null);
  const headerRef = useRef(null);
  const listenContainerRef = useRef(null);
  const dropdownImmuneRef = useRef(false);
  const alleBereichRef = useRef(null);
  const einzelauswahlRef = useRef(null);
  const abfrageModusRef = useRef(null);
  const abfrageModusContainerRef = useRef(null);
  const einstellungenRef = useRef(null);
  const einstellungenContainerRef = useRef(null);
  const reihenfolgeRef = useRef(null);
  const reihenfolgeContainerRef = useRef(null);
  const sessionRef = useRef(null);
  const sessionContainerRef = useRef(null);
  const slotSektionRef = useRef(null);
  const slotContainerRef = useRef(null);
  const listenauswahlHeaderRef = useRef(null);
  const infoHeaderRef = useRef(null);
  const { einstBereich, setEinstBereich, einstUnter, setEinstUnter } = useEinstellungenAnsichtZustand();   // 445: zustand/bereiche.js
  const [stimmenWahl, setStimmenWahlState] = useState(STIMMEN_WAHL);   // Einstellungen › Stimmen
  const [, setStimmenGeladen] = useState(0);
  useEffect(() => {
    const s = window.speechSynthesis; if (!s?.addEventListener) return;
    const neu = () => setStimmenGeladen(n => n + 1);
    s.addEventListener("voiceschanged", neu);
    return () => s.removeEventListener("voiceschanged", neu);
  }, []);
  const aendereStimmen = neu => { setzeStimmenWahl(neu); setStimmenWahlState(neu); };
  function wechsleStimme(...args) { return wechsleStimmeTeil({ setStimmenWahlState }, ...args); }   // Einstellungen: aufgeklappter Bereich (immer nur einer)
  const infoKontextContainerRef = useRef(null);
  const tooltipTimer = useRef(null);
  const tooltipShown = useRef(false);
  const tooltipStart = useRef(null);   // Fingerposition beim Aufsetzen: kleine Bewegungen brechen den langen Druck nicht ab
  // Erklärtext: Maus = title; Touch = lange drücken → Info-Tafel (bleibt bis Antippen, InfoTafel.jsx);
  // data-info macht das Element im Info-Modus erklärbar
  // aktionen (optional): Lang-Druck bzw. Rechtsklick zeigt die Erklärung mit Menü-Knöpfen darunter
  // opts.langText: anderer Text für den Lang-Druck (z. B. nur der volle Name); opts.beimZeigen(x, y): Rückruf;
  // opts.auswahl: als Auswahl-Tafel zeigen (siehe infoEreignisse.js); opts.eigeneGeste: Touch-Lang-Druck übernimmt die Kachel-Geste
  function tt(...args) { return ttTeil({ farbModusRef, kachelGesteRef, lassoRef, slotZiehenRef, tooltipShown, tooltipStart, tooltipTimer }, ...args); }
  // Eingabefelder/Ziehen: nur Maus-Hinweis + Info-Modus (langes Drücken bleibt Einfügen/Markieren/Ziehen)
  function ttFeld(...args) { return ttFeldTeil({  }, ...args); }
  const [headerH, setHeaderH] = useState(104);
  const [alleBereichH, setAlleBereichH] = useState(0);
  const [abfrageModusH, setAbfrageModusH] = useState(0);
  const [reihenfolgeH, setReihenfolgeH] = useState(0);
  const [einstellungenH, setEinstellungenH] = useState(0);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => setHeaderH(el.offsetHeight);
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Bereich-Modus mit offener Vokabelliste: nur Kopfzeile, „Alle | Bereich“ und die Liste – der Rest des Quiz ist ausgeblendet
  // (früh berechnet: Closures lesen es auch nach Renders, die vorzeitig zurückkehren)
  const quizVokMax = tab === "quiz" && quizTabListen.length > 0 && quizListeAufgeklappt && quizBereichTyp === "bereich"
    && (!aufteilen || aufteilen.art === "eins" || aufteilen.art === "aufgabe") && !slotSektionAufgeklappt;   // 514: Ein Quiz – die normale Bereichsauswahl (516: auch die Aufgabe)
  // sichtbarer Ausschnitt (iOS: mit Tastatur kleiner und ggf. verschoben) – die maximierte Liste liegt fest darin
  const [sichtFenster, setSichtFenster] = useState(null);
  useLayoutEffect(() => {   // 577: vor dem Zeichnen – kein Zwischenbild
    if (!quizVokMax) { setSichtFenster(null); return; }
    const vv = window.visualViewport;
    const neu = () => setSichtFenster({ top: vv ? vv.offsetTop : 0, h: vv ? vv.height : window.innerHeight });
    window.scrollTo(0, 0);
    neu();
    vv?.addEventListener("resize", neu); vv?.addEventListener("scroll", neu); window.addEventListener("resize", neu);
    return () => { vv?.removeEventListener("resize", neu); vv?.removeEventListener("scroll", neu); window.removeEventListener("resize", neu); };
  }, [quizVokMax]);
  // 577: schon beim ersten Zeichnen fest (sonst erscheint die Liste kurz in der Seite und springt dann)
  const maxFenster = quizVokMax && (sichtFenster || { top: window.visualViewport ? window.visualViewport.offsetTop : 0, h: window.visualViewport ? window.visualViewport.height : window.innerHeight });
  const maxSpalte = { left: "max(0px, calc(50% - 300px))", width: "min(100%, 600px)", margin: 0, boxSizing: "border-box" };   // wie .app (max. 600 px, mittig)
  // Listen-Auswahl: ohne gewählte Liste immer offen (rechts nur ein Hinweis statt Knopf)
  // Quiz-Fokus: ein offener Bereich zeigt nur seine Überschrift (klebt unter des Quiz-Leiste) und seinen Inhalt;
  // zu nur über die Überschrift (kein Zuklappen beim Weiterscrollen). Ohne offenen Bereich scrollt alles unter des Quiz-Leiste.
  // 230: ein aus der Mehrfach-Auswahl übernommenes Quiz (Multiquiz bzw. mehrere Listen) ist ein festes Paket – ohne Listen-/Bereichsauswahl
  // 230/244: festes Paket – Multiquiz bzw. aus der Listen-Auswahl übernommen (auch nach dem Start: Verlaufseintrag mit „paket“)
  const listenPaketAktiv = !aktiverSlot && !!listenPaket && listenPaket.join() === quizTabListen.join();
  const verlaufE = aktiverSlot?.typ === "verlauf" ? getSlotEintrag("verlauf", aktiverSlot.id) : null;
  const istPaketQuiz = !!verlaufE?.multi || !!verlaufE?.paket || listenPaketAktiv;
  // 250: Kopf antippen öffnet die Auswahl, aus der das Quiz kam (Listen: eine Liste bzw. ein Listen-Paket)
  const kommtAusListen = aktiverSlot?.typ === "listen" || !!verlaufE?.paket || listenPaketAktiv;
  const quizFokus = tab !== "quiz" || slotSektionAufgeklappt || quizTabListen.length === 0 || (aufteilen && !quizVokMax) ? null
    : quizVokMax ? "einzel"
    : quizLernTeileAufgeklappt ? "filter"   // 404: nur die Filter-Zeile mit den Teilen darunter
    : quizAbfrageModusAufgeklappt || quizReihenfolgeAufgeklappt || quizStufeAufgeklappt ? "zeile1"
    : quizSessionAufgeklappt ? "zeile2" : null;
  // Offener Bereich: Zeilen darüber bleiben stehen, Zeilen darunter sind ausgeblendet (maximierte Vokabelliste: nur sie)
  const FOKUS_STUFE = { listen: 0, einzel: 1, aendern: 1, filter: 2, zeile1: 2, zeile2: 3 };
  const fokusZeigt = k => !quizFokus || (quizFokus === "einzel" ? k === "einzel" : FOKUS_STUFE[k] <= FOKUS_STUFE[quizFokus]);
  // Zuklappen (Wahl übernommen bzw. „Bestätigen“): der Knopf leuchtet kurz in der Bestätigen-Farbe – nicht, wenn ein anderer Bereich aufgeht
  const offenerKnopf = quizLernTeileAufgeklappt ? "grund" : quizStufeAufgeklappt ? "stufe" : quizAbfrageModusAufgeklappt ? "modus" : quizReihenfolgeAufgeklappt ? "reihenfolge"
    : quizSessionAufgeklappt === "umfang" ? "umfang" : quizSessionAufgeklappt === "ziel" ? "ziel" : null;
  const vorigerKnopfRef = useRef(null);
  // 486: kurzes Aufleuchten in der Bestätigen-Farbe (LEUCHT_MS), danach weich in den neuen Zustand überblenden (AUSBLEND_MS, Klasse .verblassen)
  const [blitz, setBlitz] = useState({});
  const blitzTimer = useRef({});
  const leuchte = k => {
    clearTimeout(blitzTimer.current[k]);
    setBlitz(b => ({ ...b, [k]: "an" }));
    blitzTimer.current[k] = setTimeout(() => {
      setBlitz(b => ({ ...b, [k]: "aus" }));
      blitzTimer.current[k] = setTimeout(() => setBlitz(b => { const n = { ...b }; delete n[k]; return n; }), AUSBLEND_MS);
    }, LEUCHT_MS);
  };
  const blitzt = k => blitz[k] === "an" ? " leuchten" : blitz[k] ? " verblassen" : "";
  const vorigerListenBereich = useRef(null);
  useEffect(() => {
    const v = vorigerListenBereich.current;
    vorigerListenBereich.current = listenBereich;
    if (v && !listenBereich) leuchte(`lb:${v}`);
  }, [listenBereich]);   // eslint-disable-line react-hooks/exhaustive-deps
  // „Nach oben“: sichtbar, sobald ein Bereich (Fenster oder Vokabel-Scroller) weit nach unten gescrollt ist
  const nachObenRef = useRef(null);
  const [nachOben, setNachOben] = useState(false);
  useEffect(() => {
    const pruefe = e => {
      const el = e.target && e.target.nodeType === 1 ? e.target : null;
      if (el && !el.hasAttribute("data-vok-scroller")) return;
      const ziel = el || window;
      const weit = (el ? el.scrollTop : window.scrollY) > window.innerHeight * 0.8;
      if (weit) nachObenRef.current = ziel;
      else if (nachObenRef.current === ziel) nachObenRef.current = null;
      setNachOben(!!nachObenRef.current);
    };
    document.addEventListener("scroll", pruefe, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", pruefe, { capture: true });
  }, []);
  const springeNachOben = () => {
    const z = nachObenRef.current;
    if (z && z !== window) z.scrollTop = 0; else window.scrollTo({ top: 0, behavior: "instant" });
    nachObenRef.current = null; setNachOben(false);
  };
  useEffect(() => {
    const vorher = vorigerKnopfRef.current;
    vorigerKnopfRef.current = offenerKnopf;
    if (!vorher || offenerKnopf) return;
    leuchte(vorher);
  }, [offenerKnopf]);   // eslint-disable-line react-hooks/exhaustive-deps
  const leuchtet = k => !blitz[k] || offenerKnopf ? "" : blitz[k] === "an" ? " leuchten" : " verblassen";
  useEffect(() => { if (tab === "quiz") window.scrollTo(0, 0); }, [quizFokus]);   // Bereich auf/zu: von oben
  // 371: ohne eigenen „Beenden“-Knopf – Ansichten ohne das ⓘ oben (Abfrage, Lernen, maximierte Liste) beenden den Info-Modus
  const ohneInfoKnopf = (ansicht === "quiz" && !!quiz) || (!!lernen && !lernen.imQuiz) || !!quizVokMax;
  useEffect(() => { if (ohneInfoKnopf && document.body.classList.contains("info-modus")) schalteInfoModus(); }, [ohneInfoKnopf]);


  // Aufteilen endet, sobald andere Listen oder eine gespeicherte Konfiguration gewählt werden
  useEffect(() => {
    const ids = aufteilen?.listenIds || (aufteilen ? [aufteilen.listeId] : []);   // 514: auch mehrere Listen
    const andereListen = aufteilen?.art !== "aufgabe" && (quizTabListen.length !== ids.length || quizTabListen.some((id, i) => id !== ids[i]));   // 516: Aufgabe – Listen dürfen wechseln
    if (aufteilen && (aktiverSlot || andereListen)) setAufteilen(null);
  }, [aufteilen, aktiverSlot, quizTabListen]);

  // Alle/Bereich-Zeile Höhe messen
  useEffect(() => {
    const el = alleBereichRef.current;
    if (!el) { setAlleBereichH(0); return; }
    const obs = new ResizeObserver(() => setAlleBereichH(el.offsetHeight));
    obs.observe(el);
    setAlleBereichH(el.offsetHeight);
    return () => obs.disconnect();
  }, [quizTabListen.length, aktiverSlot, tab, quizFokus]);   // Fokus: Zeile wird neu eingehängt
  useLernenAblauf({ lernen, lernEinstellungen, lernPause, lernenWeiter, vokLang: (...a) => vokLang(...a), setzeLernStand });   // 445: Lernen vorlesen/weiter, Lernstand mitschreiben – zustand/lernenAblauf.js

  // Statistik auf Akzente, aber die Akzente sind für keine Sprache der Auswahl eingeschaltet → Übersetzung
  useEffect(() => {
    if (statistikArt === "akzente" && !statistikGefilterteVoks.some(v => AKZENTE_FUER_LISTE(v._listeId))) setStatistikArt("uebersetzung");
  }, [statistikArt, statistikListenIds, statistikCheckboxAuswahl, einstellungen.akzenteSprachen]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Akzente für die gewählten Listen ausgeschaltet (oder keine Wörter mit Akzent) → Abfrageart A gibt es nicht
  useEffect(() => {
    if (quizArt !== "akzente" || !quizKombiListe) return;
    if (!quizKombiListe.vokabeln.some(v => hatAkzentWort(v))) wechsleQuizArt("uebersetzung");
  }, [quizArt, quizTabListen, einstellungen.akzenteSprachen]);   // eslint-disable-line react-hooks/exhaustive-deps


  // Multiquiz: erst laden (Einstellungen stehen dann im State), dann ggf. starten
  useEffect(() => {
    if (!multiStart || aktiverSlot?.id !== multiStart.id) return;
    const { id, starten } = multiStart;
    setMultiStart(null);
    // Konfiguration so ablegen, wie der Quiz-Tab sie bildet – sonst legt die Runde einen weiteren Verlauf-Eintrag an
    const data = getSlotsData();
    setSlotsData({ ...data, verlauf: data.verlauf.map(v => v.id === id ? { ...v, konfiguration: aktuelleKonfiguration() } : v) });
    if (starten) starteQuiz(false, { typ: 'verlauf', id });
  }, [multiStart, aktiverSlot]);

  // App-Start: zuletzt gewählte gespeicherte Konfiguration wieder laden (sobald die Listen bekannt sind)
  const letzterSlotGeladenRef = useRef(false);
  useEffect(() => {
    if (letzterSlotGeladenRef.current || listenIndex.length === 0) return;
    letzterSlotGeladenRef.current = true;
    const id = lsGet(SK.letzterSlot);
    if (typeof id === "string" && id.startsWith("listen:")) { if (getSlotEintrag("listen", id.slice(7))) ladeSlot("listen", id.slice(7)); }   // 217
    else if (typeof id === "string" && id.startsWith("verlauf:")) { if (getSlotEintrag("verlauf", id.slice(8))) ladeSlot("verlauf", id.slice(8)); }   // 254: Multiquiz / Listen-Paket
    else if (id && getSlotEintrag('gespeichert', id)) ladeSlot('gespeichert', id);
    else {   // 254: laufendes Quiz aus dem Verlauf (z. B. pausiertes Paket) – seine Listen und Einstellungen wieder laden
      const s = durchlaufLesen();
      if (s?.slotTyp === "verlauf" && getSlotEintrag("verlauf", s.slotId)) ladeSlot("verlauf", s.slotId);
    }
    if (schulAnker()) clearTimeout(slotZuTimerRef.current);   // 506: Start im Schulordner – die Auswahl bleibt offen
  }, [listenIndex]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Wechsel der Abfrageart (Übersetzung / Diktat / Akzente) → Quiz-Fortschritt dieser Art laden
  const quizAbfrageArt = quizArt;
  useEffect(() => {
    if (!aktiverSlot) return;
    const s = durchlaufLesen();
    if (s && (s.art || "uebersetzung") === quizAbfrageArt && s.slotTyp === aktiverSlot.typ && s.slotId === aktiverSlot.id) return;
    const eintrag = getSlotEintrag(aktiverSlot.typ, aktiverSlot.id);
    if (eintrag) aktiviereSlotFortschritt(eintrag, aktiverSlot.typ, aktiverSlot.id, quizAbfrageArt);
  }, [quizAbfrageArt, aktiverSlot]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Abfrage-Modus-Zeile Höhe messen
  useEffect(() => {
    const el = abfrageModusRef.current;
    if (!el) { setAbfrageModusH(0); return; }
    const obs = new ResizeObserver(() => setAbfrageModusH(el.offsetHeight));
    obs.observe(el);
    setAbfrageModusH(el.offsetHeight);
    return () => obs.disconnect();
  }, [quizTabListen.length, quizFokus]);

  // Reihenfolge-Zeile Höhe messen
  useEffect(() => {
    const el = reihenfolgeRef.current;
    if (!el) { setReihenfolgeH(0); return; }
    const obs = new ResizeObserver(() => setReihenfolgeH(el.offsetHeight));
    obs.observe(el);
    setReihenfolgeH(el.offsetHeight);
    return () => obs.disconnect();
  }, [quizTabListen.length]);

  // Einstellungen-Zeile Höhe messen
  useEffect(() => {
    const el = einstellungenRef.current;
    if (!el) { setEinstellungenH(0); return; }
    const obs = new ResizeObserver(() => setEinstellungenH(el.offsetHeight));
    obs.observe(el);
    setEinstellungenH(el.offsetHeight);
    return () => obs.disconnect();
  }, [quizTabListen.length]);

  // Slot-Sektion Header Höhe messen
  useEffect(() => {
    const el = slotSektionRef.current;
    if (!el) { setSlotH(0); return; }
    const obs = new ResizeObserver(() => setSlotH(el.offsetHeight));
    obs.observe(el);
    setSlotH(el.offsetHeight);
    return () => obs.disconnect();
  }, [slots.verlauf.length, slots.gespeichert.length, tab, statistikVollbild]);

  // Listenauswahl-Header Höhe messen
  useEffect(() => {
    const el = listenauswahlHeaderRef.current;
    if (!el) { setListenauswahlHeaderH(0); return; }
    const obs = new ResizeObserver(() => setListenauswahlHeaderH(el.offsetHeight));
    obs.observe(el);
    setListenauswahlHeaderH(el.offsetHeight);
    return () => obs.disconnect();
  }, [tab, quizTabListen.length, aktiverSlot]);


  // 350: Vokabel-Auswahl – Stand beim Öffnen merken (unverändert: „← Zurück“ statt „Bestätigen“) und die erste
  // gewählte Vokabel oben unter die Suchleiste holen
  const vokWahlStartRef = useRef(null);
  useEffect(() => {
    if (!(quizListeAufgeklappt && quizBereichTyp === "bereich")) { vokWahlStartRef.current = null; return; }
    if (vokWahlStartRef.current) return;
    const start = vokWahlStartRef.current = new Set(quizCheckboxAuswahl);
    if (!start.size) return;
    const ids = new Set([...start].map(String));
    const nachOben = () => {
      const z = [...document.querySelectorAll('[data-such-ziel="quiz"]')].find(e => ids.has(e.dataset.suchId));
      if (!z) return;
      const leiste = document.querySelector('[data-suchleiste="quiz"]'), sc = z.closest("[data-vok-scroller]");
      const ziel = (sc ? sc.getBoundingClientRect().top : 0) + (leiste ? (parseFloat(leiste.style.top) || 0) + leiste.offsetHeight : 0);
      const dy = z.getBoundingClientRect().top - ziel;
      if (Math.abs(dy) > 1) { if (sc) sc.scrollTop += dy; else window.scrollBy(0, dy); }
    };
    const t = [60, 250].map(ms => setTimeout(nachOben, ms));
    return () => t.forEach(clearTimeout);
  }, [quizListeAufgeklappt, quizBereichTyp]);   // eslint-disable-line react-hooks/exhaustive-deps
  const vokWahlGeaendert = !!vokWahlStartRef.current && (vokWahlStartRef.current.size !== quizCheckboxAuswahl.size || [...quizCheckboxAuswahl].some(id => !vokWahlStartRef.current.has(id)));

  // Von-Bis-Modus beenden wenn Einzelauswahl schließt (manuell oder auto)
  useEffect(() => {
    if (!quizListeAufgeklappt) {
      setQuizVonBisModus(false);
      setQuizVonBisErster(null);
    }
  }, [quizListeAufgeklappt]);

  useEffect(() => {
    const el = listeDetailKopfRef.current;
    if (!el) return;
    const obs = new ResizeObserver(() => setListeDetailKopfH(el.offsetHeight));
    obs.observe(el);
    setListeDetailKopfH(el.offsetHeight);
    return () => obs.disconnect();
  }, [tab, ansicht]);
  useEffect(() => {
    const el = listenZeileRef.current;
    if (!el) { setListenZeileH(0); return; }
    const obs = new ResizeObserver(() => setListenZeileH(el.offsetHeight));
    obs.observe(el);
    setListenZeileH(el.offsetHeight);
    return () => obs.disconnect();
  }, [tab, ansicht, aktiveListeId, listenBereich, !!aktiveListe]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSucheListe(x => ({ ...SUCHE_LEER, nurTreffer: x.nurTreffer })); }, [aktiveListeId]);
  useEffect(() => { if (!aufteilen) setAufteilenSuche(null); }, [aufteilen]);



  // Browser bitten, den Speicher nicht aufzuräumen (Chrome: bei installierter App meist gewährt)
  useEffect(() => {
    const st = navigator.storage;
    if (!st?.persisted) return;
    st.persisted().then(ja => ja || !st.persist ? ja : st.persist()).then(setSpeicherDauerhaft).catch(() => {});
    if (!lsGet(SK.letzteSicherung) && !lsGet(SK.sicherungBasis)) lsSet(SK.sicherungBasis, Date.now());
  }, []);

  useEffect(() => {
    // Index-Einträge ohne Sprache einmalig aus der Liste übernehmen
    const idx = lsGet(SK.listenIndex, []);
    if (idx.some(l => !l.sprache || !l.platz)) {
      speichereIndex(idx.map(l => l.sprache ? l : { ...l, sprache: listeSprache(lsGet(SK.liste(l.id))) }));
    } else {
      setListenIndex(idx);
    }
    stufenUmstellen(); negativUmstellen();
    setEinstellungen({ ...lsGet(SK.einstellungen, defaultEinstellungen()), gelerntSchwelle: GELERNT_SCHWELLE });
    // Neues Slot-Format laden, ggf. vom alten Format migrieren
    let slotsData = lsGet(SK.slots);
    if (!slotsData) {
      const alt = lsGet(SK.sessionSlots) || [];
      const gespeichert = alt
        .filter(s => s.slot !== 6 && s.konfiguration)
        .map(s => ({
          id: neuerSlotId('g'), name: s.name || `Slot ${s.slot}`,
          timestamp: Date.now(), konfiguration: s.konfiguration,
          sessionFortschritt: s.sessionFortschritt || null,
        }));
      const zuletzt = alt.find(s => s.slot === 6 && s.konfiguration);
      const verlauf = zuletzt ? [{
        id: neuerSlotId('v'), name: formatSlotDatum(),
        timestamp: Date.now(), konfiguration: zuletzt.konfiguration,
        sessionFortschritt: null,
      }] : [];
      slotsData = { verlauf, gespeichert };
      lsSet(SK.slots, slotsData);
    }
    // Raster: Einträge ohne Platz einmalig in bisheriger Reihenfolge zeilenweise verteilen
    if (slotsData.gespeichert.some(x => !x.platz)) { slotsData = rasterEinordnen(slotsData); lsSet(SK.slots, slotsData); }
    setSlots(slotsData);
    const sSlot = durchlaufLesen();
    if (sSlot) {
      setSessionSlotAktiv(sSlot);
      setQuizSessionModus("pakete");
      setQuizPaketGroesse(sSlot.paketGroesse || STANDARD_PAKET_GROESSE);
      if (sSlot.slotTyp && sSlot.slotId) setAktiverSlot({ typ: sSlot.slotTyp, id: sSlot.slotId });
    }
  }, []);

  useEffect(() => {
    if (aktiveListeId) setAktiveListe(lsGet(SK.liste(aktiveListeId)));
  }, [aktiveListeId, ansicht]);

  useEffect(() => {
    if (ansicht === "quiz" && eingabeRef.current) eingabeRef.current.focus();
  }, [ansicht, quiz?.index, quiz?.phase, quiz?.antwortTypIndex]);

  useEffect(() => {
    if (quizTabListen.length === 0) {
      
      setQuizAbfrageModusAufgeklappt(false);
      setQuizReihenfolgeAufgeklappt(false);
      setQuizEinstellungenAufgeklappt(false);
    }
  }, [quizTabListen.length]);

  // 239: „↶ Rückgängig“ verschwindet mit der nächsten Berührung (außer auf ihm selbst)
  useEffect(() => {
    if (!rueckgaengig) return;
    const weg = e => { if (!e.target.closest?.("[data-rueckgaengig]")) setRueckgaengig(null); };
    const t = setTimeout(() => document.addEventListener("pointerdown", weg, true), 300);
    return () => { clearTimeout(t); document.removeEventListener("pointerdown", weg, true); };
  }, [rueckgaengig]);

  useRasterZiehen({ auswahlTafelRef, auswahlTafelStelle, auswahlTafelZeigenRef, gruppenZielRef, legeGezogenAb, listenSortModus, merkeVerschieben, rasterAuswahlRef, setGruppenZiel, setListenAuswahl, setListenSortModus, setListenWahl, setMultiAuswahl, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotSortModus, setZugRand, slotDragId, slotDragZiel, slotGezogenRef, slotSortModus, slotZiehenRef, tooltipShown, tooltipTimer, verweilGeht });   // 445: Verschieben im Raster (Touch und Maus), Gruppe durch Verweilen – zustand/rasterZiehen.js

  // Auswahl-Tafel aktuell halten (Inhalt hängt an der Auswahl); Auswahl beendet → Tafel zu
  useEffect(() => {
    const art = auswahlTafelRef.current;
    if (!art) { auswahlTafelZeigenRef.current = false; return; }
    if (!(art === "liste" ? listenWahl : multiAuswahl)) { auswahlTafelRef.current = null; auswahlTafelStelle.current = null; auswahlTafelZeigenRef.current = false; schliesseInfo(); return; }
    if (auswahlTafelZeigenRef.current) zeigeAuswahlTafel(art);   // 399: nur nach einem Lang-Druck
  }, [multiAuswahl, listenWahl, quizGrund, quizNegativ, quizGelerntEinschliessen, quizHeuteEinschliessen, quizFaellig.an, quizFaellig.modus]);   // eslint-disable-line react-hooks/exhaustive-deps

  // 289: nichts geladen („Neues Quiz“ ohne Listen) → die Auswahl geht mit den Listen auf (Umschalter Listen | Quiz)
  // und bleibt offen, bis etwas gewählt ist – statt der alten Listen-Auswahl mit Häkchen
  const nichtsGeladen = tab === "quiz" && !aktiverSlot && quizTabListen.length === 0 && !bereichWahl;
  // geöffnete Gruppe gibt es nicht mehr (aufgelöst) → zurück auf die oberste Ebene
  useEffect(() => {
    if (slotOrdner && !(slots.ordner || []).some(o => o.id === slotOrdner) && !(getSlotsData().ordner || []).some(o => o.id === slotOrdner)) setSlotOrdner(null);   // 506: auch vor dem Laden der Kacheln (Start im Schulordner)
  }, [slots, slotOrdner]);
  // 506: Schulordner als Anker – wer im Quiz-Tab einen Schulordner geöffnet hat, kommt nach einer Runde, nach „Pause“,
  // nach einem Tabwechsel und beim App-Start dorthin zurück (Quiz-Ansicht); erst ein anderer Ordner bzw. die oberste Ebene löst ihn
  const schulAnkerRef = useRef(lsGet("vokabel_schul_anker", null));
  const schulAnker = () => { const id = schulAnkerRef.current; return id && istSchulordner((getSlotsData().ordner || []).find(o => o.id === id)) ? id : null; };
  useEffect(() => {
    if (tab !== "quiz" && tab !== "statistik") return;   // nur der Wechsel im Quiz-Tab zählt (die Statistik folgt ihrem eigenen Quiz)
    const neu = slotOrdner && istSchulordner((getSlotsData().ordner || []).find(o => o.id === slotOrdner)) ? slotOrdner : null;
    if (tab === "statistik" && !neu) return;   // 525: in der Statistik gewählter Schulordner gilt auch im Quiz-Tab (verlassen löst den Anker nicht)
    if (neu === schulAnkerRef.current) return;
    schulAnkerRef.current = neu;
    if (neu) lsSet("vokabel_schul_anker", neu); else lsDel("vokabel_schul_anker");
  }, [slotOrdner]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Runde/Pause vorbei oder zurück im Quiz-Tab → Auswahl auf (der Effekt unten öffnet dort den Schulordner)
  useEffect(() => {
    if (tab !== "quiz" || quiz || lernen || ansicht !== "uebersicht" || gruppenQuizStartRef.current > 0 || !schulAnker()) return;
    setSlotSektionAufgeklappt(true);
  }, [tab, !!quiz, !!lernen, ansicht]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Geladene gespeichertes Quiz im Raster zeigen: beim Öffnen der Auswahl, Laden, Tabwechsel und App-Start
  // öffnet sich ihre Gruppe (bzw. die oberste Ebene) und die Kachel kommt in den Blick; beim Blättern springt nichts
  const rasterSlot = tab === "statistik" ? statistikAktiverSlot : aktiverSlot;
  useEffect(() => { setSlotVorschau(null); setSlotVorschauListe(false); }, [slotSektionAufgeklappt, tab, slotSortModus, slotOrdner, auswahlStufe]);
  useEffect(() => { setUmfangAuf(false); }, [tab, slotSektionAufgeklappt, quizTabListen]);   // 316
  useEffect(() => { if (multiAuswahl) { setSlotVorschau(null); setSlotVorschauListe(false); } }, [!!multiAuswahl]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (listenWahl) { setListeVorschau(null); if (slotVorschau?.typ === "listen") setSlotVorschau(null); } }, [!!listenWahl]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!multiAuswahl && !listenWahl) setVonBis(null); }, [!!multiAuswahl, !!listenWahl]);
  useEffect(() => { setListeVorschau(null); }, [tab, einstBereich, einstUnter, ansicht, listenSortModus]);
  // für die Gesten-Effekte (ohne Abhängigkeiten): Mehrfach-Auswahl beenden und die Tafel (Kontextmenü) zeigen
  // 147: lang drücken nimmt ein Objekt in die Auswahl auf bzw. heraus; die angetippte Einzelauswahl kommt beim ersten Mal mit hinein; leer → keine Auswahl
  wahlUmschaltenRef.current = (art, id) => {
    if (vonBis?.art === art && vonBis.id !== id) {   // Von–Bis: alle Kacheln dazwischen (spaltenweise: eine Spalte nach unten, dann die nächste)
      const reihe = [...plaetzeRef.current[art]].sort((a, b) => a.s - b.s || a.z - b.z).map(x => x.id);
      const [i, j] = [reihe.indexOf(vonBis.id), reihe.indexOf(id)];
      setVonBis(null);
      if (i >= 0 && j >= 0) {
        const bereich = i <= j ? reihe.slice(i, j + 1) : reihe.slice(j, i + 1).reverse();
        const dazu = a => [...(a || []), ...bereich.filter(x => !(a || []).includes(x))];
        auswahlTafelRef.current = art;
        if (art === "liste") setListenWahl(dazu); else setMultiAuswahl(dazu);
        leuchte(art === "liste" ? "wahl" : "slotkopf");
        return;
      }
    }
    // 234: kurz halten (bzw. Rechtsklick) beginnt die Auswahl mit dieser Kachel bzw. nimmt sie dazu/heraus
    const umschalten = a => { const basis = a || []; return basis.includes(id) ? basis.filter(x => x !== id) : [...basis, id]; };
    // 399: Panel noch zu (Auswahl nur angetippt) und die Kachel ist schon ausgewählt → der Lang-Druck öffnet nur das Panel
    if (!auswahlTafelZeigenRef.current && (art === "liste" ? listenWahl : multiAuswahl)?.includes(id)) {
      auswahlTafelRef.current = art; auswahlTafelZeigenRef.current = true; setSlotVorschau(null); setSlotVorschauListe(false); setBlaettern(false);
      setTimeout(() => zeigeAuswahlTafel(art), 0); leuchte(art === "liste" ? `lw:${id}` : `slot:${id}`); return;
    }
    auswahlTafelRef.current = art; auswahlTafelZeigenRef.current = true;
    setSlotVorschau(null); setSlotVorschauListe(false); setBlaettern(false);
    const n = umschalten(art === "liste" ? listenWahl : multiAuswahl);
    if (!n.length) {   // die letzte herausgenommen: die Auswahl endet
      auswahlTafelRef.current = null; setTimeout(schliesseInfo, 0);   // nach dem Menü, das der Rechtsklick gleich öffnet
      if (art === "liste") setListenWahl(null); else setMultiAuswahl(null);
    } else if (art === "liste") { setListenSortModus(false); setListenWahl(n); }
    else { setSlotSortModus(false); setMultiAuswahl(n); }
    leuchte(art === "liste" ? `lw:${id}` : `slot:${id}`);
    leuchte(art === "liste" ? "wahl" : "slotkopf");   // der grüne Kopf mit der Anzahl leuchtet mit
  };
  // 234: in einen Ordner hinein bzw. die Ebene wechseln hebt die Auswahl auf (eine Auswahl auf einer anderen Ebene wäre nicht zu überblicken)
  useEffect(() => { setMultiAuswahl(null); }, [slotOrdner]);
  // 251: beim Ordnerwechsel endet die Auswahl – außer sie wird gerade wiederhergestellt (Paket-Listen in ihrem Ordner)
  const wahlNachOrdnerRef = useRef(null);
  const sektionVorherRef = useRef(false);
  useEffect(() => { const w = wahlNachOrdnerRef.current; wahlNachOrdnerRef.current = null; if (w) auswahlTafelRef.current = "liste"; setListenWahl(w); }, [listenOrdnerOffen]);
  // 251: Quiz aus mehreren Listen (Listen-Paket) – zurück in der Listen-Auswahl sind genau seine Listen wieder ausgewählt
  function stellePaketWahlHer() {
    // alle im selben Ordner → dort; sonst oberste Ebene, Listen in Ordnern zählen über ihren obersten Ordner (wie gewählt, 234)
    const ordnerVon = id => { const o = listenIndex.find(l => l.id === id)?.ordner; return o && listenOrdner.some(x => x.id === o) ? o : null; };
    const ordner = [...new Set(quizTabListen.map(ordnerVon))];
    const ziel = ordner.length === 1 ? ordner[0] : null;
    const ids = ziel || ordner.length === 1 ? [...quizTabListen]
      : [...new Set(quizTabListen.map(id => { const o = ordnerVon(id); return o ? ordnerPfad(listenOrdner, o)[0]?.id || id : id; }))];
    if (ziel !== listenOrdnerOffen) { wahlNachOrdnerRef.current = ids; setListenOrdnerOffen(ziel); return; }
    auswahlTafelRef.current = "liste"; setListenSortModus(false); setListenWahl(ids);
  }
  // 192: Blätter-Modus endet, wenn die Auswahl zugeht (Quiz-Auswahl zu, anderer Tab/Bereich)
  useEffect(() => { setBlaettern(false); }, [slotSektionAufgeklappt, tab, einstBereich, einstUnter, ansicht]);
  // 226: Listen-Mehrfach-Auswahl übernehmen – eine Liste → als Quiz laden, mehrere → neues, ungespeichertes Quiz aus ihnen
  const uebernimmListenWahl = (ids, tbVorgabe) => {   // 299: tbVorgabe – Bereich (Schlüssel) statt des Tafel-Bereichs
    setListenWahl(null); setBlaettern(false); auswahlTafelRef.current = null; schliesseInfo(); setSlotVorschau(null);
    ids = wahlListenIds(ids);   // 234: Ordner zählen mit ihrem ganzen Inhalt
    if (!ids.length) return;
    const tb = tbVorgabe !== undefined ? tbVorgabe : gleicheListen(tafelBereich?.ids, ids) ? [...tafelBereich.auswahl] : null;   // 297/298: Bereich aus der Tafel
    setHeuteGeladen(auswahlHeute && tb?.length ? { ids: [...ids].sort().join(), n: tb.length, tag: tagHeute() } : null);   // 385/386
    setTafelBereich(null);
    const bereich = () => { setQuizBereichTyp(tb ? "bereich" : "alle"); setQuizCheckboxAuswahl(new Set(tb || [])); setQuizListeAufgeklappt(false); };
    // 251: dieselben Listen wie das geladene (evtl. pausierte) Paket – nichts neu anlegen, der Fortschritt bleibt
    if (ids.length >= 2 && istPaketQuiz && kommtAusListen && ids.join() === quizTabListen.join()) { bereich(); schliesseSlotsVerzoegert(); leuchte("slotkopf"); return; }
    if (ids.length === 1) { uebernimmListe(ids[0]); bereich(); return; }
    applyKonfiguration({ ...aktuelleKonfiguration(false), listenIds: ids, vokabelAuswahl: tb || [], bereichTyp: tb ? "bereich" : "alle", quizBereichTyp: tb ? "bereich" : "alle" });
    setListenPaket([...ids]);   // 230
    setAktiverSlot(null); setGespeicherteVokabelgruppe(null); setMultiAuswahl(null); 
    durchlaufAbwaehlen(); ausListeRef.current = null; 
    schliesseSlotsVerzoegert(); leuchte("slotkopf");
  };
  // 192: übernehmen – ein Quiz laden bzw. die Mehrfach-Auswahl (mehrere → Multiquiz, eine → laden)
  const uebernimmSlots = ids => {
    setBlaettern(false); auswahlTafelRef.current = null; schliesseInfo();
    setSlotVorschau(null); setSlotVorschauListe(false);
    beendeMultiAuswahl(ids, tab === "statistik" ? ladeSlotStatistik : ladeSlot);
    leuchte("slotkopf");
  };
  // 192: Touch-Lang-Druck ohne Bewegung losgelassen: stufe 1 = kurz (Karte nur angehoben), 2 = lang (Mehrfach-Auswahl
  // beginnt bzw. – lief sie schon – Karte dazu und übernehmen), 3 = lang auf eine schon ausgewählte Karte
  kachelLangRef.current = (art, id, stufe, ids) => {
    if (stufe === 1) wahlUmschaltenRef.current(art, id);   // 234: kurz halten – Auswahl beginnen bzw. dazu/heraus
  };
  wahlBeendenRef.current = art => { auswahlTafelRef.current = art; auswahlTafelZeigenRef.current = true; setTimeout(() => zeigeAuswahlTafel(art), 0); };
  useEffect(() => {
    // 251: nur beim Aufgehen der Auswahl (nicht, während sie nach dem Übernehmen noch kurz offen ist); zu → Listen-Auswahl endet
    const geradeAuf = slotSektionAufgeklappt && !sektionVorherRef.current;
    sektionVorherRef.current = slotSektionAufgeklappt;
    if (!slotSektionAufgeklappt && listenWahl) setListenWahl(null);
    if (!slotSektionAufgeklappt || (tab !== "quiz" && tab !== "statistik") || multiAuswahl || slotSortModus) return;
    // 220: Liste im Kopf → Listen-Auswahl, ihr Ordner offen, Kachel in den Blick
    const rz = rubrikZielRef.current; rubrikZielRef.current = null;
    if (tab === "quiz" && rz && Date.now() - rz.zeit < 1500) { setAuswahlStufe(rz.z); return; }   // 582: über die Bereichsleiste gewählt – gilt vor den Regeln unten
    if (tab === "quiz" && planZurueckRef.current) { planZurueckRef.current = false; setAuswahlStufe(3); return; }   // 503: nach der Plan-Runde zurück in den Schulordner
    if (tab === "quiz" && !listenAuswahlErzwingenRef.current && schulAnker()) { setSlotOrdner(schulAnker()); setAuswahlStufe(3); return; }   // 506: Schulordner-Anker
    if (tab === "quiz") { setAuswahlListen(listenAuswahlErzwingenRef.current || kommtAusListen); if (listenAuswahlErzwingenRef.current) { listenAuswahlErzwingenRef.current = false; return; } }   // 250: zurück in die Auswahl, aus der das Quiz kam
    if (geradeAuf && tab === "quiz" && kommtAusListen && istPaketQuiz && quizTabListen.length >= 2 && !listenWahl) { stellePaketWahlHer(); return; }   // 251
    if (tab === "quiz" && rasterSlot?.typ === "listen") {
      const l = lsGet(SK.listenIndex, []).find(x => x.id === rasterSlot.id);
      if (!l) return;
      const ordner = lsGet(SK.listenOrdner, []);
      setListenOrdnerOffen(l.ordner && ordner.some(o => o.id === l.ordner) ? l.ordner : null);
      const id = rasterSlot.id;
      [60, 350].forEach(ms => setTimeout(() => document.querySelector(`[data-liste-id="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), ms));
      return;
    }
    if (rasterSlot?.typ !== "gespeichert") return;
    const data = getSlotsData();
    const e = data.gespeichert.find(x => x.id === rasterSlot.id);
    if (!e) return;
    if (auswahlStufe === 3 && !schulordnerVon(data.ordner, e.ordner)) return;   // 523: Rubrik Schule gewählt – nicht zu einem Quiz außerhalb der Schulordner springen
    setSlotOrdner(e.ordner && (data.ordner || []).some(o => o.id === e.ordner) ? e.ordner : null);
    const id = rasterSlot.id;
    [60, 350].forEach(ms => setTimeout(() => document.querySelector(`[data-slot-id="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), ms));
  }, [slotSektionAufgeklappt, tab, rasterSlot?.typ, rasterSlot?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 289: (nach dem Effekt oben, damit „Listen“ gewinnt) nichts geladen → Auswahl auf, beim Leerwerden mit den Listen
  const nichtsVorherRef = useRef(false);
  useEffect(() => {
    const neu = nichtsGeladen && !nichtsVorherRef.current; nichtsVorherRef.current = nichtsGeladen;
    if (!nichtsGeladen) return;
    if (schulAnker()) { if (!slotSektionAufgeklappt) setSlotSektionAufgeklappt(true); return; }   // 506: im Schulordner bleiben statt Listen
    if (!slotSektionAufgeklappt) { listenAuswahlErzwingenRef.current = true; setSlotSektionAufgeklappt(true); }
    else if (neu) setAuswahlListen(true);
  }, [nichtsGeladen, slotSektionAufgeklappt]);   // eslint-disable-line react-hooks/exhaustive-deps

  // 175: im Quiz seitlich wischen – nach rechts eine Karte zurück, nach links vorwärts (nicht auf Eingabefeldern und bei Zuordnung)
  const rueckWischRef = useRef(null);
  rueckWischRef.current = rueckblickWischen;
  useEffect(() => {
    if (ansicht !== "quiz") return;
    let st = null;
    const start = e => {
      st = null;
      if (e.touches.length !== 1 || e.target.closest?.("input, textarea, [data-zuordnung], [data-memory]")) return;
      st = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const ende = e => {
      if (!st) return;
      const t = e.changedTouches[0], dx = t.clientX - st.x, dy = t.clientY - st.y;
      st = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (e.cancelable) e.preventDefault();
      rueckWischRef.current?.(dx > 0 ? -1 : 1);
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", ende, { passive: false });
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchend", ende); };
  }, [ansicht]);

  useKachelGesten({ auswahlTafelRef, auswahlTafelStelle, auswahlTafelZeigenRef, farbModusRef, haptikRef, kachelGesteRef, kachelLangRef, lassoRef, rasterAuswahlRef, setAngehoben, setLasso, setListenWahl, setMultiAuswahl, slotZiehenRef });   // 445: Kachel-Gesten und Lasso – zustand/kachelGesten.js

  const quizListenKey = quizTabListen.join(",");
  useSpaltenAnListen({ quizTabListen, quizListenKey, listenIndex, getKombinierteListe, quizModus, quizDiktatSpalte, setQuizDiktatSpalte, quizAusgewaehlt, setQuizAusgewaehlt, quizFrageTyp, setQuizFrageTyp, quizAntwortTypenGeordnet, setQuizAntwortTypenGeordnet, quizInfoTypenSession, setQuizInfoTypenSession, setQuizSpalteModus, quizArt });   // 445: Spalten an neu gewählte Listen anpassen – zustand/spaltenAnListen.js

  useEffect(() => {
    let geaendert = false;
    const neu = {};
    Object.entries(quizSpalteModus || {}).forEach(([t, m]) => {
      const alt = modiVon(m);
      let ok = alt.filter(x => modusErlaubt(t, x));
      if (ok.length === alt.length) return void (neu[t] = m);   // alles passt – unverändert (auch „nur Akzente“)
      if (!ok.some(x => x !== "akzent")) ok = [STANDARD_ANTWORT_MODUS, ...ok];
      if (ok.length !== alt.length || ok.some((x, i) => x !== alt[i])) geaendert = true;
      neu[t] = ok.length === 1 ? ok[0] : ok;
    });
    if (geaendert) setQuizSpalteModus(neu);
  }, [quizSpalteModus]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Nach der Zwischenkarte "Wiederholung" die erste Frage erneut vorlesen
  const quizWiederholungHinweis = quiz?.phase === "wiederholungHinweis";
  const vorgelesenRef = useRef(null);
  useEffect(() => {
    vorgelesenRef.current = null;
    if (ansicht !== "quiz" || !quiz || quiz.phase !== "eingabe" || quiz.flash) return;
    if (quiz.modus === "diktat") {
      const text = quiz.vokabeln?.[quiz.index]?.[quiz.diktatSpalte]?.wert;
      if (text) sprich(text, vokLang(quiz.vokabeln?.[quiz.index], quiz.diktatSpalte));
      return;
    }
    if (!einstellungen.autoplay) return;
    if (quiz.spalteModus?.[quiz.antwortTypen?.[quiz.antwortTypIndex]] === "hoeren") return;   // „Hören“ liest die Frage selbst vor
    if (!(einstellungen.vorlesen || ["E1"]).includes(quiz.frageTyp)) return;
    const text = quiz.vokabeln?.[quiz.index]?.[quiz.frageTyp]?.wert;
    if (text) sprichAuto(text, vokLang(quiz.vokabeln?.[quiz.index], quiz.frageTyp));
  }, [quiz?.index, quizWiederholungHinweis, ansicht, einstellungen.autoplay]);

  // Listen-Übersicht gibt es nur noch unter Einstellungen › Listen (z. B. nach Import, Löschen, Abbrechen)
  useEffect(() => {
    if (tab === "listen" && ansicht === "uebersicht") zuEinstListen();   // 225: Listen leben im Quiz-Tab
  }, [tab, ansicht]);

  // Auto-Vorlesen: Antwort beim Aufdecken bzw. im Richtig-Blitz vorlesen (je Spalte nur einmal)
  const antwortGezeigt = !!quiz && quiz.modus !== "diktat" && (quiz.phase === "aufgedeckt" || !!quiz.flash);
  useEffect(() => {
    if (ansicht !== "quiz" || !antwortGezeigt || !einstellungen.autoplay) return;
    const typ = quiz.antwortTypen?.[quiz.antwortTypIndex];
    if (!typ || !(einstellungen.vorlesen || ["E1"]).includes(typ)) return;
    const schluessel = `${quiz.index}|${quiz.antwortTypIndex}`;
    if (vorgelesenRef.current === schluessel) return;
    vorgelesenRef.current = schluessel;
    sprich((quiz.antwortTeile || []).join(" / "), vokLang(quiz.vokabeln?.[quiz.index], typ));
  }, [antwortGezeigt, quiz?.index, quiz?.antwortTypIndex, ansicht, einstellungen.autoplay]);

  useEffect(() => {
    if (ansicht !== "quiz" || !quiz) return;
    if (quiz.phase === "wiederholungHinweis") {
      const weiter = (e) => { if (e.target.closest?.(".modal")) return; if (e.key === "Enter" || e.key === "w" || e.key === "W") { e.preventDefault(); starteWiederholung(); } };
      document.addEventListener("keydown", weiter);
      return () => document.removeEventListener("keydown", weiter);
    }
    const isDiktatWeiter = quiz.modus === "diktat" && (quiz.phase === "richtig" || quiz.phase === "aufgedeckt");
    const isKarteAufgedeckt = quiz.modus !== "diktat" && quiz.phase === "aufgedeckt" &&
      (quiz.spalteModus?.[quiz.antwortTypen?.[quiz.antwortTypIndex]] || STANDARD_ANTWORT_MODUS) === "karte";
    if (quiz.phase !== "aufgedeckt" && !isDiktatWeiter) return;
    if (isKarteAufgedeckt) return;
    let active = false;
    const tid = setTimeout(() => { active = true; }, 250);
    const handler = (e) => {
      if (!active || e.target.closest?.(".modal")) return;
      if (e.key === "Enter" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        if (quiz.modus === "diktat") naechsteDiktatVokabel();
        else naechsteVokabel();
      }
    };
    document.addEventListener("keydown", handler);
    return () => { clearTimeout(tid); document.removeEventListener("keydown", handler); };
  }, [quiz, ansicht]);

  // ── Hilfsfunktionen ───────────────────────────────────────────────────────
  // Listen liegen in einem Raster: neue bekommen den ersten freien Platz (Raster wächst bei Bedarf);
  // die Reihenfolge des Index folgt dem Raster (zeilenweise) und gilt so in der ganzen App
  // 193: mit Listen-Ordnern – jede Ebene (oberste und jeder Ordner) hat ihr eigenes Raster; der Index folgt dem
  // Ordner-Baum (Ordner mit ihrem Inhalt an ihrer Stelle). ordner: Listen-Ordner (werden mit gespeichert)
  function speichereIndex(...args) { return speichereIndexTeil({ setListenIndex, setListenOrdner, speichereEinst }, ...args); }
  // 193: über zielId verweilen bildet einen Ordner (Eintrag) bzw. legt hinein (Ordner) – geht das mit ids?
  function verweilGeht(...args) { return verweilGehtTeil({ getSlotsData, listenOrdnerDaten, listenOrdnerOffenRef, slotOrdnerRef }, ...args); }
  function listenOrdnerDaten(...args) { return listenOrdnerDatenTeil({  }, ...args); }
  const speichereListenOrdnerDaten = (d, einst) => speichereIndex(d.gespeichert, einst, d.ordner);
  // 392: lückenlose Ebene (automatisch bzw. frei ohne Lücken) – ids landen genau auf dem Platz unter dem Finger
  // (angezeigte Reihenfolge), die übrigen rücken nach; aus „automatisch“ wird dabei „frei“ (eigene Reihenfolge)
  function lueckenlosSetzen(art, ids, ziel) {
    const liste = art === "liste", anzeige = plaetzeRef.current.anzeige?.[art];
    if (!anzeige) return false;
    const einst = lsGet(SK.einstellungen, defaultEinstellungen());
    const ordnerId = liste ? listenOrdnerOffenRef.current : slotOrdnerRef.current;
    let data = liste ? listenOrdnerDaten() : rasterEinordnen(getSlotsData(), einst);
    const an = ansichtVon(einst, data.ordner, art, ordnerId);
    if (!an.lueckenlos) return false;
    const zielId = ziel ? anzeige.get(`${ziel.z}|${ziel.s}`) ?? null : null;
    data = ebeneNachReihe(data, ordnerId, reiheEinsetzen(anzeigeReihe(ebeneVon(data, ordnerId), an, art).map(x => x.id), ids, zielId));
    if (ordnerId) data = { ...data, ordner: data.ordner.map(o => o.id === ordnerId ? { ...o, anordnung: "luecken" } : o) };
    else if (an.modus !== "luecken") speichereEinst({ ...einst, ebenenAnordnung: { ...(einst.ebenenAnordnung || {}), [art]: "luecken" } });
    if (liste) { speichereListenOrdnerDaten(data); setListenAuswahl([]); } else { setSlotsData(rasterEinordnen(data)); setSlotAuswahl([]); }
    return true;
  }
  // Listen (ids) untereinander ab Platz ziel in der geöffneten Ebene; Raster wächst bei Bedarf
  function setzeListenPlaetze(ids, ziel) {
    if (lueckenlosSetzen("liste", ids, ziel)) return;   // 392
    const einst = lsGet(SK.einstellungen, defaultEinstellungen());
    const g = rasterGroesse(einst, "listenRaster");
    const data = listenOrdnerDaten();
    const platziert = platziereGruppe(ebeneVon(data, listenOrdnerOffenRef.current), ids, ziel);
    const noetig = belegteZeilen(platziert);   // 242: nach unten gerückte brauchen evtl. mehr Zeilen
    const einstNeu = noetig > g.zeilen ? { ...einst, listenRaster: { ...g, zeilen: noetig } } : einst;
    if (einstNeu !== einst) speichereEinst(einstNeu);
    speichereListenOrdnerDaten(setzeEbene(data, platziert), einstNeu);
    setListenAuswahl([]);
  }
  // 193: Listen-Ordner – wie die Quiz-Ordner
  const listenWahlEnde = () => { setListenWahl(null); setListenSortModus(false); setListenAuswahl([]); setInGruppe(null); };
  function verschiebeListenInOrdner(ids, ziel) { speichereListenOrdnerDaten(legeInOrdner(listenOrdnerDaten(), ids, ziel)); listenWahlEnde(); }
  function legeListenOrdnerAn(name, ids, platz = null, eltern = listenOrdnerOffenRef.current) {
    const data = listenOrdnerDaten();
    if (ordnerPfad(data.ordner, eltern).length >= ORDNER_TIEFE_MAX) return null;
    const id = `lordner_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    speichereListenOrdnerDaten(neuerOrdnerIn(data, { id, name, eltern, ids, platz }));
    listenWahlEnde();
    return id;
  }
  function gruppiereListen(...args) { return gruppiereListenTeil({ legeListenOrdnerAn, listenOrdnerDaten, listenOrdnerOffenRef, setzeListenPlaetze, verschiebeListenInOrdner }, ...args); }
  function loescheListenOrdnerKomplett(...args) { return loescheListenOrdnerKomplettTeil(app, ...args); }   // 429
  function loeseListenOrdnerAuf(...args) { return loeseListenOrdnerAufTeil(app, ...args); }
  function benenneListenOrdnerUm(...args) { return benenneListenOrdnerUmTeil(app, ...args); }
  // Gezogener Eintrag: ist er markiert, wandert die ganze markierte Gruppe mit.
  // Ziel „raus“ / „raus:<id>“: auf einen Ordner im Pfad (oberste Ebene bzw. dieser Ordner); lange genug über einer
  // Kachel gehalten: Ordner bilden bzw. hinein
  // 239: Rückgängig fürs Verschieben – Stand merken bzw. zurückholen
  function merkeVerschieben() {
    setRueckgaengig({ slots: lsGet(SK.slots), index: lsGet(SK.listenIndex, []), ordner: lsGet(SK.listenOrdner, []) });
  }
  function macheRueckgaengig() {
    const r = rueckgaengig;
    if (!r) return;
    setRueckgaengig(null);
    if (r.slots) setSlotsData(r.slots);
    setListenIndex(r.index); lsSet(SK.listenIndex, r.index);
    setListenOrdner(r.ordner); lsSet(SK.listenOrdner, r.ordner);
  }
  function legeGezogenAb(...args) { return legeGezogenAbTeil({ plaetzeRef, gruppenZielRef, gruppiere, gruppiereListen, listenOrdnerOffenRef, rasterAuswahlRef, setzeListenPlaetze, setzeSlotPlaetze, slotOrdnerRef, verschiebeInOrdner, verschiebeListenInOrdner }, ...args); }
  // Auswahl-Tafel zeigen bzw. aktualisieren (Inhalt aus dem letzten Render)
  function zeigeAuswahlTafel(...args) { return zeigeAuswahlTafelTeil({ auswahlTafel, auswahlTafelDaten, auswahlTafelRef, auswahlTafelStelle }, ...args); }
  function auswahlTafel(...args) { return auswahlTafelTeil({ auswahlTafelRef, auswahlTafelZeigenRef, auswahlTafelStelle, setListenWahl, setMultiAuswahl }, ...args); }
  function listenKopieName(...args) { return listenKopieNameTeil(app, ...args); }
  function speichereEinst(...args) { return speichereEinstTeil({ setEinstellungen }, ...args); }

  // 386: Kopf-Vermerk – das Geladene stammt aus „Heute“ (gleiche Listen, gleiche Auswahl): „heute“ bzw. das Datum von damals
  const heuteMarke = (() => {
    const h = heuteGeladen;
    if (!h || h.markiert || (tab === "statistik" && statistikGesamt) || quizBereichTyp !== "bereich" || quizCheckboxAuswahl.size !== h.n || [...quizTabListen].sort().join() !== h.ids) return null;
    if (h.tag === tagHeute()) return "heute";
    const [, m, d] = (h.tag || "").split("-");
    return d ? `${Number(d)}.${Number(m)}.` : "heute";
  })();
  // 434: Kopf-Vermerk „🚩 markiert“ – das Geladene sind die markierten Vokabeln (gleiche Listen, gleiche Anzahl)
  const markiertMarke = !!heuteGeladen?.markiert && !(tab === "statistik" && statistikGesamt) && quizBereichTyp === "bereich" && quizCheckboxAuswahl.size === heuteGeladen.n && [...quizTabListen].sort().join() === heuteGeladen.ids;
  // Vor allen frühen Render-Rückgaben berechnen: starteQuiz() nutzt den Wert auch
  // vom Paket-Ende-Bildschirm aus (sonst ReferenceError → Button ohne Wirkung)
  const vokabelgruppeGeaendert = (() => {
    if (!aktiverSlot || aktiverSlot.typ !== 'gespeichert' || !gespeicherteVokabelgruppe) return false;
    const { listenIds, vokabelAuswahl, bereichTyp } = gespeicherteVokabelgruppe;
    if (listenIds.length !== quizTabListen.length) return true;
    if (!listenIds.every(id => quizTabListen.includes(id))) return true;
    if (bereichTyp !== quizBereichTyp) return true;
    const savedAuswahl = new Set(vokabelAuswahl || []);
    if (savedAuswahl.size !== quizCheckboxAuswahl.size) return true;
    for (const id of savedAuswahl) { if (!quizCheckboxAuswahl.has(id)) return true; }
    return false;
  })();

  // ── Sprachen-Filter (global) ──────────────────────────────────────────────
  const vorhandeneSprachen = SPRACHEN.filter(s => listenIndex.some(l => listeSprache(l) === s.code));
  // Akzente je Sprache (Einstellungen → Akzente); Standard: nur Französisch
  const akzenteAn = code => einstellungen.akzenteSprachen?.[code] ?? code === "fr";
  setzeAKZENTE_FUER_LISTE(id => !id || id === "combined" || akzenteAn(spracheVonListe(id)));
  // Gewählte Sprache nur wirksam, solange es Listen dieser Sprache gibt
  const sprachFilter = vorhandeneSprachen.some(s => s.code === einstellungen.sprache) ? einstellungen.sprache : "alle";
  const sichtbareListen = sprachFilter === "alle" ? listenIndex : listenIndex.filter(l => listeSprache(l) === sprachFilter);
  // Farben je Sprache: in der Abfrage die Sprache ihrer Listen (nur eine), sonst der Sprachfilter; „standard“ = normales Schema
  const sprachFarbKontext = (() => {
    if (!einstellungen.sprachFarben?.an || farbModus) return null;
    const q = (ansicht === "quiz" && quiz) || (lernen ? { vokabeln: lernen.voks || [] } : null);
    if (q) {
      const ids = new Set((q.vokabeln || []).map(v => v._listeId || q.liste?.id).filter(Boolean));
      const sp = new Set([...ids].map(id => listeSprache(listenIndex.find(l => l.id === id))));
      return sp.size === 1 ? [...sp][0] : null;
    }
    // 168: gewählte Quiz (Vorschau, Mehrfachauswahl, geladene) bestimmt die Farbe – außer „erst im Quiz“
    if (!einstellungen.sprachFarben.erstImQuiz && (tab === "quiz" || tab === "statistik")) {
      const kIds = e => e?.konfiguration?.listenIds || [];
      const eintrag = (typ, id) => (slots[typ] || []).find(s => s.id === id);
      const ids = slotSektionAufgeklappt && multiAuswahl?.length ? multiAuswahl.flatMap(id => kIds(eintrag("gespeichert", id)))
        : slotSektionAufgeklappt && slotVorschau ? kIds(eintrag(slotVorschau.typ, slotVorschau.id))
        : tab === "statistik" ? (statistikListenIds ? [...statistikListenIds] : []) : quizTabListen;
      const sp = new Set(ids.map(id => listenIndex.find(l => l.id === id)).filter(Boolean).map(l => listeSprache(l)));
      if (sp.size === 1) return [...sp][0];
      if (sp.size > 1) return sprachFilter !== "alle" ? sprachFilter : null;   // mehrere Sprachen: normale Farbe
    }
    return sprachFilter !== "alle" ? sprachFilter : null;
  })();
  const sprachSchemaId = sprachFarbKontext ? (einstellungen.sprachFarben.zuordnung?.[sprachFarbKontext] ?? `sprache_${sprachFarbKontext}`) : null;
  const sprachSchema = sprachSchemaId && sprachSchemaId !== "standard"
    ? ((einstellungen.eigeneSchemata || []).find(x => x.id === sprachSchemaId) || FARB_VORLAGEN.find(x => x.id === sprachSchemaId)) : null;
  if (sprachSchema) {
    setzeF(farbenAus(sprachSchema.farben));
    setzeCSS(farbVariablen(F, sprachSchema.dunkel) + CSS_BASIS + flaechenRegeln(CSS_BASIS) + elementCSS(sprachSchema.elemente));
  }
  // Zufallsfarben je Abschnitt: neues Zufalls-Schema bei jedem Quiz (bzw. Paket), am Ende und zurück in der Übersicht
  const farbWechselAn = !!einstellungen.farbWechsel && !einstellungen.sprachFarben?.an && !farbModus;
  const abschnitt = ansicht === "quiz" && quiz ? `${quiz.phase === "fertig" || quiz.phase === "spielEnde" ? "ende" : "quiz"}:${quiz.rundeStartZeit || ""}`
    : lernen ? `lernen:${lernen.start ?? ""}:${lernen.groesse ?? ""}` : "uebersicht";
  useEffect(() => { if (farbWechselAn) setWechselFarben(zufallsFarben()); }, [abschnitt, farbWechselAn]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (farbWechselAn && wechselFarben) {
    setzeF(farbenAus(wechselFarben));
    setzeCSS(farbVariablen(F, false) + CSS_BASIS + flaechenRegeln(CSS_BASIS));
  }
  setzeCSS(CSS + CSS_NEBULA + CSS_SPIEL);
  // 483: Nebula – die Filter gleiten beim Scrollen unter den Kopf; ganz darunter → der Kopf-Kasten schließt unten (data-filter-eingefahren)
  const pruefeFilterEingefahren = () => {
    const k = slotSektionRef.current; if (!k) return;
    const f = (tab === "quiz" || tab === "statistik") ? document.querySelector("[data-schalter-zeile]") || document.querySelector("[data-quiz-ansicht] > .slot-info") : null;   // 485: auch die Info der Auswahl
    const ein = !!f && f.getBoundingClientRect().bottom <= k.getBoundingClientRect().bottom + 1;
    if ((k.dataset.filterEingefahren === "ja") !== ein) k.dataset.filterEingefahren = ein ? "ja" : "nein";
  };
  useEffect(pruefeFilterEingefahren);
  useEffect(() => {
    document.addEventListener("scroll", pruefeFilterEingefahren, { capture: true, passive: true });
    window.addEventListener("resize", pruefeFilterEingefahren);
    return () => { document.removeEventListener("scroll", pruefeFilterEingefahren, { capture: true }); window.removeEventListener("resize", pruefeFilterEingefahren); };
  }, [tab]);   // eslint-disable-line react-hooks/exhaustive-deps
  const sichtbareIds = new Set(sichtbareListen.map(l => l.id));
  // Slot ist sichtbar, wenn alle seine (noch vorhandenen) Listen zur gewählten Sprache gehören
  const slotSichtbar = s => {
    if (sprachFilter === "alle") return true;
    const ids = (s.konfiguration?.listenIds || []).filter(id => listenIndex.some(l => l.id === id));
    return ids.length > 0 && ids.every(id => sichtbareIds.has(id));
  };
  // Flagge vor Listennamen nur, wenn "Alle Sprachen" gewählt und mehrere vorhanden
  const listenFlagge = l => sprachFilter === "alle" && vorhandeneSprachen.length > 1 ? sprachInfo(listeSprache(l)).flagge + " " : "";
  const spracheVonListe = id => listeSprache(listenIndex.find(l => l.id === id));
  // Vorlese-Sprache einer Vokabel (Quiz-Vokabeln tragen _listeId)
  const vokLang = (vok, typ) => spalteLang(typ, vok?._listeId ? spracheVonListe(vok._listeId) : listeSprache(aktiveListe));
  // „Hören“: die Frage beim Erscheinen vorlesen (sie ist verdeckt)
  const hoerFrage = quiz && quiz.phase === "eingabe" && !quiz.flash && quiz.spalteModus?.[quiz.antwortTypen?.[quiz.antwortTypIndex]] === "hoeren"
    ? `${quiz.index}|${quiz.antwortTypIndex}` : null;
  useEffect(() => {
    if (!hoerFrage || !quiz) return;
    const v = quiz.vokabeln[quiz.index];
    const t = setTimeout(() => sprichAuto(v?.[quiz.frageTyp]?.wert || "", vokLang(v, quiz.frageTyp)), 250);
    return () => clearTimeout(t);
  }, [hoerFrage]);   // eslint-disable-line react-hooks/exhaustive-deps

  function wechsleSprache(...args) { return wechsleSpracheTeil(app, ...args); }

  function setzeListenSprache(...args) { return setzeListenSpracheTeil(app, ...args); }
  const vokabelAnzahl = id => { const l = lsLesen(SK.liste(id)); return l ? l.vokabeln.length : 0; };

  // ── Listen-Aktionen ───────────────────────────────────────────────────────
  // 195: neue Listen kommen in den geöffneten Listen-Ordner (bzw. beim Import in einen neuen Ordner darin)
  const imListenOrdner = () => {
    const ordner = listenOrdnerOffenRef.current && listenOrdner.some(o => o.id === listenOrdnerOffenRef.current) ? listenOrdnerOffenRef.current : null;
    const np = neuListePlatzRef.current; neuListePlatzRef.current = null;   // 199: auf den lang gedrückten freien Platz
    return { ...(ordner ? { ordner } : {}), ...(np && (np.ordner || null) === ordner ? { platz: np.platz } : {}) };
  };
  function importZielOrdner(...args) { return importZielOrdnerTeil(app, ...args); }
  function importOrdnerWahl(...args) { return importOrdnerWahlTeil(app, ...args); }
  function erstelleListe(...args) { return erstelleListeTeil(app, ...args); }

  // Umbenennen/Löschen gelten der Liste aus dem Lang-Druck-Menü, sonst der geöffneten Liste
  function umbenennen(...args) { return umbenennenTeil(app, ...args); }

  function loeschen(...args) { return loeschenTeil(app, ...args); }

  // Lernstand einer Liste zurücksetzen (gewählte Arten): Vokabeln gelten danach als nie abgefragt
  function setzeListeZurueck(...args) { return setzeListeZurueckTeil(app, ...args); }

  // Kopie mit allen Vokabeln und Spalten unter neuem Namen (erster freier Platz im Raster);
  // Lernstände starten neu – die Kopie ist eine eigene Liste mit eigenen Vokabeln
  function dupliziereListe(...args) { return dupliziereListeTeil(app, ...args); }

  function speichereSpaltenname(...args) { return speichereSpaltennameTeil(app, ...args); }

  // Info-Spalte als „Info“ oder „Synonyme“
  function setzeSpaltenArt(...args) { return setzeSpaltenArtTeil(app, ...args); }
  // Ziel der Synonyme: vorhandene Synonym-Spalte, sonst eine leere Info-Spalte (wird beim Übernehmen „Synonyme“)
  function synZiel(...args) { return synZielTeil(app, ...args); }
  function synPortion(...args) { return synPortionTeil(app, ...args); }
  function oeffneSynFenster(...args) { return oeffneSynFensterTeil(app, ...args); }
  function uebernehmeSynonyme(...args) { return uebernehmeSynonymeTeil(app, ...args); }

  function oeffneModal(...args) { return oeffneModalTeil(app, ...args); }

  // ── Vokabel-Verwaltung ────────────────────────────────────────────────────
  // Vokabel bearbeiten (vok = null: neue Vokabel) in beliebiger Liste – aus Listen, Statistik oder Abfrage.
  // nur = Spalte: nur deren richtige Antwort (Abfrage), falsche Antworten bleiben unverändert
  function oeffneVokabelBearbeiten(vok, listeId = aktiveListeId, nur = null, falsch = null) {
    const liste = listeId === aktiveListeId && aktiveListe ? aktiveListe : lsGet(SK.liste(listeId));
    if (!liste) return;
    const orig = vok ? liste.vokabeln.find(v => v.id === (vok._origId ?? vok.id)) : null;
    if (vok && !orig) return;
    const eingaben = {};
    if (nur) eingaben[nur] = falsch ?? (orig?.[nur]?.wert || '');
    else TYPEN.filter(t => liste.spalten[t].aktiv).forEach(typ => {
      const z = orig?.[typ];
      eingaben[typ] = z ? z.wert + (z.falsch?.length > 0 ? ' || ' + z.falsch.join(' | ') : '') : '';
    });
    setBearbeiteVokabel(orig || { neu: true });
    setBearbeiteListe(liste);
    setBearbeiteNur(nur);
    setBearbeiteFalsch(falsch);
    setBearbeiteEingaben(eingaben);
    setModalFehler("");
    setModal('vokabel-bearbeiten');
  }
  function schliesseVokabelBearbeiten(...args) { return schliesseVokabelBearbeitenTeil({ setBearbeiteEingaben, setBearbeiteFalsch, setBearbeiteListe, setBearbeiteNur, setBearbeiteVokabel, setModal }, ...args); }

  function speichereVokabelBearbeitung(...args) { return speichereVokabelBearbeitungTeil({ aktiveListeId, bearbeiteEingaben, bearbeiteFalsch, bearbeiteListe, bearbeiteNur, bearbeiteVokabel, listenIndex, schliesseVokabelBearbeiten, setAktiveListe, setModalFehler, setQuiz, speichereIndex }, ...args); }

  // 176: Vokabel herausnehmen / wieder abfragen (bleibt in der Liste, wird nirgends abgefragt und zählt nicht im Fortschritt)
  function setzeHerausgenommen(...args) { return setzeHerausgenommenTeil({ aktiveListeId, setAktiveListe, setFaelligTick }, ...args); }
  // im Quiz: aktuelle Vokabel herausnehmen – sie fällt aus der Runde, weiter mit der nächsten (ohne Wertung)
  function setzeMarkiert(...args) { return setzeMarkiertTeil({ aktiveListeId, setAktiveListe, setFaelligTick }, ...args); }   // 403
  function markiereVokabel(...args) { return markiereVokabelTeil({ quiz, setQuiz, setzeMarkiert }, ...args); }
  function entferneMarkierungen(...args) { return entferneMarkierungenTeil(app, ...args); }
  function nimmVokabelHeraus(...args) { return nimmVokabelHerausTeil({ flashTimerRef, flashWeiterRef, naechsteVokabelState, quiz, setQuiz, setzeHerausgenommen }, ...args); }
  function loescheVokabel(...args) { return loescheVokabelTeil(app, ...args); }

  function fuehreListenZusammen(...args) { return fuehreListenZusammenTeil(app, ...args); }

  // ── Export-Aktionen ───────────────────────────────────────────────────────
  function generiereKombiniertenExport(...args) { return generiereKombiniertenExportTeil(app, ...args); }
  function kopiereListen(...args) { return kopiereListenTeil(app, ...args); }

  // Exportieren: ein Fenster mit Art-Wahl JSON | TXT | Kopieren (zuletzt gewählte Art ist vorausgewählt)
  function oeffneExport(ids, art = einstellungen.exportArt || "json") {
    if (!ids.length) return;
    if (art !== einstellungen.exportArt) speichereEinst({ ...einstellungen, exportArt: art });
    setExportKopiert(false);
    if (art === "txt") oeffneDateiExport({ art: "txt", ids }, exportStandardName(ids, "TXT"));
    else if (art === "kopieren") { setKopierExportIds(ids); setModal("kopier-export"); }
    else exportiereAlsJson(ids);
  }
  const exportWas = ids => ids.length === 1 ? (listenIndex.find(l => l.id === ids[0])?.name || "1 Liste")
    : `${ids.length} Listen: ${ids.map(id => listenIndex.find(l => l.id === id)?.name).filter(Boolean).join(", ")}`;
  function renderExportArtWahl(...args) { return renderExportArtWahlTeil(app, ...args); }

  // Export-Dateien: Endung immer .txt (nimmt jedes Ziel an), Inhalt steht im Namen: "Name - JSON.txt" / "Name - TXT.txt"
  function exportStandardName(...args) { return exportStandardNameTeil(app, ...args); }
  // eingegebener Name → Dateiname: Zeichen, die Dateisysteme nicht erlauben, raus; leer → Vorschlag
  const dateiName = (name, standard) => (name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\.(txt|json)$/i, "").trim() || standard) + ".txt";
  const sicherungStandardName = () => `Vokabel-App Sicherung ${new Date().toISOString().slice(0, 10)}`;
  function teileAlsDatei(...args) { return teileAlsDateiTeil(app, ...args); }
  // TXT-Export und Gesamtsicherung: erst Fenster mit Dateinamen, dann teileAlsDatei
  function oeffneDateiExport(...args) { return oeffneDateiExportTeil({ setDateiExport, setExportName, setModal }, ...args); }
  function bestaetigeDateiExport(...args) { return bestaetigeDateiExportTeil(app, ...args); }



  // 132: Tabs per seitlichem Wischen wechseln (nur in der Tab-Übersicht; nicht vom Rand, nicht auf Reglern/Feldern/Farbkreis,
  // nicht beim Ziehen, Anheben oder Einsammeln von Kacheln) – der neue Tab gleitet von der Seite herein
  const wischRef = useRef({});
  wischRef.current.erlaubt = ansicht === "uebersicht" && !modal && !farbModus && !farbRad && !quizVokMax && !statistikVollbild && !slotSortModus && !listenSortModus;
  // 582: Bereiche statt Tabs – Schule, Quiz, Sammlungen, Listen (die Rubriken des Quiz-Tabs), Statistik, Einstellungen
  const rubrikZielRef = useRef(null);
  const leisteBereich = tab === "listen" ? "listen" : ["quiz", "listen", "sammlungen", "schule"][auswahlStufe] || "quiz";   // 583: in Statistik/Einstellungen bleibt er weiß
  const bereich = tab === "statistik" || tab === "einstellungen" ? tab : leisteBereich;
  function geheZuBereich(b) {
    if (b === bereich && (b === "statistik" || b === "einstellungen")) b = leisteBereich;   // 583: Symbol oben nochmal antippen – zurück
    else if (b === bereich) {   // 583: weißer Streifen = Sprachfilter (eine Sprache: nichts); 607: aus Statistik/Einstellungen führt der erste Tipp zurück
      if (vorhandeneSprachen.length > 1) setSprachMenuOffen(o => !o);
      return;
    }
    setSprachMenuOffen(false);
    if (b === "statistik" || b === "einstellungen") { handleTabWechsel(b); window.scrollTo(0, 0); return; }
    const z = { quiz: 0, listen: 1, sammlungen: 2, schule: 3 }[b];
    if (tab === "listen") setAnsicht("uebersicht");
    if (tab !== "quiz") handleTabWechsel("quiz");
    rubrikZielRef.current = { z, zeit: Date.now() };   // gilt beim nächsten Aufgehen der Auswahl (kurz), damit die Regeln dort die Wahl nicht überschreiben
    if (tab !== "listen" && tab !== "quiz" && z === auswahlStufe) { window.scrollTo(0, 0); return; }   // zurück dorthin, wo man war
    const drin = !!schulordnerVon(slots.ordner, slotOrdner);   // wie früher die Rubrik-Zeile (517): zur Schule – der zuletzt benutzte Schulordner
    if (z === 3 && !drin) setSlotOrdner((slots.ordner || []).some(istSchulordner) ? letzterSchulordner() : null); else if (z !== 3 && drin) setSlotOrdner(null);
    setAuswahlStufe(z); setSlotVorschau(null); setMultiAuswahl(null); setListenWahl(null); setListenSortModus(false); setSlotSortModus(false); setBlaettern(false);
    setSlotSektionAufgeklappt(true); window.scrollTo(0, 0);
  }
  useEffect(() => { if (__TESTVERSION__ && willZurRakete()) geheZuBereich("schule"); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  wischRef.current.tab = bereich;
  wischRef.current.wechsel = neu => geheZuBereich(neu);   // sofort, ohne Gleiten (das ließ die feststehenden Köpfe springen)
  useEffect(() => {
    const TABS = BEREICHE.map(b => b.id);   // 582: am Ende der Reihe ist Schluss
    let w = null;
    const quer = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if ((s.overflowX === "auto" || s.overflowX === "scroll") && e.scrollWidth > e.clientWidth + 2) return true; } return false; };
    const start = e => {
      w = null;
      if (e.touches.length !== 1 || !wischRef.current.erlaubt) return;
      const x = e.touches[0];
      if (x.clientX < 24 || x.clientX > window.innerWidth - 24) return;   // Rand: Zurück-Geste des Systems
      const el = e.target; if (el.closest?.("[data-wisch-aus]")) return;
      if (el.closest?.("input, textarea, select, [data-kein-wischen], [data-info-blase], [data-info-menue], [data-auswahl-tafel]") || quer(el)) return;
      w = { x: x.clientX, y: x.clientY, t: Date.now() };
    };
    const ende = e => {
      const s = w; w = null;
      if (!s || !wischRef.current.erlaubt) return;
      if (slotZiehenRef.current?.aktiv || lassoRef.current?.aktiv || (kachelGesteRef.current?.stufe || 0) >= 1) return;
      const x = e.changedTouches[0], dx = x.clientX - s.x, dy = x.clientY - s.y;
      if (Date.now() - s.t > 800 || Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return;
      const i = TABS.indexOf(wischRef.current.tab), j = i + (dx < 0 ? 1 : -1);
      if (i < 0 || j < 0 || j >= TABS.length) return;
      wischRef.current.wechsel(TABS[j], dx < 0 ? "links" : "rechts");
    };
    document.addEventListener("touchstart", start, { passive: true });
    document.addEventListener("touchend", ende, { passive: true });
    document.addEventListener("touchcancel", () => { w = null; });
    return () => { document.removeEventListener("touchstart", start); document.removeEventListener("touchend", ende); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // 431 (Test): Statistik-Filter beim Wechsel ins Quiz übernehmen – nur wenn sie seit der letzten Übernahme geändert wurden;
  // Neu · Negativ · Auf gutem Weg → Teile von „Zu lernen“ (keiner → „Zu lernen“ aus), Gelernt (auch einzelne Langzeit-Stufen) → „Gelernte“
  const statistikFilterUebernommenRef = useRef("arbeit,gelernt,negativ,nie");
  function uebernimmStatistikFilter() {
    const f = statistikFilter, schluessel = [...f].sort().join(",");
    if (schluessel === statistikFilterUebernommenRef.current) return;
    statistikFilterUebernommenRef.current = schluessel;
    const lern = LERN_GRUPPEN.filter(g => f.has(g));
    if (lern.length) { setQuizGrund(true); setQuizLernFilter(lern); } else { setQuizGrund(false); setQuizLernFilter(LERN_GRUPPEN); }
    setQuizNegativ(true);
    setQuizGelerntEinschliessen(f.has("gelernt") && ![3, 4, 5, 6].every(s => f.has(`ohne${s}`)));
    leuchte("slotkopf");
  }
  function handleTabWechsel(neuerTab, ...rest) { const ueber = tab === "statistik" && neuerTab === "quiz"; const r = handleTabWechselTeil({ schulOffen: auswahlStufe === 3 && !!schulordnerVon(slots.ordner, slotOrdner), listenWahl, ladeTafelListen, aktiverSlot, ansicht, auswahlTafelRef, beendeMultiAuswahl, getSlotEintrag, ladeSlot, ladeSlotStatistik, multiAuswahl, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, setAktiverSlot, setEinstBereich, setEinstUnter, setFarbTab, setGespeicherteVokabelgruppe, setListenWahl, setMultiAuswahl, setMultiStart, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizTabListen, setSessionSlotAktiv, setSlotSektionAufgeklappt, setSlotVorschau, setStatistikVollbild, setTab, sichtbareListen, slotSektionAufgeklappt, slotVorschau, statistikAktiverSlot, statistikBereichTyp, statistikCheckboxAuswahl, statistikListenIds, tab, toggleSlotSektion, zurUebersetzung }, neuerTab, ...rest); if (ueber) uebernimmStatistikFilter(); return r; }   // nach dem Laden einer offenen Auswahl

  // Statistik: Quiz direkt mit den Vokabeln einer Gruppe (z. B. Negativ) starten.
  // Quiz-Tab wird darauf eingestellt (Bereich = diese Vokabeln, ohne Score-Grenze, Gelernte erlaubt,
  // ohne Quiz-Pakete, gespeicherte Konfiguration gelöst); Spalten/Abfrage-Modus bleiben wie im Quiz-Tab.
  // Passt die Gruppe zur Quiz-Auswahl (gleiche Abfrageart, Listen enthalten), läuft eine einmalige Runde,
  // die Auswahl, Konfiguration und Quiz unberührt lässt – sonst wird der Quiz-Tab umgestellt.
  function gruppenQuizPasst(...args) { return gruppenQuizPasstTeil(app, ...args); }
  function starteGruppenQuiz(...args) { return starteGruppenQuizTeil(app, ...args); }
  const [gruppenQuizTick, setGruppenQuizTick] = useState(0);
  useEffect(() => {
    if (gruppenQuizStartRef.current === 0 || tab !== "quiz") return;
    if (--gruppenQuizStartRef.current > 0) { setGruppenQuizTick(t => t + 1); return; }
    const lernWeiter = planLernenRef.current;
    if (lernWeiter) {   // 557: Lerndurchgang der neuen Wörter der Tagesaufgabe
      planLernenRef.current = null; planStartRef.current = false;
      starteLernen((quizKombiListe?.vokabeln || []).filter(v => quizCheckboxAuswahl.has(v.id)), null, [quizFrageTyp, ...quizAntwortTypenGeordnet].filter(Boolean), []);
      setLernen(l => l && { ...l, ausPlan: lernWeiter });
      return;
    }
    if (reiseStartRef.current) { const rs = reiseStartRef.current; reiseStartRef.current = null; planStartRef.current = false; planeReise(rs); return; }   // 587
    if (reiseAbschnittRef.current) {   // 587: Abfrage eines Abschnitts – feste Antwortart; Nachholer sind schon gewertet (nur die erste Antwort zählt)
      const ra = reiseAbschnittRef.current; reiseAbschnittRef.current = null; planStartRef.current = false;
      setzeReiseBuch(ra.art === "mix" ? { datum: tagIso(), grenze: reiseTagesGrenze(ra.tagN) } : null);   // 590: Folge der Arten über den Tag
      setzeReiseArt(ra.art === "mix" ? lernArten(lernRegeln()) : ra.art); try { if (ra.direkt) starteQuiz(true, null, new Set(ra.keys)); else starteQuiz(true); } finally { setzeReiseArt(null); }
      setReiseLaedt(l => l && { ...l, gestartet: true });   // 631: der Effekt unten sieht nach, ob wirklich eine Runde läuft
      setQuiz(q => q && { ...q, reise: true, ausPlan: false, abfrageZiel: null, gewertet: { ...(q.gewertet || {}), ...Object.fromEntries(ra.vorgewertet.map(k => [k, "nachholen"])) } });
      setQuizHeuteEinschliessen(false); return;
    }
    starteQuiz(true);
    const ausPlan = planStartRef.current; planStartRef.current = false;   // 503: Runde der Tagesaufgabe – danach zurück in den Schulordner
    setQuiz(q => q && (ausPlan ? { ...q, ausPlan: true } : { ...q, ausStatistik: true }));
    if (ausPlan) setQuizHeuteEinschliessen(false);   // 512: „Heute“ nur für den Start der vorgezogenen Runde – danach wie bisher aus
  }, [gruppenQuizTick]);
  // 503 Schritt 3: „Weiter ▶“ der Tagesaufgabe – eine Runde nur mit diesen Wörtern (Gelernte erlaubt, ohne Pakete,
  // nur heute noch nicht abgefragte); Spalten wie die Listen, Antwortarten wie eingestellt (bzw. Lernmodus)
  const planStartRef = useRef(false);
  const planLernenRef = useRef(null);
  const planZurueckRef = useRef(false);
  function zuPlanZurueck() { planZurueckRef.current = true; setAuswahlStufe(3); setSlotSektionAufgeklappt(true); }
  function zurueckZumPlan() { beendeQuiz(); zuPlanZurueck(); zeigeHeute(slotOrdner); }   // 708: nach einer beendeten Runde zuerst die Planetenansicht von heute
  // 557: lernen = Lerndurchgang mit diesen Wörtern statt der Abfrage; am Ende „Weiter ▶“ ruft lernen() (die Abfrage der Tagesaufgabe)
  // ── 587 Reise: der Tagesplan als Strecke mit Planeten (je Abschnitt eine Antwortart) ──
  // Ablauf: Bild malen (oder Überraschung) -> Planeten nacheinander (Abfrage im Farbton des Planeten) -> Minispiel mit den
  // Wiederholungen -> Bogen zum Sternbild, Auswertung. Jeder Stern gehört zu Wörtern des Tages (sterne.js).
  const [reise, setReise] = useState(() => lsGet(SK.reise, null));
  useEffect(() => { if (reise) lsSet(SK.reise, reise); else lsDel(SK.reise); }, [reise]);
  const reiseStartRef = useRef(null), reiseAbschnittRef = useRef(null), [reiseFehler, setReiseFehler] = useState(null), [reiseLaedt, setReiseLaedt] = useState(null);   // 631: { i, versuch, gestartet } – Planet angetippt, die Runde ist noch nicht da
  const reiseStart = r => r.phase === "malen" ? null : r.ziel ? { modus: "himmel" } : r.idx >= r.abschnitte.length ? { modus: "ende", von: r.abschnitte.length - 1, nach: r.abschnitte.length } : { modus: "warten", von: r.idx - 1, nach: r.idx };
  // 631: Wort noch abfragbar? (nicht gelöscht, nicht herausgenommen)
  const wortGeht = () => { const listen = new Map(); return key => { const [lid, vid] = key.split("__"); if (!listen.has(lid)) listen.set(lid, new Map((lsGet(SK.liste(lid), null)?.vokabeln || []).map(v => [String(v.id), v]))); const v = listen.get(lid).get(vid); return !!v && !v.herausgenommen; }; };
  // 631: laufende Reise in Ordnung bringen – eine abgebrochene Runde (App mitten im Quiz beendet) wird verrechnet, Unabfragbares fällt weg
  function heileReise(r) {
    if (!r || r.fertig || r.phase === "malen") return r;
    if (!r.abschnitte?.length && !r.miniTore?.length && !Object.keys(r.erst || {}).length) return null;   // 641: leere Reise (Folge des Fehlers) -> neu planen
    if (r.zwischen) { const { zwischen: z, ...ohne } = r; r = z.i === r.idx && Object.keys(z.erg || {}).length ? verrechneRunde(ohne, z.erg) : ohne; }
    const p = pruefeStrecke(r, wortGeht()); if (!p.abschnitte.length && !p.miniTore?.length && !Object.keys(p.erst || {}).length) return null; return p !== r && p.start?.modus === "warten" ? { ...p, start: reiseStart(p) } : p;
  }
  const zielVonHeute = ordnerId => { const z = lsGet(SK.rampe(ordnerId), null)?.ziel; return z?.datum === tagIso() && z.bild?.S?.length ? z.bild : null; };   // 700: auf der Tagesansicht gemalt (RampeAnsicht)
  // 698/704: das Sternbild von heute, wenn es schon eines gibt – dann wird nie noch einmal gemalt
  const bildVonHeute = ordnerId => { const b = himmelBilder(ordnerId).filter(b => b.d === tagIso() && b.S?.length).pop(); return b ? { dazu: bildKennung(b), bild: { S: b.S, L: b.L, GR: b.G || b.S.map(() => 1), titel: b.n, eigen: true } } : null; };
  // 704: eine Reise, die noch beim Malen stand (Seite verlassen, App beendet), obwohl das Bild von heute schon da ist: gleich damit losfliegen
  useEffect(() => { const v = reise?.sichtbar && reise.phase === "malen" && !reise.fertig && reise.datum === tagIso() ? bildVonHeute(reise.ordnerId) : null; if (v) { setReise(r => r && { ...r, id: v.dazu, dazu: true }); reiseBild(v.bild); } }, [reise?.id, reise?.phase, reise?.sichtbar]);   // eslint-disable-line react-hooks/exhaustive-deps
  function starteReise(ordnerId, keys, opt = {}) {
    const r = heileReise(reise);
    if (r && r.ordnerId === ordnerId && r.datum === tagIso() && !r.fertig && !r.ziel && r.phase !== "malen") {   // laufende Reise von heute: weiter, wo die Rakete steht
      setReise({ ...r, sichtbar: true, startNr: (r.startNr || 0) + 1, start: reiseStart(r), unterwegs: [], einblenden: false, spiel: null });
      return;
    }
    // 698: je Tag ein Sternbild – eine weitere Runde fliegt zum selben Bild (nichts zu malen) und ergänzt es (702: auch wenn die gelandete Reise noch gespeichert ist)
    const vomTag = bildVonHeute(ordnerId);
    reiseStartRef.current = { ordnerId, keys, ...(vomTag || { bild: reise && !reise.fertig && !reise.ziel && reise.ordnerId === ordnerId && reise.datum === tagIso() && reise.bild ? reise.bild : zielVonHeute(ordnerId) }) };   // das schon gemalte Bild bleibt; 700: das Ziel kann schon vor dem Start gemalt sein
    startePlanRunde(keys, opt);
  }
  // die Spalten der Runde stehen erst nach dem Umstellen des Quiz-Tabs fest – deshalb hier (aus dem Start-Effekt)
  const holeSaetze = async keys => { (await Promise.all([...new Set(keys.map(k => k.split("__")[0]))].map(id => saetzeLaden(id)))).forEach(x => Object.assign(SATZ_CACHE, x)); };
  async function planeReise({ ordnerId, keys, bild = null, dazu = null }) {
    const ks = new Set(keys), alle = quizKombiListe?.vokabeln || [], voks = alle.filter(v => ks.has(v.id));
    const t0 = quizAntwortTypenGeordnet[0], arten = lernArten(lernRegeln());
    // Beispielsätze erst fertig laden – sonst fallen die Satz-Arten weg, weil der Speicher noch nicht geantwortet hat
    await holeSaetze(keys);
    // 697: in den Raketenflug nur, was sich im Vorbeifliegen lesen lässt (Frage und Antwort kurz, zwei kurze falsche Antworten); lange Wiederholungen kommen auf die Planeten
    const flugTor = new Map(reiseTore(alle, { gewertet: voks.filter(v => istFaellig(v.fortschritt)).map(v => v.id), extra: [] }, t0, true).map(x => [x.key, x]));
    const eintraege = ausgleich(voks.map(v => ({ key: v.id, stufe: steigendStufe(v.fortschritt), wdh: istFaellig(v.fortschritt) && (!t0 || !quizFrageTyp || flugTor.has(v.id)), lang: !flugText(v[quizFrageTyp]?.wert) || !flugText(v[t0]?.wert), sicher: v.fortschritt?.score ?? 0,   // Wiederholungen (gelernt und fällig) -> Minispiel
      moeglich: t0 ? reiseArten(v, t0, quizFrageTyp, arten) : ["karte"] })));   // 696: bei vielen Wiederholungen kommen die wackligsten auf die Planeten
    // 589: gemischt – Abschnitte nur nach Menge, die Abfrage zieht je Frage eine Art (wie im Lernmodus)
    const plan = planeStrecke(lernRegeln().reiseMix ? eintraege.map(e => ({ ...e, art: "mix" })) : waehleArten(eintraege));
    const extraTore = plan.minispiel.extra.length ? reiseTore(alle, { gewertet: [], extra: plan.minispiel.extra }, t0, true) : [];
    let miniTore = [...plan.minispiel.gewertet.map(k => flugTor.get(k)).filter(Boolean), ...extraTore].sort((a, b) => a.stufe - b.stufe);
    // 696: lange Raketenflüge in Etappen zwischen den Planeten, die letzte am Ende
    const etappen = plan.abschnitte.length > 1 ? teileFluege(miniTore.map(x => x.key)) : [], mitten = etappen.slice(0, -1), etappeVon = new Map(mitten.flatMap((l, j) => l.map(k => [k, j + 1])));
    if (mitten.length) miniTore = miniTore.map(x => etappeVon.has(x.key) ? { ...x, etappe: etappeVon.get(x.key) } : x);
    if (!plan.abschnitte.length && !miniTore.length) return;
    // 594/595: Spielstationen zwischen den Planeten (höchstens eine je so viele Wörter des Tages wie eingestellt); Vorrat = Wörter der Planeten davor,
    // das Spiel passend dazu, sonst zufällig, erst wieder dasselbe, wenn die anderen dran waren (686)
    let abschnitte = plan.abschnitte;
    if (lernRegeln().reiseSpiele) {
      const e = fuegeSpieleEin(abschnitte, new Set([...abschnitte.flatMap(a => a.keys), ...plan.minispiel.gewertet]).size, lernRegeln().reiseSpiele), byId = new Map(alle.map(v => [v.id, v]));
      const tore = new Map((e.n ? reiseTore(alle, { gewertet: [...new Set([...abschnitte.flatMap(a => a.keys), ...plan.minispiel.gewertet])], extra: [] }, t0) : []).map(x => [x.key, x]));
      let zuletzt = lsGet(SK.reiseSpielZuletzt, null);
      abschnitte = e.abschnitte.map((a, i) => {
        if (!istSpiel(a)) return a;
        const zuVorrat = l => [...new Set(l)].map(k => tore.get(k)).filter(Boolean).map(({ key, frage, w, ok }) => {
          const v = byId.get(key), sprache = vokLang(v, t0).slice(0, 2), t = zerlegeWort(w[ok], sprache);
          return { key, f: frage, a: w[ok], w, ok, sprache, listeId: v._listeId || null, origId: v._origId ?? v.id, art: t?.art || "", wort: t?.wort || "", neu: steigendStufe(v.fortschritt) === "leicht", stand: v.fortschritt?.score ?? 0 };
        });
        const da = e.abschnitte.slice(0, i).flatMap(x => x.keys), vorrat = zuVorrat(da), mehr = zuVorrat([...e.abschnitte.slice(i).flatMap(x => x.keys), ...plan.minispiel.gewertet].filter(k => !da.includes(k)).slice(0, 14)).map(x => ({ ...x, fremd: true }));   // 696: fremd = heute noch nicht dran, zählt im Spiel nicht
        const spiel = waehleSpiel(passendeSpiele(vorrat, undefined, mehr), zuletzt); if (spiel) zuletzt = merkeSpiel(zuletzt, spiel);
        return { ...a, spiel, vorrat: spiel === "fernrohr" ? [...vorrat, ...mehr] : vorrat };
      }).filter(a => !istSpiel(a) || a.spiel);
      if (e.n) lsSet(SK.reiseSpielZuletzt, zuletzt);
    }
    abschnitte = fuegeFluegeEin(abschnitte, mitten);
    setReise({ id: dazu || Date.now().toString(36), ...(dazu ? { dazu: true } : {}), ordnerId, datum: tagIso(), phase: "malen", abschnitte, minispiel: plan.minispiel, miniTore, mini: {}, miniExtra: {},
      versuche: {}, ruht: [], erst: {}, idx: 0, oben: [], unterwegs: [], startNr: 1, sichtbar: true, miniEinst: lsGet(SK.reiseMini, null) || undefined });
    if (bild?.S) reiseBild(bild);
  }
  // Minispiel: je Wort ein Tor mit drei Antworten (die richtige und zwei ähnlich aussehende aus denselben Listen); langsam -> schnell
  // 697: kurz = für den Raketenflug (nur kurze Wörter); Antworten ohne Klammerhinweise, in der Frage keine Klammer, die die Lösung nennt; falsche Antworten stimmen nie auch
  function reiseTore(alle, minispiel, t0, kurz = false) {
    if (!t0 || !quizFrageTyp) return [];
    const wert = (v, t) => String(v?.[t]?.wert || "").trim();
    const pool = antwortPool(alle, t0, kurz);
    if (pool.length < 3) return [];
    const gew = new Set(minispiel.gewertet), byId = new Map(alle.map(v => [v.id, v]));
    const tore = [...minispiel.gewertet, ...minispiel.extra].map(key => {
      const v = byId.get(key), roh = wert(v, t0), frageRoh = wert(v, quizFrageTyp); if (!v || !roh || !frageRoh) return null;
      const richtig = kurz ? flugText(roh) : antwortText(roh), frage = kurz ? flugText(frageRoh) : ohneVerrat(frageRoh, roh); if (!richtig || !frage) return null;
      const falsch = aehnlicheFalsche(roh, frageRoh, pool); if (falsch.length < 2 && kurz) return null;
      const w = [richtig, ...falsch].sort(() => Math.random() - .5);
      return { key, frage, frageSprache: vokLang(v, quizFrageTyp), w, ok: w.indexOf(richtig), stufe: Math.max(1, Math.min(3, (v.fortschritt?.score ?? GELERNT_SCHWELLE) - GELERNT_SCHWELLE + 1)),
        gewertet: gew.has(key), listeId: v._listeId || null, origId: v._origId ?? v.id };
    }).filter(Boolean);
    return tore.sort((a, b) => a.stufe - b.stufe);
  }
  // alle Antworten der Listen samt ihrer Frage – daraus kommen die falschen (697: logik/antworten.js)
  const antwortPool = (alle, t0, kurz = false) => alle.map(v => ({ a: String(v?.[t0]?.wert || "").trim(), f: String(v?.[quizFrageTyp]?.wert || "").trim() })).filter(p => p.a).map(p => kurz ? { ...p, z: flugText(p.a) } : p).filter(p => !kurz || p.z);
  // 591: Tagesziel erreicht – das Sternbild kommt in den Himmel des Schulordners (offene Wörter samt Frage und Auswahl für „Lücken schließen“)
  function archiviereHimmel(r) {
    if (!r?.bild || !r.ordnerId) return;
    const tore = new Map((r.miniTore || []).map(x => [x.key, x]));
    const alle = kombiRef.current?.vokabeln || [], byId = new Map(alle.map(v => [v.id, v])), t0 = quizAntwortTypenGeordnet[0];
    const wert = (v, t) => String(v?.[t]?.wert || "").trim();
    const pool = t0 ? antwortPool(alle, t0) : [];
    const vomTor = k => { const m = tore.get(k); return m ? { f: m.frage, a: m.w[m.ok], w: m.w } : null; };   // Minispiel-Wörter: dieselbe Auswahl
    const tor = k => {
      const m = vomTor(k); if (m) return m;
      const v = byId.get(k); if (!v || !t0 || !quizFrageTyp) return null;
      const a = wert(v, t0), f = wert(v, quizFrageTyp); if (!a || !f) return null;
      const falsch = aehnlicheFalsche(a, f, pool), r = antwortText(a);
      return { f: ohneVerrat(f, a), a: r, ...(falsch.length === 2 ? { w: [r, ...falsch] } : {}) };
    };
    const e = himmelEintrag(r, tor); if (!e) return;
    lsSet(SK.himmel(r.ordnerId), { bilder: merkeImHimmel(lsGet(SK.himmel(r.ordnerId), null)?.bilder, e, !!r.dazu) });
  }
  const [himmel, setHimmel] = useState(null);   // 591: { ordnerId, ab } – Sternenhimmel offen
  // 618: Himmel oder Reise liegen über allem – Wischen (Himmel drehen, malen, steuern) darf dahinter nicht den Bereich wechseln
  if (himmel || reise?.sichtbar || lernen) wischRef.current.erlaubt = false;
  // 630: Tagebuch der Schulordner (was an welchem Tag gelernt wurde) – nach jeder Runde und beim Zurückkommen; dazu die Lernzeit
  const [tagTick, setTagTick] = useState(0);
  useEffect(() => { const f = () => { if (!document.hidden) setTagTick(x => x + 1); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  const tagebuch = id => lsLesen(SK.tagebuch(id), null);
  useEffect(() => {
    if (ansicht === "quiz" && quiz) return;
    let neu = false;
    for (const o of (slots.ordner || []).filter(istSchulordner)) { const alt = lsGet(SK.tagebuch(o.id), null), w = planWoerter(slots.gespeichert, o.id), eigene = new Set(w.map(x => x.key)), dabei = new Set(w.map(x => x.key.split("__")[0])), index = lsLesen(SK.listenIndex, []), b = schreibeTag(alt, w, tagIso(), o.plan?.verlauf, w.length ? andereHeute(index, new Set(index.filter(l => dabei.has(l.id)).map(l => l.sprache)), eigene, tagIso(), id => localStorage.getItem(SK.liste(id))) : 0, tagStand(o.plan?.tag, w)); if (b !== alt && lsSet(SK.tagebuch(o.id), b)) neu = true; }   // 692: nur nach geglücktem Speichern neu zeichnen – bei vollem Speicher lief das sonst endlos
    if (neu) setTagTick(x => x + 1);
  }, [slots, ansicht, !!quiz, reise?.sichtbar, reise?.spiel, reise?.mini, tagTick]);   // eslint-disable-line react-hooks/exhaustive-deps
  const zeitRef = useRef(null); zeitRef.current = reise && !reise.fertig && (reise.sichtbar || quiz?.reise) ? reise.ordnerId : null;
  useEffect(() => {
    let zuletzt = 0; const da = () => { zuletzt = Date.now(); }, T = 10;
    ["pointerdown", "keydown"].forEach(e => addEventListener(e, da, true));
    const uhr = setInterval(() => { const id = zeitRef.current; if (id && !document.hidden && Date.now() - zuletzt < 60000) lsSet(SK.tagebuch(id), zaehleZeit(lsGet(SK.tagebuch(id), null), tagIso(), T)); }, T * 1000);
    return () => { clearInterval(uhr); ["pointerdown", "keydown"].forEach(e => removeEventListener(e, da, true)); };
  }, []);
  const kombiRef = useRef(null);   // 591: Wortliste des Quiz-Tabs aus dem letzten vollen Zeichnen (die Reise kehrt vorher zurück)
  const himmelBilder = id => (lsLesen(SK.himmel(id), null)?.bilder || []).map(b => b.z?.includes("s") ? { ...b, z: b.z.replaceAll("s", "h") } : b);   // 698: kein schwächeres Leuchten mehr
  const oeffneHimmel = (ordnerId, ab = null) => setHimmel({ ordnerId, ab, nr: Date.now() });
  function aendereHimmelBild(ordnerId, kennung, f) {
    const alt = lsGet(SK.himmel(ordnerId), null); if (!alt?.bilder) return;
    lsSet(SK.himmel(ordnerId), { ...alt, bilder: alt.bilder.map(b => bildKennung(b) === kennung ? f(b) : b) });
  }
  // Bild steht fest: Sterne auf die Wörter verteilen (Abschnitte, dann Minispiel), los geht's
  function reiseBild(bild) {
    setReise(r => {
      if (!r) return r;
      const keys = [...new Set([...r.abschnitte.flatMap(a => a.keys), ...r.minispiel.gewertet])];
      const saat = [...(r.datum || "")].reduce((s, c) => s * 31 + c.charCodeAt(0), 11) >>> 0;
      const N = r.abschnitte.length;
      return { ...r, phase: "flug", bild, sterne: verteileReise(keys, r.abschnitte.map((a, i) => istSpiel(a) && !istFlug(a) ? i : -1).filter(i => i >= 0), bild.S.length, saat), oben: [], unterwegs: [], einblenden: true,
        startNr: (r.startNr || 0) + 1, start: N ? { modus: "anflug", von: -1, nach: 0 } : { modus: "ende", von: -1, nach: 0 } };
    });
  }
  // Minispiel: Wiederholung gewusst = eine Stufe hoch, falsch = eine zurück (aufgefüllte Tageswörter zählen nicht)
  function reiseMini(key, ok, gewertet) {
    const tor = (reise?.miniTore || []).find(x => x.key === key);
    if (gewertet && tor?.listeId) {
      const l = lsGet(SK.liste(tor.listeId));
      const v = l?.vokabeln?.find(x => x.id === tor.origId);
      if (v) lsSet(SK.liste(tor.listeId), { ...l, vokabeln: l.vokabeln.map(x => x === v ? { ...x, fortschritt: berechneNeuenScore(v.fortschritt, ok ? "richtig" : "falsch", undefined, true) } : x) });
    }
    setReise(r => r && (gewertet ? { ...r, mini: { ...(r.mini || {}), [key]: ok } } : { ...r, miniExtra: { ...(r.miniExtra || {}), [key]: ok } }));
  }
  async function starteAbschnitt(i, versuch = 1) {
    if (reiseLaedt && versuch === 1) return;   // schon unterwegs (mehrfach angetippt)
    const heil = heileReise(reise);
    if (!heil) { setReise(null); setReiseLaedt(null); zuPlanZurueck(); return; }
    if (heil !== reise) { setReise({ ...heil, startNr: (heil.startNr || 0) + 1, unterwegs: [], einblenden: false, start: reiseStart(heil) }); setReiseLaedt(null); return; }   // 631: erst die geprüfte Karte zeigen
    const a = reise?.abschnitte[i]; if (!a) return;
    if (istSpiel(a)) { setReise(r => ({ ...r, idx: i, spiel: { i }, einblenden: false })); return; }   // 594: Spielstation
    setReiseLaedt({ i, versuch });   // 631: bis die Runde da ist, bleibt der Planet stehen (vorher blitzte die Startrampe auf)
    try { await Promise.race([holeSaetze(a.keys), new Promise(f => setTimeout(f, 3000))]); } catch { /* ohne Beispielsätze weiter */ }   // 620: nach einem Neustart mitten in der Reise sind sie sonst bei der ersten Frage noch nicht da
    const frueher = new Set(reise.abschnitte.slice(0, i).flatMap(x => x.keys));
    reiseAbschnittRef.current = { i, art: a.art, keys: a.keys, direkt: versuch > 1, vorgewertet: a.keys.filter(k => frueher.has(k)), tagN: new Set(reise.abschnitte.flatMap(x => x.keys)).size };
    setReiseTon(reiseFarbe(a.art, i));
    startePlanRunde(a.keys, { heute: true });
  }
  useEffect(() => { if (!quiz?.reise) setzeReiseBuch(null); if (reiseTon != null && !quiz?.reise) setReiseTon(null); }, [quiz?.reise]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 631: läuft die Runde? Sonst noch einmal nur mit genau diesen Wörtern (ohne Quiz-Filter)
  useEffect(() => {
    if (reiseLaedt && !reiseLaedt.gestartet) { const w = setTimeout(() => setReiseLaedt(l => l && { ...l, gestartet: true }), 8000); return () => clearTimeout(w); }   // hängt der Start, geht es trotzdem weiter
    if (!reiseLaedt) return;
    const { i, versuch } = reiseLaedt;
    if (quiz?.reise) { setReise(r => r && { ...r, sichtbar: false, idx: i, einblenden: false }); setReiseLaedt(null); return; }
    if (versuch === 1) { starteAbschnitt(i, 2); return; }
    setReiseLaedt(null); setReiseTon(null);   // 641: der Planet bleibt stehen (nichts stillschweigend überspringen), dazu eine Meldung mit den Angaben zur Fehlersuche
    setReise(r => r && { ...r, sichtbar: true, startNr: (r.startNr || 0) + 1, unterwegs: [], einblenden: false, start: reiseStart(r) });
    setReiseFehler(`${quizArt}/${quizModus} · ${quizFrageTyp || "–"} → ${quizAntwortTypenGeordnet.join("+") || "–"} · ${reise?.abschnitte[i]?.art} · ${reise?.abschnitte[i]?.keys.length} W. · ${quizTabListen.length} L.`);
  }, [reiseLaedt]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 631: Zwischenstand der Runde mitschreiben – wird die App mittendrin beendet, zählt das schon Beantwortete
  useEffect(() => { const erg = quiz?.reise && quiz.phase !== "fertig" ? quiz.reiseErgebnis : null; if (erg) setReise(r => r && { ...r, zwischen: { i: r.idx, erg } }); }, [quiz?.reiseErgebnis]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Abschnitt fertig (oder pausiert): zurück in die Reise; Falsches kommt im nächsten Abschnitt wieder, Offenes bleibt im Abschnitt.
  // Sterne, deren Wörter jetzt entschieden sind, liegen auf der nächsten Strecke und steigen beim Vorbeifliegen auf.
  function verrechneRunde({ zwischen: _z, ...reise }, erg) {
    const i = reise.idx, a = reise.abschnitte[i], erst = { ...(reise.erst || {}) };
    if (!a) return reise;
    const offen = a.keys.filter(k => !(k in erg)), falsche = a.keys.filter(k => k in erg && erg[k] !== "richtig");
    for (const k of a.keys) if (k in erg) { if (!(k in erst)) erst[k] = erg[k] === "richtig" ? "richtig" : "falsch"; else if (erg[k] === "richtig" && erst[k] === "falsch") erst[k] = "nachgeholt"; }
    const abschnitte = offen.length ? reise.abschnitte.map((x, j) => j === i ? { ...x, keys: offen } : x) : reise.abschnitte;
    const n = nachholen(abschnitte, i, falsche, reise.versuche);
    const neu = { ...reise, abschnitte: n.abschnitte, versuche: n.versuche, ruht: [...(reise.ruht || []), ...n.ruht], erst, sichtbar: true, startNr: (reise.startNr || 0) + 1, einblenden: false };
    if (offen.length) return { ...neu, unterwegs: [], start: { modus: "warten", von: i - 1, nach: i } };   // pausiert: der Abschnitt bleibt mit den offenen Wörtern
    const sz = sternZustaende(neu), oben = new Set(neu.oben || []), unterwegs = sz.map((z, j) => z && !oben.has(j) ? j : -1).filter(j => j >= 0);
    return { ...neu, idx: i + 1, oben: [...oben, ...unterwegs], unterwegs, start: { modus: "rueck", von: i, nach: i + 1 } };
  }
  useEffect(() => {
    if (!quiz?.reise || quiz.phase !== "fertig" || !reise?.abschnitte[reise.idx]) return;
    const r = verrechneRunde(reise, quiz.reiseErgebnis || {});
    setQuiz(null); setAnsicht("uebersicht"); setTab("quiz"); setReiseTon(null);
    setReise(heileReise(r));
  }, [quiz?.phase, quiz?.reise]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 594: Spielstation geschafft oder übersprungen (erg = null) – weiter zum nächsten Planeten; ‹ = zurück zur Station.
  // 606: die Vokabeln zählen wie eine leichte Frage (richtig +1, aber nie der letzte Schritt zu „gelernt“; eindeutig falsch −1), und die Sterne
  // der Station steigen auf dem Weiterflug auf: hell, wenn es gut lief, sonst schwach
  const reiseSpielEnde = (i, erg) => {
    const r = reise, a = r?.abschnitte[i]; if (!a) return;
    const w = spielWertung(erg), von = new Map((a.vorrat || []).map(e => [e.key, e])), jeListe = new Map();
    for (const { key, ok } of w.worte) { const e = von.get(key); if (e?.listeId && !e.fremd) jeListe.set(e.listeId, [...(jeListe.get(e.listeId) || []), { id: e.origId, ok }]); }
    for (const [id, l] of jeListe) { const liste = lsGet(SK.liste(id)), m = new Map(l.map(x => [x.id, x.ok])); if (liste?.vokabeln) lsSet(SK.liste(id), { ...liste, vokabeln: liste.vokabeln.map(v => m.has(v.id) ? { ...v, fortschritt: berechneNeuenScore(v.fortschritt, m.get(v.id) ? "richtig" : "falsch", undefined, true, undefined, true) } : v) }); }
    const neu = { ...r, erst: { ...(r.erst || {}), [spielKey(i)]: w.gut ? "richtig" : "nachgeholt" } }, oben = new Set(r.oben || []), unterwegs = sternZustaende(neu).map((z, j) => z && !oben.has(j) ? j : -1).filter(j => j >= 0);
    setReise({ ...neu, spiel: null, idx: i + 1, startNr: (r.startNr || 0) + 1, oben: [...oben, ...unterwegs], unterwegs, einblenden: false, start: { modus: "rueck", von: i, nach: i + 1, fahrt: !!erg } });   // 716: fahrt = die Rakete ist schon unterwegs
  };
  // 696: Raketenflug zwischendurch geschafft oder übersprungen – die Wörter hat reiseMini schon gewertet, ihre Sterne sind im Flug aufgestiegen
  const reiseFlugEnde = i => setReise(r => { if (!r) return r; const oben = new Set(r.oben || []); sternZustaende(r).forEach((z, j) => { if (z) oben.add(j); }); return { ...r, spiel: null, idx: i + 1, startNr: (r.startNr || 0) + 1, oben: [...oben], unterwegs: [], einblenden: false, start: { modus: "rueck", von: i, nach: i + 1 } }; });
  const reiseSpielPause = i => setReise(r => r && { ...r, spiel: null, startNr: (r.startNr || 0) + 1, unterwegs: [], einblenden: false, start: { modus: "warten", von: i - 1, nach: i } });
  const reiseZurueck = () => { setReise(r => r && { ...r, sichtbar: false, ...(r.ziel ? { fertig: true } : {}) }); zuPlanZurueck(); zeigeHeute(reise?.ordnerId); };
  // 591: nach „Fertig“ der ganze Himmel – das neue Bild schwebt an seinen Platz
  // 619: Name des eigenen Bildes auf der Karte „Tagesziel erreicht“ – steht im Himmel (dort ggf. mit Nummer)
  const reiseBildName = reise?.ziel ? himmelBilder(reise.ordnerId).find(b => bildKennung(b) === (reise.id || reise.datum))?.n || "" : "";
  const benenneReiseBild = n => { aendereHimmelBild(reise.ordnerId, reise.id || reise.datum, b => ({ ...b, n })); setReise(r => r && { ...r, bild: { ...r.bild, titel: n } }); };
  const reiseFertig = () => { const id = reise?.ordnerId; setReise(r => r && { ...r, sichtbar: false, fertig: true }); zuPlanZurueck(); zeigeHeute(id); };   // 718: zurück zum Planeten; der Sternenhimmel kommt nur noch auf Wunsch

  function startePlanRunde(keys, { heute = false, lernen = null } = {}) {
    if (!keys.length) return;
    planLernenRef.current = lernen;
    const listenIds = [...new Set(keys.map(k => k.split("__")[0]))];
    setSessionUeberschreibenModal(false); setGruppenAenderungsDialog(false);
    setAktiverSlot(null); setGespeicherteVokabelgruppe(null); lsDel(SK.letzterSlot); durchlaufAbwaehlen();
    setQuizSessionModus("alle"); setQuizTabListen(listenIds); setQuizBereichTyp("bereich"); setQuizCheckboxAuswahl(new Set(keys));
    setQuizReihenfolge("zufall");   // 538: die Runde im Schulordner fragt immer zufällig ab
    setQuizSchlechtesteMaxScore(""); setQuizGelerntEinschliessen(true);
    setQuizLernFilter(LERN_GRUPPEN); setQuizGrund(true); setQuizNegativ(true); setQuizHeuteEinschliessen(heute);   // 512: vorgezogene Übe-Wörter sind heute schon abgefragt
    setQuizFaellig(f => ({ ...f, modus: "quiz" }));
    const planSpalten = getKombinierteListe(listenIds)?.spalten;
    wechsleQuizArt("uebersetzung", planSpalten);
    // 641: Frage- und Antwortspalte müssen feststehen. War vorher ein Quiz ohne (passende) Spalten geladen, fand der Start kein einziges
    // abfragbares Wort: kein Quiz, auf der Reise verschwanden die Planeten. Dann gelten die Standard-Spalten dieser Listen.
    if (planSpalten) {
      const geht = t => !!t && !!planSpalten[t]?.aktiv, k = quizArt === "uebersetzung" ? { quizModus, quizFrageTyp, quizAntwortTypenGeordnet, quizAusgewaehlt } : quizArtStash.uebersetzung;
      const gut = k && (k.quizModus === "rotierend" ? k.quizAusgewaehlt?.length >= 2 && k.quizAusgewaehlt.every(geht) && geht(k.quizFrageTyp) && k.quizAntwortTypenGeordnet?.some(geht)
        : k.quizModus !== "diktat" && geht(k.quizFrageTyp) && k.quizAntwortTypenGeordnet?.length > 0 && k.quizAntwortTypenGeordnet.every(t => geht(t) && t !== k.quizFrageTyp));
      if (!gut) { const s = standardArtEinstellungen("uebersetzung", planSpalten); setQuizModus("sequenziell"); setQuizFrageTyp(s.quizFrageTyp); setQuizAntwortTypenGeordnet(s.quizAntwortTypenGeordnet); setQuizAusgewaehlt(s.quizAusgewaehlt); setQuizSpalteModus(s.quizSpalteModus); setQuizInfoTypenSession([]); }
    }
    setSlotSektionAufgeklappt(false); setQuiz(null); setStatistikVollbild(false); setTab("quiz");
    planStartRef.current = true; gruppenQuizStartRef.current = 2; setGruppenQuizTick(t => t + 1);
  }


  // ── Import-Aktionen ───────────────────────────────────────────────────────
  function resetImport(...args) { return resetImportTeil(app, ...args); }

  function autoMappeKolumnen(...args) { return autoMappeKolumnenTeil(app, ...args); }

  function analysiereImport(...args) { return analysiereImportTeil(app, ...args); }

  function importiereAlleListen(...args) { return importiereAlleListenTeil(app, ...args); }

  function importiereAusJsonDaten(...args) { return importiereAusJsonDatenTeil(app, ...args); }

  // Einstellungen: Bereiche mit Kopfzeile, immer nur einer offen; der geöffnete rückt unter die Kopfleiste, falls er oben verschwunden ist
  function schalteEinstBereich(...args) { return schalteEinstBereichTeil({ einstBereich, headerH, setEinstBereich, setEinstUnter, setInfoModus }, ...args); }
  // Knopfzeile im Einstellungs-Bereich: der offene Knopf wird grün (Auswahl: „Bestätigen“, sonst Wert mit ▲) und behält Größe und Platz;
  // sein Inhalt erscheint direkt darunter, der übrige Inhalt des Bereichs ist ausgeblendet. aktion: Knopf ohne Inhalt (z. B. ＋)
  const einstZeile = (zellen, offenK = einstUnter, setze = setEinstUnter, attrs = {}) => (
    <div className="quiz-zeile" data-einst-zeile={einstBereich} style={{top: headerH, marginBottom:12}} {...attrs}>
      {zellen.filter(Boolean).map(z => { const offen = offenK === z.k; return (
        <div key={z.k} className={`quiz-zeile-zelle${offen ? " offen" : ""}${z.schmal ? " schmal" : ""}`}><span className="quiz-zeile-label">{z.label}</span>
          <button data-einst-unter={z.k} {...(z.attrs || {})} className={`quiz-zeile-knopf${offen ? (z.wahl ? " offen bestaetigen-knopf" : " offen") : ""}${offen ? "" : blitzt(`eu:${z.k}`)}`}
            style={z.schmal ? {paddingLeft:14, paddingRight:14} : undefined}
            onClick={z.aktion || (() => { if (offen) leuchte(`eu:${z.k}`); setze(offen ? null : z.k); })}
            {...tt(offen ? (z.wahl ? `Bestätigen – ${z.label} zuklappen` : `${z.label} zuklappen`) : z.hilfe)}>
            {offen ? (z.wahl ? <span data-bestaetigen>Bestätigen</span> : <>{z.text}<NSym name="klappe" offen className="klappe-klein"/></>) : z.text}</button>
        </div>); })}
    </div>
  );
  // Auswahl in einem „Bestätigen“-Bereich: übernehmen, zuklappen, Knopf leuchtet kurz
  const einstWahl = (k, fn) => { fn(); setTimeout(() => { setEinstUnter(null); leuchte(`eu:${k}`); }, WAHL_ZU_MS); };
  const einstKopf = (key, titel, sub) => (
    <button className={`einst-kopf${einstBereich === key ? " offen" : ""}`} data-einst-kopf={key} data-offen={einstBereich === key ? "ja" : "nein"}
      onClick={() => schalteEinstBereich(key)} {...tt(einstBereich === key ? `${titel} zuklappen` : `${titel} aufklappen`)}>
      <span className="einst-kopf-text">{titel}{sub && <span className="einst-kopf-sub">{sub}</span>}</span>
      <span className="einst-kopf-pfeil"><NSym name="klappe" offen={einstBereich === key}/></span>
    </button>
  );

  // Dialog „Vokabel bearbeiten / Neue Vokabel / Richtige Antwort bearbeiten“ – im Haupt-Bildschirm und über der Abfrage
  function renderVokabelEditor(...args) { return renderVokabelEditorTeil({ aktiveListeId, bearbeiteEingaben, bearbeiteFalsch, bearbeiteListe, bearbeiteNur, bearbeiteVokabel, modal, modalFehler, quiz, schliesseVokabelBearbeiten, setBearbeiteEingaben, setModalFehler, speichereVokabelBearbeitung, tt, ttFeld }, ...args); }

  const renderExportNamensFeld = beiEnter => (
    <div style={{marginBottom:14}}>
      <label className="inp-label">Dateiname</label>
      <div style={{display:"flex", alignItems:"center", gap:6}}>
        <input className="inp" data-export-name value={exportName} onChange={e => setExportName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") beiEnter(); }} onFocus={e => e.target.select()}
          {...ttFeld("Name der Datei – leer lassen für den Vorschlag")} style={{flex:1, minWidth:0}} />
        <span style={{fontSize:"0.85rem", color:"var(--text3)"}}>.txt</span>
      </div>
    </div>
  );

  // Gesamtsicherung als Datei (Vorschlag „Vokabel-App Sicherung JJJJ-MM-TT“, Name änderbar)
  function sichereAlles(...args) { return sichereAllesTeil({ oeffneDateiExport, sicherungStandardName }, ...args); }
  function speichereSicherung(...args) { return speichereSicherungTeil(app, ...args); }
  function ladeSicherungsDatei(...args) { return ladeSicherungsDateiTeil(app, ...args); }
  function bestaetigeWiederherstellen(...args) { return bestaetigeWiederherstellenTeil(app, ...args); }
  const sicherungTage = einstellungen.sicherungErinnerung ?? 7;
  const sicherungAlt = (() => {
    if (!sicherungTage || !listenIndex.length || Date.now() - sicherungSpaeter < SICHERUNG_TAG_MS) return null;
    const seit = letzteSicherung || lsGet(SK.sicherungBasis);
    if (!seit || Date.now() - seit < sicherungTage * SICHERUNG_TAG_MS) return null;
    return { tage: Math.floor((Date.now() - seit) / SICHERUNG_TAG_MS), nie: !letzteSicherung };
  })();

  function exportiereAlsJson(...args) { return exportiereAlsJsonTeil(app, ...args); }

  function exportiereAlsJsonBestaetigt(...args) { return exportiereAlsJsonBestaetigtTeil(app, ...args); }

  function setzeMapping(...args) { return setzeMappingTeil(app, ...args); }

  function getBestehendeListe(...args) { return getBestehendeListeTeil(app, ...args); }

  // Gibt die Ziel-Optionen für bestehende Liste zurück:
  // aktive Spalten (by name) + freie Slots (als "Neu: typ")
  function getBestehendZielOptionen(...args) { return getBestehendZielOptionenTeil(app, ...args); }

  function fuehreImportDurch(...args) { return fuehreImportDurchTeil(app, ...args); }

  // ── Quiz-Aktionen ─────────────────────────────────────────────────────────
  function toggleQuizSpalte(...args) { return toggleQuizSpalteTeil(app, ...args); }

  function toggleSpalteRolle(...args) { return toggleSpalteRolleTeil(app, ...args); }

  function toggleInfoSpalte(...args) { return toggleInfoSpalteTeil(app, ...args); }

  function toggleVokCheckbox(...args) { return toggleVokCheckboxTeil(app, ...args); }

  // ── Slot-Hilfsfunktionen ──────────────────────────────────────────────────

  function getSlotsData(...args) { return getSlotsDataTeil({  }, ...args); }

  function setSlotsData(...args) { return setSlotsDataTeil({ setSlots }, ...args); }

  // Raster: Plätze vergeben und bei Bedarf Zeilen anhängen (Einstellung wird mitgespeichert)
  function rasterEinordnen(...args) { return rasterEinordnenTeil({ speichereEinst }, ...args); }
  function setzeSlotPlaetze(...args) { if (lueckenlosSetzen("slot", ...args)) return; return setzeSlotPlaetzeTeil({ getSlotsData, rasterEinordnen, setSlotAuswahl, setSlotsData, slotOrdnerRef, speichereEinst }, ...args); }
  // Quiz in eine Gruppe (oder mit null heraus auf die oberste Ebene); sie kommen dort ans Ende
  function verschiebeInOrdner(...args) { return verschiebeInOrdnerTeil({ getSlotsData, rasterEinordnen, setInGruppe, setMultiAuswahl, setSlotAuswahl, setSlotSortModus, setSlotsData }, ...args); }
  // neuer Ordner (193/194) in der geöffneten Ebene – aus Quiz/Ordnern (nimmt den Platz des ersten ein) oder leer (platz)
  function legeOrdnerAn(name, ids, platz = null, eltern = slotOrdnerRef.current) {
    if (ordnerPfad(getSlotsData().ordner, eltern).length >= ORDNER_TIEFE_MAX) return null;
    const id = neuerSlotId("ordner");
    setSlotsData(rasterEinordnen(neuerOrdnerIn(rasterEinordnen(getSlotsData()), { id, name, eltern, ids, platz })));
    setMultiAuswahl(null); setSlotSortModus(false); setSlotAuswahl([]); setInGruppe(null);
    return id;
  }
  // Gezogene Quiz auf ein Quiz (neuer Ordner aus allen, an deren Platz) bzw. in einen Ordner
  function gruppiere(...args) { return gruppiereTeil({ getSlotsData, legeOrdnerAn, rasterEinordnen, setzeSlotPlaetze, slotOrdnerRef, verschiebeInOrdner }, ...args); }
  // Ordner auflösen: Inhalt eine Ebene hinauf (der erste auf den Platz des Ordners)
  function loeseOrdnerAuf(...args) { return loeseOrdnerAufTeil(app, ...args); }
  function loescheOrdnerKomplett(...args) { return loescheOrdnerKomplettTeil(app, ...args); }   // 423
  function benenneOrdnerUm(...args) { return benenneOrdnerUmTeil(app, ...args); }

  // 217: typ "listen" = eine Liste als Quiz (slots.listen[] je Liste: konfiguration, sessionFortschritte, lernStaende);
  // Name kommt aus dem Listen-Index, konfiguration erst nach dem ersten Start (vorher Standard-Einstellungen)
  function getSlotEintrag(...args) { return getSlotEintragTeil({ getSlotsData }, ...args); }
  // 217: Eintrag einer Liste anlegen (falls noch nicht da) bzw. ändern
  function aendereListenEintrag(...args) { return aendereListenEintragTeil({ getSlotsData, setSlotsData }, ...args); }

  function aktuelleKonfiguration(...args) { return aktuelleKonfigurationTeil({ faelligStandard, quizFaellig, artEinstellungenJetzt, quizAntwortTypenGeordnet, quizArt, quizArtStash, quizAusgewaehlt, quizBereichTyp, quizCheckboxAuswahl, quizDiktatSpalte, quizDiktatUebersetzung, quizFrageTyp, quizInfoTypenSession, quizModus, quizReihenfolge, quizSchlechtesteMaxScore, quizSpalteModus, quizTabListen, quizUnbeantwortetZuerst, quizZeigeInfo }, ...args); }
  function artEinstellungenJetzt(...args) { return artEinstellungenJetztTeil({ quizAntwortTypenGeordnet, quizAusgewaehlt, quizDiktatSpalte, quizDiktatUebersetzung, quizFrageTyp, quizInfoTypenSession, quizModus, quizReihenfolge, quizSchlechtesteMaxScore, quizSpalteModus, quizUnbeantwortetZuerst, quizZeigeInfo }, ...args); }
  function wendeArtEinstellungenAn(...args) { return wendeArtEinstellungenAnTeil({ setQuizAntwortTypenGeordnet, setQuizAusgewaehlt, setQuizDiktatSpalte, setQuizDiktatUebersetzung, setQuizFrageTyp, setQuizInfoTypenSession, setQuizModus, setQuizReihenfolge, setQuizSchlechtesteMaxScore, setQuizSpalteModus, setQuizUnbeantwortetZuerst, setQuizZeigeInfo }, ...args); }
  // Ü|D|A: Einstellungen der bisherigen Art merken, die der neuen Art laden (oder Standard)
  // neues Quiz (ohne geladene Konfiguration) beginnt immer in Übersetzung
  function zurUebersetzung(...args) { return zurUebersetzungTeil({ quizArt, wechsleQuizArt }, ...args); }
  function wechsleQuizArt(neu, spalten = quizKombiListe?.spalten) {
    if (neu === quizArt) return;
    const stash = { ...quizArtStash, [quizArt]: artEinstellungenJetzt() };
    wendeArtEinstellungenAn(artBereinigt(neu, stash[neu] || standardArtEinstellungen(neu, spalten), spalten));
    setQuizArtStash(stash);
    setQuizArt(neu);
  }

  // art (optional): Konfiguration direkt in dieser Abfrageart laden
  // Fällige Vokabeln (Abfrageart des Quiz-Tabs) einer Menge von Konfigurationen bzw. Listen: Schlüssel „listeId__vokId“
  const FORTSCHRITT_FELD = { uebersetzung: "fortschritt", diktat: "diktatFortschritt", akzente: "akzentFortschritt" };
  function faelligeSchluessel(...args) { return faelligeSchluesselTeil({ einstellungen }, ...args); }
  const faelligVonSlots = ids => faelligeSchluessel(ids.map(id => getSlotEintrag("gespeichert", id)?.konfiguration).filter(Boolean));
  const faelligVonListen = ids => faelligeSchluessel([{ listenIds: ids }]);
  // 290: „🔁 Fällige wiederholen“ / „✗ Negative abfragen“ in den Menüs entfallen – das machen die Vokabel-Schalter
  // fällige Vokabeln über alle sichtbaren Listen (für „🔁 Fällige wiederholen“) – beim Öffnen der Auswahl neu berechnet
  const faelligAlle = useMemo(() => slotSektionAufgeklappt && (tab === "quiz" || tab === "statistik") ? faelligeSchluessel([{ listenIds: sichtbareListen.map(l => l.id) }]) : [],
    [slotSektionAufgeklappt, tab, listenIndex, sprachFilter, quizArt, faelligTick]);   // eslint-disable-line react-hooks/exhaustive-deps
  function ladeFaellige(...args) { return ladeFaelligeTeil(app, ...args); }
  function applyKonfiguration(...args) { return applyKonfigurationTeil({ setQuizGrund, setQuizNegativ, faelligStandard, setQuizFaellig, getKombinierteListe, listenIndex, setQuizArt, setQuizArtStash, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizHeuteEinschliessen, setQuizTabListen, setStartLeerHinweis, wendeArtEinstellungenAn }, ...args); }

  // Nach dem Antippen einer Kachel bleibt die Auswahl einen Moment offen, damit man die neu markierte Kachel sieht
  function schliesseSlotsVerzoegert(...args) { return schliesseSlotsVerzoegertTeil({ leuchte, setSlotSektionAufgeklappt, slotZuTimerRef }, ...args); }

  function ladeSlot(...args) { return ladeSlotTeil({ aktiverSlot, setQuizLernFilter, setQuizGelerntEinschliessen, aktiviereSlotFortschritt, applyKonfiguration, ausListeRef, getSlotEintrag, listeAlsQuizVorbereiten, neuImOrdnerRef, schliesseSlotsVerzoegert, setAktiverSlot, setGespeicherteVokabelgruppe, setQuizAbfrageModusAufgeklappt, setQuizEinstellungenAufgeklappt, setQuizListeAufgeklappt, setQuizReihenfolgeAufgeklappt, setQuizSessionAufgeklappt }, ...args); }
  // 217: Liste zum ersten Mal als Quiz – Standard-Einstellungen (wie früher „Quiz starten“), Kopf zeigt die Liste
  function listeAlsQuizVorbereiten(...args) { return listeAlsQuizVorbereitenTeil({ durchlaufAbwaehlen, aktiviereSlotFortschritt, getSlotEintrag, initQuizDefaults, schliesseSlotsVerzoegert, setAktiverSlot, setGespeicherteVokabelgruppe, setGruppenAenderungsDialog, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizHeuteEinschliessen, setQuizListeAufgeklappt, setQuizPaketGroesse, setQuizSessionModus, setQuizTabListen, setSessionSlotAktiv, setSessionUeberschreibenModal, setStartLeerHinweis }, ...args); }
  // 217: „Quiz erstellen“ – Quiz-Tab mit dieser Liste (Listenauswahl ausgeblendet), Bereich + Einstellungen wählen;
  function erstelleQuiz(...args) { return erstelleQuizTeil(app, ...args); }
  // 217: Einstellungen der Liste merken (beim Start einer Runde)
  function speichereListenKonfig(...args) { return speichereListenKonfigTeil({ aendereListenEintrag, aktuelleKonfiguration }, ...args); }

  // Quiz-Fortschritt der Abfrageart aus dem Slot-Eintrag aktivieren (oder kein Quiz, wenn es keinen gibt)
  function aktiviereSlotFortschritt(...args) { return aktiviereSlotFortschrittTeil({ durchlaufSpeichern, durchlaufAbwaehlen, setQuizPaketGroesse, setQuizSessionModus, setSessionSlotAktiv }, ...args); }

  // Statistik: Laden wie im Quiz (die Statistik zeigt das Geladene)
  const zeigeListenStatistik = ids => { setStatistikGesamt(false); uebernimmListenWahl(ids); };
  // 385: heute (seit Mitternacht) in irgendeiner Art abgefragte Vokabeln einer Liste – Schlüssel und letzte Abfrage
  // 387: jede Vokabel zählt zu einer Gruppe – nach ihrem schlechtesten heutigen Stand (Übersetzung, Diktat, Akzente);
  // keys = nur die Gruppen im Filter, gruppen = Anzahl je Gruppe (ohne Filter)
  function heuteStand(id) {
    let zuletzt = "";
    const schwelle = einstellungen.gelerntSchwelle || GELERNT_SCHWELLE, gruppen = { negativ: 0, arbeit: 0, gelernt: 0 };
    const keys = (lsLesen(SK.liste(id))?.vokabeln || []).filter(v => {
      const fs = [v.fortschritt, v.diktatFortschritt, v.akzentFortschritt].filter(f => heuteAbgefragt(f));   // 443: nicht direkt übergeben (zweites Argument = Zeitpunkt)
      if (!fs.length) return false;
      fs.forEach(f => { const t = new Date(f.letzteAbfrage).toISOString(); if (t > zuletzt) zuletzt = t; });
      const sc = Math.min(...fs.map(f => f.score ?? 0)), g = sc < 0 ? "negativ" : sc >= schwelle ? "gelernt" : "arbeit";
      gruppen[g]++;
      return heuteFilter.includes(g);
    }).map(v => `${id}__${v.id}`);
    return { keys, zuletzt, gruppen };
  }
  const heuteKeysVon = ids => ids.flatMap(id => heuteStand(id).keys);
  // 385: Listen mit nur ihren heute abgefragten Vokabeln laden – im Quiz mit eingeschaltetem „Heute“ (sonst sperrt die
  // Tagessperre genau diese) und ohne Fällige von außerhalb
  function ladeHeute(wahl) {
    const keys = heuteKeysVon(wahlListenIds(wahl));
    if (!keys.length) return;
    if (tab === "statistik") setStatistikGesamt(false);
    uebernimmListenWahl(wahl, keys);
    // 440: „Heute“ wirkt nur auf die Gruppe aus „Zu lernen“ und Gelernten – damit alle geladenen drankommen, beides ganz einschalten
    if (tab !== "statistik") { const an = () => { setQuizGrund(true); setQuizGelerntEinschliessen(true); setQuizHeuteEinschliessen(true); setQuizFaellig(f => ({ ...f, modus: "quiz" })); }; an(); setTimeout(an, 0); }
  }
  // 403: markierte Vokabeln einer Liste (Schlüssel) – laden wie „Heute“, aber mit allen Gruppen (Heute, Gelernte), damit jede markierte drankommt
  const markiertKeys = id => (lsLesen(SK.liste(id))?.vokabeln || []).filter(v => v.markiert && !v.herausgenommen).map(v => `${id}__${v.id}`);
  function ladeMarkiert(wahl) {
    const keys = wahlListenIds(wahl).flatMap(markiertKeys);
    if (!keys.length) return;
    if (tab === "statistik") setStatistikGesamt(false);
    uebernimmListenWahl(wahl, keys);
    setHeuteGeladen({ ids: [...wahlListenIds(wahl)].sort().join(), n: keys.length, markiert: true });   // 434: Vermerk „🚩 markiert“ statt „📅 heute“
    if (tab !== "statistik") { const an = () => { setQuizGrund(true); setQuizNegativ(true); setQuizGelerntEinschliessen(true); setQuizHeuteEinschliessen(true); setQuizFaellig(f => ({ ...f, modus: "quiz" })); }; an(); setTimeout(an, 0); }
  }
  function ladeSlotStatistik(...args) { return ladeSlotStatistikTeil({ ladeSlot, setStatistikArt, setStatistikGesamt }, ...args); }

  // Abfrage ohne Pakete im Verlauf festhalten (mit Start-Scores für die Statistik).
  // Gespeicherte Konfiguration oder unveränderter Verlauf-Eintrag → kein neuer Eintrag.
  // 244: Verlaufseintrag für ein neues Paket-Quiz – Multiquiz bzw. Listen-Paket bleiben derselbe Eintrag, ein frisch
  // aus der Listen-Auswahl übernommenes Quiz bekommt das Kennzeichen „paket“
  function paketVerlaufId(effSlot) {
    const e = effSlot?.typ === "verlauf" ? getSlotEintrag("verlauf", effSlot.id) : null;
    if (e && (e.multi || e.paket)) return e.id;
    return erstelleVerlaufEintrag(listenPaketAktiv ? { paket: true } : {});
  }
  function merkeRundeImVerlauf(...args) { return merkeRundeImVerlaufTeil({ aktuelleKonfiguration, erstelleVerlaufEintrag, getSlotEintrag, getSlotsData, listenPaketAktiv, setSlotsData }, ...args); }

  function erstelleVerlaufEintrag(...args) { return erstelleVerlaufEintragTeil({ aktuelleKonfiguration, getSlotsData, setAktiverSlot, setSlotsData }, ...args); }

  // ── Lernen: Wort zeigen (ggf. vorlesen), nach einer Pause die Übersetzung, dann die nächste Vokabel ──
  function lernEinstellungen(...args) { return lernEinstellungenTeil({ einstellungen }, ...args); }
  // Pause nach dem aktuellen Abschnitt (s); ohne Zusatzinfo gilt nach der Übersetzung die längere von Übersetzung/Info
  function lernPause(...args) { return lernPauseTeil({ lernEinstellungen, lernInfoZeigen }, ...args); }
  function setzeLernEinst(...args) { return setzeLernEinstTeil({ einstellungen, lernEinstellungen, speichereEinst }, ...args); }
  // Lernstand je gespeicherter Konfiguration / Verlaufseintrag und Abfrageart (lernStaende), getrennt vom Abfrage-Fortschritt:
  // { ids (ganze Lern-Reihenfolge), groesse, start, index, fertig, quizGemacht, zeit }
  function lernStandVon(...args) { return lernStandVonTeil(app, ...args); }
  function setzeLernStand(...args) { return setzeLernStandTeil({ aendereListenEintrag, getSlotsData, setSlotsData }, ...args); }
  // alle: ganze Quiz in Abfrage-Reihenfolge; groesse: Paketgröße (null = alle auf einmal);
  // stand: gespeicherter Lernstand → Reihenfolge und Stelle von damals (fehlende Vokabeln fallen weg)
  function starteLernen(...args) { return starteLernenTeil(app, ...args); }
  // Zusatzinfo dieser Vokabel zeigen? (Schalter auf dem Lernbildschirm, nur wenn es Info-Text gibt)
  function lernInfoZeigen(...args) { return lernInfoZeigenTeil({ lernEinstellungen }, ...args); }
  function lernenWeiter(...args) { return lernenWeiterTeil({ lernInfoZeigen, setLernen }, ...args); }
  function lernenVor(...args) { return lernenVorTeil({ setLernen }, ...args); }
  function lernenZurueck(...args) { return lernenZurueckTeil({ setLernen }, ...args); }
  function beendeLernen(...args) { return beendeLernenTeil({ klappeUebersichtEin: lernen?.ausPlan ? zuPlanZurueck : klappeUebersichtEin, setLernen }, ...args); }   // 557: aus der Tagesansicht – dorthin zurück
  // nächstes Paket des Quiz (nach dem letzten: Endbildschirm bleibt)
  function naechstesLernPaket(...args) { return naechstesLernPaketTeil({  }, ...args); }
  // Quiz mit genau den eben gezeigten Vokabeln – einmal je Paket, ohne Punktabzug; danach das nächste Paket
  function starteLernQuiz(...args) { return starteLernQuizTeil({ lernen, setLernen, setQuiz, starteQuiz }, ...args); }

  // Multiquiz: Vokabeln mehrerer gespeicherter Konfigurationen zusammen, Einstellungen von der ersten
  function multiZusammenstellung(ids, ...rest) { return multiZusammenstellungTeil({ getSlotsData, listenIndex }, wahlQuizIds(ids), ...rest); }
  // 234: Ordner in einer Auswahl zählen mit ihrem ganzen Inhalt (samt Unterordnern), jedes Element einmal
  function wahlQuizIds(ids = []) { const data = getSlotsData(), o = new Set((data.ordner || []).map(x => x.id));
    return [...new Set(ids.flatMap(id => o.has(id) ? eintraegeImOrdner(data, id).sort(nachPlatz).map(x => x.id) : [id]))]; }
  function wahlListenIds(ids = []) { const daten = { ordner: listenOrdner, gespeichert: listenIndex }, o = new Set(listenOrdner.map(x => x.id));
    return [...new Set(ids.flatMap(id => o.has(id) ? eintraegeImOrdner(daten, id).map(x => x.id) : [id]))]; }
  // Multiquiz aus gespeicherten Quiz (Einstellungen von Nr. 1 = zuerst gewählt): als Verlauf-Eintrag laden,
  // im Quiz-Tab auf Wunsch gleich starten; im Statistik-Tab zeigt die Statistik alle Vokabeln zusammen
  function stelleMultiquizEin(ids = multiAuswahl || [], starten = false) {
    const m = multiZusammenstellung(ids);
    setMultiAuswahl(null);
    if (!m || !m.anzahl) return;
    const id = neuerSlotId('v');
    const data = getSlotsData();
    setSlotsData({ ...data, verlauf: [{ id, name: mitKuerzel(sprachKuerzelFuer(m.konfiguration?.listenIds), formatSlotDatum()), timestamp: Date.now(), konfiguration: m.konfiguration, sessionFortschritt: null, multi: m.teile }, ...data.verlauf].slice(0, 10) });   // 212
    if (tab === "statistik") { ladeSlotStatistik('verlauf', id); return; }
    ladeSlot('verlauf', id);
    setMultiStart({ id, starten });
  }
  const starteMultiquiz = ids => stelleMultiquizEin(ids, true);
  // 536: Statistik des ganzen Schulordners (alle Wörter seiner Aufgaben) – ein unsichtbarer Verlauf-Eintrag je Schulordner (schulStat), wird wiederverwendet
  function zeigeSchulStatistik(ordnerId) {
    const d = getSlotsData(), so = (d.ordner || []).find(o => o.id === ordnerId);
    const keys = so ? schulwissen(d.gespeichert, ordnerId) : [];
    if (!keys.length) return;
    const alt = (d.verlauf || []).find(v => v.schulStat === ordnerId), id = alt?.id || neuerSlotId("v");
    const e = { ...(alt || {}), id, name: `🎓 ${so.name}`, timestamp: Date.now(), sessionFortschritt: null, schulStat: ordnerId,
      konfiguration: { listenIds: [...new Set(keys.map(k => k.split("__")[0]))], bereichTyp: "bereich", quizBereichTyp: "bereich", vokabelAuswahl: keys } };
    setSlotsData({ ...d, verlauf: [e, ...(d.verlauf || []).filter(v => v.id !== id)] });
    setTimeout(() => { ladeSlotStatistik("verlauf", id); clearTimeout(slotZuTimerRef.current); setSlotSektionAufgeklappt(false); }, 0);
  }
  const multiVonSlot = slot => (slot ? getSlotEintrag(slot.typ, slot.id)?.multi : null) || null;

  function speichereAlsGespeichert(...args) { return speichereAlsGespeichertTeil(app, ...args); }

  // Geänderte Vokabelauswahl in die geladene gespeichertes Quiz übernehmen. Ihr Quiz-Fortschritt (je Abfrageart)
  // passt sich an: „abgefragt“ behält nur Vokabeln im neuen Bereich, neue zählen als noch nicht abgefragt
  function ueberspeichereSession(...args) { return ueberspeichereSessionTeil(app, ...args); }

  // ── Liste in mehrere Quiz aufteilen: Quiz-Tab mit dieser Liste, alle Einstellungen wie gewohnt,
  // dann je Gruppe eine gespeicherte Konfiguration „Name (21 - 40)“ ──
  const gleicheListen = (a, b) => !!a && !!b && [...a].sort().join() === [...b].sort().join();
  // 298: Auswahl mit den Listen öffnen, Tafel der gewählten Listen (Listen bzw. Ordner einer Ebene)
  function oeffneListenTafel(wahl) {
    const l0 = listenIndex.find(x => x.id === wahl[0]), o0 = listenOrdner.find(x => x.id === wahl[0]);
    const eltern = (l0 || o0)?.ordner;
    const ordner = eltern && listenOrdner.some(o => o.id === eltern) ? eltern : null;
    setTab("quiz"); setAnsicht("uebersicht");
    listenAuswahlErzwingenRef.current = true; setAuswahlListen(true); setSlotSektionAufgeklappt(true);
    if (!wahl.length) { setListenOrdnerOffen(null); return; }
    if (ordner !== listenOrdnerOffen) { wahlNachOrdnerRef.current = [...wahl]; setListenOrdnerOffen(ordner); }
    else { auswahlTafelRef.current = "liste"; setListenWahl([...wahl]); }
    window.scrollTo(0, 0);
    [80, 400].forEach(ms => setTimeout(() => document.querySelector(`[data-liste-id="${wahl[0]}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), ms));
  }
  // 297/298: Bereich der gewählten Listen wählen (vorhandener vorgewählt); das Geladene bleibt, „Bestätigen“ führt in die Tafel zurück
  function waehleListenBereich(wahl = listenWahl) {
    wahl = [...(wahl || [])];
    const ids = wahlListenIds(wahl);
    if (!ids.length) return;
    const vorher = gleicheListen(tafelBereich?.ids, ids) ? tafelBereich.auswahl : null;
    setBereichWahl({ wahl, ids, stand: { quizTabListen, quizBereichTyp, quizCheckboxAuswahl } });
    setListenWahl(null); auswahlTafelRef.current = null; schliesseInfo();
    setSlotSektionAufgeklappt(false); setTab("quiz"); setAnsicht("uebersicht");
    setQuizTabListen(ids); setQuizBereichTyp("bereich"); setQuizCheckboxAuswahl(new Set(vorher || []));
    setQuizVonBisModus(false); setQuizVonBisErster(null);
    schliesseQuizBereiche("einzel"); setQuizListeAufgeklappt(true);
    requestAnimationFrame(() => window.scrollTo(0, 0));   // 577: erst unter der geöffneten Liste – kein Sprung davor
  }
  const stelleStandHer = st => { setQuizTabListen(st.quizTabListen); setQuizBereichTyp(st.quizBereichTyp); setQuizCheckboxAuswahl(st.quizCheckboxAuswahl); };
  // 299: Bereich des Geladenen wählen (lang auf „Vokabeln“ im Quiz-Tab bzw. auf die Anzahl in der Statistik)
  function waehleBereichGeladen(ziel = "quiz") {
    if (!quizTabListen.length) return;
    bereichZielRef.current = ziel;
    setSlotSektionAufgeklappt(false); setTab("quiz"); setAnsicht("uebersicht");
    setQuizBereichTyp("bereich"); setQuizVonBisModus(false); setQuizVonBisErster(null);
    schliesseQuizBereiche("einzel"); setQuizListeAufgeklappt(true);
    requestAnimationFrame(() => window.scrollTo(0, 0));   // 577: erst unter der geöffneten Liste – kein Sprung davor
  }
  // 299: Listen der Tafel laden (mit Bereich) – die Schalter der Tafel gelten weiter, Zeile eingeklappt
  function ladeTafelListen(wahl, tb) {
    const st = schalterStand();
    uebernimmListenWahl(wahl, tb);
    const zu = () => setzeSchalter(st); zu(); setTimeout(zu, 0);
  }
  // 297–299: „Bestätigen“ der Bereichswahl – aus der Tafel: gleich laden, die Tafel geht wieder auf; sonst zurück in den Tab
  function vokAuswahlZurTafel() {
    const b = bereichWahl;
    if (!b) {
      const ziel = bereichZielRef.current; bereichZielRef.current = null;
      if (ziel !== "statistik") return false;
      if (quizCheckboxAuswahl.size === 0) setQuizBereichTyp("alle");
      setQuizListeAufgeklappt(false); setQuizVonBisModus(false); setQuizVonBisErster(null);
      setTab("statistik"); window.scrollTo(0, 0);
      return true;
    }
    const auswahl = quizCheckboxAuswahl.size ? [...quizCheckboxAuswahl] : null;
    bereichGesehenRef.current = false;
    setBereichWahl(null);
    setQuizListeAufgeklappt(false); setQuizVonBisModus(false); setQuizVonBisErster(null);
    ladeTafelListen(b.wahl, auswahl);
    clearTimeout(slotZuTimerRef.current);
    setTafelBereich(auswahl ? { ids: b.ids, auswahl: new Set(auswahl) } : null);
    oeffneListenTafel(b.wahl);
    setTimeout(() => clearTimeout(slotZuTimerRef.current), 0);
    return true;
  }
  // 350: „← Zurück“ (Auswahl unverändert) – aus der Tafel: nichts laden, die Tafel geht wieder auf; sonst wie „Bestätigen“
  function vokAuswahlZurueck() {
    const b = bereichWahl;
    if (!b) return vokAuswahlZurTafel();
    setQuizListeAufgeklappt(false); setQuizVonBisModus(false); setQuizVonBisErster(null);   // der Effekt unten stellt das Geladene wieder her
    clearTimeout(slotZuTimerRef.current);
    oeffneListenTafel(b.wahl);
    setTimeout(() => clearTimeout(slotZuTimerRef.current), 0);
    return true;
  }
  // 362: „✕ Abbrechen“ – Änderungen verwerfen (Stand beim Öffnen) und zurück wie „← Zurück“
  function vokAuswahlAbbrechen() {
    const start = new Set(vokWahlStartRef.current || []);
    setQuizCheckboxAuswahl(start); setQuizVonBisModus(false); setQuizVonBisErster(null);
    if (!start.size) setQuizBereichTyp("alle");
    if (vokAuswahlZurueck()) return;
    setQuizListeAufgeklappt(false);
  }
  // 298: Bereichswahl anders verlassen (Kopf, Tab, …) → das Geladene zurück, nichts übernommen
  useEffect(() => {
    if (bereichWahl && !quizListeAufgeklappt) { stelleStandHer(bereichWahl.stand); setBereichWahl(null); }
  }, [quizListeAufgeklappt]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 297: der Bereich gilt nur für die Tafel seiner Listen – eine andere Wahl (oder keine mehr) verwirft ihn
  useEffect(() => {
    if (!tafelBereich) return;
    if (listenWahl && gleicheListen(wahlListenIds(listenWahl), tafelBereich.ids)) { bereichGesehenRef.current = true; return; }
    if (bereichGesehenRef.current && !bereichWahl) { bereichGesehenRef.current = false; setTafelBereich(null); }
  }, [listenWahl]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 385: Stufe „Heute“ – die Auswahl gilt nur für die heute abgefragten Vokabeln ihrer Listen (Kopf zählt und lädt nur diese)
  useEffect(() => {
    if (!auswahlHeute || !listenWahl?.length) return;
    const ids = wahlListenIds(listenWahl), keys = heuteKeysVon(ids);
    if (!keys.length) { if (tafelBereich) setTafelBereich(null); return; }
    if (tafelBereich && gleicheListen(tafelBereich.ids, ids) && tafelBereich.auswahl.size === keys.length && keys.every(k => tafelBereich.auswahl.has(k))) return;
    setTafelBereich({ ids, auswahl: new Set(keys) });
    if (tab === "quiz") setQuizHeuteEinschliessen(true);
  }, [listenWahl, auswahlHeute, tafelBereich, heuteFilter]);
  // 388: Filter geändert, während das Geladene aus „Heute“ stammt → sofort mit den neuen Gruppen neu laden (Auswahl bleibt offen)
  const heuteFilterErstRef = useRef(true);
  useEffect(() => {
    if (heuteFilterErstRef.current) { heuteFilterErstRef.current = false; return; }
    if (!heuteMarke || !heuteGeladen?.ids) return;
    const ids = heuteGeladen.ids.split(",");
    if (!heuteKeysVon(ids).length) return;
    ladeHeute(ids);
    clearTimeout(slotZuTimerRef.current); setTimeout(() => clearTimeout(slotZuTimerRef.current), 0);
  }, [heuteFilter]);   // eslint-disable-line react-hooks/exhaustive-deps   // eslint-disable-line react-hooks/exhaustive-deps
  // 298: „💾 Als Quiz speichern“ aus der Tafel – die Listen (mit Bereich) laden, dann Name und Ordner wählen
  function alsQuizSpeichern(wahl = listenWahl) {
    const ids = wahlListenIds(wahl || []);
    if (!ids.length) return;
    const st = schalterStand();
    uebernimmListenWahl(wahl);
    const zu = () => setzeSchalter(st); zu(); setTimeout(zu, 0);
    const tb = gleicheListen(tafelBereich?.ids, ids) ? tafelBereich.auswahl : null;
    const name = einListenName({ listen: ids, bereich: tb ? "bereich" : "alle", auswahl: tb || new Set() }) || `${ids.length} Listen`;
    setErstellenFenster({ name, ordner: slotOrdner || null });
  }
  // 298: „📝 Vokabeln ändern“ einer gespeicherten Quiz – ihre Vokabelliste öffnet sich (Bestätigen → geändert, dann speichern)
  function aendereQuizVokabeln(id) {
    if (!(aktiverSlot?.typ === "gespeichert" && aktiverSlot.id === id)) ladeSlot("gespeichert", id);
    clearTimeout(slotZuTimerRef.current);
    setSlotSektionAufgeklappt(false); setTab("quiz");
    setTimeout(() => { setQuizBereichTyp("bereich"); schliesseQuizBereiche("einzel"); setQuizListeAufgeklappt(true); }, 0);
  }
  // 298: „Neues Quiz“ gibt es nicht mehr – Listen ohne Quiz gelten als geladene Liste bzw. als Listen-Paket
  useEffect(() => {
    if (aktiverSlot || !quizTabListen.length || listenPaketAktiv || istPaketQuiz || aufteilen || bereichWahl || quizListeAufgeklappt || quiz || slotSektionAufgeklappt) return;   // offene Auswahl: erst danach
    if (quizTabListen.length === 1) { setAktiverSlot({ typ: "listen", id: quizTabListen[0] }); lsSet(SK.letzterSlot, `listen:${quizTabListen[0]}`); }
    else setListenPaket([...quizTabListen]);
  }, [aktiverSlot, quizTabListen, listenPaketAktiv, istPaketQuiz, aufteilen, bereichWahl, quizListeAufgeklappt, quiz, slotSektionAufgeklappt]);   // eslint-disable-line react-hooks/exhaustive-deps
  function starteAufteilen(...args) { return starteAufteilenTeil(app, ...args); }
  function brecheErstellenAb(...args) { return brecheErstellenAbTeil(app, ...args); }
  // 514: „＋ Quiz erstellen“ (Liste lang, Tafel) – die Listen stehen fest: Ein Quiz / aufteilen fragen; sind die Vokabeln in der Tafel
  // schon gewählt (Bereich), bleibt nur Ort und Name
  function oeffneQuizErstellen(wahl) {
    const ids = wahlListenIds(wahl || []);
    if (!ids.length) return;
    if (tafelBereich && gleicheListen(tafelBereich.ids, ids)) { alsQuizSpeichern(wahl); return; }
    setListenWahl(null); auswahlTafelRef.current = null;
    setNeuQuiz({ listen: ids, wahl: [] }); setNeueSessionSchritt("art"); setModal("neue-session");
  }
  // 516: Aufgabe im Schulordner im Quiz-Tab ({ ordnerId, listen?, id? }) und ihr Kasten
  function starteAufgabe(z) { return starteAufgabeTeil(app, z); }
  function renderAufgabeKasten() { return renderAufgabeKastenTeil(app); }
  // 515: einen Quiz-Ordner sichtbar machen (Quiz-Tab, Quiz statt Listen, Bereich offen, Ordner geöffnet)
  function zeigeSlotOrdner(id) {
    if (tab !== "quiz") handleTabWechsel("quiz");
    setAuswahlStufe(schulordnerVon(getSlotsData().ordner, id) ? 3 : 0); setSlotSektionAufgeklappt(true); setSlotOrdner(id || null);   // 517: Schulordner unter Schule
  }
  // 517: Rubrik Schule – Schulordner nur dort; ein Schulordner (bzw. etwas darin) offen → Schule, ein anderer Ordner → Quiz
  useEffect(() => {
    if ((tab !== "quiz" && tab !== "statistik") || auswahlStufe === 1 || auswahlStufe === 2) return;   // 522: auch in der Statistik
    const inSchule = !!schulordnerVon(getSlotsData().ordner, slotOrdner);
    if (auswahlStufe === 0 && inSchule) setAuswahlStufe(3);
    else if (auswahlStufe === 3 && slotOrdner && !inSchule) setAuswahlStufe(0);
  }, [tab, auswahlStufe, slotOrdner, slots]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 588: unter Schule ohne offenen Schulordner (noch keiner angelegt bzw. ein neuer wird benannt) – oben keine geladene Liste,
  // nur das Feld für den Schulordner (die Auswahl dafür bleibt aufgeklappt)
  const schulOhneOrdner = schulRubrik && !schulordnerVon(slots.ordner, slotOrdner);
  useEffect(() => { if (schulOhneOrdner && !slotSektionAufgeklappt) setSlotSektionAufgeklappt(true); }, [schulOhneOrdner, slotSektionAufgeklappt]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 524: Schulordner liegen an fester, unsichtbarer Stelle – ohne Eltern-Ordner und ohne Platz im Raster (alte Daten werden umgestellt)
  useEffect(() => {
    const d = getSlotsData();
    if (!(d.ordner || []).some(o => o.schule && (o.ordner || o.platz))) return;
    setSlotsData({ ...d, ordner: d.ordner.map(o => o.schule && (o.ordner || o.platz) ? (({ ordner: _o, platz: _p, ...rest }) => rest)(o) : o) });
  }, [slots]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 524: der zuletzt benutzte Schulordner (beide Tabs) – „Schule“ öffnet ihn; ohne offenen Schulordner unter Schule gleich dorthin
  const letzterSchulordner = () => {
    const alle = (getSlotsData().ordner || []).filter(istSchulordner), l = lsGet("vokabel_schul_letzter", null);
    return (alle.find(o => o.id === l) || [...alle].sort((a, b) => a.name.localeCompare(b.name, "de"))[0])?.id || null;
  };
  useEffect(() => { const so = schulordnerVon(getSlotsData().ordner, slotOrdner); if (so) lsSet("vokabel_schul_letzter", so.id); }, [slotOrdner]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if ((tab !== "quiz" && tab !== "statistik") || auswahlStufe !== 3 || slotOrdner || schulNeu != null) return;
    const id = letzterSchulordner();
    if (id) setSlotOrdner(id);
  }, [tab, auswahlStufe, slotOrdner, schulNeu, slots]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 517: neuer Schulordner (oberste Ebene, in der Quiz-Rubrik nicht zu sehen) – gibt die id zurück
  function legeSchulordnerAn(name) {
    const id = legeOrdnerAn(name, [], null, null);
    if (!id) return null;
    const d = getSlotsData();
    setSlotsData({ ...d, ordner: (d.ordner || []).map(o => o.id === id ? { ...o, schule: { seit: Date.now() } } : o) });
    return id;
  }
  // 514: „Weiter“ im Quiz-Tab → Ort und Name (Ein Quiz: wie „Als Quiz speichern“; aufteilen: Grundname, Vorschau, Ordner)
  function weiterZuOrt() {
    if (!aufteilen) return;
    const mehrere = aufteilen.art !== "eins";
    const name = mehrere ? aufteilen.name : (einListenName() || aufteilen.name);
    setErstellenFenster({ name, ordner: aufteilen.ordner ?? null, ...(mehrere ? { aufteilen: true, gruppe: aufteilen.gruppe !== false } : {}) });
  }
  // 514: auch mehrere Listen – ihre Vokabeln hintereinander wie EINE Liste (_key, _listeId je Vokabel)
  function aufteilenStand(a = aufteilen) {
    const ids = a ? (a.listenIds || [a.listeId]) : [];
    const ls = ids.map(id => [id, lsGet(SK.liste(id))]).filter(x => x[1]);
    if (!ls.length) return null;
    const liste = { name: ls.map(x => x[1].name).join(" + "), vokabeln: ls.flatMap(([id, l]) => l.vokabeln.map(v => ({ ...v, _key: `${id}__${v.id}`, _listeId: id }))) };
    const anzahl = liste.vokabeln.length;
    const gruppen = aufteilenGruppen(anzahl, a.von || 1, a.bis || anzahl, a.groesse, a.restAnhaengen);
    const vorhanden = new Set(slots.gespeichert.map(x => x.name));
    const basis = (a.name || "").trim() || liste.name;
    return { liste, anzahl, gruppen: gruppen.map(([v, b]) => {
      const name = `${basis} (${v} - ${b})`;
      return { von: v, bis: b, name, vorhanden: vorhanden.has(name) };
    }) };
  }
  function legeAufteilenAn(...args) { return legeAufteilenAnTeil(app, ...args); }

  // Kopie einer gespeicherten Konfiguration unter neuem Namen: gleiche Einstellungen,
  // eigener (leerer) Quiz-Fortschritt, erster freier Platz im Raster
  function dupliziereSlot(...args) { return dupliziereSlotTeil(app, ...args); }
  // freier Name "Name (Kopie)", "Name (Kopie 2)" …
  function kopieName(...args) { return kopieNameTeil(app, ...args); }

  function benenneSlotUm(...args) { return benenneSlotUmTeil(app, ...args); }

  // Auswahl löschen (nach Rückfrage): Konfigurationen bzw. Listen mit Vokabeln
  function loescheAuswahl(...args) { return loescheAuswahlTeil(app, ...args); }

  function loescheSlotEintrag(...args) { return loescheSlotEintragTeil(app, ...args); }

  // Quiz-Fortschritt je Abfrageart (Übersetzung / Diktat / Akzente) getrennt im Slot-Eintrag
  function updateSlotSF(...args) { return updateSlotSFTeil({ aendereListenEintrag, getSlotsData, setSlotsData }, ...args); }

  function sessionSlotKonflikt() {
    const slot = durchlaufLesen();
    if (!slot) return false;
    if ((slot.art || "uebersetzung") !== quizAbfrageArt) return true;
    const isSameSlot = aktiverSlot && slot.slotTyp === aktiverSlot.typ && slot.slotId === aktiverSlot.id;
    if (!isSameSlot) return false;
    const slotListenIds = slot.listenIds || [];
    const slotVokAuswahl = new Set(slot.vokabelAuswahl || []);
    if (slotListenIds.length !== quizTabListen.length) return true;
    if (!slotListenIds.every(id => quizTabListen.includes(id))) return true;
    if (slotVokAuswahl.size !== quizCheckboxAuswahl.size) return true;
    for (const id of slotVokAuswahl) { if (!quizCheckboxAuswahl.has(id)) return true; }
    return false;
  }

  // 444: EIN Speicherweg für den Durchlauf (logik/durchlauf.js) – Browser-Speicher, React-Zustand und Slot-Eintrag (je Abfrageart)
  // immer zusammen; mitEintrag = false: nur aktivieren (der Stand kommt gerade aus dem Slot-Eintrag)
  function durchlaufSpeichern(d, mitEintrag = true) {
    lsSet(SK.sessionAktiv, d); setSessionSlotAktiv(d);
    if (mitEintrag && d.slotTyp && d.slotId) updateSlotSF(d.slotTyp, d.slotId, durchlaufFuerEintrag(d), d.art || "uebersetzung");
  }
  // nur abwählen – der Stand bleibt im Slot-Eintrag
  function durchlaufAbwaehlen() { lsDel(SK.sessionAktiv); setSessionSlotAktiv(null); }
  // Paket-Start: laufenden Durchlauf fortsetzen oder einen neuen anlegen (ziel: Slot, zu dem er gehört); Gesamtzahl und Start-Scores
  function durchlaufZumPaket(laufend, ziel, { gesamt, voks, feld }) {
    const d = laufend || neuerDurchlauf({ ...ziel(), art: quizAbfrageArt, listenIds: [...quizTabListen], vokabelAuswahl: Array.from(quizCheckboxAuswahl),
      bereichTyp: quizBereichTyp, paketGroesse: quizPaketGroesse });
    durchlaufSpeichern(durchlaufPaketStart(d, { gesamt, voks, feld }));
  }
  // Erste Bewertung je Vokabel in dieser Runde: "richtig" | "falsch" | "aufgedeckt"
  function erstAusQuiz(...args) { return erstAusQuizTeil({  }, ...args); }

  function updateSessionSlotFortschritt(...args) { return updateSessionSlotFortschrittTeil({ erstAusQuiz, quiz, durchlaufSpeichern }, ...args); }

  // Löscht nur den Fortschritt der aktuellen Abfrageart; die anderen Arten bleiben im Slot erhalten
  function loescheSessionSlot(...args) { return loescheSessionSlotTeil(app, ...args); }

  // "Neu": komplett neu beginnen – Quiz, Listen-/Vokabelauswahl und alle Abfrage-Einstellungen

  function initQuizDefaults(...args) { return initQuizDefaultsTeil({ aktiveListe, setQuizAntwortTypenGeordnet, setQuizAusgewaehlt, setQuizFrageTyp, setQuizInfoTypenSession, setQuizSpalteModus, setQuizZeigeInfo, setzeQuizEinstellungenZurueck }, ...args); }

  // Abfrage-Einstellungen ohne Spalten auf Standard (Quiz-Start aus Liste, "Neu")
  function setzeQuizEinstellungenZurueck(...args) { return setzeQuizEinstellungenZurueckTeil({ setAbfrageZielAnzahl, setAbfrageZielModus, setAbfrageZielScore, setAbfrageZielScoreTyp, setAbfrageZielWiederholung, setQuizArt, setQuizArtStash, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizGelerntEinschliessen, setQuizHeuteEinschliessen, setQuizListeAufgeklappt, setQuizModus, setQuizReihenfolge, setQuizSchlechtesteMaxScore, setQuizUnbeantwortetZuerst, setQuizVonBisErster, setQuizVonBisModus }, ...args); }

  function getKombinierteListe(...args) { return getKombinierteListeTeil({  }, ...args); }

  function toggleQuizTabListe(...args) { return toggleQuizTabListeTeil(app, ...args); }

  // Quiz-Tab: immer nur ein Bereich offen – wer einen öffnet, schließt alle anderen
  // aufgeklappter Zeilen-Knopf: oben der Wert (kurz), darunter „Bestätigen“ (antippen klappt zu)
  const offenText = (offen, kurz, sym) => offen ? <span data-bestaetigen>Bestätigen</span> : sym ? <><NSym name={sym}/>{kurz}</> : kurz;   // 469: Nebula – Symbol vor dem Text
  function schliesseQuizBereiche(...args) { return schliesseQuizBereicheTeil({ setQuizLernTeileAufgeklappt, setMultiAuswahl, setQuizAbfrageModusAufgeklappt, setQuizEinstellungenAufgeklappt, setQuizListeAufgeklappt, setQuizReihenfolgeAufgeklappt, setQuizSessionAufgeklappt, setQuizStufeAufgeklappt, setSlotSektionAufgeklappt }, ...args); }
  function toggleSessionBereich(...args) { return toggleSessionBereichTeil(app, ...args); }


  function toggleReihenfolge(...args) { return toggleReihenfolgeTeil(app, ...args); }

  function toggleEinstellungen(...args) { return toggleEinstellungenTeil(app, ...args); }

  useEffect(() => { if (!quizAbfrageModusAufgeklappt) { setArtenMehrfach(null); setAntwortMehrfach(false); } }, [quizAbfrageModusAufgeklappt]);
  function toggleAbfrageModus(...args) { return toggleAbfrageModusTeil(app, ...args); }

  function toggleEinzelauswahl(...args) { return toggleEinzelauswahlTeil(app, ...args); }

  function toggleSlotSektion(...args) { return toggleSlotSektionTeil({ nichtsGeladen, statistikAktiverSlot, kommtAusListen, aktiverSlot, dropdownImmuneRef, headerH, leuchte, schliesseQuizBereiche, setAuswahlListen, setMultiAuswahl, setSlotAuswahl, setSlotSektionAufgeklappt, setSlotSortModus, slotContainerRef, slotH, slotSektionAufgeklappt, slotZuTimerRef, tab }, ...args); }
  // 485: Nebula-Quiz – beim Antippen des Kopfes ändert erst der Knopf seine Breite (kopfZiel), die Ansicht wechselt erst kurz vor dem Ende
  const [kopfZiel, setKopfZiel] = useState(null);
  const kopfWechselRef = useRef({ timer: null, toggle: null });
  kopfWechselRef.current.toggle = toggleSlotSektion;
  useEffect(() => () => clearTimeout(kopfWechselRef.current.timer), []);
  function kopfWechsel() {
    const k = kopfWechselRef.current;
    if (k.timer) return;   // läuft schon – doppeltes Antippen abfangen
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (tab !== "quiz" && tab !== "statistik" || still || (slotSektionAufgeklappt && nichtsGeladen)) return toggleSlotSektion();
    setKopfZiel(!slotSektionAufgeklappt);
    k.timer = setTimeout(() => { k.timer = null; k.toggle(); setKopfZiel(null); }, slotSektionAufgeklappt ? KOPF_WECHSEL_ZU_MS : KOPF_WECHSEL_MS);   // 497: klein werden schneller
  }



  // zurück zur Übersicht – eingeklappt (alle Bereiche zu bis auf die Quiz-Auswahl (190), nach oben); nur „Pause“ lässt
  // die Bereiche, wie sie waren
  function beendeQuiz(...args) { return beendeQuizTeil({ ausListeRef, klappeUebersichtEin, schliesseQuizBereiche, listenIndex, oeffneListeDetail, setAnsicht, setBlaettern, setListeVorschau, setListenOrdnerOffen, setQuiz, setSlotVorschau, setTab, zuEinstListen }, ...args); }
  function klappeUebersichtEin(...args) { return klappeUebersichtEinTeil({ schliesseQuizBereiche, setQuizModusInfoAufgeklappt, setSlotSektionAufgeklappt }, ...args); }

  // Statistik-Vollbild: Kopfzeile zeigt den Lernfortschritt der EINGEBLENDETEN Gruppen
  function renderVollbildKopf(...args) { return renderVollbildKopfTeil(app, ...args); }

  // Rundenergebnis im Kasten: Kreisdiagramm richtig/falsch, Zahlen daneben, Lern-Bilanz darunter
  function renderRundenErgebnis(...args) { return renderRundenErgebnisTeil({ renderLernBilanz, tt }, ...args); }

  // Fortschritt des ganzen Quiz während der Abfrage (Kopfzeile): frühere Pakete + Position im aktuellen
  // Paket; in der Wiederholung gilt das Paket als durch. Ohne Pakete: diese Runde.
  function sessionStandImQuiz(...args) { return sessionStandImQuizTeil({  }, ...args); }
  function renderKopfFortschritt(...args) { return renderKopfFortschrittTeil({ sessionStandImQuiz, tt }, ...args); }
  function renderPaketLeiste(...args) { return renderPaketLeisteTeil({ quizPaketGroesse, tt }, ...args); }   // 365

  // ── Quiz-Auswertung (zweiter Bildschirm nach „Weiter →“) ──
  // Quiz mit Paketen: alle Vokabeln des Quiz seit Durchlauf-Start; sonst: diese Runde
  function sessionAuswertungDaten(...args) { return sessionAuswertungDatenTeil({ erstAusQuiz }, ...args); }
  function renderSessionAuswertung(...args) { return renderSessionAuswertungTeil({ einstellungen, ttFeld }, ...args); }
  // ganze Seite des Quiz-Auswertung mit den gewohnten Knöpfen darunter
  function sessionAuswertungSeite(...args) { return sessionAuswertungSeiteTeil({ farbModusUI, farbRadUI, renderSessionAuswertung, sessionAuswertungDaten, tt }, ...args); }
  // Paket-Ende: nächstes Paket wählen; Größen nur unterhalb des Quiz-Rests, beim Rest „Letzte N Vokabeln“
  const naechstesPaketUI = (rest, doWeiter, doBeende, gesperrt = 0) => {
    if (rest <= 0 && gesperrt > 0) return (
      <>
        <div className="meldung-info" data-heute-fertig={gesperrt} style={{marginBottom:10, textAlign:"center"}}
          {...tt(`${gesperrt} Vokabeln dieses Quiz wurden heute schon abgefragt und kommen morgen wieder (vor dem Start mit „Heute“ dazunehmbar)`)}>
          ✓ Für heute geschafft · {gesperrt} morgen
        </div>
        <button {...tt("Pause – Fortschritt bleibt gespeichert, morgen mit den übrigen Vokabeln weitermachen")} className="btn btn-primary" style={{width:"100%"}} onClick={() => doBeende(false, true)} data-pause>Pause</button>
      </>
    );
    const groessen = [5,10,15,20,25,30,40,50].filter(n => n < rest);
    const letzte = quizPaketGroesse >= rest;
    const n = Math.min(quizPaketGroesse, rest);
    return (
      <>
        {groessen.length > 0 && (
          <div style={{marginBottom:10}} data-paket-groessen>
            <div style={{fontSize:"0.78rem", color:"var(--text2)", marginBottom:6}}>Nächstes Paket:</div>
            <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
              {groessen.map(g => (
                <button {...tt(`Nächstes Paket mit ${g} Vokabeln`)} key={g} className={`typ-btn${quizPaketGroesse===g?" aktiv":""}`}
                  onClick={() => setQuizPaketGroesse(g)}>{g}</button>
              ))}
              {/* 391: „Alle“ – die übrigen Vokabeln in einem Paket (wie Umfang „Alle“) */}
              <button {...tt(`Alle übrigen ${rest} Vokabeln in einem Paket abfragen`)} data-paket-alle className={`typ-btn${letzte ? " aktiv" : ""}`}
                onClick={() => setQuizPaketGroesse(PAKET_ALLE)}>Alle</button>
            </div>
          </div>
        )}
        <button data-naechstes-paket={n} {...tt(letzte ? `Die letzten ${rest} Vokabeln dieses Quiz abfragen` : "Nächstes Paket starten – bereits abgefragte Vokabeln werden übersprungen")}
          className="btn btn-primary" style={{width:"100%", marginBottom:8}} onClick={() => doWeiter(quizPaketGroesse)}>
          {letzte ? `Letzte ${rest} Vokabel${rest !== 1 ? "n" : ""}` : `Nächste ${n} Vokabeln`}
        </button>
        <button {...tt("Pause – Fortschritt bleibt gespeichert, später über das Quiz weitermachen")} className="btn btn-ghost" style={{width:"100%"}} onClick={() => doBeende(false, true)} data-pause>Pause</button>
      </>
    );
  };
  // Sicherungs-Erinnerung (oben in des Quiz-Auswahl)
  const sicherungErinnerungUI = () => sicherungAlt && (
    <div className="meldung-info sicherung-erinnerung" data-sicherung-erinnerung>
      <div>💾 {sicherungAlt.nie ? "Noch keine Sicherung." : `Letzte Sicherung vor ${sicherungAlt.tage} Tagen.`} Der Browser kann gespeicherte Daten löschen – eine Sicherungsdatei schützt Listen, Scores und Farben.</div>
      <div style={{display:"flex", gap:8, marginTop:8}}>
        <button className="btn btn-primary btn-sm" data-sicherung-jetzt onClick={sichereAlles}
          {...tt("Alles in einer Datei sichern: Listen mit Scores, Einstellungen, Farben, gespeicherte Quiz")}>Jetzt sichern</button>
        <button className="btn btn-ghost btn-sm" data-sicherung-spaeter onClick={() => { const t = Date.now(); lsSet(SK.sicherungSpaeter, t); setSicherungSpaeter(t); }}
          {...tt("Erinnerung für einen Tag ausblenden")}>Später</button>
      </div>
    </div>
  );
  // zurück aus Liste/Import zu Einstellungen › Listen
  function zuEinstListen(...args) { return zuEinstListenTeil({ listenAuswahlErzwingenRef, setAnsicht, setAuswahlListen, setEinstBereich, setListenWahl, setSlotSektionAufgeklappt, setTab }, ...args); }
  const weiterZurAuswertung = (
    <button data-zur-auswertung {...tt("Weiter zur Auswertung des ganzen Quiz: Start und Ende im Vergleich")} className="btn btn-primary" style={{width:"100%", fontSize:"1.05rem"}}
      onClick={() => { setQuiz(q => q && { ...q, sessionAuswertung: true }); window.scrollTo(0, 0); }}>Weiter →</button>
  );

  // Lern-Bilanz am Rundenende: neu gelernte Vokabeln (Gelernt-Schwelle erreicht) bzw. Gratulation
  function renderLernBilanz(...args) { return renderLernBilanzTeil({ einstellungen, tt }, ...args); }

  // Namensvorschlag für gespeicherte Konfigurationen: Sprache(n) + Datum, eindeutig
  // 216: ungespeichertes Quiz aus genau einer Liste – deren Name (Teil der Liste: „· Nr. 1–10“ bzw. „· Auswahl“)
  function einListenName(...args) { return einListenNameTeil(app, ...args); }
  function slotNamenVorschlag(...args) { return slotNamenVorschlagTeil(app, ...args); }

  // Suchleiste über einer Vokabelliste (Einzelauswahl Quiz/Statistik, Listenansicht): Treffer anspringen (‹ ›, Enter)
  // oder mit „nur Treffer“ filtern. Zeilen tragen data-such-ziel={art} data-such-id={vok.id}.
  // Vokabel-Auswahl: zum Anfang des nächsten zusammenhängenden gewählten Stücks springen (zyklisch)
  const sprungRef = useRef({});
  function auswahlStuecke(...args) { return auswahlStueckeTeil(app, ...args); }
  function sprungKnopf(...args) { return sprungKnopfTeil(app, ...args); }
  function suchInfo(...args) { return suchInfoTeil(app, ...args); }
  // Hervorhebung einer Zeile: aktueller Treffer kräftig, weitere Treffer zart (linker Rand)
  function suchMarke(...args) { return suchMarkeTeil(app, ...args); }
  function springeZuTreffer(...args) { return springeZuTrefferTeil(app, ...args); }
  // Nach einer Aktion in der Vokabelliste (Häkchen, Von–Bis): Tastatur der Suche schließen und die Zeile im Blick halten –
  // verschoben wird nur, wenn sie danach verdeckt oder außerhalb liegt (Tastatur zu, Tafel unten, Liste länger), dann in die Mitte
  function sichtbarHalten(...args) { return sichtbarHaltenTeil(app, ...args); }
  function zeileImBlick(...args) { return zeileImBlickTeil(app, ...args); }
  // Lang-Druck auf eine Vokabelzeile: Von–Bis mit dieser Vokabel als Anfang
  function vonBisLangDruck(...args) { return vonBisLangDruckTeil(app, ...args); }
  // 361: Von–Bis abschließen – jede Vokabel im Bereich (samt Anfang und Ende) einzeln umschalten
  function vonBisAbschliessen(bisId) {
    const ids = quizBasisVoks.map(v => v.id), a = ids.indexOf(quizVonBisErster), b = ids.indexOf(bisId);
    if (a >= 0 && b >= 0) {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      setQuizCheckboxAuswahl(prev => { const neu = new Set(prev); ids.slice(lo, hi + 1).forEach(id => neu.has(id) ? neu.delete(id) : neu.add(id)); return neu; });
    }
    setQuizVonBisModus(false); setQuizVonBisErster(null);
  }
  function renderSuchleiste(...args) { return renderSuchleisteTeil(app, ...args); }

  // Kasten „In mehrere Quiz aufteilen“ im Quiz-Tab: Name, Gruppengröße, Bereich, Rest, Vorschau
  function renderAufteilenKasten(...args) { return renderAufteilenKastenTeil(app, ...args); }

  // ── Farbschemata: 6 Vorlagen (nur duplizierbar) + eigene (bearbeiten, umbenennen, löschen) ──
  const eigeneSchemata = einstellungen.eigeneSchemata || [];
  const schemaName = (name) => {
    const namen = new Set([...FARB_VORLAGEN, ...eigeneSchemata].map(x => x.name.toLowerCase()));
    let n = `${name} (Kopie)`, i = 2;
    while (namen.has(n.toLowerCase())) n = `${name} (Kopie ${i++})`;
    return n;
  };
  function dupliziereSchema(...args) { return dupliziereSchemaTeil(app, ...args); }
  // 🎲 Zufällige Farben: ersetzt das Schema „Zufall“ (umbenannte oder duplizierte bleiben erhalten)
  function zufallsSchema(...args) { return zufallsSchemaTeil(app, ...args); }
  function aendereEigenesSchema(...args) { return aendereEigenesSchemaTeil({ eigeneSchemata, einstellungen, speichereEinst }, ...args); }
  function loescheSchema(...args) { return loescheSchemaTeil(app, ...args); }
  const vollHex = h => /^#[0-9a-f]{3}$/i.test(h) ? "#" + h.slice(1).split("").map(c => c + c).join("") : h;
  function renderFarbschemata(...args) { return renderFarbschemataTeil(app, ...args); }

  // ── Aufräum-Werkzeug: Klammerhinweise der Wort-Spalten in eine Info-Spalte verschieben ──
  function klammerAenderungen(...args) { return klammerAenderungenTeil(app, ...args); }
  function verschiebeKlammern(...args) { return verschiebeKlammernTeil(app, ...args); }

  // ── Farbwähler (Farbkreis): live über CSS-Variablen, ohne die App neu aufzubauen ──
  function oeffneFarbRad(...args) { return oeffneFarbRadTeil({ arbeitRef, setFarbRad, vollHex }, ...args); }
  // nur diese Element-Art: eigene Regel statt der Rolle
  function oeffneElementFarbRad(...args) { return oeffneElementFarbRadTeil({ elementVorschau, setFarbRad, vollHex }, ...args); }
  const liveElement = text => {
    let st = document.getElementById("farb-element-live");
    if (!st) { st = document.createElement("style"); st.id = "farb-element-live"; document.head.appendChild(st); }
    st.textContent = text;
  };
  const liveFarbe = hex => {
    if (!farbRad) return;
    if (farbRad.element) { liveElement(`${farbRad.element.schluessel}{${farbRad.element.eigenschaft}:${hex} !important}`); return; }
    if (farbRad.flaeche) {   // 265: Arbeitsstand der Fläche; nach einer Pause beginnt ein neuer Rückgängig-Schritt
      const a = arbeitRef.current, jetzt = Date.now();
      if (jetzt - a.zeit > 700) a.stapel.push({ ...a.werte });
      a.zeit = jetzt; a.werte = { ...a.werte, [farbRad.rolle]: hex };
      flaecheLive(); return;
    }
    const f = farbenAus(mitFestenSchriften(farbRad.basis, farbRad.rolle, hex));
    const root = document.documentElement.style;
    Object.entries(f).forEach(([k, v]) => root.setProperty("--" + k, v));
    setzeSystemLeiste(f.leiste);
  };
  const flaecheLive = () => {
    const f = farbenAus(mitArbeit(farbRad.basis, arbeitRef.current.werte, farbRad.flaeche.werte0));
    const root = document.documentElement.style;
    Object.entries(f).forEach(([k, v]) => root.setProperty("--" + k, v));
    setzeSystemLeiste(f.leiste);
  };
  // 265: Flächen-Editor – anderen Teil wählen, Rückgängig, Vorlage
  const flaecheWahl = rolle => setFarbRad(fr => ({ ...fr, rolle, start: arbeitRef.current.werte[rolle], gen: (fr.gen || 0) + 1 }));
  const flaecheZurueck = () => {
    const a = arbeitRef.current; if (!a?.stapel.length) return;
    a.werte = a.stapel.pop(); a.zeit = 0; flaecheLive();
    setFarbRad(fr => ({ ...fr, start: a.werte[fr.rolle], gen: (fr.gen || 0) + 1 }));
  };
  const flaecheVorlage = () => {
    const sch = farbRad.ziel === "vorschau" ? schemaVon(einstellungen) : eigeneSchemata.find(x => x.id === farbRad.ziel);
    const vorl = FARB_VORLAGEN.find(v => v.id === (sch?.basis || sch?.id)) || FARB_VORLAGEN[0];
    const fv2 = farbenAus(vorl.farben), a = arbeitRef.current;
    a.stapel.push({ ...a.werte }); a.zeit = 0;
    a.werte = Object.fromEntries(Object.keys(a.werte).map(r => [r, vollHex(fv2[r] || a.werte[r]).toLowerCase()]));
    flaecheLive();
    setFarbRad(fr => ({ ...fr, start: a.werte[fr.rolle], gen: (fr.gen || 0) + 1 }));
  };
  const liveEntfernen = () => { const root = document.documentElement.style; Object.keys(F).forEach(k => root.removeProperty("--" + k)); setzeSystemLeiste(F.leiste); liveElement(""); };
  function farbRadAnwenden(...args) { return farbRadAnwendenTeil({ arbeitRef, eigeneSchemata, einstellungen, farbRad, liveEntfernen, setElementVorschau, setFarbRad, setFarbVorschau, speichereEinst }, ...args); }
  function farbRadAbbrechen(...args) { return farbRadAbbrechenTeil({ liveEntfernen, setFarbRad }, ...args); }
  // Farben des gerade bearbeiteten Schemas (Grundrollen + eigene Element-Farben), ohne Doppelte
  const farbenImSchema = () => {
    const sch = farbRad?.ziel && farbRad.ziel !== "vorschau" ? eigeneSchemata.find(x => x.id === farbRad.ziel) : null;
    const farben = sch ? sch.farben : (farbVorschau || schemaVon(einstellungen).farben);
    const elemente = sch ? sch.elemente : (elementVorschau || schemaVon(einstellungen).elemente);
    const alle = [...Object.values(farben || {}), ...Object.values(elemente || {}).flatMap(p => Object.values(p || {}))];
    return [...new Set(alle.filter(v => typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)).map(v => vollHex(v).toLowerCase()))];
  };
  const farbRadUI = farbRad ? createPortal(
    <>
      {farbRad.rect && <div data-farbmodus-ui style={{position:"fixed", left: farbRad.rect.x - 3, top: farbRad.rect.y - 3, width: Math.max(farbRad.rect.w, 6) + 6, height: Math.max(farbRad.rect.h, 6) + 6,
        border:"2.5px dashed var(--falsch)", borderRadius:6, zIndex:10005, pointerEvents:"none", boxShadow:"0 0 0 2px var(--karte)"}}/>}
      <FarbRad key={farbRad.rolle + farbRad.start + (farbRad.gen || 0)} titel={farbRad.titel} start={farbRad.start} verlauf={einstellungen.farbVerlauf || []} schema={farbenImSchema()} oben={farbRad.oben}
        beiLive={liveFarbe} beiAnwenden={farbRadAnwenden} beiAbbrechen={farbRadAbbrechen} paar={farbRad.paar}
        flaeche={farbRad.flaeche ? { teile: [{ rolle: farbRad.flaeche.key, label: "Hintergrund" }, ...FLAECHEN[farbRad.flaeche.key].schriften], werte: arbeitRef.current.werte,
          aktiv: farbRad.rolle, bg: farbRad.flaeche.key, werte0: farbRad.flaeche.werte0, akzente: farbRad.flaeche.akzente, beiWahl: flaecheWahl, beiZurueck: flaecheZurueck,
          kannZurueck: () => (arbeitRef.current?.stapel.length || 0) > 0, beiVorlage: flaecheVorlage } : null}/>
    </>, document.body) : null;

  // ── Farbmodus ──
  function starteFarbModus(...args) { return starteFarbModusTeil(app, ...args); }
  function beendeFarbModus(...args) { return beendeFarbModusTeil({ setElementVorschau, setFarbFeld, setFarbMarke, setFarbModus, setFarbName, setFarbVorschau }, ...args); }
  // eigene Farbe einer Element-Art entfernen → wieder die Rolle
  function entferneElementFarbe(...args) { return entferneElementFarbeTeil({ setElementVorschau }, ...args); }
  // „🎨 Farbe ändern“ aus einem Lang-Druck-Menü: Farbmodus an und gleich das Farbfeld dieser Stelle
  useEffect(() => {
    const hier = e => {
      const { x, y } = e.detail;
      if (!farbModusRef.current) starteFarbModus();
      setTimeout(() => setFarbFeld({ gruppen: farbRollenBei(x, y), zeit: Date.now(), y }), 80);
    };
    window.addEventListener("vokabel-farbe-hier", hier);
    return () => window.removeEventListener("vokabel-farbe-hier", hier);
  });
  // 265 E: Gesamtprüfung – auf Wunsch alle schlecht lesbaren Stellen der Seite; beim Übernehmen nur die durch die
  // Änderungen schlechter gewordenen (Vergleich mit dem gespeicherten Schema), dann Rückfrage – nie sperren
  const pruefeSeite = () => { setFarbFeld(null); setPruefung({ treffer: lesbarkeitPruefen() }); };
  const uebernehmeGeprueft = () => {
    const jetzt = lesbarkeitPruefen();
    if (jetzt.length) {
      const root = document.documentElement.style;
      Object.entries(farbenAus(schemaVon(einstellungen).farben)).forEach(([k, v]) => root.setProperty("--" + k, v));
      const neu = jetzt.filter(t => t.k < kontrastVon(t.el) - 0.05);
      liveEntfernen();
      if (neu.length) { setFarbFeld(null); setPruefung({ treffer: neu, uebernehmen: true }); return; }
    }
    uebernehmeFarben();
  };
  const zeigeStelle = el => {
    setPruefung(null);
    el.scrollIntoView({ block: "center" });
    setTimeout(() => { const r = el.getBoundingClientRect(); const x = r.left + Math.min(12, r.width / 2), y = r.top + r.height / 2;
      setFarbFeld({ gruppen: farbRollenBei(x, y), zeit: Date.now(), y }); markiere(el); }, 300);
  };
  function uebernehmeFarben(...args) { return uebernehmeFarbenTeil({ aendereEigenesSchema, beendeFarbModus, eigeneSchemata, einstellungen, elementVorschau, farbVorschau, schemaName, setFarbFeld, setFarbName, speichereEinst }, ...args); }
  // Farbrollen der Elemente im Umkreis von (x, y): je Element Hintergrund, Schrift, Rahmen bzw. bei Grafik Füllung, Linie
  function farbRollenBei(...args) { return farbRollenBeiTeil({ vollHex }, ...args); }
  // langer Druck / Rechtsklick im Farbmodus → Farbfeld; Klicks direkt danach (Loslassen) werden verschluckt
  useEffect(() => {
    if (!farbModus) return;
    let timer = null, start = null, offenZeit = 0;
    const oeffne = (x, y) => { offenZeit = Date.now(); setFarbFeld({ gruppen: farbRollenBei(x, y), zeit: offenZeit, y }); setFarbMarke(null); };
    const ui = e => e.target.closest?.("[data-farbmodus-ui]");
    const runter = e => { if (ui(e)) return; const t = e.touches[0]; start = { x: t.clientX, y: t.clientY }; clearTimeout(timer); timer = setTimeout(() => oeffne(start.x, start.y), 500); };
    const bewegt = e => { const t = e.touches[0]; if (start && Math.hypot(t.clientX - start.x, t.clientY - start.y) > 10) clearTimeout(timer); };
    const hoch = e => { clearTimeout(timer); if (Date.now() - offenZeit < 600 && !ui(e)) e.preventDefault(); };
    const klick = e => { if (!ui(e) && Date.now() - offenZeit < 600) { e.preventDefault(); e.stopPropagation(); } };
    const kontext = e => { if (ui(e)) return; e.preventDefault(); e.stopPropagation(); oeffne(e.clientX, e.clientY); };
    document.addEventListener("touchstart", runter, true);
    document.addEventListener("touchmove", bewegt, true);
    document.addEventListener("touchend", hoch, { capture: true, passive: false });
    document.addEventListener("click", klick, true);
    document.addEventListener("contextmenu", kontext, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("touchstart", runter, true);
      document.removeEventListener("touchmove", bewegt, true);
      document.removeEventListener("touchend", hoch, { capture: true, passive: false });
      document.removeEventListener("click", klick, true);
      document.removeEventListener("contextmenu", kontext, true);
    };
  }, [farbModus]);   // eslint-disable-line react-hooks/exhaustive-deps
  const markiere = el => {
    const r = el.getBoundingClientRect();
    setFarbMarke({ x: r.left, y: r.top, w: Math.max(r.width, 6), h: Math.max(r.height, 6), zeit: Date.now() });
  };
  useEffect(() => {
    if (!farbMarke) return;
    const t = setTimeout(() => setFarbMarke(null), 1400);
    return () => clearTimeout(t);
  }, [farbMarke]);
  const rollenName = rolle => {
    const fl = flaecheVon(rolle), s = fl && FLAECHEN[fl].schriften.find(x => x.rolle === rolle);
    if (s && !FARB_ROLLEN.some(([k]) => k === rolle)) return `${FLAECHEN[fl].name} · ${s.label}`;   // 265: Schrift einer Fläche
    const basis = FARB_BASIS[rolle] || rolle;
    const n = FARB_ROLLEN.find(([k]) => k === basis)?.[1] || basis;
    return FARB_BASIS[rolle] ? `${n} (abgestuft)` : n;
  };
  const farbModusUI = farbModus ? createPortal(
    <div data-farbmodus-ui>
      {farbMarke && !farbRad && <div style={{position:"fixed", left: farbMarke.x - 3, top: farbMarke.y - 3, width: farbMarke.w + 6, height: farbMarke.h + 6,
        border:"2.5px dashed var(--falsch)", borderRadius:6, zIndex:10004, pointerEvents:"none", boxShadow:"0 0 0 2px var(--karte)"}}/>}
      {farbFeld && !farbRad && (() => {
        // gegenüber der angetippten Stelle öffnen, damit das Element sichtbar bleibt; das kleinste Element bleibt markiert
        const oben = (farbFeld.y ?? 0) > window.innerHeight / 2;
        const ziel = farbFeld.gruppen[0]?.el?.getBoundingClientRect();
        return (
        <div className={`farbfeld-hintergrund${oben ? " oben" : ""}`} onClick={() => { if (Date.now() - farbFeld.zeit > 600) setFarbFeld(null); }}>
          {ziel && !farbMarke && <div data-farbfeld-ziel style={{position:"fixed", left: ziel.left - 3, top: ziel.top - 3, width: Math.max(ziel.width, 6) + 6, height: Math.max(ziel.height, 6) + 6,
            border:"2.5px dashed var(--falsch)", borderRadius:6, pointerEvents:"none", boxShadow:"0 0 0 2px var(--karte)"}}/>}
          <div className="farbfeld" data-farbfeld data-farbfeld-seite={oben ? "oben" : "unten"} onClick={e => e.stopPropagation()}>
            <div style={{display:"flex", alignItems:"center", marginBottom:6}}>
              <span style={{flex:1, fontWeight:800, color:"var(--text)"}}>🎨 Farben hier</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setFarbFeld(null)} {...ttFeld("Farbfeld schließen")}>Schließen</button>
            </div>
            {farbFeld.gruppen.length === 0 && <div style={{fontSize:"0.85rem", color:"var(--text2)"}}>Hier wurden keine Farben gefunden.</div>}
            {farbFeld.gruppen.map((g, gi) => (
              <div key={gi} style={{marginBottom:8}}>
                {g.teile.map(t => {
                  const basis = FARB_BASIS[t.rolle] || t.rolle;
                  const eig = TEIL_EIGENSCHAFT[t.teil];
                  const eigen = eig && elementVorschau?.[g.schluessel]?.[eig];
                  const titel = `${g.titel} · ${teilName(g.el, t.teil)}`;
                  const rolleAendern = () => { setFarbMarke(null); oeffneFarbRad(basis, `${rollenName(t.rolle)} – alle Stellen`, farbVorschau || schemaVon(einstellungen).farben, "vorschau", g.el); };
                  return (
                    <div key={t.teil + t.rolle}>
                      <div className="farb-zeile" data-farbfeld-zeile={basis} data-farbfeld-titel={titel} onPointerEnter={() => markiere(g.el)} onClick={rolleAendern}
                        {...ttFeld(`${titel}: ${eigen ? "eigene Farbe dieses Elements" : rollenName(t.rolle)} – antippen ändert die Rolle (alle Stellen)`)}>
                        <span className="farb-tupfer" style={{background: eigen || F[t.rolle]}}/>
                        <span style={{flex:1, minWidth:0, color:"var(--text)"}}>
                          <span style={{display:"block", fontSize:"0.88rem", fontWeight:700}}>{titel}</span>
                          <span className="farb-rolle" style={{display:"block", fontSize:"0.75rem", color:"var(--text2)"}}>{eigen ? <>eigene Farbe <span style={{color:"var(--text3)"}}>– sonst wie: {rollenName(t.rolle)}</span></> : <>gilt auch für: {rollenName(t.rolle)}</>}</span>
                        </span>
                      </div>
                      {eig && (
                        <div style={{display:"flex", gap:6, flexWrap:"wrap", margin:"2px 0 6px 30px"}}>
                          <button className="typ-btn" data-farbfeld-rolle={basis} onClick={rolleAendern}
                            {...ttFeld(`Rolle „${rollenName(t.rolle)}“ ändern – gilt für alle Stellen mit dieser Rolle`)}>Alle Stellen</button>
                          <button className="typ-btn" data-farbfeld-element={`${g.schluessel}|${eig}`}
                            onClick={() => { setFarbMarke(null); oeffneElementFarbRad(g.schluessel, eig, `${titel} – nur dieses Element`, g.el); }}
                            {...ttFeld("Nur diese Element-Art umfärben (alle gleichartigen Stellen), die Rolle bleibt")}>Nur dieses Element</button>
                          {eigen && <button className="typ-btn" data-farbfeld-zurueck={`${g.schluessel}|${eig}`} onClick={() => entferneElementFarbe(g.schluessel, eig)}
                            {...ttFeld(`Eigene Farbe entfernen – wieder „${rollenName(t.rolle)}“`)}>↺ Rolle</button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
            <div style={{fontSize:"0.75rem", fontWeight:700, color:"var(--text2)", margin:"4px 0 2px"}}>System</div>
            <div className="farb-zeile" data-farbfeld-zeile="leiste" onClick={() => oeffneFarbRad("leiste", "App-Leiste (System)", farbVorschau || schemaVon(einstellungen).farben, "vorschau")}
              {...ttFeld("Leiste ganz oben (Uhrzeit, Akku) und unten – antippen, um die Farbe zu ändern")}>
              <span className="farb-tupfer" style={{background:"var(--leiste)"}}/>
              <span style={{flex:1, fontSize:"0.85rem", color:"var(--text)"}}><b>App-Leiste</b> · oben und unten (System)</span>
            </div>
          </div>
        </div>
        );
      })()}
      {pruefung && !farbRad && (
        <div className="farbfeld-hintergrund" onClick={() => setPruefung(null)}>
          <div className="farbfeld" data-pruefung={pruefung.uebernehmen ? "uebernehmen" : "seite"} onClick={e => e.stopPropagation()}>
            <div style={{display:"flex", alignItems:"center", marginBottom:6}}>
              <span style={{flex:1, fontWeight:800, color:"var(--text)"}} data-pruefung-titel>{pruefung.treffer.length === 0 ? "✓ Alles gut lesbar" : pruefung.uebernehmen
                ? `⚠ ${pruefung.treffer.length} Stelle${pruefung.treffer.length > 1 ? "n" : ""} schlechter lesbar` : `⚠ ${pruefung.treffer.length} Stelle${pruefung.treffer.length > 1 ? "n" : ""} schlecht lesbar`}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setPruefung(null)} {...ttFeld("Prüfung schließen")}>{pruefung.uebernehmen ? "Zurück" : "Schließen"}</button>
            </div>
            {pruefung.treffer.map((t, i) => (
              <div key={i} className="farb-zeile" data-pruefung-treffer={i} onClick={() => zeigeStelle(t.el)}
                {...ttFeld("Antippen: zur Stelle springen und ihre Farben zeigen")}>
                <span className="farb-tupfer" style={{background: getComputedStyle(t.el).backgroundColor, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:"0.8rem", color: getComputedStyle(t.el).color}}>Aa</span>
                <span style={{flex:1, minWidth:0, color:"var(--text)"}}>
                  <span style={{display:"block", fontSize:"0.85rem", fontWeight:700, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{t.name} · „{t.text}“</span>
                  <span style={{display:"block", fontSize:"0.75rem", color:"var(--text2)"}}>Kontrast {kontrastText(t.k)} – empfohlen ab {kontrastText(t.soll)}</span>
                </span>
              </div>
            ))}
            {pruefung.uebernehmen && (
              <button className="btn btn-primary" style={{width:"100%", marginTop:10}} data-pruefung-trotzdem onClick={() => { setPruefung(null); uebernehmeFarben(); }}
                {...ttFeld("Farben trotzdem speichern")}>Trotzdem übernehmen</button>
            )}
          </div>
        </div>
      )}
      {farbName !== null && (
        <div className="farbfeld-hintergrund">
          <div className="farbfeld" data-farb-name onClick={e => e.stopPropagation()}>
            <div style={{fontWeight:800, color:"var(--text)", marginBottom:6}}>Als eigenes Farbschema speichern</div>
            <div style={{fontSize:"0.8rem", color:"var(--text2)", marginBottom:8}}>Vorlagen bleiben unverändert – deine Farben kommen in eine Kopie.</div>
            <input {...ttFeld("Name des neuen Farbschemas")} className="inp" value={farbName} autoFocus onChange={e => setFarbName(e.target.value)}/>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setFarbName(null)} {...tt("Zurück zum Farbmodus")}>Abbrechen</button>
              <button className="btn btn-primary" data-farb-name-speichern onClick={() => uebernehmeFarben(farbName)} {...tt("Farben als neues Schema speichern und den Farbmodus beenden")}>Speichern</button>
            </div>
          </div>
        </div>
      )}
      <div className="farbmodus-leiste">
        <span style={{fontSize:"1rem", alignSelf:"center"}} {...ttFeld("Farbmodus: langer Druck auf ein Element ändert seine Farben")}>🎨</span>
        <button className="btn btn-ghost btn-sm" data-farbmodus-pruefen onClick={pruefeSeite} {...ttFeld("Lesbarkeit prüfen: alle Texte dieser Seite gegen ihren Hintergrund – antippen springt zur Stelle")}>🔍 Prüfen</button>
        <button className="btn btn-ghost btn-sm" data-farbmodus-zuruecksetzen onClick={beendeFarbModus} {...ttFeld("Alle Änderungen verwerfen und den Farbmodus beenden")}>Zurücksetzen</button>
        <button className="btn btn-primary btn-sm" data-farbmodus-uebernehmen onClick={uebernehmeGeprueft} {...ttFeld("Farben speichern und den Farbmodus beenden")}>Farben übernehmen</button>
      </div>
    </div>, document.body) : null;

  // Plätze des Listen-Rasters für die Listenauswahl in Quiz und Statistik: gleiche Spalten und Plätze
  // wie im Listen-Tab (leere Plätze bleiben frei); mit Sprachfilter zusammengerückt
  // 193: die geöffnete Ebene (Listen-Ordner) – Ordner kommen als { istOrdner } mit
  function listenRasterPlaetze(...args) { return listenRasterPlaetzeTeil(app, ...args); }
  // 193: Listenauswahl (Quiz/Statistik) – Pfad über dem Raster (nur, wenn es Listen-Ordner gibt) und Ordner-Kacheln
  function listenAuswahlPfad(...args) { return listenAuswahlPfadTeil(app, ...args); }
  function auswahlOrdnerZelle(...args) { return auswahlOrdnerZelleTeil(app, ...args); }

  // ── Beispielsätze ergänzen: Prompt für die nächste Portion, KI-Antwort einfügen, übernehmen ──
  function oeffneSatzFenster(...args) { return oeffneSatzFensterTeil(app, ...args); }
  function satzPortion(...args) { return satzPortionTeil(app, ...args); }
  function uebernehmeSaetze(...args) { return uebernehmeSaetzeTeil(app, ...args); }
  // Sätze der Listen im Quiz-Tab für die Satz-Antwortarten bereithalten
  useEffect(() => {
    const ids = [...new Set([...quizTabListen, ...(aktiveListeId ? [aktiveListeId] : [])])];
    Promise.all(ids.map(id => saetzeLaden(id))).then(alle => { alle.forEach(x => Object.assign(SATZ_CACHE, x)); });
  }, [quizTabListen.join(), aktiveListeId, listenSaetze]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Sätze der geöffneten Liste laden
  useEffect(() => {
    if (ansicht !== "liste-detail" || !aktiveListeId || listenSaetze.listeId === aktiveListeId) return;
    saetzeLaden(aktiveListeId).then(saetze => setListenSaetze({ listeId: aktiveListeId, saetze }));
  }, [ansicht, aktiveListeId]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Menü einer Liste (lang drücken auf die Kachel bzw. auf den Namen im Listenkopf); imKopf: ohne Verschieben/Auswählen
  function oeffneListeDetail(...args) { return oeffneListeDetailTeil({ setAktiveListeId, setAnsicht, setListeNurAus, setListenBereich, setTab, vorigerListenBereich }, ...args); }
  function listenMenue(...args) { return listenMenueTeil(app, ...args); }

  // Listen-Übersicht als Raster wie bei den gespeicherten Konfigurationen: Lang-Druck → Menü
  // (Umbenennen, Duplizieren, Verschieben, Löschen), Lang-Druck und ziehen → verschieben; belegter Platz: tauschen.
  // Mit Sprachfilter rücken die sichtbaren Listen zusammen (Verschieben dann nur unter „Alle“).
  // Aktionen für eine Listen-Auswahl (Lang-Druck auf eine Kachel der Auswahl oder auf den Auswahl-Kopf)
  function listenWahlMenue(...args) { return listenWahlMenueTeil(app, ...args); }
  // Listen-Auswahl: die Knopfzeile oben wird zum grünen Bestätigen-Knopf („☑ n ausgewählt / ✓ Bestätigen“) – antippen beendet die Auswahl
  function listenWahlKopf(...args) { return listenWahlKopfTeil(app, ...args); }
  // Einstellungen › Listen: angetippte Liste – Knopfzeile wird grün „‹Name› öffnen“, darunter die Info (wie bei den Quiz)
  function listeOeffnenKopf(...args) { return listeOeffnenKopfTeil(app, ...args); }
  function renderListeInfo(...args) { return renderListeInfoTeil(app, ...args); }
  // 193: Pfad über den Listen – „Alle Listen › 📁 A › 📁 B“ (gelb), lang drücken: neue Liste / neuer Ordner hier
  // 247/248: Menü einer Ebene (Pfad-Element bzw. freier Platz). voll = die sichtbare Ebene (Neu, Fällige, Neuer Ordner,
  // Spalten, Anordnen, Gelernte); Ordner darüber im Pfad: nur Fällige + Gelernte (Quiz) bzw. kein Menü (Listen).
  // platz: auf einem freien Platz – Neues landet genau dort.
  // 256: Anzeige ohne Lücken (Lesereihenfolge) bzw. die eigene Anordnung – global, nur Anzeige
  // 359: Anordnung je Ebene – automatisch (Name/Datum/Lernstand) oder frei; im Menü steht die aktuelle
  const ANORDNUNG_NAMEN = { name: "Name", datum: "Datum", lernstand: "Lernstand" };
  // 359: „Nur diese Ebene | Alle Ebenen“ in den Fenstern Spalten und Anordnen
  const ebenenWahl = (st, setSt) => (
    <div className="toggle-btn" data-ebenen-wahl={st.alle ? "alle" : "diese"} style={{display:"flex", width:"100%", marginBottom:12}}>
      {[[false, "Nur diese Ebene"], [true, "Alle Ebenen"]].map(([alle, text]) => (
        <button key={text} className={`toggle-opt${!!st.alle === alle ? " aktiv" : ""}`} data-ebenen={alle ? "alle" : "diese"} style={{flex:1}}
          onClick={() => setSt(x => x && { ...x, alle })}
          {...tt(alle ? `Für alle Ebenen: oberste Ebene und alle Ordner der ${st.art === "liste" ? "Listen" : "Quiz"}` : "Nur für die Ebene, in der du gerade bist")}>{text}</button>
      ))}
    </div>);
  // 392: „Listenansicht“ (auch bei den Quiz, 393) – Spalten und Anordnung in einem Fenster, erst OK übernimmt
  const MODUS_NAMEN = { luecken: "Frei", frei: "Mit Lücken" };
  const anordnenEintrag = (art, ordnerId) => { const a = ebenenAnsicht(art, ordnerId);
    return { label: `⇅ Listenansicht (${a.auto ? ANORDNUNG_NAMEN[a.sort] || "Name" : MODUS_NAMEN[a.modus]} · ${a.spalten} Sp.)…`,
      fn: () => setAnordnen({ art, ordner: ordnerId, alle: false, spalten: a.spalten, modus: a.modus, sort: a.sort }) }; };
  function slotEbenenMenue(ordnerId, { voll = true, platz = null, ohneNeu = false } = {}) {
    const daten = getSlotsData();
    const gelernt = { label: einstellungen.gelernteAusblenden ? "👁 Gelernte einblenden" : "🙈 Gelernte ausblenden",
      fn: () => speichereEinst({ ...einstellungen, gelernteAusblenden: !einstellungen.gelernteAusblenden }) };   // 181: global
    if (!voll) return [gelernt];   // 290: Fällige/Negative entfallen (Schalter im Quiz-Tab)
    return [
      ...(ohneNeu ? [] : [{ label: "＋ Neues Quiz aus Listen", fn: () => { neuImOrdnerRef.current = ordnerId; if (platz) neuPlatzRef.current = { ordner: ordnerId, platz }; setNeuQuiz({ listen: null, wahl: [] }); setNeueSessionSchritt("art"); setModal("neue-session"); } }]),
      ...(ordnerPfad(daten.ordner || [], ordnerId).length < ORDNER_TIEFE_MAX ? [{ label: "📁 Neuer Ordner", fn: () => setInGruppe(platz ? { ids: [], name: "", platz } : { ids: [], name: "", eltern: ordnerId }) }] : []),
      gelernt,   // 290; 406: „Listenansicht“ jetzt lang auf den Quiz/Listen/Heute-Knopf
    ];
  }
  function listenEbenenMenue(ordnerId, { voll = true, platz = null } = {}) {
    if (!voll) return null;
    return [
      { label: "＋ Neue Liste", fn: () => { setListenOrdnerOffen(ordnerId); resetImport(); if (platz) neuListePlatzRef.current = { ordner: ordnerId, platz }; setTab("listen"); setAnsicht("import"); } },
      ...(ordnerPfad(listenOrdner, ordnerId).length < ORDNER_TIEFE_MAX ? [{ label: "📁 Neuer Ordner", fn: () => setInGruppe(platz ? { art: "liste", ids: [], name: "", platz } : { art: "liste", ids: [], name: "", eltern: ordnerId }) }] : []),
      { label: einstellungen.gelernteAusblenden ? "👁 Gelernte einblenden" : "🙈 Gelernte ausblenden",   // 412: gilt auch für die Listen (global wie bei den Quiz)
        fn: () => speichereEinst({ ...einstellungen, gelernteAusblenden: !einstellungen.gelernteAusblenden }) },
    ];
  }
  function listenNavi(...args) { return listenNaviTeil(app, ...args); }
  function renderListenRaster(...args) { return renderListenRasterTeil(app, ...args); }

  // Chips "Gespeichert" (sortierbar) und "Verlauf" (automatisch, letzte 5) – Quiz- und Statistik-Tab
  // Kopfzeile Verlauf & Gespeichert (Quiz- und Statistik-Tab): zu und auf gleich aufgebaut – Name + Ü/D/A;
  // aufgeklappt zusätzlich eine Info-Zeile (Listen · Nr. · Anzahl). Langer Druck (Quiz): Speichern.
  // Mehrfach-Auswahl übernehmen: mehrere → Multiquiz einstellen, eine → laden, keine → Auswahl beenden
  function beendeMultiAuswahl(ids, ...rest) { return beendeMultiAuswahlTeil({ setMultiAuswahl, stelleMultiquizEin }, wahlQuizIds(ids), ...rest); }
  // Speichern-Menü des Quiz (lang drücken auf den Quiz-Namen bzw. den Start-Knopf)
  function sessionSpeicherAktionen(...args) { return sessionSpeicherAktionenTeil(app, ...args); }
  function schalterRaster(...args) { return schalterRasterTeil(app, ...args); }   // 305
  function renderSlotKopf(...args) { return renderSlotKopfTeil(app, ...args); }

  // Lernfortschritt je Art (Mini-Kreise) für eine Vokabelmenge; aus = keine passenden Vokabeln
  function lernstandJeArt(...args) { return lernstandJeArtTeil(app, ...args); }
  // Antwortarten einer Spalte: antippen wechselt sofort (die angetippte Art ersetzt die bisherigen); lang drücken › „☑ Mehrere wählen“:
  // dann schaltet antippen dazu/weg, mehrere → je Frage eine nach der Gewichtung; „Bestätigen“ im Zeilen-Knopf beendet die Mehrfach-Auswahl.
  // Akzente: Zusatz, der dazu- bzw. weggeschaltet wird; nur bei Fremdsprachen-Spalten und eingeschalteten Akzenten; mindestens eine Art außer Akzente bleibt an
  function renderModusKnoepfe(...args) { return renderModusKnoepfeTeil(app, ...args); }

  // Mini-Kreise Ü D A (zum Anzeigen; mit beiKlick zum Umschalten)
  function renderMiniKreise(...args) { return renderMiniKreiseTeil(app, ...args); }

  // Mehrfach-Auswahl bzw. Verschieben: Knöpfe an der Stelle von „＋ Neues Quiz“ / „Alle Listen“ / „＋ Neue Liste“ (gleiche Höhe – die Kacheln bleiben, wo sie sind)
  // geöffnete Gruppe: „← Alle Quiz › 📁 Name“ über dem „Neu“-Knopf
  // Pfad-Zeile über den Kacheln (immer): „Alle Quiz“ bzw. „← Alle Quiz › 📁 Name“; lang drücken: Neues Quiz, Fällige wiederholen;
  // rechts in der Mehrfach-Auswahl „Alle | Keine“, beim Verschieben „Fertig“ – die Zeile bleibt gleich hoch, nichts verrutscht
  // 193: Pfad „← Alle … › 📁 A › 📁 B“ (Quiz und Listen): antippen geht in die Ebene, lang drücken zeigt ihr Menü;
  // Kacheln auf einen Pfad-Teil ziehen legt sie dorthin (zielUnter: data-ordner-zurueck = oben, data-ordner-ziel = Ordner)
  function pfadTeile(...args) { return pfadTeileTeil(app, ...args); }
  // 217/222: EIN Umschalt-Knopf in der Pfad-Zeile – zeigt, was im Raster steht („Listen“ bzw. „Quiz“), antippen wechselt;
  // so hoch wie der Pfad (zweizeiliger Pfad → zweizeilig hoher Knopf)
  function quizListenUmschalter(...args) { return quizListenUmschalterTeil(app, ...args); }
  // 217: Pfad über den Listen in der Quiz-Auswahl
  // 217: Listen als Quiz-Kacheln – antippen fragt die Liste ab, kurz halten wählt nur (Blätter-Modus), Ordner antippen öffnet
  function uebernimmListe(...args) { return uebernimmListeTeil({ setQuizBereichTyp, setQuizCheckboxAuswahl, ladeSlot, leuchte, setBlaettern, setSlotVorschau, setSlotVorschauListe }, ...args); }
  function ordnerNavi(...args) { return ordnerNaviTeil(app, ...args); }
  function wahlLeiste(...args) { return wahlLeisteTeil(app, ...args); }
  function renderSlotBereiche(...args) { return renderSlotBereicheTeil(app, ...args); }

  // Info-Fläche unter dem Quiz-Kopf: immer das Quiz, die oben steht (angetippt, sonst die geladene bzw. die aktuelle Auswahl)
  function infoEintrag(...args) { return infoEintragTeil(app, ...args); }
  // feststehend unter dem Kopf (Quiz und Vokabel-Liste scrollen darunter hindurch), mit dem Pfeil auf eine Zeile einklappbar (gespeichert);
  // „📋 Vokabeln ansehen“ hängt die enthaltenen Vokabeln mit Listen-Nr. darunter an (Lücken als Trennzeile)
  // Gruppen kurz und einzeilig: „● 112 ✓ · ● 98 in Arbeit · ● 2850 nie · ● 11 ✗“ – der Punkt in der Farbe des Balken-Abschnitts (185)
  function gruppenKurz(...args) { return gruppenKurzTeil(app, ...args); }
  const infoKlapp = () => { if (!infoZu) setSlotVorschauListe(false); setInfoZu(!infoZu); };   // 219: zuklappen schließt auch die Vokabel-Liste
  function renderSlotInfo(...args) { return renderSlotInfoTeil(app, ...args); }

  // Nach dem Quiz direkt zur Statistik: mit Quiz → deren Eintrag (ganze Vokabelgruppe),
  // sonst genau die Vokabeln dieser Runde
  // Nach einer Gruppen-Runde aus der Statistik: zurück in genau diese Statistik (Auswahl, Art, Filter unverändert)
  function zurueckZurStatistik(...args) { return zurueckZurStatistikTeil({ setAnsicht, setQuiz, setTab }, ...args); }

  // Runde verlassen: zurück ins Lernen, in die Statistik (Gruppen-Runde) oder zur Übersicht
  function verlasseRunde(...args) { return verlasseRundeTeil({ beendeQuiz, quiz, zurueckZumLernen, zurueckZurStatistik, zurueckZumPlan }, ...args); }
  function zurueckZumLernen(...args) { return zurueckZumLernenTeil({ naechstesLernPaket, quizStufeRef, setAnsicht, setLernen, setQuiz }, ...args); }

  function zurRundenStatistik(...args) { return zurRundenStatistikTeil({ setSlotSektionAufgeklappt, aktiveListeId, aktiverSlot, getSlotEintrag, ladeSlotStatistik, quiz, setStatistikArt, setStatistikFilter, setStatistikVollbild, setTab, zurueckZurStatistik }, ...args); }

  function brecheQuizAb(...args) { return brecheQuizAbTeil({ beendeQuiz, quiz, setQuiz, updateSessionSlotFortschritt }, ...args); }
  function setzeQuizFort(...args) { return setzeQuizFortTeil({ durchlaufSpeichern, quiz, setQuiz, setSessionSlotAktiv }, ...args); }

  function starteDiktat(...args) { return starteDiktatTeil({ aktiveListe, aktiverSlot, diktatPlayCountRef, durchlaufZumPaket, einstellungen, flashTimerRef, getKombinierteListe, merkeRundeImVerlauf, nochmalRef, paketVerlaufId, quizBereichTyp, quizCheckboxAuswahl, quizDiktatSpalte, quizDiktatUebersetzung, quizMengeFuer, quizPaketGroesse, quizReihenfolge, quizSessionModus, quizTabListen, quizUnbeantwortetZuerst, sessionSlotAktiv, sessionSlotKonflikt, setAnsicht, setDiktatListeAufgeklappt, setDiktatManualPlays, setGruppenAenderungsDialog, setQuiz, setSessionUeberschreibenModal, speichereListenKonfig, vokabelgruppeGeaendert }, ...args); }

  // Regeln der laufenden Runde: Stufe der Einstellungen; Quiz nach dem Lernen ("lernen"): Regeln wie Leicht,
  // wie Schwer oder ohne Hilfen (Standard; „Lernen einstellen“), aber nie ein Punktabzug –
  // eine einmalige Gelegenheit, den Score zu verbessern
  function quizRegeln(...args) { return quizRegelnTeil({ einstellungen, lernEinstellungen, quizStufeRef }, ...args); }

  // 440: EIN Baustein für die zentrale Zählung – Übersicht, Quiz-Start, Diktat und Auswahl-Tafel rufen nur ihn, damit die
  // Einstellungen überall gleich eingehen. feld: Score der Abfrageart; laufend: Quiz-Stand dieses Durchlaufs;
  // fp: Fällige (sonst aus den geladenen Listen); heuteDazu: heute abgefragte für diesen Start dazunehmen („Nochmal!“)
  function quizFeldJetzt() { return quizFeldJetztTeil({ quizModus, quizAntwortTypenGeordnet, quizSpalteModus }); }
  function quizMengeFuer(...args) { return quizMengeFuerTeil({ einstellungen, quizFeldJetzt, faelligePool, quizGelerntEinschliessen, quizGrund, quizLernFilter, quizFaellig, quizHeuteEinschliessen, abfrageZielModus, abfrageZielScoreTyp, abfrageZielScore, begrenzeOhneAkzent, quizAntwortTypenGeordnet }, ...args); }
  // 441: „Nochmal!“ – neuer Durchlauf gleich danach: die eben abgefragten sind heute schon dran, also „Heute“ einschalten
  function starteNochmal() { setQuizHeuteEinschliessen(true); nochmalRef.current = true; starteQuiz(true); }
  // stufe (optional): "lernen" = Quiz nach dem Lernen (nur Verbesserung möglich)
  // 267: fällige gelernte Vokabeln für das aktuelle Quiz – aus dem Quiz selbst (basisVoks) bzw. aus allen Listen der
  // abgefragten Sprache(n); nur mit den Spalten, die das Quiz abfragt; die am längsten wartenden zuerst
  // 310/313: getrennt – eigene (fällige der Auswahl, kommen ganz dazu) und fremde (außerhalb der Auswahl: übrige der
  // geladenen Listen und andere Listen derselben Sprache; Anteil per Schieber am Knopf „Langzeitgedächtnis“)
  function faelligePool(...args) { return faelligePoolTeil({ einstellungen, quizModus, quizAusgewaehlt, quizAntwortTypenGeordnet, quizSpalteModus, quizFrageTyp, quizRegeln, quizTabListen, spracheVonListe, listenIndex, getKombinierteListe }, ...args); }
  const starteNurFaellige = () => { nurFaelligRef.current = true; starteQuiz(); };
  // 274: Schalter-Stand – die Auswahl-Tafel stellt ihn ein, das Laden aus der Auswahl behält ihn
  // 400: Lang-Druck auf „Zu lernen“ – Panel mit Neu · Negativ · Auf einem guten Weg (antippen ein/aus, einer bleibt an)
  function zeigeLernFilter(x, y, anz, lf = quizLernFilter) {
    const n = { nie: anz.nie, negativ: anz.negativ, arbeit: anz.abgefragt };
    const aktionen = LERN_GRUPPEN.map(g => { const an = lf.includes(g);
      return { label: `${LERN_GRUPPEN_NAMEN[g]} ${n[g]}`, schalter: `lern-${g}`, an, raster: true,
        fn: () => { const neu = an ? lf.filter(x => x !== g) : LERN_GRUPPEN.filter(x => x === g || lf.includes(x)); if (!neu.length) return;
          setQuizLernFilter(neu); zeigeLernFilter(x, y, anz, neu); } }; });
    if (lf.length < LERN_GRUPPEN.length) aktionen.push({ label: "Alle Teile", schalter: "lern-alle", an: false, raster: true, fn: () => { setQuizLernFilter(LERN_GRUPPEN); zeigeLernFilter(x, y, anz, LERN_GRUPPEN); } });
    zeigeInfo("Zu lernen – welche Teile: Neu (noch nie abgefragt), Vergessen (Score unter 0), Gewusst (Score 0 bis 2). Antippen schaltet ein oder aus, einer bleibt immer an.", x, y, aktionen);
  }
  const schalterStand = () => ({ grund: quizGrund, negativ: quizNegativ, gelernt: quizGelerntEinschliessen, heute: quizHeuteEinschliessen, faellig: quizFaellig });
  const setzeSchalter = s => { setQuizGrund(s.grund); setQuizNegativ(s.negativ); setQuizGelerntEinschliessen(s.gelernt); setQuizHeuteEinschliessen(s.heute); setQuizFaellig(s.faellig); };
  // 274: Zählung der Auswahl (Quiz-IDs) je Gruppe ohne Doppelungen + Fällige (wie viele dazukämen) + Summe der eingeschalteten
  function schalterZaehlung(...args) { return schalterZaehlungTeil(app, ...args); }
  // 272: fällige Vokabeln (Übersetzung) je Sprache über alle Listen – nur beim langen Drücken berechnet
  function faelligJeSprache(...args) { return faelligJeSpracheTeil(app, ...args); }
  function starteQuiz(...args) { return starteQuizTeil({ abfrageZielAnzahl, abfrageZielModus, abfrageZielScore, abfrageZielScoreTyp, abfrageZielWiederholung, aktiveListe, aktiverSlot, durchlaufZumPaket, einstellungen, faelligePool, flashTimerRef, getKombinierteListe, merkeRundeImVerlauf, mitZuordnungMix, nochmalRef, nurFaelligRef, paketVerlaufId, quizAntwortTypenGeordnet, quizAusgewaehlt, quizBereichTyp, quizCheckboxAuswahl, quizFaellig, quizFrageTyp, quizInfoTypenSession, quizMengeFuer, quizModus, quizPaketGroesse, quizRegeln, quizReihenfolge, quizSessionModus, quizSpalteModus, quizStufeRef, quizTabListen, quizUnbeantwortetZuerst, quizZeigeInfo, sessionSlotAktiv, sessionSlotKonflikt, setAnsicht, setGruppenAenderungsDialog, setQuiz, setSessionUeberschreibenModal, speichereListenKonfig, starteDiktat, verteileOhneAkzent, vokabelgruppeGeaendert, zuordnungRunde }, ...args); }

  // ── Zuordnung: nächste Runde aus der Warteschlange (nicht beantwortete kommen vorne wieder hinein) ──
  function zuordnungRunde(...args) { return zuordnungRundeTeil({ zuordnungRundeAus }, ...args); }
  function zuordnungRundeAus(...args) { return zuordnungRundeAusTeil({ zuordnungZeitBis }, ...args); }
  // Memory: zwei Karten aufdecken; Frage + Antwort derselben Vokabel → Paar gefunden (+1), sonst nach kurzer Zeit wieder zu
  function memoryTippe(...args) { return memoryTippeTeil({ einstellungen, quiz, setQuiz, vokLang, zuordnungRundeEnde, zuordnungWerte }, ...args); }
  function mitZuordnungMix(...args) { return mitZuordnungMixTeil({ zuordnungRundeAus }, ...args); }
  // gemischt, Runde zu Ende: Beantwortete bleiben an ihrer Stelle, offen Gebliebene kommen ans Ende; weiter mit der nächsten Frage
  function zuordnungMixWeiter(...args) { return zuordnungMixWeiterTeil({ naechsteVokabelState }, ...args); }
  function zuordnungZeitBis(...args) { return zuordnungZeitBisTeil({  }, ...args); }
  // Ergebnis einer Vokabel speichern (nur vollständig Beantwortetes): richtig +1, falsch nach Regel −1
  function zuordnungWerte(...args) { return zuordnungWerteTeil({ quizRegeln }, ...args); }
  // Rundenende: das Ergebnis bleibt stehen (✓ / ✗ je Paar), weiter mit „Weiter →“; „Lösung zeigen“ färbt die richtigen Paare.
  // Nicht Beantwortete kommen in der nächsten Runde wieder
  function zuordnungRundeEnde(...args) { return zuordnungRundeEndeTeil({  }, ...args); }
  function zuordnungTippe(...args) { return zuordnungTippeTeil({ einstellungen, quiz, setQuiz, vokLang, zuordnungGruppeTippe, zuordnungPruefe, zuordnungRundeEnde, zuordnungWerte, zuordnungZeitBis }, ...args); }
  // „am Ende“: Karten bilden farbige Gruppen in Tipp-Reihenfolge; eingefärbte Karte antippen nimmt sie heraus
  function zuordnungGruppeTippe(...args) { return zuordnungGruppeTippeTeil({  }, ...args); }
  // „Prüfen“ (oder Zeit abgelaufen bei „am Ende“): nur vollständige Gruppen zählen
  function zuordnungPruefe(...args) { return zuordnungPruefeTeil({ zuordnungRundeEnde, zuordnungWerte }, ...args); }
  // Zeit abgelaufen
  useEffect(() => {
    const z = quiz?.zuordnung;
    if (quiz?.phase !== "zuordnung" || !z?.zeitBis || z.anzeige) return;
    const t = setTimeout(() => setQuiz(prev => {
      if (prev?.phase !== "zuordnung" || prev.zuordnung.anzeige || !prev.zuordnung.zeitBis || Date.now() < prev.zuordnung.zeitBis - 30) return prev;
      return prev.zuordnung.amEnde ? zuordnungPruefe(prev) : zuordnungRundeEnde(prev);
    }), Math.max(0, z.zeitBis - Date.now()));
    return () => clearTimeout(t);
  }, [quiz?.phase, quiz?.zuordnung?.zeitBis, quiz?.zuordnung?.anzeige]);   // eslint-disable-line react-hooks/exhaustive-deps


  function getAktVok(...args) { return getAktVokTeil({ quiz }, ...args); }

  // Berechnet den nächsten Vokabel-State als reines Objekt (kein setQuiz)
  // 175: abgeschlossene Vokabel in den Rückblick (ganze Runde; Zuordnung nicht)
  function mitRueckblick(...args) { return mitRueckblickTeil({  }, ...args); }
  function naechsteVokabelState(...args) { return naechsteVokabelStateTeil({ mitRueckblick, mitZuordnungMix, naechsteVokabelState0, spielBeenden }, ...args); }
  // Blitzrunde / Serie zu Ende: Rekord je Art und Quiz (bzw. Liste) festhalten
  function spielBeenden(...args) { return spielBeendenTeil({ aktiverSlot }, ...args); }
  // Blitzrunde: Zeit abgelaufen
  useEffect(() => {
    const ende = quiz?.abfrageZiel?.modus === "blitz" ? quiz.abfrageZiel.ende : null;
    if (!ende || quiz.phase === "spielEnde" || quiz.phase === "fertig") return;
    const t = setTimeout(() => setQuiz(prev => prev && prev.abfrageZiel?.modus === "blitz" && prev.phase !== "spielEnde" && prev.phase !== "fertig" ? spielBeenden(prev) : prev),
      Math.max(0, ende - Date.now()));
    return () => clearTimeout(t);
  }, [quiz?.abfrageZiel?.ende, quiz?.phase === "spielEnde"]);   // eslint-disable-line react-hooks/exhaustive-deps
  function naechsteVokabelState0(...args) { return naechsteVokabelState0Teil({  }, ...args); }

  // Setzt flash, wartet 500ms, führt dann advanceFn aus
  // Kurze Verzögerung vor der nächsten Vokabel; zwischen mehreren Antworten derselben Frage geht es sofort weiter
  function mitVerzoegerung(...args) { return mitVerzoegerungTeil({ beendeVerzoegerung, flashTimerRef, flashWeiterRef, quiz, setQuiz, sofortWeiter }, ...args); }
  function mitFlash(...args) { return mitFlashTeil({ mitVerzoegerung }, ...args); }
  // Antippen während der Verzögerung: sofort weiter
  function beendeVerzoegerung(...args) { return beendeVerzoegerungTeil({ flashTimerRef, flashWeiterRef, setQuiz }, ...args); }
  // Weitere Antworten derselben Frage offen → ohne Verzögerung weiterfragen
  const sofortWeiter = q => q.antwortTypIndex < q.antwortTypen.length - 1;

  // Aktuelle Spalte abschließen: Antwort (gewusst oder nicht) bleibt oben stehen, dann nächste Spalte bzw. Vokabel
  function weiterNachSpalte(...args) { return weiterNachSpalteTeil({ naechsteVokabelState }, ...args); }

  // Score einmal pro Vokabel: Ergebnis je Antwort-Spalte sammeln, nach der letzten
  // Spalte auswerten (alle richtig → richtig, sonst falsch bzw. aufgedeckt)
  // Karten-Spalten, die per „Weiter“ übersprungen wurden, stehen auf „karte“: am Ende gilt ein gemeinsames Urteil (karteUrteil);
  // ist eine andere Spalte schon nicht gewusst, steht das Ergebnis fest; sonst fragt die letzte Spalte „Gewusst / Nicht gewusst“ (karteBewertungOffen)
  function spaltenAbschluss(...args) { return spaltenAbschlussTeil({ blitzKey, einstellungen, getAktVok, quiz, quizRegeln }, ...args); }

  // Akzent-Abfrage mit Wörtern ohne Akzent: nur so viele ohne Akzent wie eingestellt (Faktor × mit Akzent);
  // bevorzugt die mit schwächstem bzw. noch keinem Akzent-Score, bei Gleichstand zufällig.
  // festeIds: laufende Quiz – dann bleiben genau die Wörter ohne Akzent vom Quiz-Start
  function begrenzeOhneAkzent(...args) { return begrenzeOhneAkzentTeil({ einstellungen, quizRegeln }, ...args); }
  // Wörter ohne Akzent gleichmäßig zwischen die mit Akzent verteilen (Reihenfolge innerhalb bleibt)
  function verteileOhneAkzent(...args) { return verteileOhneAkzentTeil({  }, ...args); }

  // Kennung der aktuellen Frage für das Gelernt-Aufleuchten (gilt nur für diese Karte)
  const blitzKey = q => `${q.wiederholungDurchgang || 0}|${q.index}|${q.vokabeln[q.index]?.id}`;

  function pruefeAntwort(...args) { return pruefeAntwortTeil({ aktiveListeId, flashTimerRef, quiz, quizRegeln, setQuiz, sofortWeiter, spaltenAbschluss, weiterNachSpalte }, ...args); }

  function klickeButton(...args) { return klickeButtonTeil({ quiz, setQuiz, sofortWeiter, spaltenAbschluss, weiterNachSpalte }, ...args); }

  function zeigeLosung(...args) { return zeigeLosungTeil({ flashTimerRef, quiz, setQuiz, spaltenAbschluss }, ...args); }

  function ueberspringeWeitere(...args) { return ueberspringeWeitereTeil({ mitFlash, quiz, setQuiz, weiterNachSpalte }, ...args); }

  function wechsleZuMC(...args) { return wechsleZuMCTeil(app, ...args); }

  // 175: Bewertung einer früheren Karte der Runde ändern (nur richtig ↔ falsch). Score: Stand vor der Antwort wiederherstellen
  // und alle späteren Wertungen derselben Vokabel neu rechnen; Rundenzählung, Wiederholungs-Zähler und Diktat-Ergebnis mitziehen
  function umwerten(...args) { return umwertenTeil({ setQuiz }, ...args); }
  // Wischen im Quiz: nach rechts = eine Karte zurück, nach links = vorwärts bis zur aktuellen
  function rueckblickWischen(...args) { return rueckblickWischenTeil({ setQuiz }, ...args); }
  function renderRueckblick(...args) { return renderRueckblickTeil({ einstellungen, farbModusUI, farbRadUI, markiereVokabel, oeffneVokabelBearbeiten, quiz, renderVokabelEditor, setQuiz, tt, umwerten, vokLang }, ...args); }
  function naechsteVokabel(...args) { return naechsteVokabelTeil({ flashTimerRef, flashWeiterRef, naechsteVokabelState, quiz, setQuiz, weiterNachSpalte }, ...args); }

  // Zwischenkarte "Wiederholung": weiter zu den zu wiederholenden Vokabeln oder direkt zur Auswertung
  function starteWiederholung(...args) { return starteWiederholungTeil({ mitZuordnungMix, setQuiz }, ...args); }
  function brecheWiederholungAb(...args) { return brecheWiederholungAbTeil({ flashTimerRef, setQuiz }, ...args); }

  // Akzent-Modus: Auswahl gehört zu genau einer Vokabel-Spalte (Schlüssel), sonst Neustart mit Grundbuchstaben
  function akzentStand(...args) { return akzentStandTeil({  }, ...args); }
  // Kachel braucht einen Akzent bzw. eine Ligatur (die von der Ligatur verbrauchte Kachel nicht)
  const kachelMitAkzent = k => k.richtig !== "" && k.richtig !== k.basis;
  // Fehlgriff: Kachel kurz rot aufleuchten lassen; zählt wie ein Fehlklick bei MC (Vokabel gilt als nicht gewusst)
  function akzentFehlgriff(...args) { return akzentFehlgriffTeil({ akzentBlinkRef, setQuiz }, ...args); }
  function waehleAkzentKachel(...args) { return waehleAkzentKachelTeil({ akzentFehlgriff, akzentStand, kachelMitAkzent, quiz, quizRegeln, setQuiz }, ...args); }
  function setzeAkzentVariante(...args) { return setzeAkzentVarianteTeil({ akzentFehlgriff, akzentStand, quiz, quizRegeln, schliesseAkzenteAb, setQuiz }, ...args); }
  function schliesseAkzenteAb(...args) { return schliesseAkzenteAbTeil({ flashTimerRef, quiz, setQuiz, sofortWeiter, spaltenAbschluss, weiterNachSpalte }, ...args); }
  // Prüfen: vollständig → abschließen; sonst fehlende Akzente rot markieren, korrigieren oder Lösung anzeigen
  function pruefeAkzente(...args) { return pruefeAkzenteTeil({ akzentStand, quiz, schliesseAkzenteAb, setQuiz }, ...args); }

  function deckeKarteAuf(...args) { return deckeKarteAufTeil({ quiz, setQuiz }, ...args); }

  // Mehrere Spalten: aufgedeckte Karte (nicht die letzte) → „Weiter“ ohne Pause; die nächste Karten-Spalte erscheint gleich aufgedeckt
  function karteWeiter(...args) { return karteWeiterTeil({ flashTimerRef, flashWeiterRef, quiz, setQuiz, weiterNachSpalte }, ...args); }
  function bewerteKarte(...args) { return bewerteKarteTeil({ flashTimerRef, mitFlash, mitVerzoegerung, quiz, setQuiz, spaltenAbschluss, weiterNachSpalte }, ...args); }

  function pruefeDiktatAntwort(...args) { return pruefeDiktatAntwortTeil({ aktiveListeId, blitzKey, einstellungen, quiz, quizRegeln, setQuiz }, ...args); }

  function zeigeDiktatLoesung(...args) { return zeigeDiktatLoesungTeil({ flashTimerRef, quiz, quizRegeln, setQuiz }, ...args); }

  function naechsteDiktatVokabel(...args) { return naechsteDiktatVokabelTeil({ diktatPlayCountRef, flashTimerRef, quiz, setDiktatManualPlays, setQuiz }, ...args); }

  function sprichDiktatNochmal(...args) { return sprichDiktatNochmalTeil({ diktatPlayCountRef, setDiktatManualPlays }, ...args); }

  function geheZurueck(...args) { return geheZurueckTeil({ flashTimerRef, quiz, setQuiz }, ...args); }

  // ── Render: Diktat ───────────────────────────────────────────────────────
  if (lernen && !lernen.imQuiz) {
    return LernenAnsicht({ beendeLernen, farbModusUI, farbRadUI, lernEinstellungen, lernPause, lernen, lernenVor, lernenWeiter, lernenZurueck, naechstesLernPaket, setLernen, setzeLernEinst, starteLernQuiz, tt, ttFeld, vokLang, wechsleStimme });
  }

  if (himmel) return <><style>{CSS}</style><HimmelAnsicht key={himmel.nr} bilder={himmelBilder(himmel.ordnerId)} ab={himmel.ab} tt={tt}
    einst={lsGet(SK.himmelEinst, null)} onEinst={e => lsSet(SK.himmelEinst, e)}
    onZurueck={d => { merkeTag(d); setHimmel(null); }} onUmbenennen={(d, n) => aendereHimmelBild(himmel.ordnerId, d, b => ({ ...b, n }))}
    onLuecke={(d, k) => aendereHimmelBild(himmel.ordnerId, d, b => schliesseLuecke(b, k))}/></>;   // 591
  if (reise?.sichtbar && reise.spiel && istFlug(reise.abschnitte[reise.spiel.i]) && !(ansicht === "quiz" && quiz)) return <><style>{CSS}</style><FlugStation key={"f" + reise.startNr} reise={reise} tt={tt} onMini={reiseMini}
    onEinst={e => { lsSet(SK.reiseMini, e); setReise(r => r && { ...r, miniEinst: e }); }} onFertig={() => reiseFlugEnde(reise.spiel.i)} onZurueck={() => reiseSpielPause(reise.spiel.i)}/></>;   // 696
  if (reise?.sichtbar && reise.spiel && !(ansicht === "quiz" && quiz)) return <><style>{CSS}</style><SpielStation key={"s" + reise.startNr} reise={reise} tt={tt}
    onFertig={erg => reiseSpielEnde(reise.spiel.i, erg)} onZurueck={() => reiseSpielPause(reise.spiel.i)}/></>;   // 594
  const reiseKarte = () => <><style>{CSS}</style><ReiseAnsicht key={reise.startNr} reise={reise} tt={tt} onPlanet={starteAbschnitt}
    onZiel={() => { archiviereHimmel({ ...reise, ziel: true }); setReise(r => r && { ...r, ziel: true }); }} onZurueck={reiseZurueck} onFertig={reiseFertig} onBild={reiseBild} onMini={reiseMini} bildName={reiseBildName} onName={benenneReiseBild} himmel={{ bilder: () => himmelBilder(reise.ordnerId), onLuecke: (d, k) => aendereHimmelBild(reise.ordnerId, d, b => schliesseLuecke(b, k)) }}
    onEinst={e => { lsSet(SK.reiseMini, e); setReise(r => r && { ...r, miniEinst: e }); }}/>
    {reiseFehler && <div className="reise-fehler" data-reise-fehler onClick={() => setReiseFehler(null)}><b>Das Quiz startet gerade nicht.</b><span>Deine Wörter bleiben erhalten. Bitte mach ein Bild davon:</span><code>{reiseFehler}</code><button className="btn btn-primary">OK</button></div>}</>;   // 587
  if (reise?.sichtbar && !reiseLaedt && !(ansicht === "quiz" && quiz)) return reiseKarte();
  if (ansicht === "quiz" && quiz && quiz.rueckIdx != null && quiz.rueckblick?.[quiz.rueckIdx] && ["eingabe", "aufgedeckt", "weitere", "richtig"].includes(quiz.phase)) return renderRueckblick();   // 175
  if (ansicht === "quiz" && quiz && quiz.modus === "diktat") {
    return DiktatAnsicht({ starteNochmal, markiereVokabel, beendeQuiz, blitzKey, diktatListeAufgeklappt, diktatManualPlays, eingabeRef, farbModusUI, farbRadUI, naechsteDiktatVokabel, naechstesPaketUI, nimmVokabelHeraus, oeffneVokabelBearbeiten, pruefeDiktatAntwort, quiz, renderKopfFortschritt, renderPaketLeiste, renderVokabelEditor, sessionAuswertungSeite, setDiktatListeAufgeklappt, setDiktatManualPlays, setQuiz, setQuizPaketGroesse, sprichDiktatNochmal, starteDiktat, tt, ttFeld, updateSessionSlotFortschritt, verlasseRunde, vokLang, weiterZurAuswertung, zeigeDiktatLoesung, zurRundenStatistik, zurueckZumLernen });
  }

  // ── Render: Quiz-Aktiv ────────────────────────────────────────────────────
  if (ansicht === "quiz" && quiz) {
    return AbfrageAnsicht({ slotOrdner, starteNochmal, markiereVokabel, setzeQuizFort, aendereStimmen, akzentStand, beendeQuiz, beendeVerzoegerung, bewerteKarte, blitzKey, brecheQuizAb, brecheWiederholungAb, deckeKarteAuf, eingabeRef, einstellungen, farbModusUI, farbRadUI, geheZurueck, getAktVok, kachelMitAkzent, karteWeiter, klickeButton, memoryTippe, naechsteVokabel, naechstesPaketUI, nimmVokabelHeraus, oeffneVokabelBearbeiten, pruefeAkzente, pruefeAntwort, quiz, quizRegeln, renderKopfFortschritt, renderPaketLeiste, renderRundenErgebnis, renderVokabelEditor, sessionAuswertungSeite, setQuiz, setQuizPaketGroesse, setzeAkzentVariante, speichereEinst, starteQuiz, starteWiederholung, tt, ttFeld, ueberspringeWeitere, updateSessionSlotFortschritt, verlasseRunde, vokLang, waehleAkzentKachel, wechsleStimme, weiterZurAuswertung, zeigeLosung, zuordnungMixWeiter, zuordnungRunde, zuordnungTippe, zurRundenStatistik, zurueckZumLernen, zurueckZurStatistik });
  }


  // ── Sprach-Buttons (Import, Liste-Detail) ────────────────────────────────
  const renderSprachAuswahl = (wert, onWahl) => (
    <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
      {SPRACHEN.map(s => (
        <button {...tt(`Fremdsprache ${s.name} – bestimmt Vorlese-Stimme und Sprachfilter`)} key={s.code} className={`typ-btn${wert === s.code ? " aktiv" : ""}`}
          onClick={() => onWahl(s.code)}>{s.flagge} {s.name}</button>
      ))}
    </div>
  );

  // ── Slot-Chip Hilfsfunktionen (Quiz-Tab + Statistik-Tab) ─────────────────
  // Verlauf-Chip: Lang-Druck → Erklärung + "Löschen"
  const renderSlotChip = (id, label, onClick, extraStil = {}, typ = "gespeichert") => (
    <button key={id} className={`slot-chip ${typ === "verlauf" ? "verlauf" : "belegt"}${blitzt(`${typ}:${id}`)}`} data-verlauf-id={typ === "verlauf" ? id : undefined}
      style={{...(typ === "verlauf" ? { width: "100%", minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", display: "flex", justifyContent: "center", gap: 4 } : {}), ...extraStil}}
      onClick={onClick}
      {...tt(`${label} – antippen: auswählen und Infos zeigen; laden mit dem grünen Knopf oben`,
        [{ label: "🗑 Löschen", gefahr: true, fn: () => setLoescheSlotNr({ typ, id }) }], { langText: label })}>
      {typ === "verlauf" ? verlaufChipText(label) : label}
    </button>
  );
  // Verlauf-Knopf: am Handy wird nur der Name gekürzt – der Stand „6/8“ bleibt immer sichtbar
  const verlaufChipText = label => {
    const m = /^(.*) · (\d+\/\d+)$/.exec(label);
    const name = <span style={{overflow: "hidden", textOverflow: "ellipsis", minWidth: 0}}>{m ? m[1] : label}</span>;
    return m ? <>{name}<span data-chip-stand={m[2]} style={{flexShrink: 0}}> · {m[2]}</span></> : name;
  };
  const chipStil = (typ, id, slotRef = aktiverSlot) => {
    // das geladene Quiz wird nicht eigens markiert (was oben im Kopf steht, ist ausgewählt); getönt = dort läuft eine angefangene Runde
    const sf = Object.keys(slotSFAlle(getSlotEintrag(typ, id))).length > 0;
    return sf ? {background:"var(--haupt-flaeche)", borderColor:"var(--haupt-zart)", color:"var(--haupt)"} : {};
  };
  // Fortschritt der Abfrageart: beim aktiven Eintrag die gerade eingestellte, sonst die gespeicherte
  const slotChipLabel = (eintrag) => {
    const sf = slotSFAlle(eintrag)[aktiverSlot?.id === eintrag.id ? quizAbfrageArt : slotKonfigArt(eintrag)];
    const kurz = String(eintrag.name || "").replace(/^(\d{2}\.\d{2}\.)\d{2}(\d{2},)/, "$1$2");   // 213: alte Einträge „14.11.2026,“ → „14.11.26,“
    const name = eintrag.multi ? `🧩 ${kurz}` : kurz;
    if (!sf) return name;
    // 442: das geladene Quiz – Stand frisch aus der zentralen Zählung (wie die Übersicht); andere: Gesamtzahl vom letzten Paket-Start
    // (ältere Stände: Vokabeln + geplante Fällige)
    if (aktiverSlot?.id === eintrag.id && sessionSlotAktiv && !sessionSlotKonflikt()) { const m = quizMengeJetzt(); return `▶ ${name} · ${m.abgefragt}/${m.gesamt}`; }
    const abg = (sf.abgefragt || []).length, ges = (sf.gesamt || 0) + (sf.faelligZiel != null ? Math.max(sf.faelligZiel, (sf.faelligIds || []).length) : 0);
    return `▶ ${name} · ${abg}/${Math.max(ges, abg)}`;
  };

  // ── Statistik: Berechnungen ───────────────────────────────────────────────
  const { statistikAlleListenObjekte, statistikGewaehlteListenObjekte, statistikBasisVoks, statistikGefilterteVoks } =
    statistikVokabeln({ sichtbareListen, statistikListenIds, statistikBereichTyp, statistikCheckboxAuswahl });   // zustand/statistik.js

  // ── Quiz: Berechnungen (auch im Header gebraucht) ────────────────────────
  const quizKombiListe = quizTabListen.length > 0 ? getKombinierteListe(quizTabListen) : null;
  kombiRef.current = quizKombiListe;
  const quizRelevanteTypen = quizModus === "sequenziell"
    ? [quizFrageTyp, ...quizAntwortTypenGeordnet].filter(Boolean)
    : quizAusgewaehlt;
  const quizBasisVoks = quizKombiListe
    ? quizModus === "diktat"
      ? quizKombiListe.vokabeln.filter(v => v[quizDiktatSpalte])
      : quizRelevanteTypen.length >= 2
      ? quizKombiListe.vokabeln.filter(v => quizRelevanteTypen.every(t => v[t]))
      : quizKombiListe.vokabeln
    : [];
  const quizGefilterteVoks = (quizBereichTyp === "bereich" && quizCheckboxAuswahl.size > 0)
    ? quizBasisVoks.filter(v => quizCheckboxAuswahl.has(v.id))
    : quizBasisVoks;
  // 442: Auswahl für die Zählung (wie starteQuiz): Spalten „nur Akzent“ (ohne Mischen) bzw. „Artikel“ lassen Wörter ohne weg
  const quizAkzentVoks = (() => {
    if (quizModus === "diktat") return quizGefilterteVoks;
    const spalten = quizModus === "rotierend" ? quizAusgewaehlt : quizAntwortTypenGeordnet;
    const auslassen = spalten.some(t => t.startsWith('E') && quizSpalteModus[t] === "akzent") && !stufenRegeln(einstellungen).akzentOhneMischen;
    const artikelNurDa = spalten.some(t => nurArtikel(quizSpalteModus[t]));
    return auslassen || artikelNurDa ? quizGefilterteVoks.filter(v => antwortSpaltenFuer(v, spalten, quizSpalteModus, auslassen).length > 0) : quizGefilterteVoks;
  })();
  // 442: Stand des geladenen Quiz – höchstens einmal je Zeichnen berechnet; Übersicht und Verlauf-Knopf lesen beide hier
  let quizMengeCache = null;
  const quizMengeJetzt = () => quizMengeCache || (quizMengeCache = quizMengeFuer(quizAkzentVoks,
    { laufend: quizSessionModus === "pakete" && sessionSlotAktiv && !sessionSlotKonflikt() ? sessionSlotAktiv : null }));


  // ── Render: Haupt (Tabs immer sichtbar) ──────────────────────────────────
  // Phase 2: alles, was die ausgelagerten Bereiche (src/bereiche/) brauchen
  const app = { geheZuBereich, reise, tagebuch, oeffneHimmel, himmelBilder, schulOhneOrdner, zeigeSchulStatistik, schulListe, setSchulListe, letzterSchulordner, schulRubrik, schulNeu, setSchulNeu, legeSchulordnerAn, starteAufgabe, renderAufgabeKasten, zeigeSlotOrdner, neuQuiz, setNeuQuiz, brecheErstellenAb, oeffneQuizErstellen, weiterZuOrt, startePlanRunde, starteReise, schulFenster, setSchulFenster, quizMengeFuer, quizMengeJetzt, quizAkzentVoks, quizFeldJetzt, listenMenue, quizLernFilter, setQuizLernFilter, quizLernTeileAufgeklappt, setQuizLernTeileAufgeklappt, zeigeLernFilter, vonBisAbschliessen, vokWahlGeaendert, vokAuswahlZurueck, vokAuswahlAbbrechen, listeWerkzeuge, setListeWerkzeuge, umfangAuf, setUmfangAuf, waehleBereichGeladen, bereichWahl, oeffneListenTafel, alsQuizSpeichern, aendereQuizVokabeln, setStatistikGesamt, vokAuswahlZurTafel, tafelBereich, waehleListenBereich, quizGrund, setQuizGrund, quizNegativ, setQuizNegativ, faelligJeSprache, faelligePool, quizFaellig, setQuizFaellig, starteNurFaellige, istPaketQuiz, abfrageModusContainerRef, abfrageModusRef, abfrageZielAnzahl, abfrageZielModus, abfrageZielScore, abfrageZielScoreTyp, abfrageZielWiederholung, aendereStimmen, aktiveListe, aktiveListeId, aktiverSlot, akzenteAn, alleBereichH, alleBereichRef, ansichtSpaltenAn, antwortMehrfach, artenMehrfach, aufteilen, aufteilenStand, ausListeRef, auswahlListen, auswahlOrdnerZelle, begrenzeOhneAkzent, benenneSlotUm, bestaetigeWiederherstellen, blitzt, dateiName, dupliziereSlot, einstBereich, einstKopf, einstUnter, einstWahl, einstZeile, einstellungen, einzelauswahlRef, erstelleQuiz, erstelleVerlaufEintrag, erstellenFenster, exportiereAlsJsonBestaetigt, fileInputRef, fokusZeigt, fuehreImportDurch, fuehreListenZusammen, getBestehendZielOptionen, getBestehendeListe, getSlotEintrag, handleTabWechsel, headerH, importBestehendId, importDateiname, importFehler, importJsonData, importMapping, importMehrfachListen, importNeuName, importOrdnerWahl, importParsed, importSprache, importText, importZielTyp, importiereAlleListen, importiereAusJsonDaten, inGruppe, infoHeaderRef, infoKontextContainerRef, infoModus, jsonExportIds, jsonExportOptionen, klammerAenderungen, klammerZiel, ladeSicherungsDatei, ladeSlot, legeAufteilenAn, legeListenOrdnerAn, legeOrdnerAn, lernEinstellungen, lernResetFrage, lernStandVon, lernstandJeArt, letzteSicherung, leuchte, leuchtet, listeDetailKopfH, listeMenueId, listeNurAus, listeOeffnenKopf, listeVorschau, listenAuswahlPfad, listenBereich, listenContainerRef, listenFlagge, listenGelerntAusblenden, listenIndex, listenKopfRefCb, listenNavi, listenOrdner, listenOrdnerOffen, listenRasterPlaetze, listenSaetze, listenSortModus, listenWahl, listenWahlKopf, listenZeileH, listenZeileRef, listenauswahlHeaderH, listenauswahlHeaderRef, loescheSessionSlot, maxFenster, maxSpalte, mergeQuelleId, minSpalten, modalInput, neueSessionSchritt, oeffneModal, oeffneSatzFenster, oeffneSynFenster, oeffneVokabelBearbeiten, offenText, ordnerNavi, promptAnzahl, promptBeispiele, promptFalsch, promptModus, promptSprache, promptSynonyme, promptThema, quizAbfrageArt, quizAbfrageModusAufgeklappt, quizAntwortTypenGeordnet, quizArt, quizAusgewaehlt, quizBasisVoks, quizBereichTyp, quizCheckboxAuswahl, quizDiktatSpalte, quizDiktatUebersetzung, quizFokus, quizFrageTyp, quizGefilterteVoks, quizGelerntEinschliessen, quizHeuteEinschliessen, quizInfoTypenSession, quizKombiListe, quizListeAufgeklappt, quizModus, quizModusInfoAufgeklappt, quizPaketGroesse, quizReihenfolge, quizReihenfolgeAufgeklappt, quizSchlechtesteMaxScore, quizSessionAufgeklappt, quizSessionModus, quizSpalteModus, quizStufeAufgeklappt, quizTabListen, quizUnbeantwortetZuerst, quizVokMax, quizVonBisErster, quizVonBisModus, quizZeigeInfo, reihenfolgeContainerRef, renderAufteilenKasten, renderExportArtWahl, renderExportNamensFeld, renderFarbschemata, renderListeInfo, renderListenRaster, renderModusKnoepfe, renderSlotBereiche, renderSlotInfo, renderSlotKopf, renderSprachAuswahl, renderSuchleiste, resetImport, satzFenster, satzPortion, schalteEinstBereich, schliesseQuizBereiche, sessionContainerRef, sessionRef, sessionResetFrage, sessionSlotAktiv, sessionSlotKonflikt, sessionSpeicherAktionen, setAbfrageZielAnzahl, setAbfrageZielModus, setAbfrageZielScore, setAbfrageZielScoreTyp, setAbfrageZielWiederholung, setAnsicht, setAnsichtSpaltenAn, setAufteilen, setBearbeiteVokabel, setErstellenFenster, setFaelligTick, setGruppenAenderungsDialog, setGruppenQuiz, setImportBestehendId, setImportDateiname, setImportFehler, setImportJsonData, setImportMapping, setImportMehrfachListen, setImportNeuName, setImportParsed, setImportSprache, setImportText, setImportZielTyp, setInGruppe, setInfoModus, setJsonExportIds, setJsonExportOptionen, setKlammerZiel, setLernResetFrage, setListeNurAus, setListenBereich, setListenGelerntAusblenden, setMergeQuelleId, setModal, setModalInput, setNeueSessionSchritt, setPromptAnzahl, setPromptBeispiele, setPromptFalsch, setPromptModus, setPromptSprache, setPromptSynonyme, setPromptThema, setQuiz, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizDiktatSpalte, setQuizDiktatUebersetzung, setQuizGelerntEinschliessen, setQuizHeuteEinschliessen, setQuizListeAufgeklappt, setQuizModus, setQuizModusInfoAufgeklappt, setQuizPaketGroesse, setQuizReihenfolge, setQuizReihenfolgeAufgeklappt, setQuizSchlechtesteMaxScore, setQuizSessionAufgeklappt, setQuizSessionModus, setQuizStufeAufgeklappt, setQuizTabListen, setQuizUnbeantwortetZuerst, setQuizVonBisErster, setQuizVonBisModus, setSatzFenster, setSessionResetFrage, setSicherungLaden, setSlotSektionAufgeklappt, setSlotUmbenennen, setSpeicherDauerhaft, setStartLeerHinweis, setStatistikArt, setStatistikFilter, setStatistikVollbild, setSucheListe, setSucheQuiz, setSucheStatistik, setSynFenster, setTab, setUpdateStatus, setZuruecksetzenArten, setzeHerausgenommen, setzeLernEinst, setzeLernStand, setzeListeZurueck, setzeListenSprache, setzeMapping, setzeMinSpalten, setzeSpaltenArt, sichereAlles, sicherungErinnerungUI, sicherungFehler, sicherungInputRef, sicherungLaden, sicherungTage, sichtbareListen, slotContainerRef, slotH, slotNamenVorschlag, slotOrdner, slotSektionAufgeklappt, slotUmbenennen, slotVorschau, slots, speicherDauerhaft, speichereAlsGespeichert, speichereEinst, spracheVonListe, sprungKnopf, startLeerHinweis, starteAufteilen, starteLernen, starteQuiz, statistikAktiverSlot, statistikAlleListenObjekte, statistikArt, statistikBasisVoks, statistikBereichTyp, statistikCheckboxAuswahl, statistikFilter, statistikGefilterteVoks, statistikGewaehlteListenObjekte, statistikListenIds, statistikVollbild, stimmenWahl, suchInfo, suchMarke, sucheListe, sucheQuiz, sucheStatistik, synFenster, synPortion, teileAlsDatei, toggleAbfrageModus, toggleEinzelauswahl, toggleInfoSpalte, toggleQuizSpalte, toggleQuizTabListe, toggleReihenfolge, toggleSessionBereich, toggleSpalteRolle, toggleVokCheckbox, tt, ttFeld, uebernehmeSaetze, uebernehmeSynonyme, ueberspeichereSession, updateStatus, verschiebeInOrdner, verschiebeKlammern, verschiebeListenInOrdner, vokabelAufgeklappt, vonBisLangDruck, vorhandeneSprachen, wahlLeiste, wechsleQuizArt, zeileImBlick, zuruecksetzenArten , FORTSCHRITT_FELD, HEUTE_GRUPPEN, abfrageModusH, aendereEigenesSchema, aktuelleKonfiguration, angehoben, anordnenEintrag, ansicht, applyKonfiguration, aufteilenSuche, auswahlHeute, auswahlLoeschen, auswahlStuecke, auswahlStufe, auswahlTafel, auswahlTafelDaten, auswahlTafelRef, autoMappeKolumnen, beendeFarbModus, beendeMultiAuswahl, blaettern, chipStil, dateiExport, dropdownImmuneRef, dupliziereSchema, durchlaufAbwaehlen, durchlaufSpeichern, editSpalteTyp, eigeneSchemata, einListenName, einstellungenContainerRef, einstellungenH, entferneMarkierungen, exportKopiert, exportName, exportStandardName, exportWas, faelligAlle, faelligStandard, faelligVonListen, faelligVonSlots, farbModus, farbTab, generiereKombiniertenExport, getKombinierteListe, getSlotsData, gleicheListen, gruppenKurz, gruppenQuizPasst, gruppenQuizStartRef, gruppenZiel, heuteFilter, heuteMarke, heuteStand, imListenOrdner, importNeuerOrdner, importZielOrdner, infoEintrag, infoKlapp, infoZu, kommtAusListen, kopieName, ladeHeute, ladeMarkiert, ladeSatzStand, ladeSlotStatistik, lasso, listenAuswahl, listenEbenenMenue, listenKopfH, listenKopieName, listenOrdnerDaten, listenOrdnerOffenRef, listenWahlMenue, loescheListenOrdnerKomplett, loescheOrdnerKomplett, loescheSlotEintrag, loeseListenOrdnerAuf, loeseOrdnerAuf, markiertKeys, markiertMarke, merkeVerschieben, multiAuswahl, multiVonSlot, multiZusammenstellung, neuImOrdnerRef, neuListePlatzRef, neuPlatzRef, nichtsGeladen, oeffneExport, oeffneFarbRad, oeffneListeDetail, pfadTeile, plaetzeRef, quiz, quizEinstellungenAufgeklappt, quizListenUmschalter, rasterEinordnen, reihenfolgeH, renderMiniKreise, renderSlotChip, satzStand, schalterRaster, schalterStand, schalterZaehlung, schemaBearbeiten, schemaName, setAktiveListe, setAktiveListeId, setAktiverSlot, setAnordnen, setAntwortMehrfach, setArtenMehrfach, setAufteilenSuche, setAuswahlLoeschen, setAuswahlStufe, setBlaettern, setDateiExport, setEditSpalteTyp, setElementVorschau, setExportKopiert, setExportName, setFarbModus, setFarbTab, setFarbVorschau, setGespeicherteVokabelgruppe, setGruppenQuizTick, setHeuteFilter, setImportNeuerOrdner, setLernen, setLetzteSicherung, setListeMenueId, setListeVorschau, setListenAuswahl, setListenOrdnerOffen, setListenSaetze, setListenSortModus, setListenWahl, setLoescheSlotNr, setModalFehler, setMultiAuswahl, setOrdnerUmbenennen, setQuizAbfrageModusAufgeklappt, setQuizAntwortTypenGeordnet, setQuizAusgewaehlt, setQuizEinstellungenAufgeklappt, setQuizFrageTyp, setQuizInfoTypenSession, setQuizSpalteModus, setQuizZeigeInfo, setSchemaBearbeiten, setSchemaMenueId, setSessionSlotAktiv, setSessionUeberschreibenModal, setSicherungFehler, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotOrdner, setSlotSortModus, setSlotVorschau, setSlotVorschauListe, setSlotsData, setSpaltenWahl, setSprachMenuOffen, setSprungTick, setVerlaufOffen, setVonBis, setzeListenPlaetze, setzeSchalter, setzeSlotPlaetze, sicherungStandardName, sichtbarHalten, slotAuswahl, slotChipLabel, slotDragId, slotDragZiel, slotEbenenMenue, slotGezogenRef, slotInfoH, slotInfoRefCb, slotSektionRef, slotSichtbar, slotSichtbarRef, slotSortModus, slotVorschauListe, slotZiehenRef, slotZuTimerRef, speichereIndex, speichereListenOrdnerDaten, speichereSicherung, sprachFilter, springeZuTreffer, sprungRef, starteFarbModus, starteMultiquiz, stelleMultiquizEin, synZiel, tab, toggleSlotSektion, kopfWechsel, kopfZiel, uebernimmListe, uebernimmListenWahl, uebernimmSlots, updateSlotSF, verlaufOffen, verweilGeht, vokabelAnzahl, vokabelgruppeGeaendert, vonBis, vonBisTafelRef, wahlListenIds, wahlQuizIds, wahlUmschaltenRef, zeigeAuswahlTafel, zeigeListenStatistik, zufallsSchema, zugRand, zurUebersetzung };
  // 630: Startrampe statt der Plan-Karte (Nebula mit „Tagesplan als Reise“)
  const rampeOrdner = lernRegeln(einstellungen).reise && lernRegeln(einstellungen).reiseRampe && tab === "quiz" && schulRubrik && ansicht === "uebersicht" && schulNeu == null && !schulListe && !modal && !farbModus && !farbRad && !slotSortModus
    ? schulordnerVon(slots.ordner, slotOrdner) : null;
  if (reise?.sichtbar && reiseLaedt && !(ansicht === "quiz" && quiz)) return reiseKarte();   // 631: Runde wird vorbereitet (hier erst ganz unten: der Start braucht ein volles Zeichnen)
  if (rampeOrdner) return <><style>{CSS}</style><RampeAnsicht app={app} ordner={rampeOrdner}/></>;
  return (
    <>
      <style>{CSS}</style>{farbModusUI}{farbRadUI}
      <div className={`app${tabGleiten ? ` gleiten-${tabGleiten}` : ""}`} data-tab-gleiten={tabGleiten || undefined}>
        <div ref={headerRef} className="vb-kopf" style={{position:"sticky", top:0, zIndex:10, background:"var(--app-kopf)", ...(quizVokMax ? {display:"none"} : {})}}>
        <div className="topbar" style={{position:"relative"}}>
          {statistikVollbild && tab === "statistik" ? renderVollbildKopf() : <span className="topbar-title">Vokabel-<span className="titel-akzent">Trainer</span></span>}
          {!statistikVollbild && <KopfBereiche bereich={bereich} tt={tt} wahl={b => geheZuBereich(b)}/>}   {/* 583: Statistik und Einstellungen oben rechts */}
          {statistikVollbild && (
            <button onClick={() => setStatistikVollbild(false)}
              style={{position:"absolute", right:14, top:"50%", transform:"translateY(-50%)",
                display:"flex", alignItems:"center", background:"none", border:"none",
                cursor:"pointer", color:"var(--haupt)", padding:"6px 8px"}}
              {...tt("Vollbild verlassen")}>
              <IcoCollapse s={18}/>
            </button>
          )}
        </div>
        {!statistikVollbild && <BereichLeiste bereich={leisteBereich} ruhend={tab === "statistik" ? "bezug" : tab === "einstellungen"} tt={tt} wahl={b => geheZuBereich(b)} quizTab={() => tab === "listen" ? zuEinstListen() : handleTabWechsel("quiz")}
          flagge={sprachFilter !== "alle" ? sprachInfo(sprachFilter).flagge : null}
          aktivTipp={tab === "einstellungen" || tab === "statistik" ? " – antippen: zurück" : `${vorhandeneSprachen.length > 1 ? ` – antippen: Sprache wählen (${sprachFilter === "alle" ? "jetzt alle" : `jetzt ${sprachInfo(sprachFilter).name}`}; gilt für alle Bereiche)` : ""}${tab === "quiz" ? `${vorhandeneSprachen.length > 1 ? ";" : " –"} lang drücken: Quiz- bzw. Listenansicht` : ""}` || null}
          lang={tab === "quiz" ? () => { const s = auswahlStufe === 0 || auswahlStufe === 3; anordnenEintrag(s ? "slot" : "liste", s ? slotOrdner || null : auswahlStufe === 2 ? null : listenOrdnerOffen || null).fn(); } : null}/>}   {/* 582; lang drücken (Quiz-Rubriken): Quiz- bzw. Listenansicht wie früher die Rubrik-Zeile */}
        {sprachMenuOffen && !statistikVollbild && vorhandeneSprachen.length > 1 && (<>   {/* 583: Sprachauswahl unter dem weißen Streifen */}
          <div style={{position:"fixed", inset:0, zIndex:20}} onClick={() => setSprachMenuOffen(false)}/>
          <div className="karte sprach-menue" data-sprach-menue style={{position:"absolute", left:"50%", transform:"translateX(-50%)", top:"calc(100% - 4px)", zIndex:21, minWidth:220, marginBottom:0, boxShadow:"0 4px 16px rgba(0,0,0,0.15)"}}>
            {[{ code:"alle", flagge:"🌐", name:"Alle Sprachen", anzahl: listenIndex.length },
              ...vorhandeneSprachen.map(s => ({ ...s, anzahl: listenIndex.filter(l => listeSprache(l) === s.code).length }))
            ].map(s => (
              <div {...tt(s.code === "alle" ? "Listen aller Sprachen anzeigen" : `Nur Listen auf ${s.name} anzeigen`)} key={s.code} data-sprache-wahl={s.code} className="karte-zeile" style={{cursor:"pointer", background: sprachFilter === s.code ? "var(--haupt-flaeche)" : undefined}}
                onClick={() => { wechsleSprache(s.code); setSprachMenuOffen(false); }}>
                <span style={{fontWeight: sprachFilter === s.code ? 700 : 500}}>{s.flagge} {s.name}</span>
                <span style={{marginLeft:"auto", color:"var(--text2)", fontSize:"0.8rem"}}>{s.anzahl} Liste{s.anzahl !== 1 ? "n" : ""}</span>
              </div>
            ))}
          </div>
        </>)}
        </div>{/* end sticky header wrapper */}

        {nachOben && !farbModus && !((multiAuswahl || listenWahl) && ansicht !== "liste-detail") && !(ansicht === "quiz" && quiz) && (   /* 411: eine offene Auswahl im Raster sperrt ↑ nicht in „Liste bearbeiten“ */
          <button className="nach-oben" data-nach-oben onClick={springeNachOben} {...tt("Nach oben – an den Anfang springen")}>↑</button>
        )}
        {/* ── Listen-Header (persistent) ── */}
        {tab === "listen" && ansicht !== "import" && ansicht !== "ki-prompt" && (
          <div ref={listeDetailKopfRef} className="liste-detail-header" style={{top: headerH}}>
            {ansicht === "liste-detail" && aktiveListe ? (
              <>
                {(() => {
                  const sp = sprachInfo(listeSprache(aktiveListe));
                  const saetze = listenSaetze.listeId === aktiveListeId ? listenSaetze.saetze : {};
                  const mit = aktiveListe.vokabeln.filter(v => (saetze[`${aktiveListeId}__${v.id}`] || []).length > 0).length;
                  const n = aktiveListe.vokabeln.length;
                  return (
                    <div style={{flex:1, minWidth:0}}>
                      {(() => { const pct = n ? Math.round(lernstandJeArt(aktiveListe.vokabeln)[quizArt]?.pct || 0) : null;   // 326: wie der Quiz-Kopf (grün, groß), Infozeile im Knopf
                        return (
                      <button className="toggle-opt aktiv slot-kopf-name eckig bestaetigen-knopf liste-kopf-gross" style={{width:"100%"}} data-zurueck-listen data-liste-kopf-name onClick={zuEinstListen}
                        {...tt(`${aktiveListe.name} – antippen: zurück zur Listen-Auswahl; lang drücken: Lernstand, Inhalt (Import, Export, Sätze …)`,
                          listenMenue(listenIndex.find(l => l.id === aktiveListeId) || aktiveListe, true), { langText: aktiveListe.name })}>
                        <span className="slot-kopf-text">{sp.flagge} {aktiveListe.name}</span>
                        {pct !== null && <span className="kopf-balken" data-kopf-balken={pct}><span style={{width:`${pct}%`}}/></span>}
                        <span className="liste-kopf-info" data-liste-kopf-info>{sp.flagge} {sp.name} · {n} Vokabel{n !== 1 ? "n" : ""}{mit ? ` · 💬 ${mit} mit Sätzen` : ""}</span>
                      </button>); })()}
                    </div>
                  );
                })()}
              </>
            ) : null}
          </div>
        )}

        {/* ── Import Sub-Header ── */}
        {tab === "listen" && (ansicht === "import" || ansicht === "ki-prompt") && (
          <div className="liste-detail-header"
            style={ansicht === "ki-prompt" ? {cursor:"pointer", top: headerH} : {top: headerH}}
            onClick={ansicht === "ki-prompt" ? () => setAnsicht("import") : undefined}>
            {ansicht === "import" && <button className="btn-icon" data-zurueck-listen onClick={e => { e.stopPropagation(); zuEinstListen(); }} {...tt("Zurück zu Einstellungen › Listen")} style={{padding:"4px 6px", marginRight:2, color:"var(--haupt)"}}><NSym name="klappe" className="import-zurueck"/></button>}
            <span className="liste-detail-header-name">Importieren</span>
            {ansicht === "import" && !importParsed && !importMehrfachListen && !importJsonData && (
              <button {...tt("Eingefügten Text auswerten und Spalten zuordnen")} className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); analysiereImport(); }}><NSym name="suchen"/>Analysieren</button>
            )}
            {ansicht === "import" && letzterPrompt && (
              <button {...tt("Zuletzt erzeugten KI-Prompt erneut kopieren")} className="btn btn-ghost btn-sm" onClick={e => {
                e.stopPropagation();
                navigator.clipboard.writeText(letzterPrompt)
                  .then(() => { setPromptKopiert(true); setTimeout(() => setPromptKopiert(false), 2000); });
              }}>{promptKopiert ? "✓" : "📋 Prompt"}</button>
            )}
            <button {...tt("KI-Prompt erstellen, um von einer KI eine Vokabelliste erzeugen zu lassen")} className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); setPromptSprache(sprachFilter === "alle" ? "en" : sprachFilter); setAnsicht("ki-prompt"); }}>KI-Prompt</button>
          </div>
        )}

        {/* ── KI-Prompt Sub-Header ── */}
        {tab === "listen" && ansicht === "ki-prompt" && (
          <div className="liste-detail-header" style={{top: headerH}}>
            <span className="liste-detail-header-name">KI-Prompt generieren</span>
            <button {...tt("Prompt kopieren – danach in einer KI-App einfügen und die Antwort hier importieren")} className="btn btn-primary btn-sm"
              onClick={() => {
                const text = generierePrompt(promptThema, promptAnzahl, promptFalsch, promptBeispiele, promptSynonyme, promptModus, promptSprache);
                navigator.clipboard.writeText(text)
                  .then(() => {
                    setLetzterPrompt(text);
                    setPromptKopiert(true);
                    setTimeout(() => { setPromptKopiert(false); setAnsicht("import"); }, 1500);
                  });
              }}>
              {promptKopiert ? "✓ Kopiert!" : "Kopieren"}
            </button>
          </div>
        )}

        {/* ── Import Inhalt ── */}
        {tab === "listen" && ansicht === "import" && ImportAnsicht(app)}

        {/* ── KI-Prompt Inhalt ── */}
        {tab === "listen" && ansicht === "ki-prompt" && (
          KiPromptAnsicht(app)
        )}

        {/* ── Quiz-Tab ── */}
        {tab === "quiz" && QuizTab(app)}

        {/* ── Listen-Übersicht: Raster (Größe unter Einstellungen → Listen) ── */}
        {/* ── Listen-Detail ── */}
        {tab === "listen" && ansicht === "liste-detail" && aktiveListe && ListeDetail(app)}
        {/* ── Statistik: Verlauf & Gespeichert Header ── */}
        {tab === "statistik" && (() => {
          if (statistikVollbild) return null;
          // 490: Nebula – Kopf wie im Quiz-Tab: ein Kasten (Kopf + Art-Kacheln bzw. Auswahl-Zeile), Breitenwechsel, Inhalt wechselt nach dem Knopf
          return (
            <div className="sektion" data-quiz-ansicht={slotSektionAufgeklappt ? "auswahl" : "einstellungen"} data-statistik-kasten
              data-kopf-breit={(kopfZiel ?? slotSektionAufgeklappt) ? "ja" : "nein"} style={{paddingTop:0, paddingBottom:0}}>
              {!schulOhneOrdner && renderSlotKopf(true)}
              {schulOhneOrdner ? null : slotSektionAufgeklappt ? renderSlotInfo(true) : StatistikArtZeile(app)}
              <div ref={slotContainerRef} style={{overflow:'clip', paddingTop: slotSektionAufgeklappt ? 12 : 0, paddingBottom: slotSektionAufgeklappt ? 8 : 0, margin:"0 -8px", paddingLeft:8, paddingRight:8}}>
                {slotSektionAufgeklappt && (<>
                  {auswahlListen ? listenNavi() : ordnerNavi(undefined, true)}
                  {auswahlListen ? (sichtbareListen.length === 0 && listenOrdner.length === 0
                    ? <div className="leer"><div className="leer-text">Noch keine Listen vorhanden.</div></div> : renderListenRaster())
                    : renderSlotBereiche(null, ladeSlotStatistik, statistikAktiverSlot)}
                </>)}
              </div>
              {!slotSektionAufgeklappt && <div style={{margin:"0 -16px"}}>{StatistikTab(app)}</div>}   {/* im Kasten-Abschnitt, damit der Kopf beim Scrollen oben bleibt (sticky) */}
            </div>
          );
          return (
            <>
              {!schulOhneOrdner && renderSlotKopf(true)}
              {!schulOhneOrdner && renderSlotInfo(true)}   {/* 449: immer – ersetzt die frühere Kopfzeile „Lernfortschritt“ der Statistik */}
              <div ref={slotContainerRef} style={{overflow:'clip', paddingTop: slotSektionAufgeklappt ? 12 : 0, paddingBottom: slotSektionAufgeklappt ? 8 : 0}}>
                {slotSektionAufgeklappt && (<>
                  {auswahlListen ? <div style={{margin:"0 16px"}}>{listenNavi()}</div> : ordnerNavi({margin:"0 16px 8px"}, true)}
                  {auswahlListen ? <div style={{margin:"0 16px"}}>{sichtbareListen.length === 0 && listenOrdner.length === 0
                    ? <div className="leer"><div className="leer-text">Noch keine Listen vorhanden.</div></div> : renderListenRaster()}</div>
                    : renderSlotBereiche(null, ladeSlotStatistik, statistikAktiverSlot, 16)}
                </>)}
              </div>
            </>
          );
        })()}

        {/* 294: Statistik ohne eigene Listen-/Vokabel-Auswahl – gewählt wird oben in der Auswahl (Quiz | 📋 Listen) */}

        {/* ── Statistik: Inhalte ── */}
        {tab === "statistik" && !slotSektionAufgeklappt && statistikVollbild && StatistikTab(app)}   {/* 332: offen nur die Auswahl */}
        {tab === "einstellungen" && (EinstellungenTab(app))}
      </div>

      {/* ── Modals (global) ── */}
      {inGruppe && DialogInGruppe(app)}
      {erstellenFenster && DialogErstellenFenster(app)}
      {schulFenster && SchulAufgabeFenster(app)}
      {anordnen && (() => { const st = anordnen;   // 392: Listenansicht – Spalten und Anordnung vormerken, OK übernimmt
        const modi = [["auto", "Automatisch"], ["luecken", "Frei"], ...(FREI_ANGEBOTEN ? [["frei", "Mit Lücken"]] : [])];
        return (
        <div className="overlay" onClick={() => setAnordnen(null)}>
          <div className="modal" data-anordnen-dialog data-listenansicht onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Listenansicht{st.ordner ? ` – „${((st.art === "liste" ? listenOrdner : slots.ordner) || []).find(o => o.id === st.ordner)?.name || ""}“` : ""}</div>
            {ebenenWahl(st, setAnordnen)}
            <div className="inp-label" style={{margin:"0 0 4px"}}>Spalten</div>
            <div className="toggle-btn" data-spalten-wahl-feld style={{display:"flex", width:"100%", marginBottom:12}}>
              {Array.from({ length: RASTER_MAX_SPALTEN }, (_, i) => i + 1).map(n => (
                <button key={n} className={`toggle-opt${st.spalten === n ? " aktiv" : ""}`} data-spalten-wahl={n} data-spalten-aktiv={st.spalten === n ? "" : undefined} style={{flex:1}}
                  onClick={() => setAnordnen(x => x && { ...x, spalten: n })}
                  {...tt(`${n} Spalte${n > 1 ? "n" : ""} – gilt nach OK`)}>{n}</button>
              ))}
            </div>
            <div className="inp-label" style={{margin:"0 0 4px"}}>Anordnung</div>
            <div className="toggle-btn" data-anordnung-modus={st.modus} style={{display:"flex", width:"100%", marginBottom:8}}>
              {modi.map(([m, text]) => (
                <button key={m} className={`toggle-opt${st.modus === m ? " aktiv" : ""}`} data-modus-wahl={m} style={{flex:1}}
                  onClick={() => setAnordnen(x => x && { ...x, modus: m })}
                  {...tt(m === "auto" ? "Automatisch – lückenlos nach Name, Datum oder Lernstand sortiert; Neues sortiert sich ein. Ziehst du eine Kachel woandershin, wechselt die Ebene von selbst zu „Frei“"
                    : m === "luecken" ? "Frei – deine eigene Reihenfolge: gezogene Kacheln landen genau dort, die übrigen rücken nach; Lücken schließen sich immer, Neues kommt ans Ende"
                    : "Mit Lücken – jede Kachel behält ihren eigenen Platz, auch mit Lücken dazwischen")}>{text}</button>
              ))}
            </div>
            {st.modus === "auto" && (
            <div style={{display:"flex", flexDirection:"column", gap:6}}>
              {[["name", "Nach Name", "A–Z, Zahlen der Reihe nach (A1-02 vor A1-10)"], ["datum", "Nach Datum", "neueste zuerst"],
                ["lernstand", "Nach Lernstand", "am meisten gelernt zuerst (Stand von jetzt)"]].map(([k, titel, sub]) => (
                <button key={k} className={`neue-session-wahl${st.sort === k ? " gewaehlt" : ""}`} data-anordnen={k} data-anordnen-aktiv={st.sort === k ? "" : undefined}
                  onClick={() => setAnordnen(x => x && { ...x, sort: k })}
                  {...tt(`${titel} – Ordner zuerst, spaltenweise von oben nach unten; bleibt so sortiert (gilt nach OK)`)}>
                  <b>{titel}</b><span>{sub}</span>
                </button>
              ))}
            </div>)}
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setAnordnen(null)} {...tt("Schließen, ohne etwas zu ändern")}>Abbrechen</button>
              <button className="btn btn-primary" data-listenansicht-ok onClick={() => ordneAn(st.art, st.ordner, st.modus === "auto" ? st.sort || "name" : st.modus, !!st.alle, st.spalten)}
                {...tt(st.alle ? "Spalten und Anordnung für alle Ebenen übernehmen" : "Spalten und Anordnung für diese Ebene übernehmen")}>OK</button>
            </div>
          </div>
        </div>); })()}
      {spaltenWahl && (
        <div className="overlay" onClick={() => setSpaltenWahl(null)}>
          <div className="modal" data-spalten-dialog onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Spalten{spaltenWahl.ordner ? ` in „${((spaltenWahl.art === "liste" ? listenOrdner : slots.ordner) || []).find(o => o.id === spaltenWahl.ordner)?.name || ""}“` : ""}</div>
            {ebenenWahl(spaltenWahl, setSpaltenWahl)}
            <div className="toggle-btn" data-wahl-bereich style={{display:"flex", width:"100%"}}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} className={`toggle-opt${!spaltenWahl.alle && minSpalten(spaltenWahl.art, spaltenWahl.ordner) === n ? " aktiv" : ""}`} data-spalten-wahl={n} style={{flex:1}}
                  onClick={() => { setzeMinSpalten(spaltenWahl.art, spaltenWahl.ordner, n, !!spaltenWahl.alle); setSpaltenWahl(null); }}
                  {...tt(`Mindestens ${n} Spalte${n > 1 ? "n" : ""} – belegte Spalten können mehr ergeben`)}>{n}</button>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setSpaltenWahl(null)} {...tt("Schließen, ohne etwas zu ändern")}>Abbrechen</button>
            </div>
          </div>
        </div>
      )}
      {ordnerUmbenennen && (
        <div className="overlay" onClick={() => setOrdnerUmbenennen(null)}>
          <div className="modal" data-ordner-umbenennen onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Ordner umbenennen</div>
            <input className="inp" data-ordner-name-feld value={ordnerUmbenennen.name} autoFocus
              onChange={e => setOrdnerUmbenennen(o => ({ ...o, name: e.target.value }))}
              onKeyDown={e => { if (e.key === "Enter") (ordnerUmbenennen.art === "liste" ? benenneListenOrdnerUm : benenneOrdnerUm)(ordnerUmbenennen.id, ordnerUmbenennen.name); }}
              {...ttFeld("Neuer Name des Ordners")} />
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setOrdnerUmbenennen(null)} {...tt("Schließen, ohne etwas zu ändern")}>Abbrechen</button>
              <button className="btn btn-primary" data-ordner-umbenennen-ok onClick={() => (ordnerUmbenennen.art === "liste" ? benenneListenOrdnerUm : benenneOrdnerUm)(ordnerUmbenennen.id, ordnerUmbenennen.name)} {...tt("Neuen Namen speichern")}>Speichern</button>
            </div>
          </div>
        </div>
      )}
      {modal === "neue-session" && (
        DialogNeueSession(app)
      )}
      {modal === "neue-liste" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Neue Liste anlegen</div>
            <label className="inp-label">Name der Liste</label>
            <input {...ttFeld("Name der neuen Liste")} className="inp" placeholder="z.B. Irregular Verbs, Unit 5" value={modalInput} autoFocus
              onChange={e => { setModalInput(e.target.value); setModalFehler(""); }}
              onKeyDown={e => e.key === "Enter" && erstelleListe()} />
            {modalFehler && <div className="fehler">{modalFehler}</div>}
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu ändern")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Neue leere Liste anlegen")} className="btn btn-primary" onClick={erstelleListe}>Erstellen</button>
            </div>
          </div>
        </div>
      )}
      {modal === "umbenennen" && (aktiveListe || listeMenueId) && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Liste umbenennen</div>
            <label className="inp-label">Neuer Name</label>
            <input {...ttFeld("Neuer Name der Liste")} className="inp" value={modalInput} autoFocus
              onChange={e => { setModalInput(e.target.value); setModalFehler(""); }}
              onKeyDown={e => e.key === "Enter" && umbenennen()} />
            {modalFehler && <div className="fehler">{modalFehler}</div>}
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu ändern")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Neuen Namen speichern")} className="btn btn-primary" onClick={umbenennen}>Speichern</button>
            </div>
          </div>
        </div>
      )}
      {modal === "liste-zuruecksetzen" && listeMenueId && DialogListeZuruecksetzen(app)}
      {modal === "liste-duplizieren" && listeMenueId && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Liste duplizieren</div>
            <label className="inp-label">Name der Kopie</label>
            <input {...ttFeld("Name der neuen Liste")} className="inp" value={modalInput} autoFocus
              onChange={e => { setModalInput(e.target.value); setModalFehler(""); }}
              onKeyDown={e => e.key === "Enter" && dupliziereListe()} />
            <div style={{fontSize:"0.78rem", color:"var(--text2)", marginTop:6}}>Die Kopie enthält alle Vokabeln und Spalten – die Lernstände beginnen neu.</div>
            {modalFehler && <div className="fehler">{modalFehler}</div>}
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu ändern")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Kopie der Liste anlegen")} className="btn btn-primary" onClick={dupliziereListe}>Duplizieren</button>
            </div>
          </div>
        </div>
      )}
      {modal === "spalte-umbenennen" && aktiveListe && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Spalte umbenennen</div>
            <div style={{fontSize:"0.82rem", color:"var(--text2)", marginBottom:12}}>Typ: {editSpalteTyp}</div>
            <label className="inp-label">Name</label>
            <input {...ttFeld("Neuer Name der Spalte")} className="inp" value={modalInput} autoFocus
              onChange={e => setModalInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && speichereSpaltenname()} />
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu ändern")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Spaltennamen speichern")} className="btn btn-primary" onClick={speichereSpaltenname}>Speichern</button>
            </div>
          </div>
        </div>
      )}
      {renderVokabelEditor()}
      {gruppenQuiz && (
        <div className="overlay" onClick={() => setGruppenQuiz(null)}>
          <div className="modal" data-gruppen-quiz onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Quiz starten?</div>
            <p style={{fontSize:"0.9rem", color:"var(--text2)", lineHeight:1.5}}>
              {gruppenQuiz.ids.length} Vokabel{gruppenQuiz.ids.length !== 1 ? "n" : ""} aus „{gruppenQuiz.name}“
              ({STATISTIK_ARTEN.find(([a]) => a === gruppenQuiz.art)?.[1]}), schlechteste zuerst.
              {gruppenQuizPasst(gruppenQuiz)
                ? <> Einmalige Runde: {aktiverSlot ? <>„{getSlotEintrag(aktiverSlot.typ, aktiverSlot.id)?.name || "Auswahl"}“</> : "deine Quiz-Auswahl"} und des Quiz-Fortschritt bleiben erhalten, die Scores verbessern sich.</>
                : <> Spalten und Abfrage-Modus wie im Quiz eingestellt; {quizAbfrageArt !== gruppenQuiz.art ? "Abfrageart und Quiz-Auswahl werden" : "die Quiz-Auswahl wird"} dafür umgestellt{aktiverSlot ? ", die gewählte Konfiguration wird gelöst" : ""}.</>}
            </p>
            <div className="modal-actions">
              <button {...tt("Schließen, ohne ein Quiz zu starten")} className="btn btn-ghost" onClick={() => setGruppenQuiz(null)}>Abbrechen</button>
              <button {...tt("Quiz mit diesen Vokabeln starten")} className="btn btn-primary" onClick={() => starteGruppenQuiz(gruppenQuiz)}>Starten</button>
            </div>
          </div>
        </div>
      )}
      {modal === "vokabel-loeschen" && bearbeiteVokabel && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Vokabel löschen?</div>
            <p style={{fontSize:"0.9rem", color:"var(--text2)", lineHeight:1.5}}>
              Diese Vokabel wird dauerhaft gelöscht. Der Lernfortschritt geht dabei verloren.
            </p>
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu ändern")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Vokabel endgültig löschen")} className="btn btn-danger" onClick={() => loescheVokabel(bearbeiteVokabel.id)}>Löschen</button>
            </div>
          </div>
        </div>
      )}
      {modal === "liste-zusammenfuehren" && aktiveListe && DialogListeZusammenfuehren(app)}
      {modal === "slot-speichern" && DialogSlotSpeichern(app)}
      {slotUmbenennen && DialogSlotUmbenennen(app)}
      {auswahlLoeschen && (() => {
        const { art, ids } = auswahlLoeschen;
        const namen = ids.map(id => art === "slot" ? getSlotEintrag("gespeichert", id)?.name : listenIndex.find(l => l.id === id)?.name).filter(Boolean);
        const komplett = !!auswahlLoeschen.komplett;   // 423: Ordner samt Inhalt
        const ordnerN = komplett ? 0 : auswahlLoeschen.ordner?.length || 0;   // 234: ausgewählte Ordner werden nur aufgelöst
        const was = art === "slot" ? (ids.length === 1 ? "Konfiguration" : "Konfigurationen") : (ids.length === 1 ? "Liste" : "Listen");
        return (
          <div className="overlay" onClick={() => setAuswahlLoeschen(null)}>
            <div className="modal" data-auswahl-loeschen={art} onClick={e => e.stopPropagation()}>
              <div className="modal-titel">{komplett ? `Ordner „${auswahlLoeschen.name}“ mit Inhalt löschen?` : `${ids.length} ${was} löschen?`}</div>
              {komplett && <p style={{fontSize:"0.9rem", color:"var(--text)", lineHeight:1.5, margin:"0 0 8px"}} data-ordner-komplett={ids.length}>
                {ids.length ? `${ids.length} ${art === "slot" ? "Quiz" : ids.length === 1 ? "Liste" : "Listen"}${auswahlLoeschen.unterN ? ` und ${auswahlLoeschen.unterN} Unterordner` : ""} werden mit gelöscht:` : auswahlLoeschen.unterN ? `${auswahlLoeschen.unterN} leere Unterordner werden mit gelöscht.` : ""}</p>}
              <p style={{fontSize:"0.9rem", color:"var(--text)", lineHeight:1.5, margin:"0 0 8px"}} data-auswahl-namen>{namen.map(n => `„${n}“`).join(", ")}</p>
              {ordnerN > 0 && <p style={{fontSize:"0.85rem", color:"var(--text2)", lineHeight:1.5, margin:"0 0 8px"}} data-ordner-aufloesen={ordnerN}>{ordnerN} Ordner {ordnerN === 1 ? "wird" : "werden"} nur aufgelöst – ihr Inhalt bleibt.</p>}
              <p style={{fontSize:"0.85rem", color:"var(--text2)", lineHeight:1.5}}>
                {art === "slot" ? "Gespeicherte Einstellungen, Quiz- und Lernfortschritt dieser Einträge gehen verloren. Die Listen und Scores bleiben."
                  : "Alle Vokabeln und Scores dieser Listen werden dauerhaft gelöscht. Das kann nicht rückgängig gemacht werden."}
              </p>
              {art === "liste" && (
                <button className="btn btn-ghost btn-sm" style={{marginBottom:10}} onClick={() => { setAuswahlLoeschen(null); sichereAlles(); }}
                  {...tt("Erst alles in einer Datei sichern; danach kannst du die Auswahl wieder lang drücken und löschen")}>💾 Vorher sichern</button>
              )}
              <div className="modal-actions">
                <button {...tt("Schließen, ohne etwas zu löschen")} className="btn btn-ghost" onClick={() => setAuswahlLoeschen(null)}>Abbrechen</button>
                <button {...tt(komplett ? "Ordner mit seinem ganzen Inhalt endgültig löschen" : `${ids.length} ${was} endgültig löschen`)} className="btn btn-danger" data-auswahl-loeschen-ok onClick={loescheAuswahl}>Löschen</button>
              </div>
            </div>
          </div>
        );
      })()}
      {loescheSlotNr !== null && (
        <div className="overlay" onClick={() => setLoescheSlotNr(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Slot löschen?</div>
            <p style={{fontSize:"0.9rem", color:"var(--text2)", lineHeight:1.5}}>
              {`"${getSlotEintrag(loescheSlotNr.typ, loescheSlotNr.id)?.name || 'Dieser Eintrag'}" wird dauerhaft gelöscht.`}
              {Object.keys(slotSFAlle(getSlotEintrag(loescheSlotNr.typ, loescheSlotNr.id))).length > 0 ? " Der Quiz-Fortschritt geht verloren." : ""}
            </p>
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu löschen")} className="btn btn-ghost" onClick={() => setLoescheSlotNr(null)}>Abbrechen</button>
              <button {...tt("Eintrag endgültig löschen")} className="btn btn-danger" onClick={() => loescheSlotEintrag(loescheSlotNr.typ, loescheSlotNr.id)}>Löschen</button>
            </div>
          </div>
        </div>
      )}
      {gruppenAenderungsDialog && aktiverSlot?.typ === 'gespeichert' && DialogGruppenAenderungsDialog(app)}
      {sessionUeberschreibenModal && (
        <div className="overlay" onClick={() => setSessionUeberschreibenModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Quiz überschreiben?</div>
            <p style={{fontSize:"0.9rem", color:"var(--text2)", lineHeight:1.5}}>
              Es gibt bereits ein aktives Quiz mit einer anderen Konfiguration. Soll diese überschrieben werden?
            </p>
            <div className="modal-actions">
              <button {...tt("Schließen, ohne zu starten")} className="btn btn-ghost" onClick={() => setSessionUeberschreibenModal(false)}>Abbrechen</button>
              <button {...tt("Bisherige Quiz verwerfen und neu beginnen")} className="btn btn-primary" onClick={() => { setSessionUeberschreibenModal(false); starteQuiz(true); }}>Neu starten</button>
            </div>
          </div>
        </div>
      )}
      {modal === "lernen-einst" && DialogLernenEinst(app)}
      {modal === "stufen-regeln" && (
        DialogStufenRegeln(app)
      )}
      {modal === "klammern" && aktiveListe && DialogKlammern(app)}
      {modal === "schema-umbenennen" && schemaMenueId && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Farbschema umbenennen</div>
            <input {...ttFeld("Neuer Name des Farbschemas")} className="inp" value={modalInput} autoFocus
              onChange={e => { setModalInput(e.target.value); setModalFehler(""); }} />
            {modalFehler && <div className="fehler">{modalFehler}</div>}
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu ändern")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Neuen Namen speichern")} className="btn btn-primary" onClick={() => {
                const name = modalInput.trim();
                if (!name) { setModalFehler("Bitte einen Namen eingeben."); return; }
                if ([...FARB_VORLAGEN, ...eigeneSchemata].some(x => x.id !== schemaMenueId && x.name.toLowerCase() === name.toLowerCase())) { setModalFehler("Name bereits vorhanden."); return; }
                aendereEigenesSchema(schemaMenueId, () => ({ name })); setModal(null); setSchemaMenueId(null);
              }}>Speichern</button>
            </div>
          </div>
        </div>
      )}
      {modal === "schema-loeschen" && schemaMenueId && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Farbschema löschen?</div>
            <p style={{fontSize:"0.9rem", color:"var(--text2)", lineHeight:1.5}}>„{eigeneSchemata.find(x => x.id === schemaMenueId)?.name}“ wird gelöscht. Ist es gerade gewählt, gilt danach wieder „Natur“.</p>
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu löschen")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Farbschema endgültig löschen")} className="btn btn-danger" onClick={() => loescheSchema(schemaMenueId)}>Löschen</button>
            </div>
          </div>
        </div>
      )}
      {modal === "loeschen" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-titel">Liste löschen?</div>
            <p style={{fontSize:"0.9rem", color:"var(--text2)", lineHeight:1.5}}>
              {listeMenueId ? <>„{listenIndex.find(l => l.id === listeMenueId)?.name}“ wird</> : "Diese Liste wird"} dauerhaft gelöscht. Das kann nicht rückgängig gemacht werden.
            </p>
            <div className="modal-actions">
              <button {...tt("Schließen, ohne etwas zu löschen")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Liste mit allen Vokabeln endgültig löschen")} className="btn btn-danger" onClick={loeschen}>Löschen</button>
            </div>
          </div>
        </div>
      )}
      {modal === "json-export" && jsonExportIds && (
        DialogJsonExport(app)
      )}

      {modal === "saetze" && satzFenster && DialogSaetze(app)}
      {modal === "synonyme" && synFenster && DialogSynonyme(app)}
      {modal === "stimmen-hilfe" && DialogStimmenHilfe(app)}
      {modal === "kopier-export" && kopierExportIds && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" data-kopier-export onClick={e => e.stopPropagation()}>
            <div className="modal-titel">📤 Exportieren</div>
            {renderExportArtWahl(kopierExportIds, "kopieren")}
            <div className="modal-actions">
              <button {...tt("Schließen, ohne zu kopieren")} className="btn btn-ghost" onClick={() => setModal(null)}>Abbrechen</button>
              <button {...tt("Vokabeln als Text in die Zwischenablage kopieren")} className="btn btn-primary" data-kopier-export-ok
                onClick={async () => { await kopiereListen(kopierExportIds); setTimeout(() => setModal(m => m === "kopier-export" ? null : m), 800); }}>
                {exportKopiert ? "✓ Kopiert" : "📋 Kopieren"}</button>
            </div>
          </div>
        </div>
      )}
      {modal === "datei-export" && dateiExport && (
        <div className="overlay" onClick={() => { setModal(null); setDateiExport(null); }}>
          <div className="modal" data-datei-export={dateiExport.art} onClick={e => e.stopPropagation()}>
            <div className="modal-titel">{dateiExport.art === "sicherung" ? "Alles sichern" : "📤 Exportieren"}</div>
            {dateiExport.art === "sicherung"
              ? <p style={{fontSize:"0.85rem", color:"var(--text2)", marginBottom:14}}>Listen mit Scores, Einstellungen, Farben und gespeicherte Quiz in einer Datei.</p>
              : renderExportArtWahl(dateiExport.ids, "txt")}
            {renderExportNamensFeld(bestaetigeDateiExport)}
            <div className="modal-actions">
              <button {...tt("Schließen, ohne zu speichern")} className="btn btn-ghost" onClick={() => { setModal(null); setDateiExport(null); }}>Abbrechen</button>
              <button {...tt(dateiExport.art === "sicherung" ? "Sicherungsdatei mit diesem Namen erstellen" : "TXT-Datei mit diesem Namen erstellen")} className="btn btn-primary" data-datei-export-ok
                onClick={bestaetigeDateiExport}>{dateiExport.art === "sicherung" ? "Sichern" : "Exportieren"}</button>
            </div>
          </div>
        </div>
      )}

      {rueckgaengig && (
        <button data-rueckgaengig data-auswahl-durchlass {...tt("Das letzte Verschieben zurücknehmen – verschwindet mit der nächsten Berührung")}
          onClick={macheRueckgaengig}
          style={{position:"fixed", right:16, bottom:"calc(var(--tafel-platz, 0px) + 16px)", zIndex:10002,
            background:"var(--haupt)", color:"var(--auf-haupt)", border:"none", borderRadius:22, padding:"10px 16px",
            fontSize:"0.9rem", fontWeight:700, fontFamily:"inherit", boxShadow:"0 4px 16px rgba(0,0,0,0.3)", cursor:"pointer", whiteSpace:"nowrap"}}>
          ↶ Rückgängig
        </button>
      )}
    </>
  );
}
