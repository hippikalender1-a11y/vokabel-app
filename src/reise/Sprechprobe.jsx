import { useEffect, useRef, useState } from "react";
import { saetzeLaden } from "../saetze.js";
import { pruefeSatz, sprechAufgaben, verstanden } from "../logik/sprechen.js";
import { Rund } from "./Knoepfe.jsx";

// 634/651 Versuch (nur Testversion, in der Spielhalle): Erkennt das Handy, was man sagt? Zehn Aufgaben, nur lange Wörter und ganze Sätze (kurze
// Einzelwörter wurden am Handy schlecht erkannt). Beim Satz steht die deutsche Übersetzung da und der Satz mit einer Lücke; gesagt wird der ganze Satz.
// Nutzt die Spracherkennung des Browsers – Chrome schickt die Aufnahme dafür normalerweise an Google. Aufgenommen wird nur nach dem Antippen des Mikrofons.
const LAND = { en: "en-GB", fr: "fr-FR", es: "es-ES", it: "it-IT", de: "de-DE" };
const FEHLER = { "not-allowed": "Das Mikrofon ist nicht erlaubt.", "service-not-allowed": "Die Spracherkennung ist hier gesperrt.", "no-speech": "Ich habe nichts gehört.", network: "Ohne Internet geht es hier nicht.", "audio-capture": "Kein Mikrofon gefunden." };
// Beispiele, wenn die eigenen Listen weder Sätze noch lange Wörter haben
const NOT = [["breakfast", "Frühstück", "We have *breakfast* at seven o'clock.", "Wir frühstücken um sieben Uhr."], ["neighbour", "Nachbar", "Our *neighbour* has got two dogs.", "Unser Nachbar hat zwei Hunde."], ["umbrella", "Regenschirm", "Take your *umbrella*, it is raining.", "Nimm deinen Regenschirm, es regnet."], ["birthday", "Geburtstag", "My *birthday* is in the summer.", "Mein Geburtstag ist im Sommer."], ["homework", "Hausaufgaben", "I do my *homework* after lunch.", "Ich mache meine Hausaufgaben nach dem Mittagessen."],
  ["mountain", "Berg", "The *mountain* is very high.", "Der Berg ist sehr hoch."], ["grandparents", "Großeltern", "My *grandparents* live near the sea.", "Meine Großeltern wohnen in der Nähe des Meeres."], ["favourite", "Lieblings-", "What is your *favourite* colour?", "Was ist deine Lieblingsfarbe?"], ["vegetables", "Gemüse", "I eat *vegetables* every day.", "Ich esse jeden Tag Gemüse."], ["holidays", "Ferien", "We went to Spain in the *holidays*.", "Wir sind in den Ferien nach Spanien gefahren."]];

export function Sprechprobe({ woerter, onZu }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, [liste, setListe] = useState(null), [i, setI] = useState(0), [hoert, setHoert] = useState(false), [erg, setErg] = useState({}), [meldung, setMeldung] = useState(""), rRef = useRef(null), w = liste?.[i];
  useEffect(() => () => { try { rRef.current?.abort(); } catch { /* egal */ } }, []);
  useEffect(() => { let da = true; (async () => {
    const db = await Promise.all([...new Set(woerter.map(x => x.key.split("__")[0]))].filter(l => l !== "not").map(saetzeLaden)); let l = sprechAufgaben(woerter, Object.assign({}, ...db));
    if (l.length < 3) l = sprechAufgaben(NOT.map(([a, f], n) => ({ key: "b" + n, f, a, sprache: "en" })), Object.fromEntries(NOT.map(([, , s, u], n) => ["b" + n, [{ s, u }]]))); if (da) setListe(l);
  })(); return () => { da = false; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  function hoere() {
    if (hoert) { rRef.current?.stop(); return; } setMeldung(""); const r = new SR(); rRef.current = r; r.lang = LAND[w.sprache] || w.sprache || "en-GB"; r.maxAlternatives = 5; r.interimResults = false; r.continuous = false;
    r.onresult = e => { const g = [...e.results[0]].map(x => x.transcript.trim()), satz = w.art === "satz" ? pruefeSatz(w, g) : null; setErg(x => ({ ...x, [i]: { g, satz, ok: satz ? satz.ok : verstanden(w.a, g) } })); }; r.onerror = e => e.error !== "aborted" && setMeldung(FEHLER[e.error] || `Fehler: ${e.error}`); r.onend = () => setHoert(false); setHoert(true); try { r.start(); } catch (e) { setHoert(false); setMeldung(String(e.message || e)); }
  }
  if (!liste) return <div className="reise halle sprech" data-sprechprobe/>;
  const x = erg[i], zahl = art => { const l = liste.map((q, n) => [q, erg[n]]).filter(([q, e]) => q.art === art && e); return `${l.filter(([, e]) => e.ok).length} von ${l.length}`; };
  const geh = n => { try { rRef.current?.abort(); } catch { /* egal */ } setHoert(false); setMeldung(""); setI(n); };
  return (
    <div className="reise halle sprech" data-sprechprobe>
      <header><Rund art="zurueck" data-halle-zu onClick={onZu} aria-label="Zurück"/><div><h1>Sprechen</h1><small data-sprech-stand>Verstanden: Sätze {zahl("satz")} · Wörter {zahl("wort")}</small></div></header>
      {!SR ? <p>Dieser Browser kann keine Sprache erkennen.</p> : (<>
        <p className="sprech-hinweis">{w.art === "satz" ? "Sag den ganzen Satz laut, mit dem fehlenden Wort." : "Sag das Wort laut."} Chrome schickt die Aufnahme zum Erkennen meist an Google.</p>
        <div className={`sprech-wort${w.art === "satz" ? " satz" : ""}`} data-sprech-art={w.art} data-sprech-key={w.key}><small>{i + 1} / {liste.length}</small><strong>{w.frage}</strong>
          {w.art === "satz" && !x && <span className="sprech-luecke">{w.luecke}</span>}
          {x && <span className={x.ok ? "gut" : "schwer"} data-sprech-ok={x.ok}>{x.satz ? <>{x.ok ? "✓ " : ""}{x.satz.teile.map((t, n) => <span key={n} className={t.ok ? "gut" : "schwer"}>{t.t} </span>)}</> : x.ok ? `✓ ${w.a}` : `Es heißt: ${w.a}`}</span>}
          {x && <em>Verstanden: {(w.art === "satz" ? x.g.slice(0, 1) : x.g).join(" · ")}</em>}{meldung && <em>{meldung}</em>}</div>
        <button className={`sprech-mikro${hoert ? " an" : ""}`} data-sprech-mikro onClick={hoere} aria-label={hoert ? "Aufnahme beenden" : "Sprechen"}><svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5 11a1.2 1.2 0 0 1 2.4 0 4.6 4.6 0 0 0 9.2 0A1.2 1.2 0 0 1 19 11a7 7 0 0 1-5.8 6.9V20h2.3a1.2 1.2 0 0 1 0 2.4h-7a1.2 1.2 0 0 1 0-2.4h2.3v-2.1A7 7 0 0 1 5 11z"/></svg></button>
        <div className="sprech-fuss"><button className="halle-alle" disabled={i === 0} onClick={() => geh(i - 1)}>Zurück</button><button className="halle-alle" data-sprech-weiter onClick={() => i + 1 < liste.length ? geh(i + 1) : onZu()}>{i + 1 < liste.length ? "Weiter" : "Fertig"}</button></div>
      </>)}
    </div>
  );
}
