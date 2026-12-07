// Gemeinsame Typen der Rechenlogik (TypeScript, Stufe C). Die Daten selbst bleiben wie sie sind (Browser-Speicher, JSON) –
// die Typen beschreiben sie nur, damit Tippfehler und falsche Felder schon beim Prüfen (npm test → tsc) auffallen.

/** Fortschritt einer Vokabel in einer Abfrageart (Übersetzung, Diktat oder Akzente). */
export interface Fortschritt {
  /** −6 … +6; ab der Gelernt-Schwelle (3) gelernt, darüber die Wiederholungs-Stufen */
  score: number;
  /** ISO-Zeit der letzten Antwort (nicht das Ansehen im Lernen) */
  letzteAbfrage?: string | null;
  /** ISO-Zeit, seit der die Vokabel in ihrer Gelernt-Stufe ist (Grundlage der Fälligkeit) */
  stufeSeit?: string;
  /** gewusst, obwohl nicht fällig – zählt nur mit, hebt die Stufe nicht */
  extraGewusst?: number;
  /** Altfelder früherer Versionen (werden beim nächsten Score entfernt) */
  streak?: number;
  aufgedecktStreak?: number;
}

/** Feld des Fortschritts je Abfrageart */
export type FortschrittFeld = "fortschritt" | "diktatFortschritt" | "akzentFortschritt";

/** Die EINE Einteilung je Vokabel: Neu · Vergessen · Gewusst · Gelernt */
export type LernGruppe = "nie" | "negativ" | "arbeit" | "gelernt";
/** Teile von „Zu lernen“ (Filter Neu · Vergessen · Gewusst) */
export type ZuLernenGruppe = Exclude<LernGruppe, "gelernt">;
/** Gruppen der Quiz-Schalter (ohne Doppelungen): fällig > heute > gelernt > negativ > grund */
export type SchalterGruppe = "faellig" | "heute" | "gelernt" | "negativ" | "grund";
/** Stufe des Fällige-Schalters */
export type FaelligStufe = "faellig" | "gelernt" | "aus";
/** Auswahl „Zu lernen“: alle | ohne die nie abgefragten | aus */
export type Grund = true | "abgefragt" | false;

/** Eine Vokabel (Spalten E1, D1 … sind Zellen; dazu Fortschritte und Merkmale). */
export interface Vokabel {
  id: string | number;
  fortschritt?: Fortschritt | null;
  diktatFortschritt?: Fortschritt | null;
  akzentFortschritt?: Fortschritt | null;
  markiert?: boolean;
  herausgenommen?: boolean;
  /** bei zusammengesetzten Listen: woher die Vokabel stammt */
  _listeId?: string;
  [spalte: string]: unknown;
}

/** Stand einer Vokabel zu einem Zeitpunkt */
export interface VokStand {
  gruppe: LernGruppe;
  /** Gelernt-Stufe 0 … 4 (0 = nicht gelernt) */
  stufe: number;
  faellig: boolean;
  heute: boolean;
}

/** Ereignis einer Antwort */
export type Ereignis = "richtig" | "falsch" | "aufgedeckt";

/** Durchlauf eines Paket-Quiz (der gespeicherte Quiz-Stand, logik/durchlauf.ts) */
export interface Durchlauf {
  slotTyp: string | null;
  slotId: string | null;
  art: string;
  listenIds: string[];
  vokabelAuswahl: string[];
  bereichTyp: string;
  paketGroesse: number;
  /** Gesamtzahl beim letzten Paket-Start (samt Fälliger) */
  gesamt: number;
  abgefragt: string[];
  faelligIds: string[];
  faelligStart: Record<string, number | null>;
  zuLernenIds: string[];
  startScores: Record<string, number | null>;
  startZeit: number | null;
  erst: Record<string, string>;
  pakete: number;
  paketGroessen: number[];
  /** Altfelder älterer Stände (Gesamtzahl damals ohne Fällige) – entfallen beim nächsten Paket-Start */
  faelligZiel?: number;
  quizGesamt?: number;
}
