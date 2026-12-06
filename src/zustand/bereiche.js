import { useState } from "react";
import { SK, lsGet } from "../speicher.js";
import { SCORE_FELD, STANDARD_ABFRAGE_ZIEL } from "../quiz.jsx";

// 445: Zustände der App nach Bereichen (Aufteilung von App.jsx, Schritt 1) – jeder Hook hält die Zustände eines Bereichs;
// App.jsx holt sie mit denselben Namen ab, damit der übrige Code unverändert bleibt.

// Import und Sicherung: Text/Datei, erkannte Spalten, Ziel, Fehler; Sicherungsstand
export function useImportZustand() {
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
  const [importSprache, setImportSprache] = useState("en");
  return { importText, setImportText, importDateiname, setImportDateiname, importParsed, setImportParsed, importMehrfachListen, setImportMehrfachListen, importJsonData, setImportJsonData, importNeuerOrdner, setImportNeuerOrdner, speicherDauerhaft, setSpeicherDauerhaft, letzteSicherung, setLetzteSicherung, sicherungLaden, setSicherungLaden, sicherungFehler, setSicherungFehler, sicherungSpaeter, setSicherungSpaeter, importMapping, setImportMapping, importZielTyp, setImportZielTyp, importNeuName, setImportNeuName, importBestehendId, setImportBestehendId, importFehler, setImportFehler, importSprache, setImportSprache };
}

// Export und KI-Prompt: Export-Fenster, Dateiname, Optionen; Prompt-Einstellungen
export function useExportZustand() {
  const [jsonExportIds, setJsonExportIds] = useState(null);
  const [exportName, setExportName] = useState("");        // Dateiname im Export-Fenster (ohne .txt)
  const [dateiExport, setDateiExport] = useState(null);    // TXT oder Gesamtsicherung: { art: "txt", ids } | { art: "sicherung" }
  const [jsonExportOptionen, setJsonExportOptionen] = useState({ fortschritt: true, diktatFortschritt: true, akzentFortschritt: true, falsch: true });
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
  return { jsonExportIds, setJsonExportIds, exportName, setExportName, dateiExport, setDateiExport, jsonExportOptionen, setJsonExportOptionen, promptThema, setPromptThema, promptAnzahl, setPromptAnzahl, promptBeispiele, setPromptBeispiele, promptFalsch, setPromptFalsch, promptModus, setPromptModus, promptSynonyme, setPromptSynonyme, promptKopiert, setPromptKopiert, promptSprache, setPromptSprache, letzterPrompt, setLetzterPrompt, exportKopiert, setExportKopiert, kopierExportIds, setKopierExportIds };
}

// Statistik-Tab: Sortierung, Abfrageart, Gruppen-Filter, Vollbild, Liste zu, „Alle Listen“
export function useStatistikZustand() {
  const [statistikSort, setStatistikSort] = useState("score-asc");
  const [statistikArt, setStatistikArt] = useState("uebersetzung");   // uebersetzung / diktat / akzente
  const [statistikFilter, setStatistikFilter] = useState(new Set(['negativ', 'nie', 'arbeit', 'gelernt'])); // Gruppen: negativ / nie / arbeit / gelernt
  const [statistikVollbild, setStatistikVollbild] = useState(false);
  const [statistikListeZu, setStatistikListeZu] = useState(() => lsGet(SK.statistikListeZu, true) !== false);
  const [statistikGesamt, setStatistikGesamt] = useState(false);
  return { statistikSort, setStatistikSort, statistikArt, setStatistikArt, statistikFilter, setStatistikFilter, statistikVollbild, setStatistikVollbild, statistikListeZu, setStatistikListeZu, statistikGesamt, setStatistikGesamt };
}

// Dialoge und Rückfragen: Eingabe-Fenster, Ordner, Zusammenführen, Sätze/Synonyme, Anlegen, Löschen, Umbenennen, Zurücksetzen
export function useDialogZustand() {
  const [modal, setModal] = useState(null);
  const [modalInput, setModalInput] = useState("");
  const [modalFehler, setModalFehler] = useState("");
  const [inGruppe, setInGruppe] = useState(null);                // Dialog „In Gruppe…“: { ids, name }
  const [ordnerUmbenennen, setOrdnerUmbenennen] = useState(null); // { id, name }   // Dialog „Neues Quiz aus Listen“: art | liste // Abfrage (MC): diese falsche Antwort der Spalte bearbeiteNur
  const [mergeQuelleId, setMergeQuelleId] = useState("");
  const [satzFenster, setSatzFenster] = useState(null);   // { listeId, antwort, meldung }
  const [synFenster, setSynFenster] = useState(null);     // Synonyme ergänzen: { listeId, antwort, meldung }
  const [erstellenFenster, setErstellenFenster] = useState(null); // 217: { name, ordner } – Fenster zum Anlegen
  const [sessionUeberschreibenModal, setSessionUeberschreibenModal] = useState(false);
  const [loescheSlotNr, setLoescheSlotNr] = useState(null);
  const [slotUmbenennen, setSlotUmbenennen] = useState(null);   // {id, name, kopie} – Fenster "Umbenennen" bzw. "Duplizieren"
  const [auswahlLoeschen, setAuswahlLoeschen] = useState(null);     // { art: "slot" | "liste", ids } wartet auf Bestätigung
  const [sessionResetFrage, setSessionResetFrage] = useState(false);
  const [lernResetFrage, setLernResetFrage] = useState(false);
  const [gruppenAenderungsDialog, setGruppenAenderungsDialog] = useState(false);
  const [zuruecksetzenArten, setZuruecksetzenArten] = useState(new Set(Object.keys(SCORE_FELD)));
  return { modal, setModal, modalInput, setModalInput, modalFehler, setModalFehler, inGruppe, setInGruppe, ordnerUmbenennen, setOrdnerUmbenennen, mergeQuelleId, setMergeQuelleId, satzFenster, setSatzFenster, synFenster, setSynFenster, erstellenFenster, setErstellenFenster, sessionUeberschreibenModal, setSessionUeberschreibenModal, loescheSlotNr, setLoescheSlotNr, slotUmbenennen, setSlotUmbenennen, auswahlLoeschen, setAuswahlLoeschen, sessionResetFrage, setSessionResetFrage, lernResetFrage, setLernResetFrage, gruppenAenderungsDialog, setGruppenAenderungsDialog, zuruecksetzenArten, setZuruecksetzenArten };
}

