// 640 Gemeinsamer Kern der Paarspiele (Leitungen, Dobble, später Mahjong, Karten …): Wertung und Auswahl.
// Regel des Nutzers: ein falsches Paar wackelt nur; erst der zweite Fehler beim selben Wort zählt im Lernstand als falsch.
import { mische } from "./spielbau.js";
import { formen } from "../logik/antworten.js";

export const FEHLER_FREI = 1;
/** 696 Güte 0..1 aus den Fehlern (und Tipps) je Wort: jeder kostet ein Viertel des Worts – damit ein Fehler bei wenigen Wörtern nicht gleich alle Sterne kostet */
export const gueteVon = fehler => fehler.length ? fehler.reduce((s, f) => s + Math.max(0, 1 - .25 * f), 0) / fehler.length : 1;
/** 673 gilt für alle Spiele (nur die Weltraumkatze hat ihre Seilstränge): zweiter Fehler = falsch, mit Tipp = zählt nicht */
export const wertungOk = (fehler, tipp) => fehler > FEHLER_FREI ? false : tipp ? null : true;
/** Wertung eines Spiels: je Wort Fehler, Tipps und gefunden. ergebnis() passt zu spielWertung: ok = true | false | null (null = mit Tipp, zählt nicht) */
export function machWertung(keys) {
  const m = new Map(keys.map(k => [k, { fehler: 0, tipp: false, da: false }]));
  return {
    falsch(k) { const x = m.get(k); if (x && !x.da) x.fehler++; return x?.fehler || 0; },
    tipp(k) { const x = m.get(k); if (x && !x.da) x.tipp = true; },
    richtig(k) { const x = m.get(k); if (x) x.da = true; },
    rein: k => { const x = m.get(k); return !!x && x.da && !x.fehler && !x.tipp; },
    sauber: () => [...m.values()].filter(x => x.da && !x.fehler && !x.tipp).length,   // Sterne: ohne Fehler und ohne Tipp
    guete: () => gueteVon([...m.values()].map(x => x.fehler + (x.tipp ? 1 : 0) + (x.da ? 0 : 4))),   // 696: für die Sterne bei wenigen Wörtern
    ergebnis: () => [...m].filter(([, x]) => x.da || x.fehler > FEHLER_FREI).map(([key, x]) => ({ key, ok: wertungOk(x.fehler, x.tipp) })),
  };
}
/** höchstens n Paare { key, frage, antwort } ohne doppelte Frage oder Antwort (sonst wären zwei Paare richtig); Reihenfolge des Vorrats gilt. 697: auch ohne gemeinsame Bedeutung oder Schreibweise (groß / groß, hoch; to feel bad/sick / to feel sick) */
export function waehlePaare(vorrat, n) {
  const f = new Set(), a = new Set(), l = [];
  for (const e of vorrat) { const x = [...formen(e.frage)], y = [...formen(e.antwort)]; if (!x.length || !y.length || x.some(q => y.includes(q)) || [...x, ...y].some(q => f.has(q) || a.has(q))) continue; x.forEach(q => f.add(q)); y.forEach(q => a.add(q)); l.push(e); if (l.length >= n) break; }
  return l;
}
/**
 * Dobble-Karten: karten[0..runden], je zwei benachbarte haben genau ein Wort gemeinsam (ziele[i] zwischen Karte i und i+1);
 * gerade Karten zeigen die Frage, ungerade die Antwort. je = Wörter pro Karte, braucht 2·je − 1 Wörter. null, wenn es zu wenige sind.
 */
export function baueKarten(anzahl, je, runden, zuf = Math.random) {
  if (anzahl < 2 * je - 1) return null;
  const alle = Array.from({ length: anzahl }, (_, i) => i), offen = mische(alle), ziele = [], karten = [];
  let karte = mische(alle).slice(0, je);
  for (let r = 0; r < runden; r++) {
    const vor = ziele[r - 1], kann = karte.filter(i => i !== vor), ziel = [...kann].sort((a, b) => ziele.filter(z => z === a).length - ziele.filter(z => z === b).length || offen.indexOf(a) - offen.indexOf(b))[0];
    ziele.push(ziel); karten.push(karte);
    const rest = mische(alle.filter(i => !karte.includes(i))).sort((a, b) => ziele.includes(a) - ziele.includes(b));   // noch nicht gefragte Wörter kommen eher auf die nächste Karte
    const neu = [ziel, ...rest.slice(0, je - 1)]; for (let i = neu.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [neu[i], neu[j]] = [neu[j], neu[i]]; } karte = neu;
  }
  karten.push(karte); return { karten, ziele };
}
