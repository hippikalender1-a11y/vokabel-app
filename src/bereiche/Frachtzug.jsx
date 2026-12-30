import { useEffect, useRef, useState } from "react";
import { MASCHINEN, starteFrachtzug } from "../reise/frachtzug.js";

// 713 „Satz bauen“: die Zeichenfläche des Frachtzugs in der Abfrage. Die Kisten gibt es zusätzlich als unsichtbare Knöpfe (Bedienhilfen, Tests).
let dran = Math.floor(Math.random() * MASCHINEN.length); const FUER = new Map();
const maschineFuer = key => { if (window.__zugMaschine) return window.__zugMaschine; if (!FUER.has(key)) { if (FUER.size > 60) FUER.clear(); FUER.set(key, dran = dran % MASCHINEN.length + 1); } return FUER.get(key); };   // jede Frage die nächste; __zugMaschine: für Tests
/** frage: gleichbleibend je Frage; hinweis: die Katze verrät, womit es weitergeht; onAntwort(richtig, Satz); onWeiter: Tipp während der Fahrt; fuss(darf): Knöpfe unten, darf = der Satz stimmt, es kann weitergehen */
export function Frachtzug({ frage, deutsch, vokabel, soll, kisten, hinweis, onAntwort, onWeiter, fuss }) {
  const ref = useRef(null), zug = useRef(null), z = useRef({}); z.current = { hinweis, onAntwort, onWeiter }; const [darf, setDarf] = useState(false);
  useEffect(() => {
    const b = zug.current = starteFrachtzug(ref.current, { deutsch, vokabel, soll, kisten, maschine: maschineFuer(frage + soll.join()), oben: ref.current.parentElement.closest(".spiel")?.querySelector(".topbar")?.getBoundingClientRect().bottom || 62, ruhig: matchMedia("(prefers-reduced-motion: reduce)").matches,
      sagt: () => { const n = zug.current?.zustand().wagen.length ?? 0; return z.current.hinweis && soll[n] ? `${n ? "Das nächste Wort" : "Der Satz"} beginnt mit „${[...soll[n]].find(c => /[\p{L}\p{N}]/u.test(c)) || soll[n]}“.` : ""; }, onAntwort: (ok, t) => { if (ok) setDarf(true); z.current.onAntwort(ok, t); }, onWeiter: () => z.current.onWeiter?.() });
    window.__zug = b; return () => { b.stop(); if (window.__zug === b) delete window.__zug; };
  }, [frage]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (<div className="frachtzug" data-satzbauen onClick={e => e.stopPropagation()}><canvas ref={ref} data-wisch-aus/>
    <div className="nur-hilfen"><p data-satz-deutsch>{deutsch.replace(/\*/g, "")}</p>{kisten.map((t, i) => <button key={i} data-satz-kachel={i} onClick={() => zug.current?.tippe(i)}>{t}</button>)}<button onClick={() => zug.current?.runter()}>Letztes Wort zurücknehmen</button></div>
    <div className="spiel-fuss">{fuss(darf)}</div></div>);
}
