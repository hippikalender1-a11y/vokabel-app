import { SK, lsGet } from "../speicher.js";
import type { Ereignis, FaelligStufe, Fortschritt, Grund, LernGruppe, SchalterGruppe, VokStand, Vokabel, ZuLernenGruppe } from "../typen.ts";

// Stufe C: die Regeln des Lernstands als EIN Baustein (TypeScript) – vorher mitten in quiz.jsx. quiz.jsx gibt alles weiter,
// damit die übrigen Stellen unverändert importieren können. Alles hier ist rein rechnend; die Uhrzeit ist eine Eingabe (testbar).

type F = Fortschritt | null | undefined;
const TAG_MS = 86400000;

// ── Lernfortschritt ─────────────────────────────────────────────────────────
/** Lernfortschritt in %: jede Vokabel anteilig bis zur Gelernt-Schwelle (negativ/nie = 0) */
export function lernProzent(scores: (number | null | undefined)[], schwelle: number): number {
  if (!scores.length || schwelle <= 0) return 0;
  return scores.reduce<number>((s, sc) => s + Math.min(1, Math.max(0, (sc ?? 0) / schwelle)), 0) / scores.length * 100;
}
/** Score für den Gelernt-Status: Diktat hat einen eigenen Fortschritt */
export function gelerntScore(v: Vokabel, diktat: boolean): number {
  return (diktat ? v.diktatFortschritt?.score : v.fortschritt?.score) ?? -Infinity;
}

// ── Gelernt-Stufen (157) ────────────────────────────────────────────────────
// Score 3 = gelernt (Stufe 1, Schwelle fest). Normales Üben hebt nicht darüber. Ist eine gelernte Vokabel nach dem Abstand ihrer Stufe
// fällig und wird gewusst → +1 = nächste Stufe (bis Stufe 4 = Score 6). Nicht gewusst → −1 (ggf. Stufe zurück, unter 3 nicht mehr gelernt).
// Gewusst, aber nicht fällig: Score bleibt, Zähler „zusätzlich gewusst“ (extraGewusst) +1.
export const GELERNT_SCHWELLE = 3, MAX_STUFE = 4;
export const STANDARD_WIEDERHOL_TAGE = [3, 10, 30, 60];   // Stufe 1→2, 2→3, 3→4, Stufe 4 prüfen
export const WIEDERHOL_TAGE_WAHL = [1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90];
type Einst = { wiederholTage?: unknown; lernRegeln?: Partial<LernRegeln> } | null;
export function wiederholTage(einst: Einst = lsGet(SK.einstellungen) as Einst): number[] {
  const a = einst?.wiederholTage;
  return Array.isArray(a) && a.length === 4 ? a : STANDARD_WIEDERHOL_TAGE;
}

