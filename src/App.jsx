import { useState, useEffect, useRef, useMemo, Fragment } from "react";
import { createPortal } from "react-dom";
import { GRUPPE, gruppe, zeigeInfo, schliesseInfo, schalteInfoModus, setzeFarbeImMenue } from "./infoEreignisse.js";
import { F, FARB_BASIS, FARB_ROLLEN, FLAECHEN, STUFE_VON, TEXT_FLAECHEN, flaecheVon, flaechenRegeln, kontrast, kontrastText, FARB_VORLAGEN, TEIL_EIGENSCHAFT, elementCSS, elementName, elementSchluessel, farbVariablen, farbeZuHex, farbenAus, fv, hervorgehoben, mische, mitFestenSchriften, schemaVon, setzeSystemLeiste, teilName, zufallsFarben, setzeF } from "./farben.js";
import { SPALTEN_TAG, dateiVorschau, findeJsonListen, generiereExportText, generierePrompt, istBinaer, parseKolumne, parseKopfZeile, parseZeile } from "./importexport.js";
import { FarbRad, GelerntSterne, IcoBack, IcoCollapse, IcoDown, IcoExpand, IcoPencil, IcoSpk, IcoSpkOn, IcoUp, IcoX, MiniKreis } from "./komponenten.jsx";
import { quizMenge } from "./logik/quizMenge.js";
import { ABFRAGE_ART_NAMEN, AKZENTE_FUER_LISTE, AKZENT_HINWEIS, AKZENT_OHNE_ANTEILE, ANTWORT_MODUS_NAMEN, ART_KURZ, BLITZ_SEKUNDEN, FAELLIG_ANTEIL_WAHL, FESTES_ZEICHEN, FORTSCHRITT_BALKEN, GELERNT_SCHWELLE, GRUPPE_BALKEN, LERNEN_STANDARD, LERNEN_TIPPEN, LIGATUR_TEILE, MAX_STUFE, MC_FEHLKLICK_HINWEIS, MODI_REIHENFOLGE, PAKET_ALLE, QUIZ_ARTEN, REKORDE_KEY, SATZ_ARTEN, SATZ_CACHE, SCORE_FELD, STANDARD_ABFRAGE_ZIEL, STANDARD_ANTWORT_GEWICHTE, STANDARD_ANTWORT_MODUS, STANDARD_MAX_SCORE, STANDARD_PAKET_GROESSE, STANDARD_REIHENFOLGE, STANDARD_SESSION_MODUS, STANDARD_UNBEANTWORTET_ZUERST, START_TEXT, STATISTIK_ARTEN, STUFEN_REGELN, WIEDERHOL_TAGE_WAHL, ZUORDNUNG_FARBEN, ZUORDNUNG_SEKUNDEN, ZUORDNUNG_ZEITEN, ZUORDNUNG_ZEITFAKTOR, akzentKacheln, akzentOhneAnteil, akzentVarianten, alternativen, antwortSpaltenFuer, antwortStatus, artBereinigt, artFelderAus, artVonKonfig, artikelInfo, berechneDiktatScore, berechneNeuenScore, clampScore, diktatHint, ersteAlt, faelligAnteil, gelerntScore, generiereButtons, getQuizFeedback, gewichtetWaehlen, hatAkzentWort, hatAkzente, heuteAbgefragt, heuteAnteil, hinweiseAus, istFaellig, istMC, istRichtigeAntwort, istRichtigeEinzeln, istRunde, jubelText, lernLesezeit, lernProzent, loeseSpaltenModusAuf, lueckenPositionen, mischeFaellige, mitHinweis, modiVon, modusErlaubt, negativUmstellen, nrText, ohneAkzent, ohneHinweis, ordneVokabeln, puzzleKacheln, satzFuer, schalterGruppe, scoreSymbole, slotKonfigArt, slotSFAlle, speichereAkzentScore, speichereDiktatScore, speichereScore, standardArtEinstellungen, statistikSicht, stufenRegeln, stufenUmstellen, tagesSperre, umbruch, vokSprache, wiederholTage, zufallMitSeed, zuordnungEinst, setzeAKZENTE_FUER_LISTE, setzeANTWORT_GEWICHTE, imFilter, LERN_GRUPPEN, LERN_GRUPPEN_NAMEN, zuLernenAnzahl, langStufeVon, nurArtikel } from "./quiz.jsx";
import { ansichtVon, anzeigeReihe, ebeneNachReihe, reiheEinsetzen, FREI_ANGEBOTEN, RASTER_MAX_SPALTEN, AUFTEILEN_GROESSEN, GRUPPE_VERWEILEN_MS, haltenHaptik, KACHEL_WAEHLEN_MS, KACHEL_ZIEHEN_MS, KACHEL_LASSO_FREI, MISCH_ARTEN, ORDNER_KNOPF, ORDNER_TIEFE_MAX, RASTER_FREI_ZEILEN, SUCHE_LEER, SUCH_SPALTEN, aufteilenGruppen, ebeneVon, ebenenSpalten, eintraegeImOrdner, gruppenName, nachPlatz, legeInOrdner, loeseOrdnerDaten, nachOrdnerBaum, nameVergleich, neuerOrdnerIn, ordneEbeneAn, ordneRaster, ordnerBereinigen, ordnerPasst, ordnerPfad, ordnerUnter, platziereGruppe, belegteZeilen, rasterGroesse, setzeEbene, sucheVokabeln, zahlDe, zielUnter } from "./raster.js";
import { SATZ_ANZAHLEN, SATZ_BEGLEITSATZ, SATZ_PORTION, istSynonymSpalte, listenInhalt, saetzeAusAntwort, saetzeLaden, saetzeSpeichern, satzPrompt, satzStandAlle, synPrompt, synonymeAus, synonymeAusAntwort } from "./saetze.js";
import { APP_VERSION, BLITZ_MS, SICHERUNG_TAGE, SICHERUNG_TAG_MS, SK, SLOT_ZU_VERZOEGERUNG, TYPEN, WAHL_ZU_MS, defaultEinstellungen, defaultSlots, ergaenzeSpalten, erstelleSicherung, formatDatum, formatSlotDatum, formatTag, istSicherung, leseDateiAlsText, listenAusSicherung, lsDel, lsGet, lsSet, neueListeObjekt, neuerSlotId, splitInSeiten, stelleSicherungWiederHer, lsLesen } from "./speicher.js";
import { SPRACHEN, SPRACH_KUERZEL, mitKuerzel, sprachKuerzelFuer, STIMMEN_PROBE, STIMMEN_WAHL, aeusserung, aktiveStimmen, erkenneSprache, gewaehlteStimme, listeSprache, naechsteStimme, normLang, setzeStimmenWahl, spalteLang, sprachInfo, sprich, sprichAuto, stimmeFuer, stimmeGeschlecht, stimmenFuerSprache, stimmenVarianten, varianteText, vorleseTeile } from "./sprache.js";
import { CSS, CSS_BASIS, setzeCSS } from "./stil.js";
import { ImportAnsicht } from "./bereiche/ImportAnsicht.jsx";
import { QuizTab } from "./bereiche/QuizTab.jsx";
import { ListeDetail } from "./bereiche/ListeDetail.jsx";
import { StatistikTab } from "./bereiche/StatistikTab.jsx";
import { EinstellungenTab } from "./bereiche/EinstellungenTab.jsx";
import { LernenAnsicht } from "./bereiche/LernenAnsicht.jsx";
import { DiktatAnsicht } from "./bereiche/DiktatAnsicht.jsx";
import { AbfrageAnsicht } from "./bereiche/AbfrageAnsicht.jsx";
import { renderAufteilenKasten as renderAufteilenKastenTeil, renderExportArtWahl as renderExportArtWahlTeil, renderKopfFortschritt as renderKopfFortschrittTeil, renderPaketLeiste as renderPaketLeisteTeil, renderLernBilanz as renderLernBilanzTeil, renderMiniKreise as renderMiniKreiseTeil, renderModusKnoepfe as renderModusKnoepfeTeil, renderRueckblick as renderRueckblickTeil, renderRundenErgebnis as renderRundenErgebnisTeil, renderSessionAuswertung as renderSessionAuswertungTeil, renderSuchleiste as renderSuchleisteTeil, renderVokabelEditor as renderVokabelEditorTeil } from "./bereiche/teile.jsx";
import { gruppenKurz as gruppenKurzTeil, listeOeffnenKopf as listeOeffnenKopfTeil, listenWahlKopf as listenWahlKopfTeil, renderListeInfo as renderListeInfoTeil, renderSlotInfo as renderSlotInfoTeil, renderSlotKopf as renderSlotKopfTeil, renderVollbildKopf as renderVollbildKopfTeil } from "./bereiche/koepfe.jsx";
import { renderFarbschemata as renderFarbschemataTeil } from "./bereiche/farbenAnsicht.jsx";
import { auswahlOrdnerZelle as auswahlOrdnerZelleTeil, listenAuswahlPfad as listenAuswahlPfadTeil, listenNavi as listenNaviTeil, listenRasterPlaetze as listenRasterPlaetzeTeil, ordnerNavi as ordnerNaviTeil, pfadTeile as pfadTeileTeil, quizListenUmschalter as quizListenUmschalterTeil, renderListenRaster as renderListenRasterTeil, renderSlotBereiche as renderSlotBereicheTeil, wahlLeiste as wahlLeisteTeil, schalterRaster as schalterRasterTeil } from "./bereiche/kacheln.jsx";
import { DialogErstellenFenster, DialogGruppenAenderungsDialog, DialogInGruppe, DialogJsonExport, DialogKlammern, DialogLernenEinst, DialogListeZuruecksetzen, DialogListeZusammenfuehren, DialogNeueSession, DialogSaetze, DialogSlotSpeichern, DialogSlotUmbenennen, DialogStimmenHilfe, DialogStufenRegeln, DialogSynonyme, DialogVorlesen, KiPromptAnsicht } from "./bereiche/dialoge.jsx";
import { ordneAn as ordneAnTeil, setzeMinSpalten as setzeMinSpaltenTeil, tt as ttTeil, ttFeld as ttFeldTeil, wechsleStimme as wechsleStimmeTeil } from "./logik/allgemein.jsx";
import { auswahlTafel as auswahlTafelTeil, benenneListenOrdnerUm as benenneListenOrdnerUmTeil, dupliziereListe as dupliziereListeTeil, erstelleListe as erstelleListeTeil, gruppiereListen as gruppiereListenTeil, importOrdnerWahl as importOrdnerWahlTeil, importZielOrdner as importZielOrdnerTeil, legeGezogenAb as legeGezogenAbTeil, listenKopieName as listenKopieNameTeil, listenOrdnerDaten as listenOrdnerDatenTeil, loeschen as loeschenTeil, loeseListenOrdnerAuf as loeseListenOrdnerAufTeil, loescheListenOrdnerKomplett as loescheListenOrdnerKomplettTeil, oeffneModal as oeffneModalTeil, oeffneSynFenster as oeffneSynFensterTeil, setzeListeZurueck as setzeListeZurueckTeil, setzeListenSprache as setzeListenSpracheTeil, setzeSpaltenArt as setzeSpaltenArtTeil, speichereEinst as speichereEinstTeil, speichereIndex as speichereIndexTeil, speichereSpaltenname as speichereSpaltennameTeil, synPortion as synPortionTeil, synZiel as synZielTeil, uebernehmeSynonyme as uebernehmeSynonymeTeil, umbenennen as umbenennenTeil, verweilGeht as verweilGehtTeil, wechsleSprache as wechsleSpracheTeil, zeigeAuswahlTafel as zeigeAuswahlTafelTeil } from "./logik/listen.jsx";
import { fuehreListenZusammen as fuehreListenZusammenTeil, loescheVokabel as loescheVokabelTeil, nimmVokabelHeraus as nimmVokabelHerausTeil, setzeMarkiert as setzeMarkiertTeil, markiereVokabel as markiereVokabelTeil, entferneMarkierungen as entferneMarkierungenTeil, schliesseVokabelBearbeiten as schliesseVokabelBearbeitenTeil, setzeHerausgenommen as setzeHerausgenommenTeil, speichereVokabelBearbeitung as speichereVokabelBearbeitungTeil } from "./logik/vokabeln.jsx";
import { bestaetigeDateiExport as bestaetigeDateiExportTeil, exportStandardName as exportStandardNameTeil, generiereKombiniertenExport as generiereKombiniertenExportTeil, gruppenQuizPasst as gruppenQuizPasstTeil, handleTabWechsel as handleTabWechselTeil, kopiereListen as kopiereListenTeil, oeffneDateiExport as oeffneDateiExportTeil, starteGruppenQuiz as starteGruppenQuizTeil, teileAlsDatei as teileAlsDateiTeil } from "./logik/export.jsx";
import { analysiereImport as analysiereImportTeil, autoMappeKolumnen as autoMappeKolumnenTeil, bestaetigeWiederherstellen as bestaetigeWiederherstellenTeil, exportiereAlsJson as exportiereAlsJsonTeil, exportiereAlsJsonBestaetigt as exportiereAlsJsonBestaetigtTeil, fuehreImportDurch as fuehreImportDurchTeil, getBestehendZielOptionen as getBestehendZielOptionenTeil, getBestehendeListe as getBestehendeListeTeil, importiereAlleListen as importiereAlleListenTeil, importiereAusJsonDaten as importiereAusJsonDatenTeil, ladeSicherungsDatei as ladeSicherungsDateiTeil, resetImport as resetImportTeil, schalteEinstBereich as schalteEinstBereichTeil, setzeMapping as setzeMappingTeil, sichereAlles as sichereAllesTeil, speichereSicherung as speichereSicherungTeil } from "./logik/import.jsx";
import { aendereListenEintrag as aendereListenEintragTeil, aktiviereSlotFortschritt as aktiviereSlotFortschrittTeil, aktuelleKonfiguration as aktuelleKonfigurationTeil, applyKonfiguration as applyKonfigurationTeil, artEinstellungenJetzt as artEinstellungenJetztTeil, benenneOrdnerUm as benenneOrdnerUmTeil, erstelleQuiz as erstelleQuizTeil, erstelleVerlaufEintrag as erstelleVerlaufEintragTeil, faelligeSchluessel as faelligeSchluesselTeil, getSlotEintrag as getSlotEintragTeil, getSlotsData as getSlotsDataTeil, gruppiere as gruppiereTeil, ladeFaellige as ladeFaelligeTeil, ladeSlot as ladeSlotTeil, ladeSlotStatistik as ladeSlotStatistikTeil, listeAlsQuizVorbereiten as listeAlsQuizVorbereitenTeil, loeseOrdnerAuf as loeseOrdnerAufTeil, loescheOrdnerKomplett as loescheOrdnerKomplettTeil, merkeRundeImVerlauf as merkeRundeImVerlaufTeil, rasterEinordnen as rasterEinordnenTeil, schliesseSlotsVerzoegert as schliesseSlotsVerzoegertTeil, setSlotsData as setSlotsDataTeil, setzeSlotPlaetze as setzeSlotPlaetzeTeil, speichereListenKonfig as speichereListenKonfigTeil, toggleInfoSpalte as toggleInfoSpalteTeil, toggleQuizSpalte as toggleQuizSpalteTeil, toggleSpalteRolle as toggleSpalteRolleTeil, toggleVokCheckbox as toggleVokCheckboxTeil, verschiebeInOrdner as verschiebeInOrdnerTeil, wendeArtEinstellungenAn as wendeArtEinstellungenAnTeil, zurUebersetzung as zurUebersetzungTeil } from "./logik/slots.jsx";
import { beendeLernen as beendeLernenTeil, beendeQuiz as beendeQuizTeil, benenneSlotUm as benenneSlotUmTeil, dupliziereSlot as dupliziereSlotTeil, erstAusQuiz as erstAusQuizTeil, getKombinierteListe as getKombinierteListeTeil, initQuizDefaults as initQuizDefaultsTeil, klappeUebersichtEin as klappeUebersichtEinTeil, kopieName as kopieNameTeil, legeAufteilenAn as legeAufteilenAnTeil, lernEinstellungen as lernEinstellungenTeil, lernInfoZeigen as lernInfoZeigenTeil, lernPause as lernPauseTeil, lernStandVon as lernStandVonTeil, lernenVor as lernenVorTeil, lernenWeiter as lernenWeiterTeil, lernenZurueck as lernenZurueckTeil, loescheAuswahl as loescheAuswahlTeil, loescheSessionSlot as loescheSessionSlotTeil, loescheSlotEintrag as loescheSlotEintragTeil, multiZusammenstellung as multiZusammenstellungTeil, naechstesLernPaket as naechstesLernPaketTeil, schliesseQuizBereiche as schliesseQuizBereicheTeil, sessionStandImQuiz as sessionStandImQuizTeil, setzeLernEinst as setzeLernEinstTeil, setzeLernStand as setzeLernStandTeil, setzeQuizEinstellungenZurueck as setzeQuizEinstellungenZurueckTeil, speichereAlsGespeichert as speichereAlsGespeichertTeil, starteAufteilen as starteAufteilenTeil, starteLernQuiz as starteLernQuizTeil, starteLernen as starteLernenTeil, toggleAbfrageModus as toggleAbfrageModusTeil, toggleEinstellungen as toggleEinstellungenTeil, toggleEinzelauswahl as toggleEinzelauswahlTeil, toggleQuizTabListe as toggleQuizTabListeTeil, toggleReihenfolge as toggleReihenfolgeTeil, toggleSessionBereich as toggleSessionBereichTeil, toggleSlotSektion as toggleSlotSektionTeil, ueberspeichereSession as ueberspeichereSessionTeil, updateSessionSlotFortschritt as updateSessionSlotFortschrittTeil, updateSlotSF as updateSlotSFTeil } from "./logik/lernenSessions.jsx";
import { auswahlStuecke as auswahlStueckeTeil, einListenName as einListenNameTeil, sessionAuswertungDaten as sessionAuswertungDatenTeil, sessionAuswertungSeite as sessionAuswertungSeiteTeil, sichtbarHalten as sichtbarHaltenTeil, slotNamenVorschlag as slotNamenVorschlagTeil, springeZuTreffer as springeZuTrefferTeil, sprungKnopf as sprungKnopfTeil, suchInfo as suchInfoTeil, suchMarke as suchMarkeTeil, vonBisLangDruck as vonBisLangDruckTeil, zeileImBlick as zeileImBlickTeil, zuEinstListen as zuEinstListenTeil } from "./logik/auswertung.jsx";
import { kontrastVon, lesbarkeitPruefen, mitArbeit, aendereEigenesSchema as aendereEigenesSchemaTeil, beendeFarbModus as beendeFarbModusTeil, dupliziereSchema as dupliziereSchemaTeil, entferneElementFarbe as entferneElementFarbeTeil, farbRadAbbrechen as farbRadAbbrechenTeil, farbRadAnwenden as farbRadAnwendenTeil, farbRollenBei as farbRollenBeiTeil, klammerAenderungen as klammerAenderungenTeil, loescheSchema as loescheSchemaTeil, oeffneElementFarbRad as oeffneElementFarbRadTeil, oeffneFarbRad as oeffneFarbRadTeil, starteFarbModus as starteFarbModusTeil, uebernehmeFarben as uebernehmeFarbenTeil, verschiebeKlammern as verschiebeKlammernTeil, zufallsSchema as zufallsSchemaTeil } from "./logik/farbmodus.jsx";
import { beendeMultiAuswahl as beendeMultiAuswahlTeil, brecheQuizAb as brecheQuizAbTeil, setzeQuizFort as setzeQuizFortTeil, infoEintrag as infoEintragTeil, lernstandJeArt as lernstandJeArtTeil, listenMenue as listenMenueTeil, listenWahlMenue as listenWahlMenueTeil, oeffneListeDetail as oeffneListeDetailTeil, oeffneSatzFenster as oeffneSatzFensterTeil, quizRegeln as quizRegelnTeil, satzPortion as satzPortionTeil, sessionSpeicherAktionen as sessionSpeicherAktionenTeil, uebernehmeSaetze as uebernehmeSaetzeTeil, uebernimmListe as uebernimmListeTeil, verlasseRunde as verlasseRundeTeil, zurRundenStatistik as zurRundenStatistikTeil, zurueckZumLernen as zurueckZumLernenTeil, zurueckZurStatistik as zurueckZurStatistikTeil } from "./logik/quizStart.jsx";
import { akzentFehlgriff as akzentFehlgriffTeil, akzentStand as akzentStandTeil, beendeVerzoegerung as beendeVerzoegerungTeil, begrenzeOhneAkzent as begrenzeOhneAkzentTeil, bewerteKarte as bewerteKarteTeil, brecheWiederholungAb as brecheWiederholungAbTeil, deckeKarteAuf as deckeKarteAufTeil, geheZurueck as geheZurueckTeil, getAktVok as getAktVokTeil, karteWeiter as karteWeiterTeil, klickeButton as klickeButtonTeil, memoryTippe as memoryTippeTeil, mitFlash as mitFlashTeil, mitRueckblick as mitRueckblickTeil, mitVerzoegerung as mitVerzoegerungTeil, mitZuordnungMix as mitZuordnungMixTeil, naechsteDiktatVokabel as naechsteDiktatVokabelTeil, naechsteVokabel as naechsteVokabelTeil, naechsteVokabelState as naechsteVokabelStateTeil, naechsteVokabelState0 as naechsteVokabelState0Teil, pruefeAkzente as pruefeAkzenteTeil, pruefeAntwort as pruefeAntwortTeil, pruefeDiktatAntwort as pruefeDiktatAntwortTeil, rueckblickWischen as rueckblickWischenTeil, schliesseAkzenteAb as schliesseAkzenteAbTeil, setzeAkzentVariante as setzeAkzentVarianteTeil, spaltenAbschluss as spaltenAbschlussTeil, spielBeenden as spielBeendenTeil, sprichDiktatNochmal as sprichDiktatNochmalTeil, starteWiederholung as starteWiederholungTeil, ueberspringeWeitere as ueberspringeWeitereTeil, umwerten as umwertenTeil, verteileOhneAkzent as verteileOhneAkzentTeil, waehleAkzentKachel as waehleAkzentKachelTeil, wechsleZuMC as wechsleZuMCTeil, weiterNachSpalte as weiterNachSpalteTeil, zeigeDiktatLoesung as zeigeDiktatLoesungTeil, zeigeLosung as zeigeLosungTeil, zuordnungGruppeTippe as zuordnungGruppeTippeTeil, zuordnungMixWeiter as zuordnungMixWeiterTeil, zuordnungPruefe as zuordnungPruefeTeil, zuordnungRunde as zuordnungRundeTeil, zuordnungRundeAus as zuordnungRundeAusTeil, zuordnungRundeEnde as zuordnungRundeEndeTeil, zuordnungTippe as zuordnungTippeTeil, zuordnungWerte as zuordnungWerteTeil, zuordnungZeitBis as zuordnungZeitBisTeil } from "./logik/abfrage.jsx";

