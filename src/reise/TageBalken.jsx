import { useLayoutEffect, useRef, useState } from "react";
import { NSym } from "../symbole.jsx";
import { WOCHENTAG, datumKurz, isoZuDatum } from "../logik/schule.js";

// 698 Balken je Tag (bis 697 unten auf dem Startbild, jetzt oben in der Statistik): vergangene Tage blau, heute und die kommenden mit Aufteilung.
// Ein einzelner sehr starker Tag drückt die anderen nicht mehr platt: höchstens das Doppelte des zweitstärksten zählt für den Maßstab, sein Balken ist oben unterbrochen.
const TAG_B = 46;
export function TageBalken({ tage, menge, datum, onWahl, hoehe = 170 }) {
  const ref = useRef(null), [weg, setWeg] = useState(""), iHeute = Math.max(0, tage.findIndex(x => x.jetzt)), hh = hoehe - 74, l = tage.map(x => x.gesamt).sort((a, b) => b - a), max = Math.max(1, menge || 0, Math.min(l[0] || 0, Math.max(menge || 0, l[1] || 0, 10) * 2)), h = n => Math.max(n ? 4 : 0, Math.min(1, n / max) * hh);
  const pruefe = () => { const el = ref.current; if (!el) return; const x = iHeute * TAG_B; setWeg(el.scrollLeft > x + TAG_B * .6 ? "links" : el.scrollLeft + el.clientWidth < x + TAG_B * .4 ? "rechts" : ""); }, zu = (i, sanft) => { const el = ref.current; el?.scrollTo({ left: i * TAG_B - (el.clientWidth - TAG_B) / 2, behavior: sanft ? "smooth" : "auto" }); };
  useLayoutEffect(() => { zu(Math.max(0, tage.findIndex(x => x.datum === datum)), false); pruefe(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="tage-balken">
      <div className="rampe-tage" ref={ref} onScroll={pruefe} data-ts-balken style={{ height: hoehe }}>
        {menge > 0 && <div className="rampe-linie" style={{ width: tage.length * TAG_B, bottom: 38 + menge / max * hh }}/>}
        {tage.map(x => { const d = isoZuDatum(x.datum); return (
          <button key={x.datum} data-ts-tag={x.datum} data-ts-zahl={x.gesamt} className={`${x.jetzt ? "jetzt" : x.war ? "war" : "plan"}${x.datum === datum ? " an" : ""}`} onClick={() => onWahl(x.datum)} aria-label={`${datumKurz(x.datum)}: ${x.gesamt} Wörter`}>
            <em>{x.test ? <span className="rampe-test">★</span> : null}{x.gesamt || ""}</em>
            {x.gesamt ? <span className={`rampe-turm${x.gesamt > max ? " hoch" : ""}`} style={{ height: h(x.gesamt) }}>{x.teile.filter(([, n]) => n > 0).map(([k, n]) => <u key={k} className={`rt-${k}`} style={{ flex: n }}/>)}{x.jetzt && x.erledigt > 0 && <i style={{ height: `${Math.min(100, x.erledigt / x.gesamt * 100)}%` }}/>}</span>
              : x.frei ? <NSym name="frei" groesse="1.1rem" className="rampe-frei"/> : <span className="rampe-punkt"/>}
            <b>{WOCHENTAG[d.getDay()]}</b><small>{d.getDate()}.{d.getDate() === 1 ? `${d.getMonth() + 1}.` : ""}</small>
          </button>); })}
      </div>
      <button className={`tage-balken-heute${weg ? " da" : ""}`} tabIndex={weg ? 0 : -1} onClick={() => { zu(iHeute, true); onWahl(tage[iHeute].datum); }}>{weg === "links" ? "‹ " : ""}Heute{weg === "rechts" ? " ›" : ""}</button>
    </div>
  );
}