// ── Lernmodus (503, Schritt 1) – ein Schalter; aus = bisheriges Verhalten. Darunter die Einstellungen des Modus ──
export type PruefForm = "nurkarte" | "karte" | "tastatur";
export interface LernRegeln {
  /** Lernmodus an: Antwortarten kommen aus dem Modus (alle angehakten gemischt), der letzte Schritt zu „gelernt“ und fällige Wiederholungen
   *  als Prüffrage; nur die Prüffrage hebt über die Gelernt-Schwelle bzw. eine Stufe höher */
  an: boolean;
  /** angehakte Antwortarten des Modus; null = alle */
  arten: string[] | null;
  /** Prüffrage: nurkarte = nur Karte (538: Vorgabe), karte = Karte oder Tastatur, tastatur = nur Tastatur (bei deutscher Antwort Karte) */
  pruefform: PruefForm;
  /** „Antwortarten nach Lernstand“ (538): vor der Prüffrage gestaffelt: Neu/Vergessen leichte Arten, Gewusst mittlere (sonst alle gemischt) */
  leichtMittel: boolean;
  /** 592: Tastatur nur bei einzelnen Wörtern und nie zweimal hintereinander (Vorgabe aus = wie bisher) */
  tastaturKurz?: boolean;
  /** 538: entfallen – richtig, aber nicht fällig: der Abstand beginnt immer neu; „fällig ab ⅔“ gibt es nicht mehr (alte Werte werden ignoriert) */
  neustart?: boolean;
  fastFaellig?: boolean;
  /** 511 Tagesplan: neue Wörter gemischt statt in Listen-Reihenfolge */
  planNeuZufall: boolean;
  /** 587 (Test): Tagesplan als Weltraum-Reise – Abschnitte nach Antwortart als Planeten (nur Nebula) */
  reise?: boolean;
  /** 589 (Test): Reise – Antwortarten innerhalb eines Planeten gemischt (je Frage wie im Lernmodus) statt je Planet eine Art */
  reiseMix?: boolean;
  /** 594 (Test): Reise – Spielstationen zwischen den Planeten (höchstens eine je so viele Wörter des Tages, die Rakete bleibt am Ende); 602: Anzahl wählbar, true = alte Einstellung (25) */
  reiseSpiele?: boolean | number;
  /** 617 (Test): Aussehen der Reise – Windung der Bahn, Stärke des Nebels, Ringe der Planeten */
  reiseBahn?: "ohne" | "leicht" | "mittel" | "wild";
  reiseNebel?: "zart" | "mittel" | "kraeftig";
  reiseRampe?: boolean;   // 630: Startrampe statt der Plan-Karte
  reiseRing?: "schlicht" | "fein" | "eis" | "licht" | "mond" | "gemischt";
  /** 538: entfallen – die Runde im Schulordner fragt immer zufällig ab */
  planReihenfolge?: string;
}
// 538: Lernmodus von Anfang an an, Prüffrage nur Karte (Tastatur ist bei den Antwortarten von Anfang an aus – siehe lernArten)
// 652: in der Testversion ist die Reise samt Spielstationen von Anfang an an – nach „Daten aus echter App kopieren“ fehlte sonst der Weg zur Rakete
declare const __TESTVERSION__: boolean;
export const LERN_REGELN_STANDARD: LernRegeln = { an: true, arten: null, pruefform: "nurkarte", leichtMittel: false, planNeuZufall: false, reise: __TESTVERSION__, reiseMix: false, reiseSpiele: __TESTVERSION__ ? 25 : false, reiseRampe: true, reiseBahn: "wild", reiseNebel: "zart", reiseRing: "gemischt", tastaturKurz: false };
export function lernRegeln(einst: Einst = lsGet(SK.einstellungen) as Einst): LernRegeln {
  const r = einst?.lernRegeln;
  const erg: LernRegeln = { ...LERN_REGELN_STANDARD, ...(r && typeof r === "object" ? r : {}) };
  return erg.reiseSpiele === true ? { ...erg, reiseSpiele: 25 } : erg;
}
/** Prüffrage erfüllt? spalten = [Antwort-Spalte, Antwortart] der gewerteten Spalten. Tastatur: bei deutscher Antwort genügt die Karte (Deutsch wird nie getippt); nur Karte: die Karte */
// 592: dritter Wert = Tastatur war für diese Antwort ausgeschlossen (zu lang) – dann genügt auch bei „nur Tastatur“ die Karte
export function istPruefform(spalten: [string, string, boolean?][], form: PruefForm): boolean {
  return spalten.some(([t, m, ohneTastatur]) => (m === "tippen" && form !== "nurkarte") || (m === "karte" && (form !== "tastatur" || !t.startsWith("E") || !!ohneTastatur)));
}
/** darf diese Antwort NICHT über die Schwelle bzw. eine Stufe höher heben? (nur im Lernmodus) */
export function aufstiegGesperrt(spalten: [string, string, boolean?][], r: LernRegeln = lernRegeln()): boolean {
  return r.an && !istPruefform(spalten, r.pruefform);
}
/** Gelernt-Stufe 0 … 4 (0 = nicht gelernt) */
export function stufeVon(score: number | null | undefined): number {
  const s = score ?? -Infinity;
  return s >= GELERNT_SCHWELLE ? Math.min(MAX_STUFE, s - GELERNT_SCHWELLE + 1) : 0;
}
/** fällig: gelernt und der Abstand der Stufe seit stufeSeit (bzw. letzter Abfrage) ist um; ohne Datum (z. B. importiert) nie */
export function istFaellig(f: F, jetzt: number = Date.now()): boolean {
  const st = stufeVon(f?.score);
  if (!st || !f) return false;
  const seit = Date.parse(f.stufeSeit || f.letzteAbfrage || "");
  if (!seit) return false;
  const einst = lsGet(SK.einstellungen) as Einst;
  return jetzt - seit >= wiederholTage(einst)[st - 1] * TAG_MS;   // 538: „fällig ab ⅔“ entfällt
}
/** Stufen-Regel nach einer Antwort (verändert und liefert neu). ohneAufstieg (503): Antwort nicht in der Prüfform – hebt weder über die
 *  Gelernt-Schwelle noch eine Stufe höher (fällig bleibt fällig) */
