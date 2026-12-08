import { lernGruppe, vokStand } from "./lernstand.ts";
import type { LernGruppe, Vokabel } from "../typen.ts";

// Zahlen des Statistik-Tabs als EIN rein rechnender Baustein (vorher mitten in StatistikTab.jsx) – testbar ohne Browser.
// voks: die Vokabeln der Auswahl in der Sicht der Abfrageart (statistikSicht: Diktat/Akzente stehen dann in „fortschritt“).
// filter: eingeblendete Gruppen (negativ/nie/arbeit/gelernt) und ausgeblendete Langzeit-Stufen („ohne3“ … „ohne6“, 302).

export const LANGZEIT_STUFEN = [3, 4, 5, 6] as const;

export interface StatistikZahlen<V extends Vokabel = Vokabel> {
  /** Gruppen über alle Vokabeln */
  gruppen: Record<LernGruppe, number>;
  /** Langzeit-Balken sichtbar (Übersetzung mit Gelernt-Schwelle) */
  langzeitAn: boolean;
  /** gehört die Vokabel zu den eingeblendeten (Graph + Liste)? */
  eingeblendet: (v: V) => boolean;
  alleFilterAktiv: boolean;
  /** die eingeblendeten Vokabeln (Anzahl im Titel „Lernstand · n Vokabeln“) */
  eingeblendeteVoks: V[];
  /** Neu ausgeblendet → die drei Balken beziehen sich nur auf die abgefragten */
  nieAus: boolean;
  /** 100 % der drei Balken Vergessen · Gewusst · Gelernt */
  basis: number;
  nie: number;
  abgefragt: number;
  /** Vergessen: [−4 … −6, −1 … −3] */
  negativ: [number, number];
  /** Gewusst: [Score 0, 1, 2] */
  arbeit: [number, number, number];
  gelernt: number;
  /** alle gelernten (Langzeit, 100 % der Langzeit-Balken) */
  gelernte: V[];
  faellig: number;
  /** je Langzeit-Stufe (◇◇◇ … ◆◆◆): Anzahl und davon fällig */
  langzeit: { stufe: number; n: number; faellig: number; aus: boolean }[];
}

const score = (v: Vokabel): number => v.fortschritt?.score ?? 0;
const stufeVonScore = (v: Vokabel): number => Math.min(6, Math.max(3, score(v)));

// 461: dieselbe Filter-Regel für die Info-Zeile über der Statistik – null, wenn alles eingeblendet ist
export function statistikFilterRegel<V extends Vokabel>(schwelle: number, filter: ReadonlySet<string>, art: string): ((v: V) => boolean) | null {
  const langzeitAn = art === "uebersetzung" && schwelle > 0;
  const alleAn = (["negativ", "nie", "arbeit", "gelernt"] as const).every(g => filter.has(g)) && !LANGZEIT_STUFEN.some(x => filter.has(`ohne${x}`));
  if (alleAn) return null;
  return (v: V) => { const g = lernGruppe(v.fortschritt, schwelle); return filter.has(g) && !(g === "gelernt" && langzeitAn && filter.has(`ohne${stufeVonScore(v)}`)); };
}

export function statistikZahlen<V extends Vokabel>(voks: V[], schwelle: number, filter: ReadonlySet<string>, art: string, jetzt: number = Date.now()): StatistikZahlen<V> {
  const gruppeVon = (v: V) => lernGruppe(v.fortschritt, schwelle);   // 442: eine Einteilung für alles
  const gruppen: Record<LernGruppe, number> = { negativ: 0, nie: 0, arbeit: 0, gelernt: 0 };
  voks.forEach(v => { gruppen[gruppeVon(v)]++; });

  // 302: Filter – Gruppen und Langzeit-Stufen der gelernten
  const langzeitAn = art === "uebersetzung" && schwelle > 0;
  const regel = statistikFilterRegel<V>(schwelle, filter, art);   // 461
  const eingeblendet = regel ?? ((v: V) => filter.has(gruppeVon(v)));
  const alleFilterAktiv = regel === null;
  const eingeblendeteVoks = alleFilterAktiv ? voks : voks.filter(eingeblendet);

  // 269/284: Lernstand-Balken
  const nieAus = !filter.has("nie");
  const basisVoks = nieAus ? voks.filter(v => v.fortschritt) : voks;
  const zaehle = (f: (v: V) => boolean) => basisVoks.filter(v => v.fortschritt && f(v)).length;
  const negativ: [number, number] = [zaehle(v => score(v) <= -4), zaehle(v => score(v) < 0 && score(v) > -4)];
  const arbeit: [number, number, number] = [zaehle(v => score(v) === 0), zaehle(v => score(v) === 1), zaehle(v => score(v) === 2)];
  const gelernt = zaehle(v => score(v) >= 3);
  const nie = voks.filter(v => gruppeVon(v) === "nie").length;

  // 286: Langzeitgedächtnis – gelernt = alle Langzeit-Balken, fällig = die hohlen Teile
  const gelernte = voks.filter(v => v.fortschritt && score(v) >= 3);
  const istF = (v: V) => vokStand(v.fortschritt, schwelle, jetzt).faellig;   // 446
  const langzeit = LANGZEIT_STUFEN.map(s => {
    const hier = gelernte.filter(v => (s === 6 ? score(v) >= 6 : score(v) === s));
    return { stufe: s, n: hier.length, faellig: hier.filter(istF).length, aus: !filter.has("gelernt") || filter.has(`ohne${s}`) };
  });

  return { gruppen, langzeitAn, eingeblendet, alleFilterAktiv, eingeblendeteVoks, nieAus, basis: basisVoks.length, nie, abgefragt: voks.length - nie,
    negativ, arbeit, gelernt, gelernte, faellig: gelernte.filter(istF).length, langzeit };
}
