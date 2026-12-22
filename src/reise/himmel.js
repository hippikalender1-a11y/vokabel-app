// 591 Sternenhimmel: alle Sternbilder eines Schulordners. Rein rechnend (ohne Canvas) – getestet in himmel.test.js.
// Gespeichert je Schulordner (SK.himmel(ordnerId)) als { bilder: [Eintrag, …] } – ältestes zuerst. Ein Eintrag ist knapp gehalten:
//   d  Datum (ISO)            n  Name ("Bild vom TT.MM.", Überraschung = Motivname; umbenennen nur per Klick)
//   S  Sterne [[x, y]…]        L  Linien [[a, b]…]        G  Größen je Stern (nur wenn nicht alle 1)
//   z  Zustand je Stern als Text: h = hell (auf Anhieb), s = schwach (nachgeholt), o = offen (Lücke)
//   o  Lücken: { Sternnummer: [{ k, f, a, w }] } – Wort-Schlüssel, Frage, richtige Antwort, Auswahl (3 Antworten)
//   c  Zahlen des Tages { w: Wörter, a: auf Anhieb, n: nachgeholt, r: morgen wieder }
// Lücken schließen zählt nicht im Lernstand – nur fürs Bild; ein geschlossener Stern wird voll hell.
import { sternZustaende, wortZustand } from "./sterne.js";

const ZCODE = { hell: "h", schwach: "s", offen: "o" };
export const datumName = iso => { const [, m, t] = String(iso || "").split("-"); return t && m ? `Bild vom ${t}.${m}.` : "Bild"; };

/**
 * Eintrag aus einer Reise mit erreichtem Tagesziel. tor(key) liefert für ein offenes Wort { f, a, w } (Frage, Antwort,
 * Auswahl) oder null – dann kommt das Wort ohne eigene Auswahl ins Archiv (die Auswahl ergänzt himmelFrage).
 */
export function himmelEintrag(reise, tor = () => null) {
  const bild = reise?.bild; if (!bild?.S?.length) return null;
  const zs = sternZustaende(reise, true), z = zs.map(x => ZCODE[x] || "h").join("");
  const o = {};
  (reise.sterne || []).forEach((keys, i) => {
    if (z[i] !== "o") return;
    const offen = keys.filter(k => (wortZustand(reise, k) ?? "offen") === "offen");
    o[i] = (offen.length ? offen : keys).map(k => ({ k, ...(tor(k) || {}) }));
  });
  const keys = [...new Set((reise.abschnitte || []).flatMap(a => a.keys))], erst = reise.erst || {};
  const G = bild.GR && bild.GR.some(x => x !== 1) ? bild.GR : undefined;
  return { d: reise.datum, n: bild.eigen ? datumName(reise.datum) : bild.name || datumName(reise.datum),
    S: bild.S, L: bild.L, ...(G ? { G } : {}), z, o,
    c: { w: keys.length, a: keys.filter(k => erst[k] === "richtig").length, n: keys.filter(k => erst[k] === "nachgeholt").length, r: (reise.ruht || []).length } };
}

/** Eintrag einfügen oder (gleiches Datum) ersetzen; ein schon vergebener Name bleibt. Ergebnis: neue Liste, ältestes zuerst. */
export function merkeImHimmel(bilder, e) {
  if (!e) return bilder || [];
  const alt = (bilder || []).find(x => x.d === e.d);
  const neu = alt ? { ...e, n: alt.n } : e;
  return [...(bilder || []).filter(x => x.d !== e.d), neu].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}

/** Wort einer Lücke richtig: aus der Lücke nehmen; sind alle Wörter des Sterns geschafft, wird er hell. */
export function schliesseLuecke(e, stern, key) {
  const rest = (e.o?.[stern] || []).filter(x => x.k !== key), o = { ...(e.o || {}) };
  if (rest.length) o[stern] = rest; else delete o[stern];
  const z = rest.length ? e.z : e.z.slice(0, stern) + "h" + e.z.slice(stern + 1);
  return { ...e, o, z };
}

export const lueckenZahl = e => (e?.z.match(/o/g) || []).length;
export const zaehleSterne = e => ({ h: (e?.z.match(/h/g) || []).length, s: (e?.z.match(/s/g) || []).length, o: lueckenZahl(e) });

/** Fragen zum Schließen der Lücken eines Bildes; fehlt einer Frage die Auswahl, kommen andere Antworten aus dem Himmel dazu. */
export function himmelFragen(e, alleBilder = [], zuf = Math.random) {
  const pool = [...new Set(alleBilder.flatMap(b => Object.values(b.o || {}).flat().map(x => x.a)).filter(Boolean))];
  const out = [];
  for (const [stern, liste] of Object.entries(e?.o || {})) for (const x of liste) {
    if (!x.f || !x.a) continue;
    let w = Array.isArray(x.w) && x.w.length >= 2 && x.w.includes(x.a) ? [...x.w] : null;
    if (!w) { const andere = pool.filter(a => a !== x.a).map(a => [zuf(), a]).sort((p, q) => p[0] - q[0]).slice(0, 2).map(p => p[1]); w = [x.a, ...andere].map(a => [zuf(), a]).sort((p, q) => p[0] - q[0]).map(p => p[1]); }
    out.push({ stern: +stern, k: x.k, f: x.f, a: x.a, fl: x.fl, w });
  }
  return out;
}