export function stufenRegel(alt: F, neu: Fortschritt, ereignis: Ereignis, jetzt: number = Date.now(), ohneAufstieg = false): Fortschritt {
  const vorher = alt?.score ?? 0, iso = new Date(jetzt).toISOString();
  if (ereignis === "richtig") {
    if (vorher >= GELERNT_SCHWELLE) {
      const faellig = istFaellig(alt, jetzt);
      if (faellig && !ohneAufstieg) { neu.score = Math.min(GELERNT_SCHWELLE + MAX_STUFE - 1, vorher + 1); neu.stufeSeit = iso; }
      else {
        neu.score = vorher; neu.extraGewusst = (alt?.extraGewusst || 0) + 1;
        if (!faellig) neu.stufeSeit = iso;   // 503/538: richtig, aber nicht fällig – der Abstand der Stufe beginnt immer neu
      }
    } else if (neu.score >= GELERNT_SCHWELLE) {
      if (ohneAufstieg) neu.score = GELERNT_SCHWELLE - 1;
      else { neu.score = GELERNT_SCHWELLE; neu.stufeSeit = iso; }
    }
  } else if (neu.score !== vorher) {
    if (neu.score >= GELERNT_SCHWELLE) neu.stufeSeit = iso; else delete neu.stufeSeit;
  }
  return neu;
}

// ── Heute ───────────────────────────────────────────────────────────────────
/** 180/181: heute (seit Mitternacht, Ortszeit) im Quiz abgefragt – letzteAbfrage setzt nur eine Antwort */
export function heuteAbgefragt(f: F, jetzt: number = Date.now()): boolean {
  if (!f?.letzteAbfrage) return false;
  const a = new Date(f.letzteAbfrage), h = new Date(jetzt);
  return a.getFullYear() === h.getFullYear() && a.getMonth() === h.getMonth() && a.getDate() === h.getDate();
}
/** 180: Tagessperre – nur die automatischen Tests schalten sie über einen unsichtbaren Schlüssel ab */
export function tagesSperre(): boolean {
  try { return !localStorage.getItem("vokabel_test_ohne_tagessperre"); } catch { return true; }
}

// ── EINE Einteilung je Vokabel (442) ────────────────────────────────────────
/** "nie" (noch kein Score = Neu) · "negativ" (Vergessen, unter 0) · "arbeit" (Gewusst, 0 bis unter der Schwelle) · "gelernt" */
export function lernGruppe(f: F, schwelle: number): LernGruppe {
  const sc = f?.score;
  if (sc == null) return "nie";
  if (sc < 0) return "negativ";
  return schwelle > 0 && sc >= schwelle ? "gelernt" : "arbeit";
}
/** 443: vollständiger Stand einer Vokabel – Gruppe, Gelernt-Stufe, fällig (nur Gelernte), heute abgefragt */
export function vokStand(f: F, schwelle: number, jetzt: number = Date.now()): VokStand {
  const gruppe = lernGruppe(f, schwelle);
  return { gruppe, stufe: stufeVon(f?.score), faellig: gruppe === "gelernt" && istFaellig(f, jetzt), heute: heuteAbgefragt(f, jetzt) };
}
/** 189/446: Tagesstand – Anteil der heute abgefragten an dem, was heute ansteht (ruhend = gelernt und nicht fällig zählt nicht) */
export function heuteAnteil(voks: Vokabel[], feld: string, schwelle: number, genau = false, fertigVoll = false, jetzt: number = Date.now()): number {
  const st = voks.map(v => vokStand(v[feld] as F, schwelle, jetzt));
  const ansteh = st.filter(x => x.heute || !(x.gruppe === "gelernt" && !x.faellig));
  if (fertigVoll && voks.length && !ansteh.length) return 100;   // 430: alles gelernt, nichts fällig → wie heute ganz abgefragt
  const p = ansteh.length ? ansteh.filter(x => x.heute).length / ansteh.length * 100 : 0;
  return genau ? p : Math.round(p);
}
/** 274: Schalter-Gruppen ohne Doppelungen – fällig > heute > gelernt > negativ > grund (Neu bzw. Gewusst) */
export function schalterGruppe(f: F, schwelle: number, faellig = false, heuteSperre = false): SchalterGruppe {
  if (faellig) return "faellig";
  if (heuteSperre && heuteAbgefragt(f)) return "heute";
  const g = lernGruppe(f, schwelle);
  return g === "nie" || g === "arbeit" ? "grund" : g;
}

