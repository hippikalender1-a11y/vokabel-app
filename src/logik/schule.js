// 503 Schritt 2: Schulordner – ein gewöhnlicher Quiz-Ordner mit Merkmal schule: { seit }.
// Darin die Aufgegeben-Quiz (gespeicherte Quiz mit schule: { art: "aufgabe", datum: "JJJJ-MM-TT" }).
// Keine Kopien: die Quiz verweisen wie jedes Quiz auf Vokabeln der Listen („listeId__vokId“).
import { standardArtEinstellungen } from "../quiz.jsx";
import { ordnerPfad } from "../raster.js";

export const istSchulordner = o => !!o?.schule;
// 517: der Schulordner, in dem ein Ordner liegt (oder der es selbst ist) – null außerhalb
export const schulordnerVon = (ordner, id) => id ? ordnerPfad(ordner || [], id).find(istSchulordner) || null : null;

const zwei = n => String(n).padStart(2, "0");
// Tag als „JJJJ-MM-TT“ (Ortszeit)
export function tagIso(ms = Date.now()) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}
export function isoZuDatum(iso) { const [j, m, t] = String(iso).split("-").map(Number); return new Date(j, (m || 1) - 1, t || 1, 12); }
export function tagVerschieben(iso, tage) { const d = isoZuDatum(iso); d.setDate(d.getDate() + tage); return tagIso(d.getTime()); }
// Abstand in Tagen von heute (negativ = vergangen)
export function tageAb(iso, heute = tagIso()) { return Math.round((isoZuDatum(iso) - isoZuDatum(heute)) / 86400000); }

export const WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
// „14.12.26“ – der vorgegebene Name eines Aufgegeben-Quiz
export function datumName(iso) { const [j, m, t] = String(iso).split("-"); return `${t}.${m}.${String(j).slice(2)}`; }
// „Mo 14.12.“ – Kopfzeile in der Zeitleiste
export function datumKurz(iso) { const d = isoZuDatum(iso); return `${WOCHENTAG[d.getDay()]} ${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.`; }
// „Mo 14.12.26“ – im Fenster
export function datumLang(iso) { return `${WOCHENTAG[isoZuDatum(iso).getDay()]} ${datumName(iso)}`; }
export function relativTag(iso, heute = tagIso()) {
  const n = tageAb(iso, heute);
  return n === 0 ? "heute" : n === -1 ? "gestern" : n === 1 ? "morgen" : n < 0 ? `vor ${-n} Tagen` : `in ${n} Tagen`;
}

// 503 (2b): Schulaufgabe = gespeichertes Quiz im Schulordner mit schule: { art: "ex"|"sa"|"test", termin, auffrischen,
// generalprobe, aufgaben: [ids der Aufgegeben-Quiz im Schwerpunkt] }; ihre Vokabeln = alle Wörter dieser Aufgaben
export const TEST_ARTEN = [["ex", "Ex"], ["sa", "Schulaufgabe"], ["test", "Test"]];
export const testArtName = art => (TEST_ARTEN.find(([k]) => k === art) || TEST_ARTEN[0])[1];
export const istTest = x => !!x?.schule?.art && x.schule.art !== "aufgabe";
export const istAufgabe = x => !istTest(x);
export const AUFFRISCHEN_TAGE = [3, 5, 7, 10];
export const SCHULAUFGABE_STANDARD = { art: "ex", auffrischen: 5, generalprobe: true };

// Datum eines Eintrags im Schulordner: Termin bzw. angegebenes Datum, sonst der Tag, an dem er gespeichert wurde
export const eintragDatum = x => x?.schule?.termin || x?.schule?.datum || tagIso(x?.timestamp || 0);

