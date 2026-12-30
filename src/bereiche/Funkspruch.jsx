import { useEffect, useRef, useState } from "react";
import { FELLE, katzeMalen } from "../reise/weltraumkatze.js";
import { beginnt } from "../reise/tipp.js";
import { satzGruppen } from "../logik/satzGruppen.js";

/** die Weltraumkatze klein auf eigener Fläche */
export function KleineKatze({ froh, traurig, b = 72, h = 92 }) {
  const ref = useRef(null), z = useRef({}); z.current = { froh, traurig };
  useEffect(() => {
    const cv = ref.current, g = cv.getContext("2d"), d = Math.min(3, window.devicePixelRatio || 1), ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches; cv.width = b * d; cv.height = h * d; let id = 0, t = 0, alt = performance.now(), nr = 0;
    const bild = jetzt => { if (nr++ % 2 && !ruhig) { id = requestAnimationFrame(bild); return; } t += Math.min(.05, (jetzt - alt) / 1000); alt = jetzt; const { froh: f, traurig: w } = z.current; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b, h); g.translate(b * .5, h * .27 + (f && !ruhig ? -Math.abs(Math.sin(t * 5)) * 2 : 0));
      katzeMalen(g, h * .208, FELLE[0], { t, freut: !!f, winkt: !!f, sorge: w ? .5 : 0, blinzelt: t % 3.7 < .12, blick: [.5, -.5], schweif: -1 }); if (!ruhig) id = requestAnimationFrame(bild); };
    id = requestAnimationFrame(bild); return () => cancelAnimationFrame(id);
  }, [b, h]);
  return <canvas ref={ref} style={{ width: b, height: h, flex: "none" }} aria-hidden="true"/>;
}
/** 696 „Satz finden“: der Satz steht als Funkspruch auf dem Bildschirm, ein normaler Text; antippen, was zusammen unterstrichen ist. Die Katze sagt genau, was gesucht ist */
export function Funkspruch({ woerter, gesucht, loesung, gewaehlt, schluessel, falsch, onWahl, onHilfe, tt }) {
  const [hilfe, setHilfe] = useState(0); useEffect(() => setHilfe(0), [schluessel.split("|").slice(0, 2).join("|")]);   // eslint-disable-line react-hooks/exhaustive-deps
  const gruppen = satzGruppen(woerter, schluessel.split("|").slice(0, 2).reduce((s, x) => s * 7 + Number(x || 0) + 1, 3)), ziel = woerter.filter(w => w.ziel).map(w => w.text.replace(/[^\p{L}\p{N}'’ -]/gu, "")).join(" ") || loesung;
  const sagt = hilfe === 1 ? beginnt(ziel) || "Lies den Satz noch einmal." : hilfe > 1 ? "Schau, wo es leuchtet!" : falsch ? <>Das war es nicht.<br/>Wo steht „{gesucht}“?</> : <>Wo steht hier<br/>„{gesucht}“?</>;
  return (
    <div className="funk" data-satzfinden onClick={e => e.stopPropagation()}>
      <div className="funk-schirm">
        <p className="satz-band">{gruppen.map((g, n) => { const t = g.map(i => woerter[i].text).join(" "), m = t.match(/^(["“„(]*)(.*?)([.,;:!?…"”“)]*)$/s) || [t, "", t, ""], ist = g.some(i => woerter[i].ziel), an = g.some(i => gewaehlt.includes(i));
          return <span key={n}><button className={`satz-wort${an ? " gewaehlt" : ""}${hilfe > 1 && ist ? " leuchtet" : ""}`} data-satz-wort={g[0]} data-satz-ziel={ist ? "" : undefined} onClick={() => onWahl(g)}
            {...tt("Antippen, wenn das die gesuchte Stelle ist – was zusammen unterstrichen ist, gehört zusammen")}>{m[1]}<u>{m[2]}</u>{m[3]}</button>{" "}</span>; })}</p>
        <svg className="funk-welle" viewBox="0 0 300 34" preserveAspectRatio="none" aria-hidden="true"><path d={Array.from({ length: 151 }, (_, i) => { const x = i * 2, q = (x - 150) / 62; return `${i ? "L" : "M"}${x} ${(17 + Math.sin(x * .34) * 13 * Math.exp(-q * q) + Math.sin(x * .1) * 1.6).toFixed(1)}`; }).join("")}/></svg>
      </div>
      <div className="funk-katze"><KleineKatze traurig={falsch}/><div className="katzen-blase" data-funk-blase>{sagt}</div>
        <button className="app-hilfe" data-funk-hilfe={hilfe} disabled={hilfe > 1} onClick={() => { if (hilfe) onHilfe(); setHilfe(hilfe + 1); }} aria-label="Hilfe" {...tt("Hilfe: erst ein Hinweis, dann leuchtet die Stelle (zählt als Fehlversuch)")}>?</button></div>
    </div>
  );
}
