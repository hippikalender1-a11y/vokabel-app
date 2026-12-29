// 591 Sternenhimmel: alle Sternbilder eines Schulordners. Rein rechnend (ohne Canvas) – getestet in himmel.test.js.
// Gespeichert je Schulordner (SK.himmel(ordnerId)) als { bilder: [Eintrag, …] } – ältestes zuerst. Ein Eintrag ist knapp gehalten:
//   id Kennung der Reise (604: mehrere Bilder an einem Tag, z. B. nach „Morgen vorziehen“; ältere Einträge haben keine – dort gilt das Datum)
//   d  Datum (ISO)            n  Name (619: beim Malen vergeben, sonst "Bild vom TT.MM."; Überraschung = Motivname; antippen = umbenennen)
//   S  Sterne [[x, y]…]        L  Linien [[a, b]…]        G  Größen je Stern (nur wenn nicht alle 1)
//   z  Zustand je Stern als Text: h = hell (auf Anhieb), s = schwach (Spielstation; bis 688 auch nachgeholt), o = offen (Lücke: beim ersten Mal falsch)
//   o  Lücken: { Sternnummer: [{ k, f, a, w }] } – Wort-Schlüssel, Frage, richtige Antwort, Auswahl (3 Antworten)
//   c  Zahlen des Tages { w: Wörter, a: auf Anhieb, n: nachgeholt, r: morgen wieder }
// Lücken schließen zählt nicht im Lernstand – nur fürs Bild; ein geschlossener Stern wird voll hell.
import { sternZustaende, wortZustand } from "./sterne.js";
import { aehnlicheFalsche, antwortText, ohneVerrat, ueberschneidet } from "../logik/antworten.js";

export const datumName = iso => { const [, m, t] = String(iso || "").split("-"); return t && m ? `Bild vom ${t}.${m}.` : "Bild"; };
/** Name eines Tagesbilds – überall derselbe: eigenes Bild = vergebener Name, sonst „Bild vom …“; Überraschung = Motivname (675: auch beim Aufleuchten am Tagesziel) */
export const bildTitel = (bild, datum) => (bild?.eigen ? bild.titel : bild?.name) || datumName(datum);

/**
 * Eintrag aus einer Reise mit erreichtem Tagesziel. tor(key) liefert für ein offenes Wort { f, a, w } (Frage, Antwort,
 * Auswahl) oder null – dann kommt das Wort ohne eigene Auswahl ins Archiv (die Auswahl ergänzt himmelFrage).
 */
export function himmelEintrag(reise, tor = () => null) {
  const bild = reise?.bild; if (!bild?.S?.length) return null;
  const zs = sternZustaende(reise, true), z = zs.map(x => x === "offen" ? "o" : "h").join("");   // 698: nur noch hell oder Lücke – schwächeres Leuchten war schwer zu lesen
  const o = {};
  (reise.sterne || []).forEach((keys, i) => {
    if (z[i] !== "o") return;
    const offen = keys.filter(k => (wortZustand(reise, k) ?? "offen") === "offen");
    o[i] = (offen.length ? offen : keys).map(k => ({ k, ...(tor(k) || {}) }));
  });
  const keys = [...new Set((reise.abschnitte || []).flatMap(a => a.keys))], erst = reise.erst || {};
  const G = bild.GR && bild.GR.some(x => x !== 1) ? bild.GR : undefined;
  return { ...(reise.id ? { id: reise.id } : {}), d: reise.datum, n: bildTitel(bild, reise.datum),
    S: bild.S, L: bild.L, ...(G ? { G } : {}), z, o, ...(reise.dazu ? { gewusst: [...keys.filter(k => erst[k] === "richtig"), ...Object.keys(reise.mini || {}).filter(k => reise.mini[k] === true)] } : {}),
    c: { w: keys.length, a: keys.filter(k => erst[k] === "richtig").length, n: keys.filter(k => erst[k] === "nachgeholt").length, r: (reise.ruht || []).length } };
}

/** Woran ein Bild erkannt wird */
export const bildKennung = b => b?.id || b?.d;
// dasselbe Bild? gleiche Reise – ohne Kennung (ältere Einträge) gleiches Datum und dieselben Sterne
const gleichesBild = (a, b) => a.id || b.id ? a.id === b.id : a.d === b.d && JSON.stringify(a.S) === JSON.stringify(b.S);
/**
 * Eintrag einfügen oder (dieselbe Reise) ersetzen; ein schon vergebener Name bleibt. Ein weiteres Bild am selben Tag kommt dazu – heißt es wie
 * eines dieses Tages, mit Nummer („Bild vom 23.12. (2)“). Ergebnis: neue Liste, ältestes zuerst.
 */