// Reihenfolge der Zeitleiste: kommende Schulaufgaben ganz oben (die nächste zuerst), dann nach Datum, neueste oben
// (gleiche Tage nach Anlegezeit); Unterordner (frühere Schuljahre) unten
export function schulReihe(eintraege, heute = tagIso()) {
  const quiz = eintraege.filter(x => !x.istOrdner), ordner = eintraege.filter(x => x.istOrdner);
  const kommend = quiz.filter(x => istTest(x) && eintragDatum(x) >= heute).sort((a, b) => eintragDatum(a).localeCompare(eintragDatum(b)));
  const rest = quiz.filter(x => !kommend.includes(x))
    .sort((a, b) => eintragDatum(b).localeCompare(eintragDatum(a)) || (b.timestamp || 0) - (a.timestamp || 0));
  return [...kommend, ...rest, ...ordner];
}
// Die nächsten n Schultage (Mo–Fr) nach heute – Vorschläge für den Termin
export function naechsteSchultage(heute = tagIso(), n = 5) {
  const erg = [];
  for (let i = 1; erg.length < n && i < 30; i++) { const t = tagVerschieben(heute, i), w = isoZuDatum(t).getDay(); if (w !== 0 && w !== 6) erg.push(t); }
  return erg;
}
// Vorgabe für den Schwerpunkt: alle Aufgaben seit der letzten Schulaufgabe vor diesem Termin (ohne frühere: alle) bis zum Termin
export function schwerpunktVorgabe(gespeichert, ordnerId, termin, ohneId = null) {
  const hier = gespeichert.filter(x => x.ordner === ordnerId && x.id !== ohneId);
  const frueher = hier.filter(x => istTest(x) && eintragDatum(x) < termin).map(eintragDatum).sort();
  const ab = frueher[frueher.length - 1] || "";
  return hier.filter(x => istAufgabe(x) && eintragDatum(x) > ab && eintragDatum(x) <= termin).map(x => x.id);
}
// Vokabeln der gewählten Aufgaben (jede einmal, in der Reihenfolge der Aufgaben)
export function schwerpunktKeys(gespeichert, ids) {
  const erg = [], da = new Set();
  ids.forEach(id => (gespeichert.find(x => x.id === id)?.konfiguration?.vokabelAuswahl || []).forEach(k => { if (!da.has(k)) { da.add(k); erg.push(k); } }));
  return erg;
}

// Für die Wortauswahl: in welcher (frühesten) Aufgabe des Ordners steht eine Vokabel schon? key → Datum
export function woerterMitDatum(gespeichert, ordnerId, ohneId = null) {
  const erg = new Map();
  gespeichert.filter(x => x.ordner === ordnerId && x.id !== ohneId && istAufgabe(x)).forEach(x => {
    const d = eintragDatum(x);
    (x.konfiguration?.vokabelAuswahl || []).forEach(k => { if (!erg.has(k) || d < erg.get(k)) erg.set(k, d); });
  });
  return erg;
}

// Konfiguration eines neuen Aufgegeben-Quiz: die gewählten Vokabeln, sonst die Standard-Einstellungen der Übersetzung
export function aufgabeKonfiguration(keys, spalten) {
  const listenIds = [...new Set(keys.map(k => k.split("__")[0]))];
  return { listenIds, vokabelAuswahl: [...keys], bereichTyp: "bereich", quizBereichTyp: "bereich",
    ...standardArtEinstellungen("uebersetzung", spalten), art: "uebersetzung" };
}

// Sprache des Schulordners: die der ersten Liste in seinen Quiz (null, solange er leer ist)
export function schulSprache(gespeichert, ordnerId, listenIndex) {
  for (const x of gespeichert) {
    if (x.ordner !== ordnerId) continue;
    for (const id of x.konfiguration?.listenIds || []) { const l = listenIndex.find(y => y.id === id); if (l) return l.sprache || "en"; }
  }
  return null;
}

// Schulaufgaben des Ordners auf den Stand der Aufgaben bringen: Schwerpunkt „seit der letzten“ (Vorgabe) wird neu
// bestimmt, ein eigener behält seine Aufgaben; die Vokabeln sind immer die Wörter dieser Aufgaben
export function aktualisiereTests(data, ordnerId) {
  const g = data.gespeichert;
  return { ...data, gespeichert: g.map(x => {
    if (x.ordner !== ordnerId || !istTest(x)) return x;
    const ids = x.schule.schwerpunkt === "eigen" ? (x.schule.aufgaben || []).filter(id => g.some(y => y.id === id))
      : schwerpunktVorgabe(g, ordnerId, x.schule.termin, x.id);
    const keys = schwerpunktKeys(g, ids);
    return { ...x, schule: { ...x.schule, aufgaben: ids },
      konfiguration: { ...x.konfiguration, listenIds: [...new Set(keys.map(k => k.split("__")[0]))], vokabelAuswahl: keys, bereichTyp: "bereich", quizBereichTyp: "bereich" } };
  }) };
}
export const testName = (art, termin) => `${testArtName(art)} ${datumKurz(termin)}`;
