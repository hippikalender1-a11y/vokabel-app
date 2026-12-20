import { useEffect, useRef } from "react";
import { ANTWORT_MODUS_NAMEN } from "../quiz.jsx";
import { datumKurz } from "../logik/schule.js";
import { ART_FARBE, starteBuehne } from "./buehne.js";

// 587 Reise: Flugansicht über die ganze Seite. Planet antippen -> onPlanet(i) startet die Abfrage des Abschnitts;
// am Tagesziel die Auswertung des Tages. Die Bühne (Canvas) läuft unabhängig von React; neu gestartet wird sie über key (startNr).
export function ReiseAnsicht({ reise, onPlanet, onZiel, onZurueck, onFertig, tt = () => ({}) }) {
  const ref = useRef(null), cbRef = useRef({});
  cbRef.current = { onPlanet, onZiel };
  useEffect(() => {
    const stationen = reise.abschnitte.map(a => ({ name: ANTWORT_MODUS_NAMEN[a.art] || a.art, h: ART_FARBE[a.art] ?? 220 }));
    const saat = [...(reise.datum || "")].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0;
    const b = starteBuehne(ref.current, { stationen, start: reise.start, saat },
      { planet: i => cbRef.current.onPlanet?.(i), ziel: () => cbRef.current.onZiel?.() });
    window.__reiseBuehne = b;   // für Tests
    return () => { b.stop(); if (window.__reiseBuehne === b) window.__reiseBuehne = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const keys = [...new Set(reise.abschnitte.flatMap(a => a.keys))], erst = reise.erst || {};
  const fertigN = reise.abschnitte.slice(0, reise.idx).length, gesamtN = reise.abschnitte.length;
  const anhieb = keys.filter(k => erst[k] === "richtig").length, nachgeholt = keys.filter(k => erst[k] === "nachgeholt").length;
  return (
    <div className="reise" data-reise data-reise-idx={reise.idx} data-reise-abschnitte={gesamtN}>
      <canvas ref={ref} className="reise-buehne" data-reise-buehne/>
      <div className="reise-kopf">
        <button className="rundknopf reise-zurueck" data-reise-zurueck onClick={onZurueck} {...tt("Zurück zum Schulordner – die Reise bleibt stehen und geht mit „Weiter ▶“ weiter")}>‹</button>
        <b>Schule</b><span className="reise-datum">· {datumKurz(reise.datum)}</span>
        <span style={{ flex: 1 }}/>
        <span className="reise-stand" data-reise-stand={`${fertigN}/${gesamtN}`}>{fertigN} / {gesamtN}</span>
      </div>
      {reise.ziel && (
        <div className="reise-ziel" data-reise-ziel>
          <div className="reise-ziel-titel">Tagesziel erreicht</div>
          <div className="reise-ziel-zahlen">
            <div><b>{keys.length}</b><span>Wörter</span></div>
            <div><b className="gut">{anhieb}</b><span>auf Anhieb</span></div>
            <div><b>{nachgeholt}</b><span>nachgeholt</span></div>
            {(reise.ruht || []).length > 0 && <div><b>{reise.ruht.length}</b><span>morgen wieder</span></div>}
          </div>
          <button className="btn btn-primary" data-reise-fertig onClick={onFertig}>Fertig</button>
        </div>
      )}
    </div>
  );
}