// 386: heutiges Datum (Ortszeit) als „JJJJ-MM-TT“
const tagHeute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const LEERE_AUSWAHL = new Set();   // Statistik „▦ Alle Listen“: kein Bereich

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
  const [schemaBearbeiten, setSchemaBearbeiten] = useState(null);   // id des eigenen Schemas im Editor
  // Farbmodus: Farben direkt am Element ändern (Vorschau bis „Farben übernehmen“)
  const [farbModus, setFarbModus] = useState(false);
  const [tabGleiten, setTabGleiten] = useState(null);   // "links" | "rechts": Tab per Wischen gewechselt – Inhalt gleitet herein
  useEffect(() => { if (!tabGleiten) return; const x = setTimeout(() => setTabGleiten(null), 320); return () => clearTimeout(x); }, [tabGleiten]);
  const [farbVorschau, setFarbVorschau] = useState(null);           // Grundfarben während des Farbmodus
  const [elementVorschau, setElementVorschau] = useState(null);     // Element-Farben während des Farbmodus
  const [farbFeld, setFarbFeld] = useState(null);                   // {gruppen, zeit} nach langem Druck
  const [farbMarke, setFarbMarke] = useState(null);                 // Rechteck des hervorgehobenen Elements
  const [pruefung, setPruefung] = useState(null);   // 265 E: { treffer, uebernehmen } – Lesbarkeit der Seite
  const [farbName, setFarbName] = useState(null);                   // Name beim Übernehmen einer Vorlage
  const farbModusRef = useRef(false);
  const [farbRad, setFarbRad] = useState(null);
  const arbeitRef = useRef(null);   // 265: Flächen-Editor – { werte, stapel (Rückgängig), zeit }
  const [klammerZiel, setKlammerZiel] = useState("i1");                // Aufräum-Werkzeug: Ziel-Info-Spalte                     // {rolle, titel, start, basis, ziel: "vorschau"|schemaId}
  farbModusRef.current = farbModus;
  const [schemaMenueId, setSchemaMenueId] = useState(null);         // Schema für Umbenennen / Löschen
  // Farbschema: Farben je Rolle (CSS-Variablen + F für SVG); vor dem Laden der Einstellungen aus dem Speicher
  const farbSchema = schemaVon(einstellungen.farbschema || einstellungen.eigeneSchemata ? einstellungen : lsGet(SK.einstellungen, {}));
  setzeF(farbenAus(farbModus && farbVorschau ? farbVorschau : farbSchema.farben));
  setzeCSS(farbVariablen(F, farbSchema.dunkel) + CSS_BASIS + flaechenRegeln(CSS_BASIS) + elementCSS(farbModus && elementVorschau ? elementVorschau : farbSchema.elemente));
  setzeFarbeImMenue(einstellungen.farbeImMenue !== false && !farbModus);
  setzeANTWORT_GEWICHTE({ ...STANDARD_ANTWORT_GEWICHTE, ...(einstellungen.antwortGewichte || {}) });
  useEffect(() => { setzeSystemLeiste(F.leiste); });
  const [infoModus, setInfoModus] = useState("uebersicht");
  const [ansicht, setAnsicht] = useState("uebersicht");
  const [aktiveListeId, setAktiveListeId] = useState(null);
  const [aktiveListe, setAktiveListe] = useState(null);
  const [modal, setModal] = useState(null);
  const [modalInput, setModalInput] = useState("");
  const [modalFehler, setModalFehler] = useState("");
  const [jsonExportIds, setJsonExportIds] = useState(null);
  const [exportName, setExportName] = useState("");        // Dateiname im Export-Fenster (ohne .txt)
  const [dateiExport, setDateiExport] = useState(null);    // TXT oder Gesamtsicherung: { art: "txt", ids } | { art: "sicherung" }
  const [jsonExportOptionen, setJsonExportOptionen] = useState({ fortschritt: true, diktatFortschritt: true, akzentFortschritt: true, falsch: true });
  const [editSpalteTyp, setEditSpalteTyp] = useState(null);

  const [bearbeiteVokabel, setBearbeiteVokabel] = useState(null);
  const [bearbeiteEingaben, setBearbeiteEingaben] = useState({});
  const [bearbeiteListe, setBearbeiteListe] = useState(null);   // Liste der bearbeiteten Vokabel (Listen, Statistik, Abfrage)
  const [bearbeiteNur, setBearbeiteNur] = useState(null);       // Abfrage: nur diese Spalte (richtige Antwort), ohne falsche Antworten
  const [bearbeiteFalsch, setBearbeiteFalsch] = useState(null);
  const [neueSessionSchritt, setNeueSessionSchritt] = useState("art");
  const [umfangAuf, setUmfangAuf] = useState(false);
  const [listeWerkzeuge, setListeWerkzeuge] = useState(false);   // 330: Vorlesen · Bearbeiten · Löschen in der Vokabelliste   // 316: Kasten „Anzahl je Runde“ unter dem Start-Knopf
  const [slotOrdner, setSlotOrdner] = useState(null);            // geöffnete Quiz-Gruppe (Quiz- und Statistik-Tab)
  const slotOrdnerRef = useRef(null); slotOrdnerRef.current = slotOrdner;
  const [listenOrdner, setListenOrdner] = useState(() => { ansichtUmstellen(); return lsGet(SK.listenOrdner, []); });   // 359: vorher einmal umstellen   // 193: Listen-Ordner
  const [listenOrdnerOffen, setListenOrdnerOffen] = useState(null);                    // geöffneter Listen-Ordner (Listen-Tab und Listenauswahl)
  const listenOrdnerOffenRef = useRef(null); listenOrdnerOffenRef.current = listenOrdnerOffen;
  const [inGruppe, setInGruppe] = useState(null);                // Dialog „In Gruppe…“: { ids, name }
  const [ordnerUmbenennen, setOrdnerUmbenennen] = useState(null); // { id, name }   // Dialog „Neues Quiz aus Listen“: art | liste // Abfrage (MC): diese falsche Antwort der Spalte bearbeiteNur
  const [mergeQuelleId, setMergeQuelleId] = useState("");

  const [importText, setImportText] = useState("");
  const [importDateiname, setImportDateiname] = useState("");
  const [importParsed, setImportParsed] = useState(null);
  const [importMehrfachListen, setImportMehrfachListen] = useState(null);
  const [importJsonData, setImportJsonData] = useState(null);
  const [importNeuerOrdner, setImportNeuerOrdner] = useState(null);   // 195: Name des neuen Ordners für den Import (null = aus)
  const [speicherDauerhaft, setSpeicherDauerhaft] = useState(null);   // navigator.storage.persisted(): null = unbekannt
  const [letzteSicherung, setLetzteSicherung] = useState(() => lsGet(SK.letzteSicherung));
  const [sicherungLaden, setSicherungLaden] = useState(null);         // geladene Gesamtsicherung, wartet auf Bestätigung
  const [sicherungFehler, setSicherungFehler] = useState("");
  const [sicherungSpaeter, setSicherungSpaeter] = useState(() => lsGet(SK.sicherungSpaeter, 0));
  const [importMapping, setImportMapping] = useState({});
  const [importZielTyp, setImportZielTyp] = useState("neu");
  const [importNeuName, setImportNeuName] = useState("");
  const [importBestehendId, setImportBestehendId] = useState("");
  const [importFehler, setImportFehler] = useState("");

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
  const [promptThema, setPromptThema] = useState("");
  const [promptAnzahl, setPromptAnzahl] = useState(20);
  const [promptBeispiele, setPromptBeispiele] = useState(false);
  const [promptFalsch, setPromptFalsch] = useState(3);
  const [promptModus, setPromptModus] = useState("generieren");
  const [promptSynonyme, setPromptSynonyme] = useState(false);
  const [promptKopiert, setPromptKopiert] = useState(false);
  const [promptSprache, setPromptSprache] = useState("en");
  const [letzterPrompt, setLetzterPrompt] = useState("");
  const [exportKopiert, setExportKopiert] = useState(false);
  const [kopierExportIds, setKopierExportIds] = useState(null);   // Export-Fenster „Kopieren“
  const [satzFenster, setSatzFenster] = useState(null);   // { listeId, antwort, meldung }
  const [synFenster, setSynFenster] = useState(null);     // Synonyme ergänzen: { listeId, antwort, meldung }
  const [listenSaetze, setListenSaetze] = useState({ listeId: null, saetze: {} });   // Beispielsätze der geöffneten Liste
  const [statistikSort, setStatistikSort] = useState("score-asc");
  const [statistikArt, setStatistikArt] = useState("uebersetzung");   // uebersetzung / diktat / akzente
  const [statistikFilter, setStatistikFilter] = useState(new Set(['negativ', 'nie', 'arbeit', 'gelernt'])); // Gruppen: negativ / nie / arbeit / gelernt
  const [statistikVollbild, setStatistikVollbild] = useState(false);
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
  function setzeMinSpalten(...args) { return setzeMinSpaltenTeil({ einstellungen, getSlotsData, listenOrdnerDaten, setSlotsData, speichereEinst, speichereListenOrdnerDaten }, ...args); }
  const [spaltenWahl, setSpaltenWahl] = useState(null);
  const [anordnen, setAnordnen] = useState(null);
  const [listenPaket, setListenPaket] = useState(null);           // 230: Listen-Ids eines aus der Mehrfach-Auswahl übernommenen Quiz (festes Paket)
  const [erstellenFenster, setErstellenFenster] = useState(null); // 217: { name, ordner } – Fenster zum Anlegen
  // 385: Umschalter in drei Stufen – 0 = Quiz, 1 = Listen, 2 = Heute (je Liste nur die heute abgefragten Vokabeln)
  const [auswahlStufe, setAuswahlStufe] = useState(0);
  const auswahlListen = auswahlStufe > 0, auswahlHeute = auswahlStufe === 2;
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
    setAuswahlStufe(s => { const neu = typeof v === "function" ? v(s > 0) : v; return ausHeute ? 2 : neu ? (s > 0 ? s : 1) : 0; });
  };
  const listenAuswahlErzwingenRef = useRef(false);   // 225: beim Öffnen der Auswahl die Listen zeigen (Rückweg aus einer Liste, Import)
  // 223: Höhen der feststehenden Zeilen über der Pfad-Zeile (Info-Fläche bzw. Listen-Kopfbereich) – die Pfad-Zeile klebt darunter
  const [slotInfoH, setSlotInfoH] = useState(0);
  const [listenKopfH, setListenKopfH] = useState(0);
  const hoeheBeobachten = setH => { let obs = null; return el => { obs?.disconnect(); obs = null; if (!el) { setH(0); return; } obs = new ResizeObserver(() => setH(el.offsetHeight)); obs.observe(el); setH(el.offsetHeight); }; };
  const slotInfoRefCb = useMemo(() => hoeheBeobachten(setSlotInfoH), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const listenKopfRefCb = useMemo(() => hoeheBeobachten(setListenKopfH), []);   // eslint-disable-line react-hooks/exhaustive-deps       // 217: Quiz-Auswahl zeigt die Listen (Umschalter „Quiz | Listen“)   // 208: { art, ordner } – Fenster „Anordnen“
  // 208: anordnen nach name | datum | lernstand | luecken (Spalten = gewählte bzw. belegte)
  function ordneAn(...args) { return ordneAnTeil({ einstellungen, getSlotsData, lernstandJeArt, listenOrdnerDaten, rasterEinordnen, setAnordnen, setSlotsData, speichereEinst, speichereListenOrdnerDaten }, ...args); }   // 203: { art, ordner } – Fenster „Spalten“ (Quiz)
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
  const [abfrageZielModus, setAbfrageZielModus] = useState(STANDARD_ABFRAGE_ZIEL);
  const [abfrageZielAnzahl, setAbfrageZielAnzahl] = useState(1);
  const [abfrageZielWiederholung, setAbfrageZielWiederholung] = useState(1);
  const [abfrageZielScore, setAbfrageZielScore] = useState(0);
  const [abfrageZielScoreTyp, setAbfrageZielScoreTyp] = useState("global");
  const [sessionSlotAktiv, setSessionSlotAktiv] = useState(null);
  const [slotH, setSlotH] = useState(0);
  const [listenauswahlHeaderH, setListenauswahlHeaderH] = useState(0);
  const [sessionUeberschreibenModal, setSessionUeberschreibenModal] = useState(false);
  const [loescheSlotNr, setLoescheSlotNr] = useState(null);
  const [slotSektionAufgeklappt, setSlotSektionAufgeklappt] = useState(true);
  const [slotUmbenennen, setSlotUmbenennen] = useState(null);   // {id, name, kopie} – Fenster "Umbenennen" bzw. "Duplizieren"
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
  const [auswahlLoeschen, setAuswahlLoeschen] = useState(null);     // { art: "slot" | "liste", ids } wartet auf Bestätigung
  const rasterAuswahlRef = useRef({ slot: [], liste: [] });          // für die Zieh-Logik (Effekte ohne Abhängigkeiten)
  rasterAuswahlRef.current = { slot: slotAuswahl, liste: listenAuswahl, slotWahl: multiAuswahl, listeWahl: listenWahl,
    slotEinzel: slotVorschau?.typ === "gespeichert" ? slotVorschau.id : null, listeEinzel: slotVorschau?.typ === "listen" ? slotVorschau.id : null };   // 225/228
  const [listeMenueId, setListeMenueId] = useState(null);          // Liste aus dem Lang-Druck-Menü (Umbenennen, Duplizieren, Zurücksetzen, Löschen)
  const [zuruecksetzenArten, setZuruecksetzenArten] = useState(new Set(Object.keys(SCORE_FELD)));
  // Liste in mehrere Quiz aufteilen (Quiz-Tab): { listeId, name, groesse, von, bis, restAnhaengen }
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
  const [sessionResetFrage, setSessionResetFrage] = useState(false);
  const [lernResetFrage, setLernResetFrage] = useState(false);
  useEffect(() => {
    if (!sessionResetFrage) return;
    const t = setTimeout(() => setSessionResetFrage(false), 6000);
    return () => clearTimeout(t);
  }, [sessionResetFrage]);
  const [importSprache, setImportSprache] = useState("en");
  const [gespeicherteVokabelgruppe, setGespeicherteVokabelgruppe] = useState(null);
  const [gruppenAenderungsDialog, setGruppenAenderungsDialog] = useState(false);
  const [quizBereichTyp, setQuizBereichTyp] = useState("alle");
  const [quizReihenfolge, setQuizReihenfolge] = useState(STANDARD_REIHENFOLGE);
  const [quizSchlechtesteMaxScore, setQuizSchlechtesteMaxScore] = useState(STANDARD_MAX_SCORE);
  const [quizUnbeantwortetZuerst, setQuizUnbeantwortetZuerst] = useState(STANDARD_UNBEANTWORTET_ZUERST);
  const [quiz, setQuiz] = useState(null);
  const [lernen, setLernen] = useState(null);
  const quizStufeRef = useRef(null);   // Stufe der laufenden Runde, falls abweichend ("lernen": Quiz nach dem Lernen)   // Lernen-Film: { voks, index, phase 0|1, pausiert, fertig, lauf, zuerst, danach, info, liste }
  const [diktatListeAufgeklappt, setDiktatListeAufgeklappt] = useState(false);
  const [listenBereich, setListenBereich] = useState(null);   // offener Bereich einer Liste: sprache | saetze | spalten | vokabeln
  const vokabelAufgeklappt = listenBereich === "vokabeln";
  const listenZeileRef = useRef(null);
  const [listenZeileH, setListenZeileH] = useState(0);
  const [ansichtSpaltenAn, setAnsichtSpaltenAn] = useState(() => lsGet(SK.ansichtSpalten, {}));
  const [statistikListeZu, setStatistikListeZu] = useState(() => lsGet(SK.statistikListeZu, true) !== false);
  const [diktatManualPlays, setDiktatManualPlays] = useState(0);
  const [quizTabListen, setQuizTabListen] = useState([]);
  // Statistik zeigt, was im Quiz-Tab geladen ist; „▦ Alle Listen“ (statistikGesamt) zeigt alle Listen, bis wieder etwas geladen wird
  const [statistikGesamt, setStatistikGesamt] = useState(false);
  const statistikListenIds = useMemo(() => statistikGesamt || quizTabListen.length === 0 ? null : new Set(quizTabListen), [statistikGesamt, quizTabListen]);
  const statistikBereichTyp = statistikGesamt ? "alle" : quizBereichTyp;
  const statistikCheckboxAuswahl = statistikGesamt ? LEERE_AUSWAHL : quizCheckboxAuswahl;
  const statistikAktiverSlot = statistikGesamt ? null : aktiverSlot;
  useEffect(() => { setStatistikGesamt(false); }, [aktiverSlot, quizTabListen]);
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
  const [einstBereich, setEinstBereich] = useState(null);
  const [einstUnter, setEinstUnter] = useState(null);   // offener Knopf der Knopfzeile im Einstellungs-Bereich
  const [farbTab, setFarbTab] = useState(null);   // Einstellungen › Farben: vorlagen | eigene | werkzeuge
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
    && !aufteilen && !slotSektionAufgeklappt;
  // sichtbarer Ausschnitt (iOS: mit Tastatur kleiner und ggf. verschoben) – die maximierte Liste liegt fest darin
  const [sichtFenster, setSichtFenster] = useState(null);
  useEffect(() => {
    if (!quizVokMax) { setSichtFenster(null); return; }
    const vv = window.visualViewport;
    const neu = () => setSichtFenster({ top: vv ? vv.offsetTop : 0, h: vv ? vv.height : window.innerHeight });
    window.scrollTo(0, 0);
    neu();
    vv?.addEventListener("resize", neu); vv?.addEventListener("scroll", neu); window.addEventListener("resize", neu);
    return () => { vv?.removeEventListener("resize", neu); vv?.removeEventListener("scroll", neu); window.removeEventListener("resize", neu); };
  }, [quizVokMax]);
  const maxFenster = quizVokMax && sichtFenster;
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
  const quizFokus = tab !== "quiz" || slotSektionAufgeklappt || quizTabListen.length === 0 || aufteilen ? null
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
  // Kurzes Aufleuchten in der Bestätigen-Farbe – schaltet sofort an und aus (keine Überblendung)
  const [blitz, setBlitz] = useState({});
  const blitzTimer = useRef({});
  const leuchte = (k, ms = k === "slotkopf" ? 400 : BLITZ_MS) => {   // 372: der Knopf im Kopf leuchtet kürzer (0,4 s)
    clearTimeout(blitzTimer.current[k]);
    setBlitz(b => ({ ...b, [k]: true }));
    blitzTimer.current[k] = setTimeout(() => setBlitz(b => { const n = { ...b }; delete n[k]; return n; }), ms);
  };
  const blitzt = k => blitz[k] ? " leuchten" : "";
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
  const leuchtet = k => blitz[k] && !offenerKnopf ? " leuchten" : "";
  useEffect(() => { if (tab === "quiz") window.scrollTo(0, 0); }, [quizFokus]);   // Bereich auf/zu: von oben
  // 371: ohne eigenen „Beenden“-Knopf – Ansichten ohne das ⓘ oben (Abfrage, Lernen, maximierte Liste) beenden den Info-Modus
  const ohneInfoKnopf = (ansicht === "quiz" && !!quiz) || (!!lernen && !lernen.imQuiz) || !!quizVokMax;
  useEffect(() => { if (ohneInfoKnopf && document.body.classList.contains("info-modus")) schalteInfoModus(); }, [ohneInfoKnopf]);


  // Aufteilen endet, sobald andere Listen oder eine gespeicherte Konfiguration gewählt werden
  useEffect(() => {
    if (aufteilen && (aktiverSlot || quizTabListen.length !== 1 || quizTabListen[0] !== aufteilen.listeId)) setAufteilen(null);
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
  // Lernen: aktuelle Seite (Wort bzw. Übersetzung) ggf. vorlesen, danach die eingestellte Pause, dann weiter
  useEffect(() => {
    if (!lernen || lernen.pausiert || lernen.fertig) return;
    const v = lernen.voks[lernen.index];
    if (!v) return;
    const le = lernEinstellungen();
    // Abschnitte: 0 Wort, 1 Übersetzung, 2 Zusatzinfo – danach jeweils Lese-/Vorlesezeit plus Pause
    const spalten = lernen.phase === 0 ? lernen.zuerst : lernen.phase === 1 ? lernen.danach : lernen.info;
    const infoLang = le.infoSprache === "deutsch" ? "de-DE" : vokLang(v, "E1");
    const texte = spalten.filter(t => v[t]?.wert).map(t => [lernen.phase === 2 ? v[t].wert : v[t].wert.split('/')[0].trim(), lernen.phase === 2 ? infoLang : vokLang(v, t)]);
    const pauseS = lernPause(lernen, v);
    const pause = pauseS * 1000;
    const vorlesen = lernen.phase === 0 ? le.vorlesen1 : lernen.phase === 1 ? le.vorlesen2 : le.vorlesen3;
    let timer = null, aus = false;
    const warte = ms => { if (pauseS < LERNEN_TIPPEN) timer = setTimeout(() => { if (!aus) lernenWeiter(); }, ms); };
    if (!(vorlesen && texte.length && window.speechSynthesis)) {
      warte((texte.length ? lernLesezeit(texte.map(x => x[0]).join(" ")) : 0) + pause);
    } else {
      window.speechSynthesis.cancel();
      texte.forEach(([t, l]) => window.speechSynthesis.speak(aeusserung(t, l)));
      // Pause erst nach dem Vorlesen (Sicherung: höchstens 15 s warten)
      const start = Date.now();
      const pruefe = () => { if (aus) return; if (window.speechSynthesis.speaking && Date.now() - start < 15000) timer = setTimeout(pruefe, 150); else warte(pause); };
      timer = setTimeout(pruefe, 300);
    }
    return () => { aus = true; clearTimeout(timer); window.speechSynthesis?.cancel(); };
  }, [lernen?.lauf, lernen?.index, lernen?.phase, lernen?.pausiert, lernen?.fertig]);

  // Statistik auf Akzente, aber die Akzente sind für keine Sprache der Auswahl eingeschaltet → Übersetzung
  useEffect(() => {
    if (statistikArt === "akzente" && !statistikGefilterteVoks.some(v => AKZENTE_FUER_LISTE(v._listeId))) setStatistikArt("uebersetzung");
  }, [statistikArt, statistikListenIds, statistikCheckboxAuswahl, einstellungen.akzenteSprachen]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Akzente für die gewählten Listen ausgeschaltet (oder keine Wörter mit Akzent) → Abfrageart A gibt es nicht
  useEffect(() => {
    if (quizArt !== "akzente" || !quizKombiListe) return;
    if (!quizKombiListe.vokabeln.some(v => hatAkzentWort(v))) wechsleQuizArt("uebersetzung");
  }, [quizArt, quizTabListen, einstellungen.akzenteSprachen]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Lernstand mitschreiben (Lernen schließen = pausieren; „Weiter lernen“ macht an derselben Stelle weiter)
  useEffect(() => {
    if (!lernen?.slot) return;
    const ende = lernen.fertig && lernen.start + lernen.voks.length >= lernen.alle.length;
    setzeLernStand(lernen.slot, lernen.art, ende ? null : { ids: lernen.alle.map(v => v.id), groesse: lernen.groesse, start: lernen.start,
      index: lernen.index, fertig: !!lernen.fertig, quizGemacht: !!lernen.quizGemacht, zeit: Date.now() });
  }, [lernen?.start, lernen?.index, lernen?.fertig, lernen?.quizGemacht]);   // eslint-disable-line react-hooks/exhaustive-deps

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
      const s = lsGet(SK.sessionAktiv);
      if (s?.slotTyp === "verlauf" && getSlotEintrag("verlauf", s.slotId)) ladeSlot("verlauf", s.slotId);
    }
  }, [listenIndex]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Wechsel der Abfrageart (Übersetzung / Diktat / Akzente) → Quiz-Fortschritt dieser Art laden
  const quizAbfrageArt = quizArt;
  useEffect(() => {
    if (!aktiverSlot) return;
    const s = lsGet(SK.sessionAktiv);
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
  const blaetternRef = useRef(null);   // 358: zuletzt per ‹ › geladenes Element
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
    const sSlot = lsGet(SK.sessionAktiv);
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

  // 246: Abbild der gezogenen Kachel folgt dem Finger (direkt im DOM, ohne neu zu zeichnen); bei mehreren mit Anzahl
  const geistRef = useRef(null);
  function geistStart(d, anzahl) {
    geistEnde();
    const el = document.querySelector(d.art === "liste" ? `[data-liste-id="${d.id}"], [data-lordner-id="${d.id}"]` : `[data-slot-id="${d.id}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const g = el.cloneNode(true);
    [g, ...g.querySelectorAll("*")].forEach(n => [...n.attributes].forEach(at => { if (at.name.startsWith("data-") || at.name === "id") n.removeAttribute(at.name); }));
    g.classList.add("zug-geist"); g.setAttribute("data-zug-geist", ""); g.setAttribute("aria-hidden", "true");
    Object.assign(g.style, { position: "fixed", left: "0px", top: "0px", margin: "0px", width: `${r.width}px`, height: `${r.height}px`, pointerEvents: "none", zIndex: "10003", opacity: "0.92", transition: "none" });
    if (anzahl > 1) { const b = document.createElement("span"); b.className = "zug-geist-anz"; b.textContent = String(anzahl); g.appendChild(b); }
    document.body.appendChild(g);
    geistRef.current = { g, dx: d.x - r.left, dy: d.y - r.top };
    geistZiehen(d.x, d.y);
  }
  function geistZiehen(x, y) { const z = geistRef.current; if (z) z.g.style.transform = `translate(${x - z.dx}px, ${y - z.dy}px) scale(1.04)`; }
  function geistEnde() { geistRef.current?.g.remove(); geistRef.current = null; }

  // Lang-Druck auf einen Raster-Eintrag und dann ziehen (auch außerhalb des Verschieben-Modus):
  // sobald der Finger sich bewegt, Menü/Erklärung weg, Verschieben-Modus an, Eintrag folgt dem Finger
  useEffect(() => {
    const zelleUnter = t => zielUnter(t.clientX, t.clientY);
    const bewegen = e => {
      const d = slotZiehenRef.current;
      if (!d?.langdruck) return;
      const t = e.touches[0];
      if (!d.aktiv && Math.hypot(t.clientX - d.x, t.clientY - d.y) > 8) {
        d.aktiv = true;
        clearTimeout(tooltipTimer.current); tooltipShown.current = false; schliesseInfo();
        const r = rasterAuswahlRef.current;
        if (d.art === "liste") {
          setListenSortModus(true);
          if (r.listeWahl) { d.wahl = r.listeWahl.includes(d.id) ? r.listeWahl : [...r.listeWahl, d.id]; setListenAuswahl(d.wahl); setListenWahl(null); }   // 237: nicht ausgewählte kommt dazu
          else if (!r.liste.includes(d.id)) setListenAuswahl([]);
        } else {
          setSlotSortModus(true);
          if (r.slotWahl) { d.wahl = r.slotWahl.includes(d.id) ? r.slotWahl : [...r.slotWahl, d.id]; setSlotAuswahl(d.wahl); setMultiAuswahl(null); }   // 237: nicht ausgewählte kommt dazu
          else if (!r.slot.includes(d.id)) setSlotAuswahl([]);
        }
        setSlotDragId(d.id); setZugRand(false);
        geistStart(d, d.wahl ? d.wahl.length : ((d.art === "liste" ? r.liste : r.slot).includes(d.id) ? (d.art === "liste" ? r.liste : r.slot).length : 1));   // 246
      }
      if (!d.aktiv) return;
      if (e.cancelable) e.preventDefault();   // Seite nicht scrollen, solange gezogen wird
      geistZiehen(t.clientX, t.clientY);   // 246
      if (!d.rand) {   // 231: Finger am rechten Rand des Rasters → eine freie Spalte dazu
        const feld = document.querySelector(d.art === "liste" ? ".listen-raster[data-raster-spalten-anz]" : ".slot-raster[data-raster-spalten-anz]:not([data-quiz-listen-raster])");
        const r = feld?.getBoundingClientRect(), n = Number(feld?.dataset.rasterSpaltenAnz) || 1;
        if (r && t.clientX > r.right - (r.width / n) * 0.3) { d.rand = true; setZugRand(true); }
      }
      setSlotDragZiel(zelleUnter(t));
      if (t.clientY < 90) window.scrollBy(0, -12); else if (t.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const loslassen = e => {
      const d = slotZiehenRef.current;
      if (!d?.langdruck) return;
      slotZiehenRef.current = null;
      geistEnde();   // 246
      if (!d.aktiv) return;   // nur Lang-Druck: Menü bleibt offen
      slotGezogenRef.current = true; setTimeout(() => { slotGezogenRef.current = false; }, 400);   // nur den Klick direkt danach schlucken
      const t = e.changedTouches[0];
      const ziel = e.type === "touchend" && t ? zelleUnter(t) : null;
      setSlotDragId(null); setSlotDragZiel(null); setZugRand(null);
      // 238: in einen Ordner (Ring bzw. Pfad) gelegt – die Kacheln verlassen die Ebene, die Auswahl endet
      const inOrdner = !!ziel && (ziel.startsWith("raus") || gruppenZielRef.current === ziel);
      if (ziel) { merkeVerschieben(); legeGezogenAb(d, ziel); }
      // per Geste verschoben: Verschieben-Modus wieder aus (über das Menü „⇄ Verschieben“ bleibt er bis „Fertig“)
      if (d.art === "liste") { setListenSortModus(false); setListenAuswahl([]); } else { setSlotSortModus(false); setSlotAuswahl([]); }
      // 238: eine verschobene Auswahl bleibt ausgewählt (mit der Tafel)
      if (d.wahl && !inOrdner) {
        auswahlTafelRef.current = d.art === "liste" ? "liste" : "slot"; auswahlTafelZeigenRef.current = true;   // 399: Ziehen beginnt mit Halten
        auswahlTafelStelle.current = { x: t?.clientX ?? null, y: t?.clientY ?? null };
        (d.art === "liste" ? setListenWahl : setMultiAuswahl)([...d.wahl]);
      }
    };
    window.addEventListener("touchmove", bewegen, { passive: false });
    window.addEventListener("touchend", loslassen);
    window.addEventListener("touchcancel", loslassen);
    return () => {
      window.removeEventListener("touchmove", bewegen);
      window.removeEventListener("touchend", loslassen);
      window.removeEventListener("touchcancel", loslassen);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Raster verschieben per Ziehen: ab 8 px Bewegung wird gezogen, beim Loslassen auf den Platz darunter
  // (belegt → die übrigen rücken nach unten, 242). Ohne Bewegung bleibt es ein Antippen (Auswahl) bzw. Lang-Druck (Info).
  useEffect(() => {
    if (!slotSortModus && !listenSortModus) return;
    const zelleUnter = e => zielUnter(e.clientX, e.clientY);
    const bewegen = e => {
      const d = slotZiehenRef.current;
      if (!d || d.langdruck) return;   // Lang-Druck-Zug läuft über die Touch-Verfolgung
      if (!d.aktiv && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) {
        d.aktiv = true; setSlotDragId(d.id);
        const ausw = rasterAuswahlRef.current[d.art === "liste" ? "liste" : "slot"];
        if (!ausw.includes(d.id)) { setSlotAuswahl([]); setListenAuswahl([]); }
        clearTimeout(tooltipTimer.current); schliesseInfo();   // Lang-Druck-Erklärung weg, sobald gezogen wird
        geistStart(d, ausw.includes(d.id) ? ausw.length : 1);   // 246
      }
      if (!d.aktiv) return;
      geistZiehen(e.clientX, e.clientY);   // 246
      setSlotDragZiel(zelleUnter(e));
      if (e.clientY < 90) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const loslassen = e => {
      const d = slotZiehenRef.current;
      if (d?.langdruck) return;
      slotZiehenRef.current = null;
      geistEnde();   // 246
      if (!d?.aktiv) return;
      slotGezogenRef.current = true; setTimeout(() => { slotGezogenRef.current = false; }, 400);   // nur den Klick direkt danach schlucken
      const ziel = e.type === "pointerup" ? zelleUnter(e) : null;
      setSlotDragId(null); setSlotDragZiel(null);
      if (ziel) { merkeVerschieben(); legeGezogenAb(d, ziel); }
    };
    window.addEventListener("pointermove", bewegen);
    window.addEventListener("pointerup", loslassen);
    window.addEventListener("pointercancel", loslassen);
    return () => {
      window.removeEventListener("pointermove", bewegen);
      window.removeEventListener("pointerup", loslassen);
      window.removeEventListener("pointercancel", loslassen);
    };
  }, [slotSortModus, listenSortModus]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Beim Ziehen über einer anderen Quiz oder Gruppe verweilen: nach 1,2 s bildet Loslassen eine Gruppe
  // (nur auf der obersten Ebene; Gruppen selbst lassen sich nicht in Gruppen legen)
  useEffect(() => {
    gruppenZielRef.current = null; setGruppenZiel(null);
    if (!slotDragId || !slotDragZiel || slotDragZiel.startsWith("raus")) return;
    // 193: auf jeder Ebene; auf einen Ordner: hinein (Ordner nur, wenn sie samt Unterordnern noch passen),
    // auf einen Eintrag: neuer Ordner (nur Einträge, und nur wenn die Ebene noch einen Ordner tragen kann)
    const liste = slotZiehenRef.current?.art === "liste";
    const el = document.querySelector(liste ? `[data-raster-zelle="${slotDragZiel}"]:is([data-liste-id], [data-lordner-id])` : `[data-raster-zelle="${slotDragZiel}"][data-slot-id]`);
    const ausw = rasterAuswahlRef.current[liste ? "liste" : "slot"];
    const ids = ausw.includes(slotDragId) ? ausw : [slotDragId];
    const zielId = el && (liste ? el.dataset.listeId || el.dataset.lordnerId : el.dataset.slotId);
    if (!el || !verweilGeht(liste, zielId, ids)) return;
    const ziel = slotDragZiel;
    const t = setTimeout(() => { gruppenZielRef.current = ziel; setGruppenZiel(ziel); navigator.vibrate?.(30); }, GRUPPE_VERWEILEN_MS);
    return () => clearTimeout(t);
  }, [slotDragZiel, slotDragId]);   // eslint-disable-line react-hooks/exhaustive-deps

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
    if (slotOrdner && !(slots.ordner || []).some(o => o.id === slotOrdner)) setSlotOrdner(null);
  }, [slots, slotOrdner]);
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
        leuchte(art === "liste" ? "wahl" : "slotkopf", BLITZ_MS / 2);
        return;
      }
    }
    // 234: kurz halten (bzw. Rechtsklick) beginnt die Auswahl mit dieser Kachel bzw. nimmt sie dazu/heraus
    const umschalten = a => { const basis = a || []; return basis.includes(id) ? basis.filter(x => x !== id) : [...basis, id]; };
    // 399: Panel noch zu (Auswahl nur angetippt) und die Kachel ist schon ausgewählt → der Lang-Druck öffnet nur das Panel
    if (!auswahlTafelZeigenRef.current && (art === "liste" ? listenWahl : multiAuswahl)?.includes(id)) {
      auswahlTafelRef.current = art; auswahlTafelZeigenRef.current = true; setSlotVorschau(null); setSlotVorschauListe(false); setBlaettern(false);
      setTimeout(() => zeigeAuswahlTafel(art), 0); leuchte(art === "liste" ? `lw:${id}` : `slot:${id}`, BLITZ_MS / 2); return;
    }
    auswahlTafelRef.current = art; auswahlTafelZeigenRef.current = true;
    setSlotVorschau(null); setSlotVorschauListe(false); setBlaettern(false);
    const n = umschalten(art === "liste" ? listenWahl : multiAuswahl);
    if (!n.length) {   // die letzte herausgenommen: die Auswahl endet
      auswahlTafelRef.current = null; setTimeout(schliesseInfo, 0);   // nach dem Menü, das der Rechtsklick gleich öffnet
      if (art === "liste") setListenWahl(null); else setMultiAuswahl(null);
    } else if (art === "liste") { setListenSortModus(false); setListenWahl(n); }
    else { setSlotSortModus(false); setMultiAuswahl(n); }
    leuchte(art === "liste" ? `lw:${id}` : `slot:${id}`, BLITZ_MS / 2);
    leuchte(art === "liste" ? "wahl" : "slotkopf", BLITZ_MS / 2);   // der grüne Kopf mit der Anzahl leuchtet mit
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
    lsDel(SK.sessionAktiv); setSessionSlotAktiv(null); ausListeRef.current = null; 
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
    setSlotOrdner(e.ordner && (data.ordner || []).some(o => o.id === e.ordner) ? e.ordner : null);
    const id = rasterSlot.id;
    [60, 350].forEach(ms => setTimeout(() => document.querySelector(`[data-slot-id="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), ms));
  }, [slotSektionAufgeklappt, tab, rasterSlot?.typ, rasterSlot?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 289: (nach dem Effekt oben, damit „Listen“ gewinnt) nichts geladen → Auswahl auf, beim Leerwerden mit den Listen
  const nichtsVorherRef = useRef(false);
  useEffect(() => {
    const neu = nichtsGeladen && !nichtsVorherRef.current; nichtsVorherRef.current = nichtsGeladen;
    if (!nichtsGeladen) return;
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

  // 234: Kachel-Gesten (Touch, Quiz, Listen und Ordner): sofort wischen scrollt; KACHEL_WAEHLEN_MS halten färbt die Kachel ein –
  // loslassen wählt sie aus (Auswahl beginnt bzw. dazu/heraus), weiterfahren sammelt weitere ein; KACHEL_ZIEHEN_MS halten hebt
  // sie an (Rückmeldung am Finger) – ziehen verschiebt (237: bei aktiver Auswahl die ganze Auswahl, eine nicht ausgewählte kommt dazu);
  // 236: angehoben und ohne Ziehen losgelassen wählt ebenfalls aus (dazu/heraus).
  useEffect(() => {
    const aus = () => {
      const g = kachelGesteRef.current;
      if (g) { clearTimeout(g.t1); clearTimeout(g.t2); if (g.stufe === 1 && !g.lasso) setLasso(null); }
      kachelGesteRef.current = null; setAngehoben(null);
    };
    const wahlVon = art => { const r = rasterAuswahlRef.current; return (art === "liste" ? r.listeWahl : r.slotWahl) || []; };
    const start = e => {
      aus();
      if (e.touches.length !== 1 || farbModusRef.current) return;
      const el = e.target.closest?.("[data-kachel-geste]");
      if (!el) return;
      const t = e.touches[0];
      const ga = el.dataset.kachelGeste;   // "slot" | "liste" | "ordner" | "lordner" (Listen-Ordner, 193)
      const id = ga === "liste" ? el.dataset.listeId : ga === "lordner" ? el.dataset.lordnerId : el.dataset.slotId;
      const art = ga === "liste" || ga === "lordner" ? "liste" : "slot";   // zu welcher Auswahl sie gehört
      const g = { art, id, x: t.clientX, y: t.clientY, stufe: 0, t0: Date.now() };
      // Stufe 1: eingefärbt (wie ausgewählt) – zählt erst beim Loslassen
      g.waehlen = () => {
        if (g.stufe >= 1) return;
        g.stufe = 1;
        const w = wahlVon(art);
        setLasso({ art, ids: w.includes(id) ? w : [...w, id] });
      };
      // Stufe 1 + weiterfahren: einsammeln (jede überstrichene Kachel kommt dazu)
      g.einsammeln = () => {
        g.lasso = true; clearTimeout(g.t1); clearTimeout(g.t2);
        const w = wahlVon(art), ids = w.includes(id) ? [...w] : [...w, id];
        lassoRef.current = { art, feld: el.closest("[data-lasso]") || el.parentElement, x: g.x, y: g.y, aktiv: true, ids };
        setLasso({ art, ids });
      };
      // Stufe 2: angehoben, Rückmeldung am Finger – ziehen verschiebt
      g.heben = () => {
        if (g.stufe >= 2 || g.lasso) return;
        g.stufe = 2; setLasso(null); setAngehoben(id); haltenHaptik(haptikRef.current);
        if (el.dataset.kachelZieh === undefined) return;
        slotZiehenRef.current = { ...(art === "liste" ? { art: "liste" } : {}), id, x: g.x, y: g.y, aktiv: false, langdruck: true };
      };
      g.t1 = setTimeout(g.waehlen, KACHEL_WAEHLEN_MS);
      g.t2 = setTimeout(g.heben, KACHEL_ZIEHEN_MS);
      kachelGesteRef.current = g;
    };
    const bewegen = e => {
      const g = kachelGesteRef.current;
      if (!g || g.lasso) return;   // Einsammeln läuft über den Lasso-Effekt
      const t = e.touches[0];
      if (Math.hypot(t.clientX - g.x, t.clientY - g.y) <= 8) return;
      g.bewegt = true;
      // Timer können sich verspäten (Browser beschäftigt): maßgeblich ist die gehaltene Zeit
      const gehalten = Date.now() - g.t0;
      if (gehalten >= KACHEL_ZIEHEN_MS) g.heben();
      else if (gehalten >= KACHEL_WAEHLEN_MS) { g.waehlen(); g.einsammeln(); if (e.cancelable) e.preventDefault(); return; }
      if (g.stufe < 2) { aus(); return; }   // sofort gewischt: Seite scrollt
      aus();                                 // angehoben und gezogen: das Verschieben läuft
    };
    const loslassen = e => {
      const g = kachelGesteRef.current;
      if (!g) return;
      if (g.stufe >= 1 && e.cancelable) e.preventDefault();   // kein Klick hinterher (würde laden bzw. die Auswahl neu beginnen)
      // iPhone: der Klick kommt nach dem Halten trotzdem – auf einem Ordner würde er ihn öffnen und die Tafel schließen
      if (g.stufe >= 1) { klickWeg = "kachel"; clearTimeout(klickWegT); klickWegT = setTimeout(() => { klickWeg = false; }, 600); }
      const ruhig = !g.bewegt && !slotZiehenRef.current?.aktiv;
      // auswählen bzw. dazu/heraus – 236: auch nach dem langen Halten (angehoben), solange nicht gezogen
      if (ruhig && g.stufe >= 1) kachelLangRef.current?.(g.art, g.id, 1);
      if (slotZiehenRef.current && !slotZiehenRef.current.aktiv) slotZiehenRef.current = null;
      if (g.stufe === 1 && !g.lasso) setLasso(null);
      kachelGesteRef.current = null; clearTimeout(g.t1); clearTimeout(g.t2); setAngehoben(null);
    };
    // 192: Maus – Kachel gedrückt halten (ab KACHEL_WAEHLEN_MS, ohne Bewegung) wirkt wie kurzes Halten mit dem Finger;
    // der Klick danach wird verschluckt. (Rechtsklick bleibt der Lang-Druck.)
    let maus = null, klickWeg = false, klickWegT = null;
    const mausAb = e => {
      maus = null;
      if (e.pointerType !== "mouse" || e.button !== 0 || farbModusRef.current) return;
      const el = e.target.closest?.("[data-kachel-geste]");
      if (!el) return;
      const ga = el.dataset.kachelGeste;   // 234: Ordner wie Kacheln
      maus = { art: ga === "liste" || ga === "lordner" ? "liste" : "slot", id: ga === "liste" ? el.dataset.listeId : ga === "lordner" ? el.dataset.lordnerId : el.dataset.slotId, x: e.clientX, y: e.clientY, t0: Date.now() };
    };
    const mausAuf = e => {
      const m = maus; maus = null;
      if (!m || e.pointerType !== "mouse" || Math.hypot(e.clientX - m.x, e.clientY - m.y) > 8 || slotZiehenRef.current?.aktiv) return;
      if (Date.now() - m.t0 < KACHEL_WAEHLEN_MS) return;
      klickWeg = true; setTimeout(() => { klickWeg = false; }, 400);
      kachelLangRef.current?.(m.art, m.id, 1);
    };
    const klickSchlucken = e => {
      if (!klickWeg || (klickWeg === "kachel" && !e.target.closest?.("[data-kachel-geste]"))) return;   // nach Touch nur den Klick auf eine Kachel
      klickWeg = false; e.stopPropagation(); e.preventDefault();
    };
    document.addEventListener("pointerdown", mausAb, true);
    document.addEventListener("pointerup", mausAuf, true);
    document.addEventListener("click", klickSchlucken, true);
    document.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", bewegen, { passive: false });   // 234: Einsammeln beginnt ohne zu scrollen
    window.addEventListener("touchend", loslassen, { passive: false });
    window.addEventListener("touchcancel", aus);
    return () => {
      document.removeEventListener("pointerdown", mausAb, true);
      document.removeEventListener("pointerup", mausAuf, true);
      document.removeEventListener("click", klickSchlucken, true);
      document.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", bewegen);
      window.removeEventListener("touchend", loslassen);
      window.removeEventListener("touchcancel", aus);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Lang-Druck auf eine freie Stelle im Raster und dann ziehen: jede überstrichene Kachel kommt in die Auswahl
  useEffect(() => {
    const setze = (art, ids) => (art === "liste" ? setListenWahl : setMultiAuswahl)(ids);
    const start = e => {
      if (e.touches.length !== 1) { if (lassoRef.current) clearTimeout(lassoRef.current.timer); lassoRef.current = null; return; }
      if (!KACHEL_LASSO_FREI) return;   // 167: Mehrfach-Auswahl durch Ziehen von einer freien Stelle ist aus (Von–Bis im Menü)
      const feld = e.target.closest?.("[data-lasso]");
      if (!feld || e.target.closest("[data-slot-id], [data-liste-id]")) return;
      const t = e.touches[0];
      const l = { art: feld.dataset.lasso, feld, x: t.clientX, y: t.clientY, aktiv: false, ids: [] };
      l.timer = setTimeout(() => {
        l.aktiv = true; navigator.vibrate?.(15);
        const r = rasterAuswahlRef.current;
        l.ids = [...((l.art === "liste" ? r.listeWahl : r.slotWahl) || [])];
        setLasso({ art: l.art, ids: l.ids });
      }, 500);
      lassoRef.current = l;
    };
    const bewegen = e => {
      const l = lassoRef.current;
      if (!l) return;
      const t = e.touches[0];
      if (!l.aktiv) { if (Math.hypot(t.clientX - l.x, t.clientY - l.y) > 8) { clearTimeout(l.timer); lassoRef.current = null; } return; }
      if (e.cancelable) e.preventDefault();   // Seite nicht scrollen, solange eingesammelt wird
      const el = document.elementFromPoint(t.clientX, t.clientY)?.closest(l.art === "liste" ? "[data-liste-id], [data-lordner-id]" : "[data-slot-id]");   // 234: Ordner auch
      const id = el && l.feld.contains(el) ? (l.art === "liste" ? el.dataset.listeId || el.dataset.lordnerId : el.dataset.slotId) : null;
      if (id && !l.ids.includes(id)) { l.ids = [...l.ids, id]; setLasso({ art: l.art, ids: l.ids }); }
      if (t.clientY < 90) window.scrollBy(0, -12); else if (t.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const ende = () => {
      const l = lassoRef.current;
      if (!l) return;
      lassoRef.current = null; clearTimeout(l.timer);
      if (!l.aktiv) return;
      setLasso(null);
      if (!l.ids.length) return;
      auswahlTafelRef.current = l.art; auswahlTafelZeigenRef.current = true;   // die Tafel geht mit der übernommenen Auswahl auf (Effekt); 399: Einsammeln beginnt mit Halten
      auswahlTafelStelle.current = { x: l.x, y: l.y };
      setze(l.art, l.ids);
    };
    document.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", bewegen, { passive: false });
    window.addEventListener("touchend", ende);
    window.addEventListener("touchcancel", ende);
    return () => {
      document.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", bewegen);
      window.removeEventListener("touchend", ende);
      window.removeEventListener("touchcancel", ende);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const quizListenKey = quizTabListen.join(",");
  // Spalten-Konfiguration an neu gewählte Listen anpassen: Spalten, die dort fehlen,
  // würden sonst alle Vokabeln ausfiltern (0 abfragbar) und sind im UI nicht abwählbar
  useEffect(() => {
    if (quizTabListen.length === 0) return;
    const kombi = getKombinierteListe(quizTabListen);
    if (!kombi) return;
    const aktiv = t => !!kombi.spalten[t]?.aktiv;
    const abfragbar = TYPEN.filter(t => !t.startsWith('i') && aktiv(t));
    if (quizModus === "diktat" && !aktiv(quizDiktatSpalte)) {
      setQuizDiktatSpalte(abfragbar.find(t => t.startsWith('E')) || abfragbar[0] || "E1");
    }
    const fehlt = [...quizAusgewaehlt, quizFrageTyp, ...quizAntwortTypenGeordnet, ...quizInfoTypenSession].some(t => t && !aktiv(t));
    if (!fehlt) return;
    const ausgewaehlt = quizAusgewaehlt.filter(aktiv);
    const frage = aktiv(quizFrageTyp) ? quizFrageTyp : "";
    const antworten = quizAntwortTypenGeordnet.filter(aktiv);
    const nochGueltig = quizModus === "rotierend" ? ausgewaehlt.length >= 2 : !!frage && antworten.length > 0;
    if (nochGueltig) {
      setQuizAusgewaehlt(ausgewaehlt);
      setQuizFrageTyp(frage);
      setQuizAntwortTypenGeordnet(antworten);
      setQuizInfoTypenSession(p => p.filter(aktiv));
      setQuizSpalteModus(p => Object.fromEntries(Object.entries(p).filter(([t]) => aktiv(t))));
    } else {
      // Standard wie initQuizDefaults (nur Spalten)
      const neuAus = abfragbar.includes('E1') && abfragbar.includes('D1') ? ['E1', 'D1'] : abfragbar.slice(0, 2);
      const neuFrage = neuAus.find(t => t.startsWith('D')) || neuAus[0] || '';
      const neuAntw = neuAus.filter(t => t !== neuFrage);
      setQuizAusgewaehlt(neuAus);
      setQuizFrageTyp(neuFrage);
      setQuizAntwortTypenGeordnet(neuAntw);
      setQuizInfoTypenSession([]);
      setQuizSpalteModus(Object.fromEntries(neuAntw.map(t => [t, quizArt === "akzente" ? 'akzent' : 'karte'])));
    }
  }, [quizListenKey, listenIndex]);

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
  function loescheListenOrdnerKomplett(...args) { return loescheListenOrdnerKomplettTeil({ listenOrdnerDaten, listenOrdnerOffenRef, setListenOrdnerOffen, speichereListenOrdnerDaten }, ...args); }   // 429
  function loeseListenOrdnerAuf(...args) { return loeseListenOrdnerAufTeil({ listenOrdnerDaten, listenOrdnerOffenRef, setListenOrdnerOffen, speichereListenOrdnerDaten }, ...args); }
  function benenneListenOrdnerUm(...args) { return benenneListenOrdnerUmTeil({ listenOrdnerDaten, setOrdnerUmbenennen, speichereListenOrdnerDaten }, ...args); }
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
  function listenKopieName(...args) { return listenKopieNameTeil({ listenIndex }, ...args); }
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
  const [wechselFarben, setWechselFarben] = useState(null);
  useEffect(() => { if (farbWechselAn) setWechselFarben(zufallsFarben()); }, [abschnitt, farbWechselAn]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (farbWechselAn && wechselFarben) {
    setzeF(farbenAus(wechselFarben));
    setzeCSS(farbVariablen(F, false) + CSS_BASIS + flaechenRegeln(CSS_BASIS));
  }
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

  function wechsleSprache(...args) { return wechsleSpracheTeil({ aktiveListeId, ansicht, einstellungen, quizTabListen, setAktiveListe, setAktiveListeId, setAktiverSlot, setAnsicht, setGespeicherteVokabelgruppe, setListenWahl, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizPaketGroesse, setQuizSessionModus, setQuizTabListen, setSessionSlotAktiv, setSprachMenuOffen, speichereEinst, spracheVonListe, statistikAktiverSlot, statistikListenIds, zurUebersetzung }, ...args); }

  function setzeListenSprache(...args) { return setzeListenSpracheTeil({ aktiveListe, aktiveListeId, einstellungen, listenIndex, setAktiveListe, speichereEinst, speichereIndex, sprachFilter }, ...args); }
  const vokabelAnzahl = id => { const l = lsLesen(SK.liste(id)); return l ? l.vokabeln.length : 0; };

  // ── Listen-Aktionen ───────────────────────────────────────────────────────
  // 195: neue Listen kommen in den geöffneten Listen-Ordner (bzw. beim Import in einen neuen Ordner darin)
  const imListenOrdner = () => {
    const ordner = listenOrdnerOffenRef.current && listenOrdner.some(o => o.id === listenOrdnerOffenRef.current) ? listenOrdnerOffenRef.current : null;
    const np = neuListePlatzRef.current; neuListePlatzRef.current = null;   // 199: auf den lang gedrückten freien Platz
    return { ...(ordner ? { ordner } : {}), ...(np && (np.ordner || null) === ordner ? { platz: np.platz } : {}) };
  };
  function importZielOrdner(...args) { return importZielOrdnerTeil({ importNeuerOrdner, listenOrdnerOffenRef }, ...args); }
  function importOrdnerWahl(...args) { return importOrdnerWahlTeil({ importDateiname, importNeuerOrdner, listenOrdner, listenOrdnerOffen, setImportNeuerOrdner, tt, ttFeld }, ...args); }
  function erstelleListe(...args) { return erstelleListeTeil({ imListenOrdner, listenIndex, modalInput, setModal, setModalFehler, setModalInput, speichereIndex, sprachFilter }, ...args); }

  // Umbenennen/Löschen gelten der Liste aus dem Lang-Druck-Menü, sonst der geöffneten Liste
  function umbenennen(...args) { return umbenennenTeil({ aktiveListeId, listeMenueId, listenIndex, modalInput, setAktiveListe, setListeMenueId, setModal, setModalFehler, setModalInput, speichereIndex }, ...args); }

  function loeschen(...args) { return loeschenTeil({ aktiveListeId, listeMenueId, listenIndex, setAktiveListe, setAktiveListeId, setAnsicht, setListeMenueId, setModal, speichereIndex }, ...args); }

  // Lernstand einer Liste zurücksetzen (gewählte Arten): Vokabeln gelten danach als nie abgefragt
  function setzeListeZurueck(...args) { return setzeListeZurueckTeil({ aktiveListeId, listeMenueId, listenIndex, setAktiveListe, setListeMenueId, setModal, speichereIndex, zuruecksetzenArten }, ...args); }

  // Kopie mit allen Vokabeln und Spalten unter neuem Namen (erster freier Platz im Raster);
  // Lernstände starten neu – die Kopie ist eine eigene Liste mit eigenen Vokabeln
  function dupliziereListe(...args) { return dupliziereListeTeil({ listeMenueId, listenIndex, modalInput, setListeMenueId, setModal, setModalFehler, setModalInput, speichereIndex }, ...args); }

  function speichereSpaltenname(...args) { return speichereSpaltennameTeil({ aktiveListe, aktiveListeId, editSpalteTyp, listenIndex, modalInput, setAktiveListe, setEditSpalteTyp, setModal, setModalInput, speichereIndex }, ...args); }

  // Info-Spalte als „Info“ oder „Synonyme“
  function setzeSpaltenArt(...args) { return setzeSpaltenArtTeil({ aktiveListe, aktiveListeId, listenIndex, setAktiveListe, speichereIndex }, ...args); }
  // Ziel der Synonyme: vorhandene Synonym-Spalte, sonst eine leere Info-Spalte (wird beim Übernehmen „Synonyme“)
  function synZiel(...args) { return synZielTeil({  }, ...args); }
  function synPortion(...args) { return synPortionTeil({ einstellungen, synZiel }, ...args); }
  function oeffneSynFenster(...args) { return oeffneSynFensterTeil({ setModal, setSynFenster }, ...args); }
  function uebernehmeSynonyme(...args) { return uebernehmeSynonymeTeil({ aktiveListeId, listenIndex, setAktiveListe, setSynFenster, speichereIndex, synFenster, synZiel }, ...args); }

  function oeffneModal(...args) { return oeffneModalTeil({ aktiveListe, setEditSpalteTyp, setListeMenueId, setModal, setModalFehler, setModalInput, slotNamenVorschlag }, ...args); }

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
  function entferneMarkierungen(...args) { return entferneMarkierungenTeil({ aktiveListeId, setAktiveListe, setFaelligTick }, ...args); }
  function nimmVokabelHeraus(...args) { return nimmVokabelHerausTeil({ flashTimerRef, flashWeiterRef, naechsteVokabelState, quiz, setQuiz, setzeHerausgenommen }, ...args); }
  function loescheVokabel(...args) { return loescheVokabelTeil({ aktiveListe, aktiveListeId, setAktiveListe, setBearbeiteVokabel, setModal }, ...args); }

  function fuehreListenZusammen(...args) { return fuehreListenZusammenTeil({ aktiveListe, aktiveListeId, mergeQuelleId, setAktiveListe, setMergeQuelleId, setModal }, ...args); }

  // ── Export-Aktionen ───────────────────────────────────────────────────────
  function generiereKombiniertenExport(...args) { return generiereKombiniertenExportTeil({  }, ...args); }
  function kopiereListen(...args) { return kopiereListenTeil({ generiereKombiniertenExport, setExportKopiert }, ...args); }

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
  function renderExportArtWahl(...args) { return renderExportArtWahlTeil({ exportWas, oeffneExport, tt }, ...args); }

  // Export-Dateien: Endung immer .txt (nimmt jedes Ziel an), Inhalt steht im Namen: "Name - JSON.txt" / "Name - TXT.txt"
  function exportStandardName(...args) { return exportStandardNameTeil({ listenIndex }, ...args); }
  // eingegebener Name → Dateiname: Zeichen, die Dateisysteme nicht erlauben, raus; leer → Vorschlag
  const dateiName = (name, standard) => (name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\.(txt|json)$/i, "").trim() || standard) + ".txt";
  const sicherungStandardName = () => `Vokabel-App Sicherung ${new Date().toISOString().slice(0, 10)}`;
  function teileAlsDatei(...args) { return teileAlsDateiTeil({  }, ...args); }
  // TXT-Export und Gesamtsicherung: erst Fenster mit Dateinamen, dann teileAlsDatei
  function oeffneDateiExport(...args) { return oeffneDateiExportTeil({ setDateiExport, setExportName, setModal }, ...args); }
  function bestaetigeDateiExport(...args) { return bestaetigeDateiExportTeil({ dateiExport, dateiName, exportName, exportStandardName, generiereKombiniertenExport, setDateiExport, setModal, sicherungStandardName, speichereSicherung, teileAlsDatei }, ...args); }



  // 132: Tabs per seitlichem Wischen wechseln (nur in der Tab-Übersicht; nicht vom Rand, nicht auf Reglern/Feldern/Farbkreis,
  // nicht beim Ziehen, Anheben oder Einsammeln von Kacheln) – der neue Tab gleitet von der Seite herein
  const wischRef = useRef({});
  wischRef.current.erlaubt = ansicht === "uebersicht" && !modal && !farbModus && !farbRad && !quizVokMax && !statistikVollbild && !slotSortModus && !listenSortModus;
  wischRef.current.tab = tab === "listen" ? "quiz" : tab;   // 225: Listen gehören zum Quiz-Tab
  wischRef.current.wechsel = neu => { handleTabWechsel(neu); window.scrollTo(0, 0); };   // sofort, ohne Gleiten (das ließ die feststehenden Köpfe springen)
  useEffect(() => {
    const TABS = ["statistik", "quiz", "einstellungen"];
    let w = null;
    const quer = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if ((s.overflowX === "auto" || s.overflowX === "scroll") && e.scrollWidth > e.clientWidth + 2) return true; } return false; };
    const start = e => {
      w = null;
      if (e.touches.length !== 1 || !wischRef.current.erlaubt) return;
      const x = e.touches[0];
      if (x.clientX < 24 || x.clientX > window.innerWidth - 24) return;   // Rand: Zurück-Geste des Systems
      const el = e.target;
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
  function handleTabWechsel(neuerTab, ...rest) { const ueber = tab === "statistik" && neuerTab === "quiz"; const r = handleTabWechselTeil({ listenWahl, ladeTafelListen, aktiverSlot, ansicht, auswahlTafelRef, beendeMultiAuswahl, getSlotEintrag, ladeSlot, ladeSlotStatistik, multiAuswahl, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, setAktiverSlot, setEinstBereich, setEinstUnter, setFarbTab, setGespeicherteVokabelgruppe, setListenWahl, setMultiAuswahl, setMultiStart, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizTabListen, setSessionSlotAktiv, setSlotSektionAufgeklappt, setSlotVorschau, setStatistikVollbild, setTab, sichtbareListen, slotSektionAufgeklappt, slotVorschau, statistikAktiverSlot, statistikBereichTyp, statistikCheckboxAuswahl, statistikListenIds, tab, toggleSlotSektion, zurUebersetzung }, neuerTab, ...rest); if (ueber) uebernimmStatistikFilter(); return r; }   // nach dem Laden einer offenen Auswahl

  // Statistik: Quiz direkt mit den Vokabeln einer Gruppe (z. B. Negativ) starten.
  // Quiz-Tab wird darauf eingestellt (Bereich = diese Vokabeln, ohne Score-Grenze, Gelernte erlaubt,
  // ohne Quiz-Pakete, gespeicherte Konfiguration gelöst); Spalten/Abfrage-Modus bleiben wie im Quiz-Tab.
  // Passt die Gruppe zur Quiz-Auswahl (gleiche Abfrageart, Listen enthalten), läuft eine einmalige Runde,
  // die Auswahl, Konfiguration und Quiz unberührt lässt – sonst wird der Quiz-Tab umgestellt.
  function gruppenQuizPasst(...args) { return gruppenQuizPasstTeil({ aktiveListeId, quizAbfrageArt, quizTabListen }, ...args); }
  function starteGruppenQuiz(...args) { return starteGruppenQuizTeil({ setQuizFaellig, getKombinierteListe, gruppenQuizPasst, gruppenQuizStartRef, setAktiverSlot, setGespeicherteVokabelgruppe, setGruppenAenderungsDialog, setGruppenQuiz, setGruppenQuizTick, setQuiz, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizGelerntEinschliessen, setQuizReihenfolge, setQuizSchlechtesteMaxScore, setQuizSessionModus, setQuizTabListen, setSessionSlotAktiv, setSessionUeberschreibenModal, setSlotSektionAufgeklappt, setStatistikVollbild, setTab, starteQuiz, wechsleQuizArt }, ...args); }
  const [gruppenQuizTick, setGruppenQuizTick] = useState(0);
  useEffect(() => {
    if (gruppenQuizStartRef.current === 0 || tab !== "quiz") return;
    if (--gruppenQuizStartRef.current > 0) { setGruppenQuizTick(t => t + 1); return; }
    starteQuiz(true);
    setQuiz(q => q && { ...q, ausStatistik: true });
  }, [gruppenQuizTick]);


  // ── Import-Aktionen ───────────────────────────────────────────────────────
  function resetImport(...args) { return resetImportTeil({ neuListePlatzRef, setImportBestehendId, setImportDateiname, setImportFehler, setImportJsonData, setImportMapping, setImportMehrfachListen, setImportNeuName, setImportNeuerOrdner, setImportParsed, setImportText, setImportZielTyp }, ...args); }

  function autoMappeKolumnen(...args) { return autoMappeKolumnenTeil({  }, ...args); }

  function analysiereImport(...args) { return analysiereImportTeil({ autoMappeKolumnen, importNeuName, importText, setImportFehler, setImportJsonData, setImportMapping, setImportMehrfachListen, setImportNeuName, setImportParsed, setImportSprache, setImportText, sprachFilter }, ...args); }

  function importiereAlleListen(...args) { return importiereAlleListenTeil({ importMehrfachListen, importSprache, importZielOrdner, listenIndex, resetImport, setAnsicht, setListenOrdnerOffen, speichereIndex }, ...args); }

  function importiereAusJsonDaten(...args) { return importiereAusJsonDatenTeil({ importJsonData, importZielOrdner, listenIndex, resetImport, setAnsicht, setListenOrdnerOffen, speichereIndex }, ...args); }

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
            {offen ? (z.wahl ? <span data-bestaetigen>Bestätigen</span> : <>{z.text}<span aria-hidden="true" style={{marginLeft:6, fontSize:"0.7em"}}>▲</span></>) : z.text}</button>
        </div>); })}
    </div>
  );
  // Auswahl in einem „Bestätigen“-Bereich: übernehmen, zuklappen, Knopf leuchtet kurz
  const einstWahl = (k, fn) => { fn(); setTimeout(() => { setEinstUnter(null); leuchte(`eu:${k}`); }, WAHL_ZU_MS); };
  const einstKopf = (key, titel, sub) => (
    <button className={`einst-kopf${einstBereich === key ? " offen" : ""}`} data-einst-kopf={key} data-offen={einstBereich === key ? "ja" : "nein"}
      onClick={() => schalteEinstBereich(key)} {...tt(einstBereich === key ? `${titel} zuklappen` : `${titel} aufklappen`)}>
      <span className="einst-kopf-text">{titel}{sub && <span className="einst-kopf-sub">{sub}</span>}</span>
      <span className="einst-kopf-pfeil">{einstBereich === key ? "▾" : "▸"}</span>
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
  function speichereSicherung(...args) { return speichereSicherungTeil({ setLetzteSicherung, teileAlsDatei }, ...args); }
  function ladeSicherungsDatei(...args) { return ladeSicherungsDateiTeil({ setSicherungFehler, setSicherungLaden }, ...args); }
  function bestaetigeWiederherstellen(...args) { return bestaetigeWiederherstellenTeil({  }, ...args); }
  const sicherungTage = einstellungen.sicherungErinnerung ?? 7;
  const sicherungAlt = (() => {
    if (!sicherungTage || !listenIndex.length || Date.now() - sicherungSpaeter < SICHERUNG_TAG_MS) return null;
    const seit = letzteSicherung || lsGet(SK.sicherungBasis);
    if (!seit || Date.now() - seit < sicherungTage * SICHERUNG_TAG_MS) return null;
    return { tage: Math.floor((Date.now() - seit) / SICHERUNG_TAG_MS), nie: !letzteSicherung };
  })();

  function exportiereAlsJson(...args) { return exportiereAlsJsonTeil({ exportStandardName, setExportName, setJsonExportIds, setModal }, ...args); }

  function exportiereAlsJsonBestaetigt(...args) { return exportiereAlsJsonBestaetigtTeil({ dateiName, exportName, exportStandardName, jsonExportIds, jsonExportOptionen, setJsonExportIds, setModal, teileAlsDatei }, ...args); }

  function setzeMapping(...args) { return setzeMappingTeil({ setImportMapping }, ...args); }

  function getBestehendeListe(...args) { return getBestehendeListeTeil({ importBestehendId }, ...args); }

  // Gibt die Ziel-Optionen für bestehende Liste zurück:
  // aktive Spalten (by name) + freie Slots (als "Neu: typ")
  function getBestehendZielOptionen(...args) { return getBestehendZielOptionenTeil({  }, ...args); }

  function fuehreImportDurch(...args) { return fuehreImportDurchTeil({ getBestehendeListe, imListenOrdner, importBestehendId, importMapping, importNeuName, importParsed, importSprache, importZielTyp, listenIndex, resetImport, setAnsicht, setImportFehler, speichereIndex }, ...args); }

  // ── Quiz-Aktionen ─────────────────────────────────────────────────────────
  function toggleQuizSpalte(...args) { return toggleQuizSpalteTeil({ quizFrageTyp, setQuizAntwortTypenGeordnet, setQuizAusgewaehlt, setQuizFrageTyp, setQuizInfoTypenSession, setQuizSpalteModus }, ...args); }

  function toggleSpalteRolle(...args) { return toggleSpalteRolleTeil({ leuchte, quizAntwortTypenGeordnet, quizArt, quizFrageTyp, quizInfoTypenSession, setQuizAntwortTypenGeordnet, setQuizFrageTyp, setQuizInfoTypenSession, setQuizSpalteModus }, ...args); }

  function toggleInfoSpalte(...args) { return toggleInfoSpalteTeil({ setQuizZeigeInfo }, ...args); }

  function toggleVokCheckbox(...args) { return toggleVokCheckboxTeil({ setQuizCheckboxAuswahl }, ...args); }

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
  function loeseOrdnerAuf(...args) { return loeseOrdnerAufTeil({ getSlotsData, rasterEinordnen, setSlotOrdner, setSlotsData, slotOrdner }, ...args); }
  function loescheOrdnerKomplett(...args) { return loescheOrdnerKomplettTeil({ getSlotsData, loescheSlotEintrag, rasterEinordnen, setSlotOrdner, setSlotsData, slotOrdner }, ...args); }   // 423
  function benenneOrdnerUm(...args) { return benenneOrdnerUmTeil({ getSlotsData, setOrdnerUmbenennen, setSlotsData }, ...args); }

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
  function faelligeSchluessel(...args) { return faelligeSchluesselTeil({}, ...args); }
  const faelligVonSlots = ids => faelligeSchluessel(ids.map(id => getSlotEintrag("gespeichert", id)?.konfiguration).filter(Boolean));
  const faelligVonListen = ids => faelligeSchluessel([{ listenIds: ids }]);
  // 290: „🔁 Fällige wiederholen“ / „✗ Negative abfragen“ in den Menüs entfallen – das machen die Vokabel-Schalter
  // fällige Vokabeln über alle sichtbaren Listen (für „🔁 Fällige wiederholen“) – beim Öffnen der Auswahl neu berechnet
  const faelligAlle = useMemo(() => slotSektionAufgeklappt && (tab === "quiz" || tab === "statistik") ? faelligeSchluessel([{ listenIds: sichtbareListen.map(l => l.id) }]) : [],
    [slotSektionAufgeklappt, tab, listenIndex, sprachFilter, quizArt, faelligTick]);   // eslint-disable-line react-hooks/exhaustive-deps
  function ladeFaellige(...args) { return ladeFaelligeTeil({ setQuizGelerntEinschliessen, aktuelleKonfiguration, applyKonfiguration, ausListeRef, auswahlTafelRef, leuchte, setAktiverSlot, setAnsicht, setGespeicherteVokabelgruppe, setListenWahl, setMultiAuswahl, setSlotSektionAufgeklappt, setSlotVorschau, setTab }, ...args); }
  function applyKonfiguration(...args) { return applyKonfigurationTeil({ setQuizGrund, setQuizNegativ, faelligStandard, setQuizFaellig, getKombinierteListe, listenIndex, setQuizArt, setQuizArtStash, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizHeuteEinschliessen, setQuizTabListen, setStartLeerHinweis, wendeArtEinstellungenAn }, ...args); }

  // Nach dem Antippen einer Kachel bleibt die Auswahl einen Moment offen, damit man die neu markierte Kachel sieht
  function schliesseSlotsVerzoegert(...args) { return schliesseSlotsVerzoegertTeil({ leuchte, setSlotSektionAufgeklappt, slotZuTimerRef }, ...args); }

  function ladeSlot(...args) { return ladeSlotTeil({ aktiverSlot, setQuizLernFilter, setQuizGelerntEinschliessen, aktiviereSlotFortschritt, applyKonfiguration, ausListeRef, getSlotEintrag, listeAlsQuizVorbereiten, neuImOrdnerRef, schliesseSlotsVerzoegert, setAktiverSlot, setGespeicherteVokabelgruppe, setQuizAbfrageModusAufgeklappt, setQuizEinstellungenAufgeklappt, setQuizListeAufgeklappt, setQuizReihenfolgeAufgeklappt, setQuizSessionAufgeklappt }, ...args); }
  // 217: Liste zum ersten Mal als Quiz – Standard-Einstellungen (wie früher „Quiz starten“), Kopf zeigt die Liste
  function listeAlsQuizVorbereiten(...args) { return listeAlsQuizVorbereitenTeil({ aktiviereSlotFortschritt, getSlotEintrag, initQuizDefaults, schliesseSlotsVerzoegert, setAktiverSlot, setGespeicherteVokabelgruppe, setGruppenAenderungsDialog, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizHeuteEinschliessen, setQuizListeAufgeklappt, setQuizPaketGroesse, setQuizSessionModus, setQuizTabListen, setSessionSlotAktiv, setSessionUeberschreibenModal, setStartLeerHinweis }, ...args); }
  // 217: „Quiz erstellen“ – Quiz-Tab mit dieser Liste (Listenauswahl ausgeblendet), Bereich + Einstellungen wählen;
  function erstelleQuiz(...args) { return erstelleQuizTeil({ erstellenFenster, neuImOrdnerRef, setErstellenFenster, setSlotOrdner, speichereAlsGespeichert }, ...args); }
  // 217: Einstellungen der Liste merken (beim Start einer Runde)
  function speichereListenKonfig(...args) { return speichereListenKonfigTeil({ aendereListenEintrag, aktuelleKonfiguration }, ...args); }

  // Quiz-Fortschritt der Abfrageart aus dem Slot-Eintrag aktivieren (oder kein Quiz, wenn es keinen gibt)
  function aktiviereSlotFortschritt(...args) { return aktiviereSlotFortschrittTeil({ setQuizPaketGroesse, setQuizSessionModus, setSessionSlotAktiv }, ...args); }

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
  function lernStandVon(...args) { return lernStandVonTeil({ slots }, ...args); }
  function setzeLernStand(...args) { return setzeLernStandTeil({ aendereListenEintrag, getSlotsData, setSlotsData }, ...args); }
  // alle: ganze Quiz in Abfrage-Reihenfolge; groesse: Paketgröße (null = alle auf einmal);
  // stand: gespeicherter Lernstand → Reihenfolge und Stelle von damals (fehlende Vokabeln fallen weg)
  function starteLernen(...args) { return starteLernenTeil({ aktiverSlot, erstelleVerlaufEintrag, lernEinstellungen, quizAbfrageArt, quizKombiListe, setLernResetFrage, setLernen }, ...args); }
  // Zusatzinfo dieser Vokabel zeigen? (Schalter auf dem Lernbildschirm, nur wenn es Info-Text gibt)
  function lernInfoZeigen(...args) { return lernInfoZeigenTeil({ lernEinstellungen }, ...args); }
  function lernenWeiter(...args) { return lernenWeiterTeil({ lernInfoZeigen, setLernen }, ...args); }
  function lernenVor(...args) { return lernenVorTeil({ setLernen }, ...args); }
  function lernenZurueck(...args) { return lernenZurueckTeil({ setLernen }, ...args); }
  function beendeLernen(...args) { return beendeLernenTeil({ klappeUebersichtEin, setLernen }, ...args); }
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
  const multiVonSlot = slot => (slot ? getSlotEintrag(slot.typ, slot.id)?.multi : null) || null;

  function speichereAlsGespeichert(...args) { return speichereAlsGespeichertTeil({ aktiverSlot, aktuelleKonfiguration, getSlotsData, multiVonSlot, neuImOrdnerRef, neuPlatzRef, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, rasterEinordnen, setAktiverSlot, setGespeicherteVokabelgruppe, setSlotsData }, ...args); }

  // Geänderte Vokabelauswahl in die geladene gespeichertes Quiz übernehmen. Ihr Quiz-Fortschritt (je Abfrageart)
  // passt sich an: „abgefragt“ behält nur Vokabeln im neuen Bereich, neue zählen als noch nicht abgefragt
  function ueberspeichereSession(...args) { return ueberspeichereSessionTeil({ aktiverSlot, getKombinierteListe, getSlotEintrag, getSlotsData, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, setSessionSlotAktiv, setSlotsData, speichereAlsGespeichert }, ...args); }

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
    window.scrollTo(0, 0);
  }
  const stelleStandHer = st => { setQuizTabListen(st.quizTabListen); setQuizBereichTyp(st.quizBereichTyp); setQuizCheckboxAuswahl(st.quizCheckboxAuswahl); };
  // 299: Bereich des Geladenen wählen (lang auf „Vokabeln“ im Quiz-Tab bzw. auf die Anzahl in der Statistik)
  function waehleBereichGeladen(ziel = "quiz") {
    if (!quizTabListen.length) return;
    bereichZielRef.current = ziel;
    setSlotSektionAufgeklappt(false); setTab("quiz"); setAnsicht("uebersicht");
    setQuizBereichTyp("bereich"); setQuizVonBisModus(false); setQuizVonBisErster(null);
    schliesseQuizBereiche("einzel"); setQuizListeAufgeklappt(true);
    window.scrollTo(0, 0);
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
  function starteAufteilen(...args) { return starteAufteilenTeil({ setAktiverSlot, setAufteilen, setGespeicherteVokabelgruppe, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizListeAufgeklappt, setQuizTabListen, setQuizVonBisErster, setQuizVonBisModus, setSlotSektionAufgeklappt, setTab, zurUebersetzung }, ...args); }
  function aufteilenStand(a = aufteilen) {
    const liste = a && lsGet(SK.liste(a.listeId));
    if (!liste) return null;
    const anzahl = liste.vokabeln.length;
    const gruppen = aufteilenGruppen(anzahl, a.von || 1, a.bis || anzahl, a.groesse, a.restAnhaengen);
    const vorhanden = new Set(slots.gespeichert.map(x => x.name));
    const basis = (a.name || "").trim() || liste.name;
    return { liste, anzahl, gruppen: gruppen.map(([v, b]) => {
      const name = `${basis} (${v} - ${b})`;
      return { von: v, bis: b, name, vorhanden: vorhanden.has(name) };
    }) };
  }
  function legeAufteilenAn(...args) { return legeAufteilenAnTeil({ aktuelleKonfiguration, aufteilen, aufteilenStand, getSlotsData, neuImOrdnerRef, rasterEinordnen, setAufteilen, setSlotOrdner, setSlotSektionAufgeklappt, setSlotsData }, ...args); }

  // Kopie einer gespeicherten Konfiguration unter neuem Namen: gleiche Einstellungen,
  // eigener (leerer) Quiz-Fortschritt, erster freier Platz im Raster
  function dupliziereSlot(...args) { return dupliziereSlotTeil({ getSlotsData, rasterEinordnen, setSlotsData }, ...args); }
  // freier Name "Name (Kopie)", "Name (Kopie 2)" …
  function kopieName(...args) { return kopieNameTeil({ slots }, ...args); }

  function benenneSlotUm(...args) { return benenneSlotUmTeil({ getSlotsData, setSlotsData }, ...args); }

  // Auswahl löschen (nach Rückfrage): Konfigurationen bzw. Listen mit Vokabeln
  function loescheAuswahl(...args) { return loescheAuswahlTeil({ loescheListenOrdnerKomplett, loeseListenOrdnerAuf, loeseOrdnerAuf, loescheOrdnerKomplett, aktiveListeId, auswahlLoeschen, listenIndex, loescheSlotEintrag, setAktiveListe, setAktiveListeId, setAnsicht, setAuswahlLoeschen, setListenWahl, setMultiAuswahl, speichereIndex }, ...args); }

  function loescheSlotEintrag(...args) { return loescheSlotEintragTeil({ aktiverSlot, getSlotsData, setAktiverSlot, setLoescheSlotNr, setSessionSlotAktiv, setSlotsData, zurUebersetzung }, ...args); }

  // Quiz-Fortschritt je Abfrageart (Übersetzung / Diktat / Akzente) getrennt im Slot-Eintrag
  function updateSlotSF(...args) { return updateSlotSFTeil({ aendereListenEintrag, getSlotsData, setSlotsData }, ...args); }

  function sessionSlotKonflikt() {
    const slot = lsGet(SK.sessionAktiv);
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

  function speichereSessionSlotNeu(paketGroesse, gesamtVoks, startScores = {}, forceTyp, forceId, extra = {}) {
    const slotTyp = forceTyp ?? aktiverSlot?.typ ?? null;
    const slotId = forceId ?? aktiverSlot?.id ?? null;
    const art = quizAbfrageArt;
    const sessionObj = { slotTyp, slotId, art, listenIds: [...quizTabListen], vokabelAuswahl: Array.from(quizCheckboxAuswahl), bereichTyp: quizBereichTyp, abgefragt: [], gesamt: gesamtVoks, paketGroesse, startScores,
      startZeit: Date.now(), erst: {}, pakete: 0, paketGroessen: [], ...extra };
    lsSet(SK.sessionAktiv, sessionObj);
    setSessionSlotAktiv(sessionObj);
    if (slotTyp && slotId) updateSlotSF(slotTyp, slotId, sessionSF(sessionObj), art);
    return sessionObj;
  }
  // Teil des Quiz-Objekts, der im Slot-Eintrag je Abfrageart gespeichert wird
  const sessionSF = x => ({ abgefragt: x.abgefragt, gesamt: x.gesamt, paketGroesse: x.paketGroesse, startScores: x.startScores, startZeit: x.startZeit, erst: x.erst, pakete: x.pakete, paketGroessen: x.paketGroessen || [],
    faelligIds: x.faelligIds || [], faelligStart: x.faelligStart || {}, zuLernenIds: x.zuLernenIds || [],   // 267/268/440: Fällige und „Zu lernen“ dieses Durchlaufs
    ...(x.faelligZiel != null ? { faelligZiel: x.faelligZiel } : {}) });   // nur ältere Stände (gesamt ohne Fällige)
  // Neuer Durchlauf einer bestehenden Quiz (nach „Nochmal“ / Durchlauf-Ende): Start-Scores, Startzeit,
  // erste Bewertungen und Paketzahl neu beginnen – für die Quiz-Auswertung am Ende
  // 442: beim Paket-Start die Gesamtzahl merken (für Verlauf-Knöpfe nicht geladener Quiz) und später dazugekommene
  // Vokabeln in die Start-Scores nehmen (Auswertung); ältere Stände: faelligZiel/quizGesamt entfallen
  function merkeGesamt(gesamt, voks, feld) {
    const s = lsGet(SK.sessionAktiv);
    if (!s) return;
    const { faelligZiel: _fz, quizGesamt: _qg, ...rest } = s;
    const fehlt = voks.filter(v => !(v.id in (s.startScores || {})));
    const upd = { ...rest, gesamt, ...(fehlt.length ? { startScores: { ...(s.startScores || {}), ...Object.fromEntries(fehlt.map(v => [v.id, v[feld]?.score ?? null])) } } : {}) };
    lsSet(SK.sessionAktiv, upd); setSessionSlotAktiv(upd);
    if (upd.slotTyp && upd.slotId) updateSlotSF(upd.slotTyp, upd.slotId, sessionSF(upd), upd.art || "uebersetzung");
  }
  function sessionDurchlaufStarten(slot, voks, feld) {
    if (slot.startScores && Object.keys(slot.startScores).length > 0) { setSessionSlotAktiv(slot); return; }
    const neu = { ...slot, startScores: Object.fromEntries(voks.map(v => [v.id, v[feld]?.score ?? null])), startZeit: Date.now(), erst: {}, pakete: 0, paketGroessen: [] };
    lsSet(SK.sessionAktiv, neu);
    setSessionSlotAktiv(neu);
    if (neu.slotTyp && neu.slotId) updateSlotSF(neu.slotTyp, neu.slotId, sessionSF(neu), neu.art || "uebersetzung");
  }
  // Erste Bewertung je Vokabel in dieser Runde: "richtig" | "falsch" | "aufgedeckt"
  function erstAusQuiz(...args) { return erstAusQuizTeil({  }, ...args); }

  function updateSessionSlotFortschritt(...args) { return updateSessionSlotFortschrittTeil({ erstAusQuiz, quiz, sessionSF, setSessionSlotAktiv, updateSlotSF }, ...args); }

  // Löscht nur den Fortschritt der aktuellen Abfrageart; die anderen Arten bleiben im Slot erhalten
  function loescheSessionSlot(...args) { return loescheSessionSlotTeil({ setSessionSlotAktiv, updateSlotSF }, ...args); }

  // "Neu": komplett neu beginnen – Quiz, Listen-/Vokabelauswahl und alle Abfrage-Einstellungen

  function initQuizDefaults(...args) { return initQuizDefaultsTeil({ aktiveListe, setQuizAntwortTypenGeordnet, setQuizAusgewaehlt, setQuizFrageTyp, setQuizInfoTypenSession, setQuizSpalteModus, setQuizZeigeInfo, setzeQuizEinstellungenZurueck }, ...args); }

  // Abfrage-Einstellungen ohne Spalten auf Standard (Quiz-Start aus Liste, "Neu")
  function setzeQuizEinstellungenZurueck(...args) { return setzeQuizEinstellungenZurueckTeil({ setAbfrageZielAnzahl, setAbfrageZielModus, setAbfrageZielScore, setAbfrageZielScoreTyp, setAbfrageZielWiederholung, setQuizArt, setQuizArtStash, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizGelerntEinschliessen, setQuizHeuteEinschliessen, setQuizListeAufgeklappt, setQuizModus, setQuizReihenfolge, setQuizSchlechtesteMaxScore, setQuizUnbeantwortetZuerst, setQuizVonBisErster, setQuizVonBisModus }, ...args); }

  function getKombinierteListe(...args) { return getKombinierteListeTeil({  }, ...args); }

  function toggleQuizTabListe(...args) { return toggleQuizTabListeTeil({ leuchte, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizTabListen }, ...args); }

  // Quiz-Tab: immer nur ein Bereich offen – wer einen öffnet, schließt alle anderen
  // aufgeklappter Zeilen-Knopf: oben der Wert (kurz), darunter „Bestätigen“ (antippen klappt zu)
  const offenText = (offen, kurz) => offen ? <span data-bestaetigen>Bestätigen</span> : kurz;
  function schliesseQuizBereiche(...args) { return schliesseQuizBereicheTeil({ setQuizLernTeileAufgeklappt, setMultiAuswahl, setQuizAbfrageModusAufgeklappt, setQuizEinstellungenAufgeklappt, setQuizListeAufgeklappt, setQuizReihenfolgeAufgeklappt, setQuizSessionAufgeklappt, setQuizStufeAufgeklappt, setSlotSektionAufgeklappt }, ...args); }
  function toggleSessionBereich(...args) { return toggleSessionBereichTeil({ quizSessionAufgeklappt, schliesseQuizBereiche, setQuizSessionAufgeklappt }, ...args); }


  function toggleReihenfolge(...args) { return toggleReihenfolgeTeil({ abfrageModusH, alleBereichH, dropdownImmuneRef, headerH, listenauswahlHeaderH, quizReihenfolgeAufgeklappt, reihenfolgeContainerRef, schliesseQuizBereiche, setQuizReihenfolgeAufgeklappt, slotH }, ...args); }

  function toggleEinstellungen(...args) { return toggleEinstellungenTeil({ abfrageModusH, alleBereichH, dropdownImmuneRef, einstellungenContainerRef, einstellungenH, headerH, listenauswahlHeaderH, quizEinstellungenAufgeklappt, reihenfolgeH, schliesseQuizBereiche, setQuizEinstellungenAufgeklappt, slotH }, ...args); }

  useEffect(() => { if (!quizAbfrageModusAufgeklappt) { setArtenMehrfach(null); setAntwortMehrfach(false); } }, [quizAbfrageModusAufgeklappt]);
  function toggleAbfrageModus(...args) { return toggleAbfrageModusTeil({ abfrageModusContainerRef, abfrageModusH, alleBereichH, dropdownImmuneRef, headerH, listenauswahlHeaderH, quizAbfrageModusAufgeklappt, schliesseQuizBereiche, setQuizAbfrageModusAufgeklappt, slotH }, ...args); }

  function toggleEinzelauswahl(...args) { return toggleEinzelauswahlTeil({ alleBereichH, dropdownImmuneRef, einzelauswahlRef, headerH, listenauswahlHeaderH, quizListeAufgeklappt, schliesseQuizBereiche, setQuizListeAufgeklappt, slotH }, ...args); }

  function toggleSlotSektion(...args) { return toggleSlotSektionTeil({ nichtsGeladen, statistikAktiverSlot, kommtAusListen, aktiverSlot, dropdownImmuneRef, headerH, leuchte, schliesseQuizBereiche, setAuswahlListen, setMultiAuswahl, setSlotAuswahl, setSlotSektionAufgeklappt, setSlotSortModus, slotContainerRef, slotH, slotSektionAufgeklappt, slotZuTimerRef, tab }, ...args); }



  // zurück zur Übersicht – eingeklappt (alle Bereiche zu bis auf die Quiz-Auswahl (190), nach oben); nur „Pause“ lässt
  // die Bereiche, wie sie waren
  function beendeQuiz(...args) { return beendeQuizTeil({ ausListeRef, klappeUebersichtEin, schliesseQuizBereiche, listenIndex, oeffneListeDetail, setAnsicht, setBlaettern, setListeVorschau, setListenOrdnerOffen, setQuiz, setSlotVorschau, setTab, zuEinstListen }, ...args); }
  function klappeUebersichtEin(...args) { return klappeUebersichtEinTeil({ schliesseQuizBereiche, setQuizModusInfoAufgeklappt, setSlotSektionAufgeklappt }, ...args); }

  // Statistik-Vollbild: Kopfzeile zeigt den Lernfortschritt der EINGEBLENDETEN Gruppen
  function renderVollbildKopf(...args) { return renderVollbildKopfTeil({ einstellungen, statistikArt, statistikFilter, statistikGefilterteVoks, tt }, ...args); }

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
  function einListenName(...args) { return einListenNameTeil({ listenIndex, quizBereichTyp, quizCheckboxAuswahl, quizTabListen }, ...args); }
  function slotNamenVorschlag(...args) { return slotNamenVorschlagTeil({ aktiverSlot, einListenName, multiVonSlot, quizTabListen, slots, spracheVonListe }, ...args); }

  // Suchleiste über einer Vokabelliste (Einzelauswahl Quiz/Statistik, Listenansicht): Treffer anspringen (‹ ›, Enter)
  // oder mit „nur Treffer“ filtern. Zeilen tragen data-such-ziel={art} data-such-id={vok.id}.
  // Vokabel-Auswahl: zum Anfang des nächsten zusammenhängenden gewählten Stücks springen (zyklisch)
  const sprungRef = useRef({});
  function auswahlStuecke(...args) { return auswahlStueckeTeil({  }, ...args); }
  function sprungKnopf(...args) { return sprungKnopfTeil({ auswahlStuecke, setSprungTick, sprungRef, tt }, ...args); }
  function suchInfo(...args) { return suchInfoTeil({  }, ...args); }
  // Hervorhebung einer Zeile: aktueller Treffer kräftig, weitere Treffer zart (linker Rand)
  function suchMarke(...args) { return suchMarkeTeil({  }, ...args); }
  function springeZuTreffer(...args) { return springeZuTrefferTeil({  }, ...args); }
  // Nach einer Aktion in der Vokabelliste (Häkchen, Von–Bis): Tastatur der Suche schließen und die Zeile im Blick halten –
  // verschoben wird nur, wenn sie danach verdeckt oder außerhalb liegt (Tastatur zu, Tafel unten, Liste länger), dann in die Mitte
  function sichtbarHalten(...args) { return sichtbarHaltenTeil({  }, ...args); }
  function zeileImBlick(...args) { return zeileImBlickTeil({ sichtbarHalten }, ...args); }
  // Lang-Druck auf eine Vokabelzeile: Von–Bis mit dieser Vokabel als Anfang
  function vonBisLangDruck(...args) { return vonBisLangDruckTeil({ quizVonBisErster, quizVonBisModus, setQuizVonBisErster, setQuizVonBisModus, tt, vonBisAbschliessen, vonBisTafelRef, zeileImBlick }, ...args); }
  // 361: Von–Bis abschließen – jede Vokabel im Bereich (samt Anfang und Ende) einzeln umschalten
  function vonBisAbschliessen(bisId) {
    const ids = quizBasisVoks.map(v => v.id), a = ids.indexOf(quizVonBisErster), b = ids.indexOf(bisId);
    if (a >= 0 && b >= 0) {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      setQuizCheckboxAuswahl(prev => { const neu = new Set(prev); ids.slice(lo, hi + 1).forEach(id => neu.has(id) ? neu.delete(id) : neu.add(id)); return neu; });
    }
    setQuizVonBisModus(false); setQuizVonBisErster(null);
  }
  function renderSuchleiste(...args) { return renderSuchleisteTeil({ springeZuTreffer, suchInfo, tt, ttFeld }, ...args); }

  // Kasten „In mehrere Quiz aufteilen“ im Quiz-Tab: Name, Gruppengröße, Bereich, Rest, Vorschau
  function renderAufteilenKasten(...args) { return renderAufteilenKastenTeil({ aufteilen, aufteilenStand, aufteilenSuche, setAufteilen, setAufteilenSuche, tt, ttFeld }, ...args); }

  // ── Farbschemata: 6 Vorlagen (nur duplizierbar) + eigene (bearbeiten, umbenennen, löschen) ──
  const eigeneSchemata = einstellungen.eigeneSchemata || [];
  const schemaName = (name) => {
    const namen = new Set([...FARB_VORLAGEN, ...eigeneSchemata].map(x => x.name.toLowerCase()));
    let n = `${name} (Kopie)`, i = 2;
    while (namen.has(n.toLowerCase())) n = `${name} (Kopie ${i++})`;
    return n;
  };
  function dupliziereSchema(...args) { return dupliziereSchemaTeil({ eigeneSchemata, einstellungen, schemaName, setSchemaBearbeiten, speichereEinst }, ...args); }
  // 🎲 Zufällige Farben: ersetzt das Schema „Zufall“ (umbenannte oder duplizierte bleiben erhalten)
  function zufallsSchema(...args) { return zufallsSchemaTeil({ eigeneSchemata, einstellungen, schemaBearbeiten, setSchemaBearbeiten, speichereEinst }, ...args); }
  function aendereEigenesSchema(...args) { return aendereEigenesSchemaTeil({ eigeneSchemata, einstellungen, speichereEinst }, ...args); }
  function loescheSchema(...args) { return loescheSchemaTeil({ eigeneSchemata, einstellungen, schemaBearbeiten, setModal, setSchemaBearbeiten, setSchemaMenueId, speichereEinst }, ...args); }
  const vollHex = h => /^#[0-9a-f]{3}$/i.test(h) ? "#" + h.slice(1).split("").map(c => c + c).join("") : h;
  function renderFarbschemata(...args) { return renderFarbschemataTeil({ aendereEigenesSchema, beendeFarbModus, dupliziereSchema, eigeneSchemata, einstZeile, einstellungen, farbModus, farbTab, oeffneFarbRad, schemaBearbeiten, setFarbTab, setModal, setModalFehler, setModalInput, setSchemaBearbeiten, setSchemaMenueId, speichereEinst, starteFarbModus, tt, ttFeld, vorhandeneSprachen, zufallsSchema }, ...args); }

  // ── Aufräum-Werkzeug: Klammerhinweise der Wort-Spalten in eine Info-Spalte verschieben ──
  function klammerAenderungen(...args) { return klammerAenderungenTeil({  }, ...args); }
  function verschiebeKlammern(...args) { return verschiebeKlammernTeil({ aktiveListe, klammerAenderungen, klammerZiel, listenIndex, setAktiveListe, setModal, speichereIndex }, ...args); }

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
  function starteFarbModus(...args) { return starteFarbModusTeil({ einstellungen, setElementVorschau, setFarbModus, setFarbVorschau, setSchemaBearbeiten }, ...args); }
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
  function listenRasterPlaetze(...args) { return listenRasterPlaetzeTeil({ listenIndex, listenOrdner, listenOrdnerOffen, minSpalten, sichtbareListen, sprachFilter }, ...args); }
  // 193: Listenauswahl (Quiz/Statistik) – Pfad über dem Raster (nur, wenn es Listen-Ordner gibt) und Ordner-Kacheln
  function listenAuswahlPfad(...args) { return listenAuswahlPfadTeil({ listenOrdner, listenOrdnerOffen, setListenOrdnerOffen, tt }, ...args); }
  function auswahlOrdnerZelle(...args) { return auswahlOrdnerZelleTeil({ listenIndex, listenOrdner, setListenOrdnerOffen, tt, vokabelAnzahl }, ...args); }

  // ── Beispielsätze ergänzen: Prompt für die nächste Portion, KI-Antwort einfügen, übernehmen ──
  function oeffneSatzFenster(...args) { return oeffneSatzFensterTeil({ setListenSaetze, setModal, setSatzFenster }, ...args); }
  function satzPortion(...args) { return satzPortionTeil({ einstellungen }, ...args); }
  function uebernehmeSaetze(...args) { return uebernehmeSaetzeTeil({ ladeSatzStand, listenSaetze, satzFenster, setListenSaetze, setSatzFenster }, ...args); }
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
  function listenMenue(...args) { return listenMenueTeil({ waehleListenBereich, faelligVonListen, listenKopieName, listenOrdner, oeffneExport, oeffneListeDetail, oeffneSatzFenster, oeffneSynFenster, resetImport, setAnsicht, setImportBestehendId, setImportZielTyp, setInGruppe, setKlammerZiel, setListeMenueId, setListeNurAus, setListenAuswahl, setListenBereich, setListenSortModus, setListenWahl, setMergeQuelleId, setModal, setModalFehler, setModalInput, setTab, setZuruecksetzenArten, sichtbareListen, sprachFilter, starteAufteilen, verschiebeListenInOrdner }, ...args); }

  // Listen-Übersicht als Raster wie bei den gespeicherten Konfigurationen: Lang-Druck → Menü
  // (Umbenennen, Duplizieren, Verschieben, Löschen), Lang-Druck und ziehen → verschieben; belegter Platz: tauschen.
  // Mit Sprachfilter rücken die sichtbaren Listen zusammen (Verschieben dann nur unter „Alle“).
  // Aktionen für eine Listen-Auswahl (Lang-Druck auf eine Kachel der Auswahl oder auf den Auswahl-Kopf)
  function listenWahlMenue(...args) { return listenWahlMenueTeil({ faelligVonListen, listenOrdner, listenOrdnerOffen, loeseListenOrdnerAuf, oeffneExport, setAuswahlLoeschen, setInGruppe, setListenAuswahl, setListenSortModus, setListenWahl, setVonBis, sprachFilter, verschiebeListenInOrdner, wahlListenIds }, ...args); }
  // Listen-Auswahl: die Knopfzeile oben wird zum grünen Bestätigen-Knopf („☑ n ausgewählt / ✓ Bestätigen“) – antippen beendet die Auswahl
  function listenWahlKopf(...args) { return listenWahlKopfTeil({ blitzt, exportKopiert, headerH, listenWahl, listenWahlMenue, setListenWahl, tt }, ...args); }
  // Einstellungen › Listen: angetippte Liste – Knopfzeile wird grün „‹Name› öffnen“, darunter die Info (wie bei den Quiz)
  function listeOeffnenKopf(...args) { return listeOeffnenKopfTeil({ blitzt, headerH, listenMenue, oeffneListeDetail, setListeVorschau, tt }, ...args); }
  function renderListeInfo(...args) { return renderListeInfoTeil({ quizListenUmschalter, auswahlHeute, tafelBereich, gleicheListen, einstellungen, gruppenKurz, infoKlapp, infoZu, lernstandJeArt, renderMiniKreise, satzStand, tt }, ...args); }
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
      ...(ohneNeu ? [] : [{ label: "＋ Neues Quiz aus Listen", fn: () => { neuImOrdnerRef.current = ordnerId; if (platz) neuPlatzRef.current = { ordner: ordnerId, platz }; setNeueSessionSchritt("art"); setModal("neue-session"); } }]),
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
  function listenNavi(...args) { return listenNaviTeil({ heuteFilter, setHeuteFilter, HEUTE_GRUPPEN, heuteStand, sichtbareListen, auswahlHeute, tt, slotEbenenMenue, listenEbenenMenue, headerH, listenKopfH, listenOrdner, listenOrdnerOffen, listenSortModus, listenWahl, minSpalten, pfadTeile, quizListenUmschalter, resetImport, setAnordnen, setAnsicht, setInGruppe, setListeVorschau, setListenAuswahl, setListenOrdnerOffen, setListenSortModus, setListenWahl, setSpaltenWahl, setTab, slotH, slotInfoH }, ...args); }
  function renderListenRaster(...args) { return renderListenRasterTeil({ FORTSCHRITT_FELD, quizArt, statistikArt, markiertKeys, ladeMarkiert, entferneMarkierungen, heuteFilter, setHeuteFilter, HEUTE_GRUPPEN, auswahlHeute, heuteStand, ladeHeute, vokabelgruppeGeaendert, slotZuTimerRef, faelligStandard, waehleListenBereich, alsQuizSpeichern, setListenWahl, ladeSlotStatistik, statistikAktiverSlot, wahlListenIds, schalterZaehlung, quizGrund, setQuizGrund, quizNegativ, setQuizNegativ, quizGelerntEinschliessen, setQuizGelerntEinschliessen, quizHeuteEinschliessen, setQuizHeuteEinschliessen, quizFaellig, setQuizFaellig, zeigeAuswahlTafel, slots, tab, slotEbenenMenue, listenEbenenMenue, vonBis, merkeVerschieben, zugRand, aktiverSlot, angehoben, auswahlTafel, auswahlTafelDaten, auswahlTafelRef, blaettern, blitzt, einstellungen, gruppenZiel, lasso, lernstandJeArt, leuchte, listeVorschau, listenAuswahl, listenFlagge, listenIndex, listenMenue, listenOrdner, listenOrdnerOffen, listenSortModus, listenWahl, listenWahlMenue, loeseListenOrdnerAuf, setAuswahlLoeschen, minSpalten, neuListePlatzRef, oeffneListeDetail, plaetzeRef, renderMiniKreise, resetImport, satzStand, setAnsicht, setBlaettern, setInGruppe, setListeVorschau, setListenAuswahl, setListenOrdnerOffen, setListenSortModus, setListenWahl, setOrdnerUmbenennen, setSlotVorschau, setTab, setVonBis, setzeListenPlaetze, sichtbareListen, slotDragId, slotDragZiel, slotGezogenRef, slotVorschau, slotZiehenRef, sprachFilter, tt, uebernimmListe, verschiebeListenInOrdner, verweilGeht, vokabelAnzahl, wahlUmschaltenRef }, ...args); }

  // Chips "Gespeichert" (sortierbar) und "Verlauf" (automatisch, letzte 5) – Quiz- und Statistik-Tab
  // Kopfzeile Verlauf & Gespeichert (Quiz- und Statistik-Tab): zu und auf gleich aufgebaut – Name + Ü/D/A;
  // aufgeklappt zusätzlich eine Info-Zeile (Listen · Nr. · Anzahl). Langer Druck (Quiz): Speichern.
  // Mehrfach-Auswahl übernehmen: mehrere → Multiquiz einstellen, eine → laden, keine → Auswahl beenden
  // 358: Statistik-Kopf ‹ › – blättert durch das, was auf der aktuellen Ebene der Listen- bzw. Quiz-Auswahl zu sehen ist
  // (Reihenfolge wie angezeigt, im Kreis); ein Ordner zählt mit seinem ganzen Inhalt. Wechselt auch den Quiz-Tab (geteilt).
  function statistikBlaetterElemente() {
    const art = auswahlListen ? "liste" : "slot";
    const daten = art === "liste" ? { ordner: listenOrdner, gespeichert: listenIndex } : { ordner: slots.ordner || [], gespeichert: slots.gespeichert || [] };
    const offen = art === "liste" ? listenOrdnerOffen : slotOrdner;
    const sichtbarL = new Set(sichtbareListen.map(l => l.id));
    const sichtbar = x => x.istOrdner ? eintraegeImOrdner(daten, x.id).some(y => art === "liste" ? sichtbarL.has(y.id) : slotSichtbar(y))
      : art === "liste" ? sichtbarL.has(x.id) : slotSichtbar(x);
    const a = ebenenAnsicht(art, offen);
    const elemente = anzeigeReihe(ebeneVon(daten, offen), a, art).filter(sichtbar);   // 392
    // 368: Stelle des Geladenen in der Ebene (−1: keins davon)
    const gleich = (a, b) => a.length === b.length && a.every(x => b.includes(x));
    const geladen = x => art === "liste"
      ? (x.istOrdner ? gleich(wahlListenIds([x.id]), quizTabListen) : quizTabListen.length === 1 && quizTabListen[0] === x.id)
      : (x.istOrdner ? blaetternRef.current?.id === x.id : statistikAktiverSlot?.typ === "gespeichert" && statistikAktiverSlot.id === x.id);
    let index = elemente.findIndex(x => blaetternRef.current?.art === art && blaetternRef.current.id === x.id && geladen(x));
    if (index < 0) index = elemente.findIndex(geladen);
    return { art, elemente, index };
  }
  function statistikBlaettern(richtung) {
    const { art, elemente, index: i } = statistikBlaetterElemente();
    if (!elemente.length) return;
    const n = elemente.length, ziel = elemente[i < 0 ? (richtung > 0 ? 0 : n - 1) : (i + richtung + n) % n];
    blaetternRef.current = { art, id: ziel.id };
    if (art === "liste") zeigeListenStatistik([ziel.id]);
    else beendeMultiAuswahl([ziel.id], ladeSlotStatistik);
    leuchte("slotkopf");
  }
  function beendeMultiAuswahl(ids, ...rest) { return beendeMultiAuswahlTeil({ setMultiAuswahl, stelleMultiquizEin }, wahlQuizIds(ids), ...rest); }
  // Speichern-Menü des Quiz (lang drücken auf den Quiz-Namen bzw. den Start-Knopf)
  function sessionSpeicherAktionen(...args) { return sessionSpeicherAktionenTeil({ aktiverSlot, getSlotEintrag, ladeSlot, oeffneModal, quizKombiListe, setModal, setModalInput, slotNamenVorschlag, ueberspeichereSession, vokabelgruppeGeaendert }, ...args); }
  function schalterRaster(...args) { return schalterRasterTeil({ schalterZaehlung, quizGrund, setQuizGrund, quizGelerntEinschliessen, setQuizGelerntEinschliessen, quizHeuteEinschliessen, setQuizHeuteEinschliessen, quizFaellig, setQuizFaellig, zeigeAuswahlTafel, slots }, ...args); }   // 305
  function renderSlotKopf(...args) { return renderSlotKopfTeil({ markiertMarke, heuteMarke, auswahlHeute, statistikBlaettern, statistikBlaetterElemente, alsQuizSpeichern, schalterRaster, tab, setStatistikFilter, waehleBereichGeladen, waehleListenBereich, aendereQuizVokabeln, bereichWahl, tafelBereich, nichtsGeladen, zeigeListenStatistik, wahlListenIds, schalterZaehlung, schalterStand, setzeSchalter, quizFaellig, getSlotsData, kommtAusListen, wahlQuizIds, listenOrdner, aktiverSlot, auswahlListen, auswahlTafelDaten, beendeMultiAuswahl, blitzt, einListenName, getSlotEintrag, headerH, kopieName, ladeSlot, ladeSlotStatistik, lernstandJeArt, leuchte, listenFlagge, listenIndex, listenWahl, listenWahlMenue, multiAuswahl, multiVonSlot, multiZusammenstellung, oeffneListeDetail, quizArt, quizBereichTyp, quizCheckboxAuswahl, quizKombiListe, quizTabListen, quizVokMax, renderMiniKreise, sessionSpeicherAktionen, setErstellenFenster, setLoescheSlotNr, setQuizListeAufgeklappt, setSlotSektionAufgeklappt, setSlotUmbenennen, setSlotVorschau, setSlotVorschauListe, setStatistikArt, sichtbareListen, slotOrdner, slotSektionAufgeklappt, slotSektionRef, slotVorschau, statistikAktiverSlot, statistikArt, statistikBasisVoks, statistikBereichTyp, statistikCheckboxAuswahl, statistikListenIds, toggleSlotSektion, tt, uebernimmListenWahl, vokabelgruppeGeaendert, vonBis, wechsleQuizArt }, ...args); }

  // Lernfortschritt je Art (Mini-Kreise) für eine Vokabelmenge; aus = keine passenden Vokabeln
  function lernstandJeArt(...args) { return lernstandJeArtTeil({ einstellungen }, ...args); }
  // Antwortarten einer Spalte: antippen wechselt sofort (die angetippte Art ersetzt die bisherigen); lang drücken › „☑ Mehrere wählen“:
  // dann schaltet antippen dazu/weg, mehrere → je Frage eine nach der Gewichtung; „Bestätigen“ im Zeilen-Knopf beendet die Mehrfach-Auswahl.
  // Akzente: Zusatz, der dazu- bzw. weggeschaltet wird; nur bei Fremdsprachen-Spalten und eingeschalteten Akzenten; mindestens eine Art außer Akzente bleibt an
  function renderModusKnoepfe(...args) { return renderModusKnoepfeTeil({ quizKombiListe, spracheVonListe, artenMehrfach, blitzt, einstellungen, leuchte, quizAntwortTypenGeordnet, quizAusgewaehlt, quizModus, quizSpalteModus, quizTabListen, setAntwortMehrfach, setArtenMehrfach, setQuizDiktatSpalte, setQuizSpalteModus, speichereEinst, tt, wechsleQuizArt }, ...args); }

  // Mini-Kreise Ü D A (zum Anzeigen; mit beiKlick zum Umschalten)
  function renderMiniKreise(...args) { return renderMiniKreiseTeil({ ttFeld }, ...args); }

  // Mehrfach-Auswahl bzw. Verschieben: Knöpfe an der Stelle von „＋ Neues Quiz“ / „Alle Listen“ / „＋ Neue Liste“ (gleiche Höhe – die Kacheln bleiben, wo sie sind)
  // geöffnete Gruppe: „← Alle Quiz › 📁 Name“ über dem „Neu“-Knopf
  // Pfad-Zeile über den Kacheln (immer): „Alle Quiz“ bzw. „← Alle Quiz › 📁 Name“; lang drücken: Neues Quiz, Fällige wiederholen;
  // rechts in der Mehrfach-Auswahl „Alle | Keine“, beim Verschieben „Fertig“ – die Zeile bleibt gleich hoch, nichts verrutscht
  // 193: Pfad „← Alle … › 📁 A › 📁 B“ (Quiz und Listen): antippen geht in die Ebene, lang drücken zeigt ihr Menü;
  // Kacheln auf einen Pfad-Teil ziehen legt sie dorthin (zielUnter: data-ordner-zurueck = oben, data-ordner-ziel = Ordner)
  function pfadTeile(...args) { return pfadTeileTeil({ listenWahl, multiAuswahl, setListenWahl, setMultiAuswahl, slotDragId, slotDragZiel, tt }, ...args); }
  // 217/222: EIN Umschalt-Knopf in der Pfad-Zeile – zeigt, was im Raster steht („Listen“ bzw. „Quiz“), antippen wechselt;
  // so hoch wie der Pfad (zweizeiliger Pfad → zweizeilig hoher Knopf)
  function quizListenUmschalter(...args) { return quizListenUmschalterTeil({ anordnenEintrag, minSpalten, setzeMinSpalten, slotOrdner, listenOrdnerOffen, auswahlStufe, setAuswahlStufe, setBlaettern, setListenSortModus, setListenWahl, setMultiAuswahl, setSlotSortModus, setSlotVorschau, tt }, ...args); }
  // 217: Pfad über den Listen in der Quiz-Auswahl
  // 217: Listen als Quiz-Kacheln – antippen fragt die Liste ab, kurz halten wählt nur (Blätter-Modus), Ordner antippen öffnet
  function uebernimmListe(...args) { return uebernimmListeTeil({ setQuizBereichTyp, setQuizCheckboxAuswahl, ladeSlot, leuchte, setBlaettern, setSlotVorschau, setSlotVorschauListe }, ...args); }
  function ordnerNavi(...args) { return ordnerNaviTeil({ setStatistikGesamt, slotEbenenMenue, listenEbenenMenue, einstellungen, faelligAlle, faelligVonSlots, headerH, minSpalten, multiAuswahl, neuImOrdnerRef, pfadTeile, quizListenUmschalter, setAnordnen, setInGruppe, setModal, setMultiAuswahl, setNeueSessionSchritt, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotOrdner, setSlotSektionAufgeklappt, setSlotSortModus, setSpaltenWahl, setStatistikFilter, slotAuswahl, slotH, slotInfoH, slotOrdner, slotSichtbarRef, slotSortModus, slots, speichereEinst, tt }, ...args); }
  function wahlLeiste(...args) { return wahlLeisteTeil({ listenAuswahl, listenSortModus, listenWahl, multiAuswahl, setListenAuswahl, setListenSortModus, setListenWahl, setMultiAuswahl, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotSortModus, sichtbareListen, slotAuswahl, slotSichtbarRef, slotSortModus, tt }, ...args); }
  function renderSlotBereiche(...args) { return renderSlotBereicheTeil({ aendereQuizVokabeln, vokabelgruppeGeaendert, slotZuTimerRef, faelligStandard, schalterZaehlung, schalterStand, setzeSchalter, quizGrund, setQuizGrund, quizNegativ, setQuizNegativ, quizGelerntEinschliessen, setQuizGelerntEinschliessen, quizHeuteEinschliessen, setQuizHeuteEinschliessen, quizFaellig, setQuizFaellig, zeigeAuswahlTafel, slotEbenenMenue, listenEbenenMenue, vonBis, merkeVerschieben, zugRand, FORTSCHRITT_FELD, aktiverSlot, angehoben, auswahlTafel, auswahlTafelDaten, auswahlTafelRef, blaettern, blitzt, chipStil, einstellungen, faelligVonSlots, gruppenZiel, kopieName, lasso, lernstandJeArt, leuchte, loeseOrdnerAuf, minSpalten, multiAuswahl, multiVonSlot, neuImOrdnerRef, neuPlatzRef, plaetzeRef, quizAbfrageArt, quizArt, renderSlotChip, setAuswahlLoeschen, setBlaettern, setInGruppe, setLoescheSlotNr, setModal, setMultiAuswahl, setNeueSessionSchritt, setOrdnerUmbenennen, setSlotAuswahl, setSlotOrdner, setSlotSektionAufgeklappt, setSlotSortModus, setSlotUmbenennen, setSlotVorschau, setSlotVorschauListe, setVerlaufOffen, setVonBis, setzeSlotPlaetze, slotAuswahl, slotChipLabel, slotDragId, slotDragZiel, slotGezogenRef, slotOrdner, slotSichtbar, slotSichtbarRef, slotSortModus, slotVorschau, slotZiehenRef, slots, sprachFilter, starteMultiquiz, statistikArt, stelleMultiquizEin, tab, tt, ttFeld, uebernimmSlots, verlaufOffen, verschiebeInOrdner, verweilGeht, wahlUmschaltenRef }, ...args); }

  // Info-Fläche unter dem Quiz-Kopf: immer das Quiz, die oben steht (angetippt, sonst die geladene bzw. die aktuelle Auswahl)
  function infoEintrag(...args) { return infoEintragTeil({ getSlotsData, wahlQuizIds, aktiverSlot, getSlotEintrag, multiAuswahl, quizBereichTyp, quizCheckboxAuswahl, quizTabListen, sichtbareListen, slotVorschau, statistikAktiverSlot, statistikBereichTyp, statistikCheckboxAuswahl, statistikListenIds }, ...args); }
  // feststehend unter dem Kopf (Quiz und Vokabel-Liste scrollen darunter hindurch), mit dem Pfeil auf eine Zeile einklappbar (gespeichert);
  // „📋 Vokabeln ansehen“ hängt die enthaltenen Vokabeln mit Listen-Nr. darunter an (Lücken als Trennzeile)
  // Gruppen kurz und einzeilig: „● 112 ✓ · ● 98 in Arbeit · ● 2850 nie · ● 11 ✗“ – der Punkt in der Farbe des Balken-Abschnitts (185)
  function gruppenKurz(...args) { return gruppenKurzTeil({  }, ...args); }
  const infoKlapp = () => { if (!infoZu) setSlotVorschauListe(false); setInfoZu(!infoZu); };   // 219: zuklappen schließt auch die Vokabel-Liste
  function renderSlotInfo(...args) { return renderSlotInfoTeil({ quizListenUmschalter, FORTSCHRITT_FELD, einstellungen, getSlotEintrag, gruppenKurz, headerH, infoEintrag, infoKlapp, infoZu, lernstandJeArt, listenIndex, quizArt, renderMiniKreise, setSlotVorschauListe, slotH, slotInfoRefCb, slotVorschauListe, slots, statistikArt, tt }, ...args); }

  // Nach dem Quiz direkt zur Statistik: mit Quiz → deren Eintrag (ganze Vokabelgruppe),
  // sonst genau die Vokabeln dieser Runde
  // Nach einer Gruppen-Runde aus der Statistik: zurück in genau diese Statistik (Auswahl, Art, Filter unverändert)
  function zurueckZurStatistik(...args) { return zurueckZurStatistikTeil({ setAnsicht, setQuiz, setTab }, ...args); }

  // Runde verlassen: zurück ins Lernen, in die Statistik (Gruppen-Runde) oder zur Übersicht
  function verlasseRunde(...args) { return verlasseRundeTeil({ beendeQuiz, quiz, zurueckZumLernen, zurueckZurStatistik }, ...args); }
  function zurueckZumLernen(...args) { return zurueckZumLernenTeil({ naechstesLernPaket, quizStufeRef, setAnsicht, setLernen, setQuiz }, ...args); }

  function zurRundenStatistik(...args) { return zurRundenStatistikTeil({ setSlotSektionAufgeklappt, aktiveListeId, aktiverSlot, getSlotEintrag, ladeSlotStatistik, quiz, setStatistikArt, setStatistikFilter, setStatistikVollbild, setTab, zurueckZurStatistik }, ...args); }

  function brecheQuizAb(...args) { return brecheQuizAbTeil({ beendeQuiz, quiz, setQuiz, updateSessionSlotFortschritt }, ...args); }
  function setzeQuizFort(...args) { return setzeQuizFortTeil({ quiz, setQuiz, setSessionSlotAktiv }, ...args); }

  function starteDiktat(force = false, overrideSlot = null, gruppe = null) {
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
    const schwelleDiktat = einstellungen.gelerntSchwelle ?? 0;
    const listenSlot = effSlot?.typ === 'gespeichert' || effSlot?.typ === "listen";   // 217: Liste wie gespeichertes Quiz
    if (isPakete && listenSlot && !force && vokabelgruppeGeaendert) { setGruppenAenderungsDialog(true); return; }
    const existingSlot = isPakete ? lsGet(SK.sessionAktiv) : null;
    const laufend = existingSlot && !sessionSlotKonflikt() && (listenSlot || (effSlot && overrideSlot === null)) ? existingSlot : null;
    // 440: dieselbe zentrale Berechnung wie beim Quiz (Diktat ohne Fällige)
    const heuteDazu = nochmalRef.current; nochmalRef.current = false;   // 441
    const menge = gruppe ? null : quizMengeFuer(voks, { feld: "diktatFortschritt", laufend, heuteDazu });
    if (menge) voks = menge.neue;
    const quizGesamt = isPakete && menge ? menge.gesamt : 0;   // 440: Gesamtzahl des ganzen Quiz
    const sessionIds = isPakete ? voks.map(v => v.id) : null;
    if (isPakete) {
      const startScores = Object.fromEntries(voks.map(v => [v.id, v.diktatFortschritt?.score ?? null]));
      if (laufend) sessionDurchlaufStarten(laufend, voks, "diktatFortschritt");
      else if (listenSlot) speichereSessionSlotNeu(quizPaketGroesse, quizGesamt, startScores, effSlot.typ, effSlot.id);
      else speichereSessionSlotNeu(quizPaketGroesse, quizGesamt, startScores, 'verlauf', overrideSlot?.typ === 'verlauf' ? overrideSlot.id : paketVerlaufId(effSlot));   // 244
      merkeGesamt(quizGesamt, voks, "diktatFortschritt");
    }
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

  // Regeln der laufenden Runde: Stufe der Einstellungen; Quiz nach dem Lernen ("lernen"): Regeln wie Leicht,
  // wie Schwer oder ohne Hilfen (Standard; „Lernen einstellen“), aber nie ein Punktabzug –
  // eine einmalige Gelegenheit, den Score zu verbessern
  function quizRegeln(...args) { return quizRegelnTeil({ einstellungen, lernEinstellungen, quizStufeRef }, ...args); }

  // 440: EIN Baustein für die zentrale Zählung – Übersicht, Quiz-Start, Diktat und Auswahl-Tafel rufen nur ihn, damit die
  // Einstellungen überall gleich eingehen. feld: Score der Abfrageart; laufend: Quiz-Stand dieses Durchlaufs;
  // fp: Fällige (sonst aus den geladenen Listen); heuteDazu: heute abgefragte für diesen Start dazunehmen („Nochmal!“)
  function quizFeldJetzt() {
    if (quizModus === "diktat") return "diktatFortschritt";
    return quizModus !== "rotierend" && quizAntwortTypenGeordnet.length > 0 && quizAntwortTypenGeordnet.every(t => quizSpalteModus[t] === "akzent") ? "akzentFortschritt" : "fortschritt";
  }
  function quizMengeFuer(voks, { feld = quizFeldJetzt(), laufend = null, fp = null, heuteDazu = false } = {}) {
    const schwelle = einstellungen.gelerntSchwelle ?? 0;
    const mitFaelligen = feld === "fortschritt" && schwelle > 0;
    const pool = fp || (mitFaelligen ? faelligePool(voks) : { eigene: [], fremde: [] });
    const gelerntDabei = v => quizGelerntEinschliessen && schwelle > 0 && (v[feld]?.score ?? -Infinity) >= schwelle;   // eingeschaltete Gelernte: keine Score-Grenze
    const festeIds = laufend && Object.keys(laufend.startScores || {}).length > 0 ? new Set(Object.keys(laufend.startScores)) : null;
    const m = quizMenge({ voks, feld, schwelle, eigene: mitFaelligen ? pool.eigene : [], fremde: mitFaelligen ? pool.fremde : [], grund: quizGrund, lernFilter: quizLernFilter,
      stufe: langStufeVon(quizGelerntEinschliessen, quizFaellig.an), eigeneAnteil: quizFaellig.eigeneAnteil ?? null,
      fremdeAn: quizFaellig.modus === "sprache", fremdeAnteil: quizFaellig.anteil, heuteAn: quizHeuteEinschliessen || heuteDazu, heuteSperre: tagesSperre(),
      zielOk: feld !== "diktatFortschritt" && abfrageZielModus === "score" && abfrageZielScoreTyp !== "session" ? v => gelerntDabei(v) || (v[feld]?.score ?? 0) < abfrageZielScore : null,
      begrenze: feld === "akzentFortschritt" ? a => begrenzeOhneAkzent(a, quizAntwortTypenGeordnet, festeIds) : null,
      ...(laufend ? { abgefragt: laufend.abgefragt, faelligAbgefragt: laufend.faelligIds, zuLernenAbgefragt: laufend.zuLernenIds } : {}) });
    return { ...m, fp: pool };
  }
  // 441: „Nochmal!“ – neuer Durchlauf gleich danach: die eben abgefragten sind heute schon dran, also „Heute“ einschalten
  function starteNochmal() { setQuizHeuteEinschliessen(true); nochmalRef.current = true; starteQuiz(true); }
  // stufe (optional): "lernen" = Quiz nach dem Lernen (nur Verbesserung möglich)
  // 267: fällige gelernte Vokabeln für das aktuelle Quiz – aus dem Quiz selbst (basisVoks) bzw. aus allen Listen der
  // abgefragten Sprache(n); nur mit den Spalten, die das Quiz abfragt; die am längsten wartenden zuerst
  // 310/313: getrennt – eigene (fällige der Auswahl, kommen ganz dazu) und fremde (außerhalb der Auswahl: übrige der
  // geladenen Listen und andere Listen derselben Sprache; Anteil per Schieber am Knopf „Langzeitgedächtnis“)
  function faelligePool(basisVoks) {
    const leer = { eigene: [], fremde: [] };
    const schwelle = einstellungen.gelerntSchwelle ?? 0;
    if (schwelle <= 0 || quizModus === "diktat") return leer;
    const spalten = quizModus === "rotierend" ? quizAusgewaehlt : quizAntwortTypenGeordnet;
    if (quizModus !== "rotierend" && spalten.length && spalten.every(t => quizSpalteModus[t] === "akzent")) return leer;   // Akzente: keine Fälligen
    const alleAbfragbar = quizModus === "rotierend" ? quizAusgewaehlt : [quizFrageTyp, ...quizAntwortTypenGeordnet].filter(Boolean);
    const akzentOhne = !quizRegeln().akzentOhneMischen;
    const ok = v => !v.herausgenommen && alleAbfragbar.every(t => v[t]) && (v.fortschritt?.score ?? -Infinity) >= schwelle && istFaellig(v.fortschritt)
      && antwortSpaltenFuer(v, spalten, quizSpalteModus, akzentOhne).length > 0;
    const ordne = a => a.sort((x, y) => (x.fortschritt?.stufeSeit || x.fortschritt?.letzteAbfrage || "").localeCompare(y.fortschritt?.stufeSeit || y.fortschritt?.letzteAbfrage || ""));
    const eigene = ordne(basisVoks.filter(ok));
    let fremde = [];
    if (quizTabListen.length) {   // auch ausgeschaltet – der Knopf zeigt, wie viele dazukämen
      const basis = new Set(basisVoks.map(v => v.id)), sprachen = new Set(quizTabListen.map(spracheVonListe));
      const ids = listenIndex.filter(l => sprachen.has(listeSprache(l))).map(l => l.id);   // auch die geladenen (außerhalb des Bereichs)
      fremde = ordne((getKombinierteListe(ids)?.vokabeln || []).filter(v => !basis.has(v.id) && ok(v)));
    }
    return { eigene, fremde };
  }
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
  function schalterZaehlung(quizIds, art = "slot") {   // 288: art "liste" – quizIds sind dann Listen-IDs (ganze Listen)
    const schwelle = einstellungen.gelerntSchwelle ?? 0, sperre = tagesSperre(), jetzt = Date.now();
    const vonListe = id => lsLesen(SK.liste(id))?.vokabeln || [];
    const voks = new Map();
    const tb = art === "liste" && gleicheListen(tafelBereich?.ids, quizIds) ? [...tafelBereich.auswahl] : null;   // 297/298: Bereich aus der Tafel
    quizIds.forEach(qid => { const k = art === "konfig" ? qid : art === "liste" ? (tb ? { listenIds: [qid], bereichTyp: "bereich", vokabelAuswahl: tb } : { listenIds: [qid] })
      : getSlotEintrag("gespeichert", qid)?.konfiguration || {};
      const a = k.bereichTyp === "bereich" && k.vokabelAuswahl?.length ? new Set(k.vokabelAuswahl) : null;
      (k.listenIds || []).forEach(lid => vonListe(lid).forEach(v => { const key = `${lid}__${v.id}`; if (!v.herausgenommen && (!a || a.has(key))) voks.set(key, v); })); });
    const faellig = v => schwelle > 0 && (v.fortschritt?.score ?? -Infinity) >= schwelle && istFaellig(v.fortschritt, jetzt);
    // 440: dieselbe zentrale Berechnung wie Übersicht und Quiz-Start (logik/quizMenge.js)
    const liste = [...voks].map(([id, v]) => ({ ...v, id }));
    const eigene = liste.filter(faellig);
    const fremde = [];   // 313: fällige außerhalb der Auswahl
    if (quizFaellig.modus === "sprache" && schwelle > 0) {
      const eigeneL = new Set([...voks.keys()].map(k => k.split("__")[0]));
      const sprachen = new Set(listenIndex.filter(l => eigeneL.has(l.id)).map(listeSprache));
      listenIndex.filter(l => sprachen.has(listeSprache(l))).forEach(l => vonListe(l.id).forEach(v => { const id = `${l.id}__${v.id}`;
        if (!v.herausgenommen && !voks.has(id) && faellig(v)) fremde.push({ id }); }));
    }
    const stufe = langStufeVon(quizGelerntEinschliessen, quizFaellig.an);
    const m = quizMengeFuer(liste, { fp: { eigene, fremde } });   // 440: Feld der eingestellten Abfrageart (Diktat, Akzente) wie in der Übersicht
    const anz = { ...m.anz, heute: m.k.heute.length, eigeneF: eigene.length };
    const auswahlAlle = anz.nie + anz.abgefragt + anz.negativ, auswahlAbgefragt = anz.abgefragt + anz.negativ;
    const zuLernen = zuLernenAnzahl(anz, quizGrund === "abgefragt" ? quizLernFilter.filter(g => g !== "nie") : quizLernFilter);   // 400
    const dazu = m.k.faellig.length + m.k.langzeit.length;
    return { ...anz, auswahlAlle, auswahlAbgefragt, zuLernen, stufe, pool: fremde.length, fremde: m.k.langzeit.length, faellig: dazu, faelligDazu: m.k.faellig.length,
      regulaer: m.neue.length, summe: m.offen, faelligMoeglich: schwelle > 0 };
  }
  // 272: fällige Vokabeln (Übersetzung) je Sprache über alle Listen – nur beim langen Drücken berechnet
  function faelligJeSprache() {
    const schwelle = einstellungen.gelerntSchwelle ?? 0, jetzt = Date.now();
    if (schwelle <= 0) return [];
    return vorhandeneSprachen.map(s => ({ code: s.code, kurz: SPRACH_KUERZEL[s.code] || sprachInfo(s.code).name,
      n: listenIndex.filter(l => listeSprache(l) === s.code).reduce((a, l) => a + (lsLesen(SK.liste(l.id))?.vokabeln || [])
        .filter(v => !v.herausgenommen && (v.fortschritt?.score ?? -Infinity) >= schwelle && istFaellig(v.fortschritt, jetzt)).length, 0) }));
  }
  function starteQuiz(force = false, overrideSlot = null, gruppe = null, stufe = null) {
    quizStufeRef.current = stufe;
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
    const existingSlot = isPaketeQ ? lsGet(SK.sessionAktiv) : null;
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

    if (isPaketeQ) {
      const startScores = Object.fromEntries(voks.map(v => [v.id, v[scoreFeld]?.score ?? null]));
      const extra = { faelligIds: [], faelligStart: {}, zuLernenIds: [] };
      if (laufend) sessionDurchlaufStarten(laufend, voks, scoreFeld);
      else if (listenSlot) speichereSessionSlotNeu(quizPaketGroesse, quizGesamt, startScores, effSlot.typ, effSlot.id, extra);
      else speichereSessionSlotNeu(quizPaketGroesse, quizGesamt, startScores, 'verlauf', overrideSlot?.typ === 'verlauf' ? overrideSlot.id : paketVerlaufId(effSlot), extra);   // 244: ein Paket behält seinen Eintrag
      merkeGesamt(quizGesamt, voks, scoreFeld);
    }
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
    const erstesTeile = voks[0][antwortTypen[0]]?.wert.split('/').map(s => s.trim()) || [];
    const spalteModus0 = loeseSpaltenModusAuf(quizSpalteModus, voks[0], frageTyp);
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
      const grenze = Math.max(3, Math.min(window.innerWidth > 700 ? 12 : 10, Math.floor((window.innerHeight - 250) / 52)));
      const basis = { spalten: (wechselnd ? alleAbfragbar : [quizFrageTyp, ...quizAntwortTypenGeordnet]).slice(0, 4), wechselnd, paare: Math.max(3, Math.min(ze.paare, grenze)), zeit: ze.zeit, sek: ze.sek,
        amEnde: !!r.zuordnungAmEnde, abzug: !!r.zuordnungAbzug, runde: 0, arten: rundenArten };
      if (nurZuordnung) {
        neuQuiz.abfrageZiel = null;
        neuQuiz.zuordnung = { ...basis, queue: voks.map(v => v.id), beantwortet: [] };
        setQuiz(zuordnungRunde(neuQuiz));
      } else setQuiz(mitZuordnungMix({ ...neuQuiz, zuordnungMix: basis }));
    } else setQuiz(neuQuiz);
    setAnsicht("quiz");
  }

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

  function wechsleZuMC(...args) { return wechsleZuMCTeil({ quiz, setQuiz }, ...args); }

  // 175: Bewertung einer früheren Karte der Runde ändern (nur richtig ↔ falsch). Score: Stand vor der Antwort wiederherstellen
  // und alle späteren Wertungen derselben Vokabel neu rechnen; Rundenzählung, Wiederholungs-Zähler und Diktat-Ergebnis mitziehen
  function umwerten(...args) { return umwertenTeil({ setQuiz }, ...args); }
  // Wischen im Quiz: nach rechts = eine Karte zurück, nach links = vorwärts bis zur aktuellen
  function rueckblickWischen(...args) { return rueckblickWischenTeil({ setQuiz }, ...args); }
  function renderRueckblick(...args) { return renderRueckblickTeil({ farbModusUI, farbRadUI, markiereVokabel, oeffneVokabelBearbeiten, quiz, renderVokabelEditor, setQuiz, tt, umwerten }, ...args); }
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

  if (ansicht === "quiz" && quiz && quiz.rueckIdx != null && quiz.rueckblick?.[quiz.rueckIdx] && ["eingabe", "aufgedeckt", "weitere", "richtig"].includes(quiz.phase)) return renderRueckblick();   // 175
  if (ansicht === "quiz" && quiz && quiz.modus === "diktat") {
    return DiktatAnsicht({ starteNochmal, markiereVokabel, beendeQuiz, blitzKey, diktatListeAufgeklappt, diktatManualPlays, eingabeRef, farbModusUI, farbRadUI, naechsteDiktatVokabel, naechstesPaketUI, nimmVokabelHeraus, oeffneVokabelBearbeiten, pruefeDiktatAntwort, quiz, renderKopfFortschritt, renderPaketLeiste, renderVokabelEditor, sessionAuswertungSeite, setDiktatListeAufgeklappt, setDiktatManualPlays, setQuiz, setQuizPaketGroesse, sprichDiktatNochmal, starteDiktat, tt, ttFeld, updateSessionSlotFortschritt, verlasseRunde, vokLang, weiterZurAuswertung, zeigeDiktatLoesung, zurRundenStatistik, zurueckZumLernen });
  }

  // ── Render: Quiz-Aktiv ────────────────────────────────────────────────────
  if (ansicht === "quiz" && quiz) {
    return AbfrageAnsicht({ starteNochmal, markiereVokabel, setzeQuizFort, aendereStimmen, akzentStand, beendeQuiz, beendeVerzoegerung, bewerteKarte, blitzKey, brecheQuizAb, brecheWiederholungAb, deckeKarteAuf, eingabeRef, einstellungen, farbModusUI, farbRadUI, geheZurueck, getAktVok, kachelMitAkzent, karteWeiter, klickeButton, memoryTippe, naechsteVokabel, naechstesPaketUI, nimmVokabelHeraus, oeffneVokabelBearbeiten, pruefeAkzente, pruefeAntwort, quiz, quizRegeln, renderKopfFortschritt, renderPaketLeiste, renderRundenErgebnis, renderVokabelEditor, sessionAuswertungSeite, setQuiz, setQuizPaketGroesse, setzeAkzentVariante, speichereEinst, starteQuiz, starteWiederholung, tt, ttFeld, ueberspringeWeitere, updateSessionSlotFortschritt, verlasseRunde, vokLang, waehleAkzentKachel, wechsleStimme, weiterZurAuswertung, zeigeLosung, zuordnungMixWeiter, zuordnungRunde, zuordnungTippe, zurRundenStatistik, zurueckZumLernen, zurueckZurStatistik });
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
      style={{...(typ === "verlauf" ? { width: "100%", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "center" } : {}), ...extraStil}}
      onClick={onClick}
      {...tt(`${label} – antippen: auswählen und Infos zeigen; laden mit dem grünen Knopf oben`,
        [{ label: "🗑 Löschen", gefahr: true, fn: () => setLoescheSlotNr({ typ, id }) }], { langText: label })}>
      {label}
    </button>
  );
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
  const statistikAlleListenObjekte = sichtbareListen.map(l => lsLesen(SK.liste(l.id))).filter(Boolean);   // 238: zwischengespeichert
  const statistikGewaehlteListenObjekte = statistikListenIds === null
    ? statistikAlleListenObjekte
    : statistikAlleListenObjekte.filter(l => statistikListenIds.has(l.id));
  const statistikBasisVoks = statistikGewaehlteListenObjekte.flatMap((l, lRank) =>
    l.vokabeln.map((v, vIdx) => v.herausgenommen ? null : ({...v, id: `${l.id}__${v.id}`, _origId: v.id, _listeId: l.id, _listeName: l.name, _spalten: l.spalten, _listenIndexRank: lRank, _listIndex: vIdx})).filter(Boolean)
  );
  const statistikGefilterteVoks = statistikBereichTyp === "bereich" && statistikCheckboxAuswahl.size > 0
    ? statistikBasisVoks.filter(v => statistikCheckboxAuswahl.has(v.id))
    : statistikBasisVoks;

  // ── Quiz: Berechnungen (auch im Header gebraucht) ────────────────────────
  const quizKombiListe = quizTabListen.length > 0 ? getKombinierteListe(quizTabListen) : null;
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
  const app = { quizMengeFuer, quizMengeJetzt, quizAkzentVoks, quizFeldJetzt, listenMenue, quizLernFilter, setQuizLernFilter, quizLernTeileAufgeklappt, setQuizLernTeileAufgeklappt, zeigeLernFilter, vonBisAbschliessen, vokWahlGeaendert, vokAuswahlZurueck, vokAuswahlAbbrechen, listeWerkzeuge, setListeWerkzeuge, umfangAuf, setUmfangAuf, waehleBereichGeladen, bereichWahl, oeffneListenTafel, alsQuizSpeichern, aendereQuizVokabeln, setStatistikGesamt, vokAuswahlZurTafel, tafelBereich, waehleListenBereich, quizGrund, setQuizGrund, quizNegativ, setQuizNegativ, faelligJeSprache, faelligePool, quizFaellig, setQuizFaellig, starteNurFaellige, istPaketQuiz, abfrageModusContainerRef, abfrageModusRef, abfrageZielAnzahl, abfrageZielModus, abfrageZielScore, abfrageZielScoreTyp, abfrageZielWiederholung, aendereStimmen, aktiveListe, aktiveListeId, aktiverSlot, akzenteAn, alleBereichH, alleBereichRef, ansichtSpaltenAn, antwortMehrfach, artenMehrfach, aufteilen, aufteilenStand, ausListeRef, auswahlListen, auswahlOrdnerZelle, begrenzeOhneAkzent, benenneSlotUm, bestaetigeWiederherstellen, blitzt, dateiName, dupliziereSlot, einstBereich, einstKopf, einstUnter, einstWahl, einstZeile, einstellungen, einzelauswahlRef, erstelleQuiz, erstelleVerlaufEintrag, erstellenFenster, exportiereAlsJsonBestaetigt, fileInputRef, fokusZeigt, fuehreImportDurch, fuehreListenZusammen, getBestehendZielOptionen, getBestehendeListe, getSlotEintrag, handleTabWechsel, headerH, importBestehendId, importDateiname, importFehler, importJsonData, importMapping, importMehrfachListen, importNeuName, importOrdnerWahl, importParsed, importSprache, importText, importZielTyp, importiereAlleListen, importiereAusJsonDaten, inGruppe, infoHeaderRef, infoKontextContainerRef, infoModus, jsonExportIds, jsonExportOptionen, klammerAenderungen, klammerZiel, ladeSicherungsDatei, ladeSlot, legeAufteilenAn, legeListenOrdnerAn, legeOrdnerAn, lernEinstellungen, lernResetFrage, lernStandVon, lernstandJeArt, letzteSicherung, leuchte, leuchtet, listeDetailKopfH, listeMenueId, listeNurAus, listeOeffnenKopf, listeVorschau, listenAuswahlPfad, listenBereich, listenContainerRef, listenFlagge, listenGelerntAusblenden, listenIndex, listenKopfRefCb, listenNavi, listenOrdner, listenOrdnerOffen, listenRasterPlaetze, listenSaetze, listenSortModus, listenWahl, listenWahlKopf, listenZeileH, listenZeileRef, listenauswahlHeaderH, listenauswahlHeaderRef, loescheSessionSlot, maxFenster, maxSpalte, mergeQuelleId, minSpalten, modalInput, neueSessionSchritt, oeffneModal, oeffneSatzFenster, oeffneSynFenster, oeffneVokabelBearbeiten, offenText, ordnerNavi, promptAnzahl, promptBeispiele, promptFalsch, promptModus, promptSprache, promptSynonyme, promptThema, quizAbfrageArt, quizAbfrageModusAufgeklappt, quizAntwortTypenGeordnet, quizArt, quizAusgewaehlt, quizBasisVoks, quizBereichTyp, quizCheckboxAuswahl, quizDiktatSpalte, quizDiktatUebersetzung, quizFokus, quizFrageTyp, quizGefilterteVoks, quizGelerntEinschliessen, quizHeuteEinschliessen, quizInfoTypenSession, quizKombiListe, quizListeAufgeklappt, quizModus, quizModusInfoAufgeklappt, quizPaketGroesse, quizReihenfolge, quizReihenfolgeAufgeklappt, quizSchlechtesteMaxScore, quizSessionAufgeklappt, quizSessionModus, quizSpalteModus, quizStufeAufgeklappt, quizTabListen, quizUnbeantwortetZuerst, quizVokMax, quizVonBisErster, quizVonBisModus, quizZeigeInfo, reihenfolgeContainerRef, renderAufteilenKasten, renderExportArtWahl, renderExportNamensFeld, renderFarbschemata, renderListeInfo, renderListenRaster, renderModusKnoepfe, renderSlotBereiche, renderSlotInfo, renderSlotKopf, renderSprachAuswahl, renderSuchleiste, resetImport, satzFenster, satzPortion, schalteEinstBereich, schliesseQuizBereiche, sessionContainerRef, sessionRef, sessionResetFrage, sessionSlotAktiv, sessionSlotKonflikt, sessionSpeicherAktionen, setAbfrageZielAnzahl, setAbfrageZielModus, setAbfrageZielScore, setAbfrageZielScoreTyp, setAbfrageZielWiederholung, setAnsicht, setAnsichtSpaltenAn, setAufteilen, setBearbeiteVokabel, setErstellenFenster, setFaelligTick, setGruppenAenderungsDialog, setGruppenQuiz, setImportBestehendId, setImportDateiname, setImportFehler, setImportJsonData, setImportMapping, setImportMehrfachListen, setImportNeuName, setImportParsed, setImportSprache, setImportText, setImportZielTyp, setInGruppe, setInfoModus, setJsonExportIds, setJsonExportOptionen, setKlammerZiel, setLernResetFrage, setListeNurAus, setListenBereich, setListenGelerntAusblenden, setMergeQuelleId, setModal, setModalInput, setNeueSessionSchritt, setPromptAnzahl, setPromptBeispiele, setPromptFalsch, setPromptModus, setPromptSprache, setPromptSynonyme, setPromptThema, setQuiz, setQuizBereichTyp, setQuizCheckboxAuswahl, setQuizDiktatSpalte, setQuizDiktatUebersetzung, setQuizGelerntEinschliessen, setQuizHeuteEinschliessen, setQuizListeAufgeklappt, setQuizModus, setQuizModusInfoAufgeklappt, setQuizPaketGroesse, setQuizReihenfolge, setQuizReihenfolgeAufgeklappt, setQuizSchlechtesteMaxScore, setQuizSessionAufgeklappt, setQuizSessionModus, setQuizStufeAufgeklappt, setQuizTabListen, setQuizUnbeantwortetZuerst, setQuizVonBisErster, setQuizVonBisModus, setSatzFenster, setSessionResetFrage, setSicherungLaden, setSlotSektionAufgeklappt, setSlotUmbenennen, setSpeicherDauerhaft, setStartLeerHinweis, setStatistikArt, setStatistikFilter, setStatistikListeZu, setStatistikSort, setStatistikVollbild, setSucheListe, setSucheQuiz, setSucheStatistik, setSynFenster, setTab, setUpdateStatus, setZuruecksetzenArten, setzeHerausgenommen, setzeLernEinst, setzeLernStand, setzeListeZurueck, setzeListenSprache, setzeMapping, setzeMinSpalten, setzeSpaltenArt, sichereAlles, sicherungErinnerungUI, sicherungFehler, sicherungInputRef, sicherungLaden, sicherungTage, sichtbareListen, slotContainerRef, slotH, slotNamenVorschlag, slotOrdner, slotSektionAufgeklappt, slotUmbenennen, slotVorschau, slots, speicherDauerhaft, speichereAlsGespeichert, speichereEinst, spracheVonListe, sprungKnopf, startLeerHinweis, starteAufteilen, starteLernen, starteQuiz, statistikAktiverSlot, statistikAlleListenObjekte, statistikArt, statistikBasisVoks, statistikBereichTyp, statistikCheckboxAuswahl, statistikFilter, statistikGefilterteVoks, statistikGewaehlteListenObjekte, statistikListeZu, statistikListenIds, statistikSort, statistikVollbild, stimmenWahl, suchInfo, suchMarke, sucheListe, sucheQuiz, sucheStatistik, synFenster, synPortion, teileAlsDatei, toggleAbfrageModus, toggleEinzelauswahl, toggleInfoSpalte, toggleQuizSpalte, toggleQuizTabListe, toggleReihenfolge, toggleSessionBereich, toggleSpalteRolle, toggleVokCheckbox, tt, ttFeld, uebernehmeSaetze, uebernehmeSynonyme, ueberspeichereSession, updateStatus, verschiebeInOrdner, verschiebeKlammern, verschiebeListenInOrdner, vokabelAufgeklappt, vonBisLangDruck, vorhandeneSprachen, wahlLeiste, wechsleQuizArt, zeileImBlick, zuruecksetzenArten };
  return (
    <>
      <style>{CSS}</style>{farbModusUI}{farbRadUI}
      <div className={`app${tabGleiten ? ` gleiten-${tabGleiten}` : ""}`} data-tab-gleiten={tabGleiten || undefined}>
        <div ref={headerRef} className="vb-kopf" style={{position:"sticky", top:0, zIndex:10, background:"var(--app-kopf)", ...(quizVokMax ? {display:"none"} : {})}}>
        <div className="topbar" style={{position:"relative"}}>
          <button className="info-schalter" data-info-schalter onClick={schalteInfoModus} title="Info-Modus: Elemente antippen, um sie erklärt zu bekommen">ⓘ</button>
          {statistikVollbild && tab === "statistik" ? renderVollbildKopf() : <span className="topbar-title">Vokabel-Trainer</span>}
          {!statistikVollbild && vorhandeneSprachen.length > 1 && (
            <div style={{position:"absolute", right:12, top:"50%", transform:"translateY(-50%)"}}>
              <button className="toggle-opt aktiv" style={{padding:"4px 10px", fontSize:"0.78rem", borderRadius:14, cursor:"pointer"}}
                onClick={() => setSprachMenuOffen(o => !o)}
                {...tt("Sprache wählen – zeigt nur Listen dieser Sprache")}>
                {sprachFilter === "alle" ? "🌐" : sprachInfo(sprachFilter).flagge}
                <span className="sprach-chip-name"> {sprachFilter === "alle" ? "Alle" : sprachInfo(sprachFilter).name}</span> ▾
              </button>
              {sprachMenuOffen && (<>
                <div style={{position:"fixed", inset:0, zIndex:20}} onClick={() => setSprachMenuOffen(false)}/>
                <div className="karte" style={{position:"absolute", right:0, top:"calc(100% + 6px)", zIndex:21, minWidth:220, marginBottom:0, boxShadow:"0 4px 16px rgba(0,0,0,0.15)"}}>
                  {[{ code:"alle", flagge:"🌐", name:"Alle Sprachen", anzahl: listenIndex.length },
                    ...vorhandeneSprachen.map(s => ({ ...s, anzahl: listenIndex.filter(l => listeSprache(l) === s.code).length }))
                  ].map(s => (
                    <div {...tt(s.code === "alle" ? "Listen aller Sprachen anzeigen" : `Nur Listen auf ${s.name} anzeigen`)} key={s.code} className="karte-zeile" style={{cursor:"pointer", background: sprachFilter === s.code ? "var(--haupt-flaeche)" : undefined}}
                      onClick={() => wechsleSprache(s.code)}>
                      <span style={{fontWeight: sprachFilter === s.code ? 700 : 500}}>{s.flagge} {s.name}</span>
                      <span style={{marginLeft:"auto", color:"var(--text2)", fontSize:"0.8rem"}}>{s.anzahl} Liste{s.anzahl !== 1 ? "n" : ""}</span>
                    </div>
                  ))}
                </div>
              </>)}
            </div>
          )}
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
        {!statistikVollbild && <div className="tabs">
          <button {...tt("Lernfortschritt und Scores ansehen")} data-auswahl-durchlass className={`tab${tab==="statistik"?" aktiv":""}`}
            onClick={() => handleTabWechsel("statistik")}>Statistik</button>
          <button {...tt("Abfrage einstellen und starten, Listen verwalten")} data-auswahl-durchlass className={`tab${tab==="quiz" || tab==="listen"?" aktiv":""}`}
            onClick={() => tab === "listen" ? zuEinstListen() : handleTabWechsel("quiz")}>Quiz</button>
          <button {...tt("Sicherung, Einstellungen, Info und Anleitung")} data-auswahl-durchlass className={`tab${tab==="einstellungen"?" aktiv":""}`}
            onClick={() => handleTabWechsel("einstellungen")}>Einstellungen</button>
        </div>}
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
            {ansicht === "import" && <button className="btn-icon" data-zurueck-listen onClick={e => { e.stopPropagation(); zuEinstListen(); }} {...tt("Zurück zu Einstellungen › Listen")} style={{padding:"4px 6px", marginRight:2, color:"var(--haupt)"}}><IcoBack s={18}/></button>}
            <span className="liste-detail-header-name">Importieren</span>
            {ansicht === "import" && !importParsed && !importMehrfachListen && !importJsonData && (
              <button {...tt("Eingefügten Text auswerten und Spalten zuordnen")} className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); analysiereImport(); }}>Analysieren</button>
            )}
            {ansicht === "import" && letzterPrompt && (
              <button {...tt("Zuletzt erzeugten KI-Prompt erneut kopieren")} className="btn btn-ghost btn-sm" onClick={e => {
                e.stopPropagation();
                navigator.clipboard.writeText(letzterPrompt)
                  .then(() => { setPromptKopiert(true); setTimeout(() => setPromptKopiert(false), 2000); });
              }}>{promptKopiert ? "✓" : "📋 Prompt"}</button>
            )}
            <button {...tt("KI-Prompt erstellen, um von einer KI eine Vokabelliste erzeugen zu lassen")} className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); setPromptSprache(sprachFilter === "alle" ? "en" : sprachFilter); setAnsicht("ki-prompt"); }}>Prompt generieren</button>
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
          return (
            <>
              {renderSlotKopf(true)}
              {slotSektionAufgeklappt && renderSlotInfo(true)}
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
        {tab === "statistik" && !slotSektionAufgeklappt && StatistikTab(app)}   {/* 332: offen nur die Auswahl */}
        {tab === "einstellungen" && (EinstellungenTab(app))}
      </div>

      {/* ── Modals (global) ── */}
      {inGruppe && DialogInGruppe(app)}
      {erstellenFenster && DialogErstellenFenster(app)}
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
      {modal === "vorlesen" && (
        DialogVorlesen(app)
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
