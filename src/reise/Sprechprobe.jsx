import { useEffect, useRef, useState } from "react";

// 634/649 Versuch (nur Testversion, in der Spielhalle): Erkennt das Handy gesprochene Wörter? Zehn Wörter, je Wort zeigt die Seite, was verstanden wurde.
// Nutzt die Spracherkennung des Browsers – Chrome schickt die Aufnahme dafür normalerweise an Google. Aufgenommen wird nur nach dem Antippen des Mikrofons.
const LAND = { en: "en-GB", fr: "fr-FR", es: "es-ES", it: "it-IT", de: "de-DE" };
const glatt = s => String(s).toLowerCase().normalize("NFC").replace(/\([^)]*\)/g, "").replace(/^(to|the|an?)\s+/, "").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
/** passt eine der Vermutungen? auch ohne Artikel und wenn das Wort in einem längeren Satz steckt */
export const verstanden = (soll, gehoert) => { const s = String(soll).split("/").map(glatt).filter(Boolean); return gehoert.some(g => { const x = glatt(g); return s.some(w => x === w || x.replace(/ /g, "") === w.replace(/ /g, "") || ` ${x} `.includes(` ${w} `)); }); };
const FEHLER = { "not-allowed": "Das Mikrofon ist nicht erlaubt.", "service-not-allowed": "Die Spracherkennung ist hier gesperrt.", "no-speech": "Ich habe nichts gehört.", network: "Ohne Internet geht es hier nicht.", "audio-capture": "Kein Mikrofon gefunden." };

export function Sprechprobe({ woerter, onZu }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, [i, setI] = useState(0), [hoert, setHoert] = useState(false), [erg, setErg] = useState({}), [meldung, setMeldung] = useState(""), rRef = useRef(null), w = woerter[i];
  useEffect(() => () => { try { rRef.current?.abort(); } catch { /* egal */ } }, []);
  function hoere() {
    if (hoert) { rRef.current?.stop(); return; } setMeldung(""); const r = new SR(); rRef.current = r; r.lang = LAND[w.sprache] || w.sprache || "en-GB"; r.maxAlternatives = 5; r.interimResults = false; r.continuous = false;
    r.onresult = e => { const g = [...e.results[0]].map(x => x.transcript.trim()); setErg(x => ({ ...x, [i]: { g, ok: verstanden(w.a, g), n: (x[i]?.n || 0) + 1 } })); }; r.onerror = e => setMeldung(FEHLER[e.error] || `Fehler: ${e.error}`); r.onend = () => setHoert(false); setHoert(true); try { r.start(); } catch (e) { setHoert(false); setMeldung(String(e.message || e)); }
  }
  const x = erg[i], gut = Object.values(erg).filter(e => e.ok).length;
  return (
    <div className="reise halle sprech" data-sprechprobe>
      <header><button className="rundknopf reise-zurueck" data-halle-zu onClick={onZu} aria-label="Zurück">‹</button><div><h1>Sprechen</h1><small>Versuch · {gut} von {woerter.length} verstanden</small></div></header>
      {!SR ? <p>Dieser Browser kann keine Sprache erkennen.</p> : (<>
        <p className="sprech-hinweis">Sag das Wort laut. Der Browser erkennt es, Chrome schickt die Aufnahme dafür meist an Google.</p>
        <div className="sprech-wort"><small>{i + 1} / {woerter.length}</small><strong>{w.f}</strong>{x && <span className={x.ok ? "gut" : "schwer"} data-sprech-ok={x.ok}>{x.ok ? `✓ ${w.a}` : `Es heißt: ${w.a}`}</span>}{x && <em>Verstanden: {x.g.join(" · ")}</em>}{meldung && <em>{meldung}</em>}</div>
        <button className={`sprech-mikro${hoert ? " an" : ""}`} data-sprech-mikro onClick={hoere} aria-label={hoert ? "Aufnahme beenden" : "Sprechen"}><svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5 11a1.2 1.2 0 0 1 2.4 0 4.6 4.6 0 0 0 9.2 0A1.2 1.2 0 0 1 19 11a7 7 0 0 1-5.8 6.9V20h2.3a1.2 1.2 0 0 1 0 2.4h-7a1.2 1.2 0 0 1 0-2.4h2.3v-2.1A7 7 0 0 1 5 11z"/></svg></button>
        <div className="sprech-fuss"><button className="halle-alle" disabled={i === 0} onClick={() => { setI(i - 1); setMeldung(""); }}>Zurück</button><button className="halle-alle" data-sprech-weiter onClick={() => { if (i + 1 < woerter.length) { setI(i + 1); setMeldung(""); } else onZu(); }}>{i + 1 < woerter.length ? "Weiter" : "Fertig"}</button></div>
      </>)}
    </div>
  );
}