// Vokabel bearbeiten (Listen, Statistik, Abfrage) und Spalten-Bearbeitung
export function useBearbeitenZustand() {
  const [editSpalteTyp, setEditSpalteTyp] = useState(null);
  const [bearbeiteVokabel, setBearbeiteVokabel] = useState(null);
  const [bearbeiteEingaben, setBearbeiteEingaben] = useState({});
  const [bearbeiteListe, setBearbeiteListe] = useState(null);   // Liste der bearbeiteten Vokabel (Listen, Statistik, Abfrage)
  const [bearbeiteNur, setBearbeiteNur] = useState(null);       // Abfrage: nur diese Spalte (richtige Antwort), ohne falsche Antworten
  const [bearbeiteFalsch, setBearbeiteFalsch] = useState(null);
  return { editSpalteTyp, setEditSpalteTyp, bearbeiteVokabel, setBearbeiteVokabel, bearbeiteEingaben, setBearbeiteEingaben, bearbeiteListe, setBearbeiteListe, bearbeiteNur, setBearbeiteNur, bearbeiteFalsch, setBearbeiteFalsch };
}

// „Wie oft“ – Abfrage-Ziel des Quiz (Anzahl, Wiederholung, Score)
export function useAbfrageZielZustand() {
  const [abfrageZielModus, setAbfrageZielModus] = useState(STANDARD_ABFRAGE_ZIEL);
  const [abfrageZielAnzahl, setAbfrageZielAnzahl] = useState(1);
  const [abfrageZielWiederholung, setAbfrageZielWiederholung] = useState(1);
  const [abfrageZielScore, setAbfrageZielScore] = useState(0);
  const [abfrageZielScoreTyp, setAbfrageZielScoreTyp] = useState("global");
  return { abfrageZielModus, setAbfrageZielModus, abfrageZielAnzahl, setAbfrageZielAnzahl, abfrageZielWiederholung, setAbfrageZielWiederholung, abfrageZielScore, setAbfrageZielScore, abfrageZielScoreTyp, setAbfrageZielScoreTyp };
}

// Farben: Farbmodus, Vorschauen, Farbfeld, Lesbarkeitsprüfung, Schemata, Aufräum-Werkzeug
export function useFarbZustand() {
  const [schemaBearbeiten, setSchemaBearbeiten] = useState(null);   // id des eigenen Schemas im Editor
  const [farbModus, setFarbModus] = useState(false);
  const [farbVorschau, setFarbVorschau] = useState(null);           // Grundfarben während des Farbmodus
  const [elementVorschau, setElementVorschau] = useState(null);     // Element-Farben während des Farbmodus
  const [farbFeld, setFarbFeld] = useState(null);                   // {gruppen, zeit} nach langem Druck
  const [farbMarke, setFarbMarke] = useState(null);                 // Rechteck des hervorgehobenen Elements
  const [pruefung, setPruefung] = useState(null);   // 265 E: { treffer, uebernehmen } – Lesbarkeit der Seite
  const [farbName, setFarbName] = useState(null);                   // Name beim Übernehmen einer Vorlage
  const [farbRad, setFarbRad] = useState(null);
  const [klammerZiel, setKlammerZiel] = useState("i1");                // Aufräum-Werkzeug: Ziel-Info-Spalte                     // {rolle, titel, start, basis, ziel: "vorschau"|schemaId}
  const [schemaMenueId, setSchemaMenueId] = useState(null);         // Schema für Umbenennen / Löschen
  const [farbTab, setFarbTab] = useState(null);   // Einstellungen › Farben: vorlagen | eigene | werkzeuge
  const [wechselFarben, setWechselFarben] = useState(null);
  return { schemaBearbeiten, setSchemaBearbeiten, farbModus, setFarbModus, farbVorschau, setFarbVorschau, elementVorschau, setElementVorschau, farbFeld, setFarbFeld, farbMarke, setFarbMarke, pruefung, setPruefung, farbName, setFarbName, farbRad, setFarbRad, klammerZiel, setKlammerZiel, schemaMenueId, setSchemaMenueId, farbTab, setFarbTab, wechselFarben, setWechselFarben };
}

// Einstellungen-Tab: offener Bereich und Knopf
export function useEinstellungenAnsichtZustand() {
  const [einstBereich, setEinstBereich] = useState(null);
  const [einstUnter, setEinstUnter] = useState(null);   // offener Knopf der Knopfzeile im Einstellungs-Bereich
  return { einstBereich, setEinstBereich, einstUnter, setEinstUnter };
}