export function merkeImHimmel(bilder, e, dazu = false) {
  if (!e) return bilder || [];
  const { gewusst: _g, ...rein } = e, l = bilder || [], alt = l.find(x => gleichesBild(x, e));
  if (alt) return l.map(x => x === alt ? dazu ? ergaenzeBild(alt, e) : { ...rein, n: alt.n } : x);
  const namen = new Set(l.filter(x => x.d === e.d).map(x => x.n)); let n = e.n; for (let k = 2; namen.has(n); k++) n = `${e.n} (${k})`;
  return [...l, { ...rein, n }].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);   // gleicher Tag: in der Reihenfolge des Fertigwerdens
}

/**
 * 698: weitere Runde am selben Tag – sie gehört zum selben Sternbild. Nicht gewusste Wörter öffnen Lücken; Wörter, die jetzt auf Anhieb gewusst wurden,
 * schließen ihre alten. Die Zahlen des Tages zählen zusammen.
 */
export function ergaenzeBild(alt, neu) {
  const z = [...alt.z], o = {}, falsch = new Set(Object.values(neu.o || {}).flat().map(x => x.k)), gewusst = new Set((neu.gewusst || []).filter(k => !falsch.has(k)));
  for (const [i, l] of Object.entries(alt.o || {})) { const rest = l.filter(x => !gewusst.has(x.k)); if (rest.length) o[i] = rest; else z[+i] = "h"; }
  for (const [i, l] of Object.entries(neu.o || {})) { const da = new Set((o[i] || []).map(x => x.k)); o[i] = [...(o[i] || []), ...l.filter(x => !da.has(x.k))]; z[+i] = "o"; }
  const c = { ...alt.c }; for (const k of ["w", "a", "n", "r"]) c[k] = (alt.c?.[k] || 0) + (neu.c?.[k] || 0);
  return { ...alt, z: z.join(""), o, c };
}

/** Wort richtig: aus allen Lücken dieses Bildes nehmen (689: bei mehr Sternen als Wörtern gehört es zu mehreren); sind alle Wörter eines Sterns geschafft, wird er hell */
export function schliesseLuecke(e, key) {
  const o = {}, z = [...e.z];
  for (const [i, liste] of Object.entries(e.o || {})) { const rest = liste.filter(x => x.k !== key); if (rest.length) o[i] = rest; else z[+i] = "h"; }
  return { ...e, o, z: z.join("") };
}

export const lueckenZahl = e => (e?.z.match(/o/g) || []).length;
export const zaehleSterne = e => ({ h: (e?.z.match(/h/g) || []).length, s: (e?.z.match(/s/g) || []).length, o: lueckenZahl(e) });

/** Fragen zum Schließen der Lücken eines Bildes, jedes Wort einmal; fehlt einer Frage die Auswahl, kommen andere Antworten aus dem Himmel dazu. */
export function himmelFragen(e, alleBilder = [], zuf = Math.random) {
  const pool = alleBilder.flatMap(b => Object.values(b.o || {}).flat()).filter(x => x.a).map(x => ({ a: x.a, f: x.f }));
  const out = [], schon = new Set();
  for (const [stern, liste] of Object.entries(e?.o || {})) for (const x of liste) {
    if (!x.f || !x.a || schon.has(x.k)) continue; schon.add(x.k);
    // 697: auch in früher gemerkten Auswahlen darf keine zweite Antwort stimmen und keine Klammer die Lösung nennen
    const a = antwortText(x.a), da = Array.isArray(x.w) && x.w.includes(x.a) ? x.w.filter(q => q !== x.a && !ueberschneidet(q, x.a)).map(antwortText) : [], heil = da.length >= 2 || da.length === 1 && x.w.length === 2;
    let w = heil ? x.w.map(antwortText).filter(q => q === a || da.includes(q)) : null;
    if (!w) { const mehr = aehnlicheFalsche(x.a, x.f, pool, { anzahl: 2, zuf, passt: q => !da.some(d => ueberschneidet(d, q)) }).slice(0, 2 - da.length); w = [a, ...da, ...mehr].map(q => [zuf(), q]).sort((p, q) => p[0] - q[0]).map(p => p[1]); }
    out.push({ stern: +stern, k: x.k, f: ohneVerrat(x.f, x.a), a, fl: x.fl, w });
  }
  return out;
}
