// 700 Flüge statt Tagesmenge: jeder Tag ist ein Planet, der mit den gewussten Vokabeln wächst. Rein rechnend – getestet in flug.test.js.
//  · voreingestellt sind VORGABE Vokabeln am Tag (oder die eigene Zahl); danach beliebig viele weitere Flüge
//  · auf kommende Tage verteilt wird nur, wenn eine Schulaufgabe ansteht; ein Tag ohne Lernen ist in Ordnung, der Plan rechnet am nächsten neu
//  · Größe: der Durchmesser wächst mit der Wurzel der gewussten Vokabeln, ausgewachsen bei VOLL; danach kommen nur noch Monde dazu
import { istFaellig } from "./lernstand.ts";
export const VORGABE = 35, VOLL = 150, FLUG_MAX = 500, SCHRITT = 5;

/** Plan-Daten für die Startrampe: ohne eigene Zahl gilt die Vorgabe; freie Tage gibt es nicht mehr */
export const planFlug = plan => { const { tage: _t, freiWochentage: _f, ...p } = plan || {}; return { ...p, menge: p.menge || VORGABE }; };

/** Durchmesser 0 … 1 bei n gewussten Vokabeln */
export const durchmesser = n => Math.sqrt(Math.min(Math.max(0, n), VOLL) / VOLL);

/** so viele verschiedene Vokabeln sind im Sternbild noch Lücken */
export const luecken = bild => new Set(Object.values(bild?.o || {}).flat().map(x => x.k)).size;

/** Vokabeln einer laufenden Reise, die beim ersten Mal nicht gewusst waren (sie werden im Sternbild zu Lücken) */
export const falschUnterwegs = reise => { const s = new Set(Object.entries(reise?.erst || {}).filter(([k, e]) => e !== "richtig" && !k.startsWith("spiel:")).map(([k]) => k)); for (const [k, ok] of Object.entries(reise?.mini || {})) if (ok === false) s.add(k); for (const k of reise?.ruht || []) s.add(k); return s.size; };

/**
 * Maße eines Planeten auf der Fläche g (Bildpunkte): d = Durchmesser jetzt, ring = Durchmesser der Ringlinie (0 = kein Ring).
 * 710: Der Ring liegt immer ein Stück (BAHN · g) außerhalb der Größe, die der Planet am Ende hat – er ist zugleich die Flugbahn der Rakete. Alles gewusst: kein Ring.
 */
export const BAHN = .115;
export function planetMasse({ richtig, ziel }, g, strich = 3.5, luecke = 5) {
  const platz = g - 2 * (luecke + strich), d = richtig > 0 ? Math.max(10, platz * durchmesser(richtig)) : 0, fertig = richtig > 0 && richtig >= ziel;
  return { d, ring: fertig || !ziel ? 0 : Math.max(platz * durchmesser(ziel), d, 24) + 2 * BAHN * g, fertig };
}
/** Anteile des Rings: gewusst, dann der Rest nach neu und Wiederholung → [[Art, Anteil 0 … 1]] */
export function ringTeile({ richtig, ziel, neu = 0, wdh = 0 }) {
  if (!ziel) return []; const p = Math.min(1, richtig / ziel), s = neu + wdh || 1;
  return [["gewusst", p], ["neu", (1 - p) * neu / s], ["wdh", neu + wdh ? (1 - p) * wdh / s : 1 - p]].filter(([, x]) => x > .0005);
}
/** was heute überhaupt zu haben ist: nie abgefragte und fällige bzw. noch nicht gelernte Vokabeln, die heute noch nicht dran waren */
export function verfuegbar(woerter, warHeute, jetzt = Date.now()) {
  let neu = 0, wdh = 0; for (const { f } of woerter) { if (f?.score == null) neu++; else if (!warHeute(f) && (f.score < 3 || istFaellig(f, jetzt))) wdh++; } return { neu, wdh };
}
/** Stand der Schulaufgabe: alle, gelernt, und was heute dafür eingeplant ist { heute, getan } */
export function testStand(test, woerter, tagKeys, warHeute) {
  const f = new Map(woerter.map(w => [w.key, w.f])), ks = test.keys.length ? test.keys.filter(k => f.has(k)) : [...f.keys()], drin = new Set(ks), dran = (tagKeys || []).filter(k => drin.has(k));
  return { alle: ks.length, gelernt: ks.filter(k => (f.get(k)?.score ?? -9) >= 3).length, heute: dran.length, getan: dran.filter(k => warHeute(f.get(k))).length };
}