// ── Filter „Zu lernen“ (310/400) ────────────────────────────────────────────
export const LERN_GRUPPEN: ZuLernenGruppe[] = ["nie", "negativ", "arbeit"];
/** gehört die Vokabel zum Filter? grund: alle | ohne nie abgefragte | aus; gelernt: Gelernte an/aus; lf: eingeschaltete Teile */
export function imFilter(f: F, schwelle: number, grund: Grund, gelernt: boolean, lf: readonly ZuLernenGruppe[] = LERN_GRUPPEN): boolean {
  const g = schalterGruppe(f, schwelle);
  if (g === "gelernt") return gelernt;
  if (grund === false) return false;
  if (g === "negativ") return lf.includes("negativ");
  return lernGruppe(f, schwelle) === "arbeit" ? lf.includes("arbeit") : grund === true && lf.includes("nie");
}
/** 400: Anzahl „Zu lernen“ aus den Gruppen-Zahlen (nie · abgefragt = Gewusst · negativ) für die eingeschalteten Teile */
export const zuLernenAnzahl = (anz: { nie: number; abgefragt: number; negativ: number }, lf: readonly ZuLernenGruppe[] = LERN_GRUPPEN): number =>
  (lf.includes("nie") ? anz.nie : 0) + (lf.includes("arbeit") ? anz.abgefragt : 0) + (lf.includes("negativ") ? anz.negativ : 0);
/** 310: Stufe des Fällige-Knopfs */
export const langStufeVon = (gelernt: boolean, faelligAn: boolean): FaelligStufe => gelernt ? "gelernt" : faelligAn ? "faellig" : "aus";

// ── Score-Regeln ────────────────────────────────────────────────────────────
// 178: Nichtwissen in zwei Stufen – −1…−3 hellrot gefüllt, −4…−6 dunkelrot gefüllt (458); tiefer nicht. Richtig bei negativem Score:
// eine ganze Stufe hoch (−4…−6 → −3, −1…−3 → 0). 179: kein Streak-Sprung, kein −100 mehr
export const NEGATIV_MIN = -6;
export function negativRegel(alt: F, neu: Fortschritt, ereignis: Ereignis): Fortschritt {
  const vorher = alt?.score ?? 0;
  if (ereignis === "richtig" && vorher < 0) neu.score = vorher <= -4 ? -3 : 0;
  neu.score = Math.max(NEGATIV_MIN, neu.score);
  delete neu.streak; delete neu.aufgedecktStreak;
  return neu;
}
/** Übersetzung (und Akzente): richtig +1; falsch −1 (wenn die Stufe abzieht); aufgedeckt −1 nur in „Schwer“ */
export function berechneNeuenScore(fortschritt: F, ereignis: Ereignis, modus?: string, falschAbzug = true, jetzt: number = Date.now(), ohneAufstieg = false): Fortschritt {
  const f: Fortschritt = fortschritt || { score: 0, letzteAbfrage: null };
  const neu: Fortschritt = { ...f, letzteAbfrage: new Date(jetzt).toISOString() };
  if (ereignis === "richtig") neu.score += 1;
  else if (ereignis === "falsch") { if (falschAbzug) neu.score -= 1; }
  else if (ereignis === "aufgedeckt") { if (modus === "schwer") neu.score -= 1; }
  return stufenRegel(fortschritt, negativRegel(fortschritt, neu, ereignis), ereignis, jetzt, ohneAufstieg);
}
/** Diktat: richtig +1; aufgedeckt −1 (wenn die Stufe abzieht) */
export function berechneDiktatScore(fortschritt: F, ereignis: Ereignis, falschAbzug = true, jetzt: number = Date.now()): Fortschritt {
  const f: Fortschritt = fortschritt || { score: 0, letzteAbfrage: null };
  const neu: Fortschritt = { ...f, letzteAbfrage: new Date(jetzt).toISOString() };
  if (ereignis === "richtig") neu.score += 1;
  else if (ereignis === "aufgedeckt" && falschAbzug) neu.score -= 1;
  return stufenRegel(fortschritt, negativRegel(fortschritt, neu, ereignis), ereignis, jetzt);
}
