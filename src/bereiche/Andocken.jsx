import { useEffect, useRef } from "react";
import { FELLE, kopfMalen } from "../reise/weltraumkatze.js";
import { RaketeKlein } from "../reise/TagAnsicht.jsx";
import { mitHinweis, umbruch } from "../quiz.jsx";

// 713 Zuordnung als Andocken: links Kapseln mit Stutzen, rechts die Gegenstücke. Passt es, rückt das Gegenstück in dieselbe Reihe und beide werden eine Kapsel –
// am Ende stehen so alle Paare richtig da, das ist zugleich die Zusammenfassung.
/** Reihen: linke Karten in ihrer Folge; gefundene Paare nebeneinander, die übrigen rechten Karten füllen die freien Reihen in ihrer Folge → [[links, rechts]] (Index in den Spalten) */
export function dockReihen(z) {
  const [l, r] = z.karten, fertig = id => id in z.erledigt, frei = r.map((k, i) => i).filter(i => !fertig(r[i].id));
  return l.map((k, i) => [i, fertig(k.id) ? r.findIndex(x => x.id === k.id) : frei.shift()]);
}
export function Andocken({ z, tippe, ende = false, tt }) {
  const wahl = z.offen?.wahl || {}, ref = useRef(null), alt = useRef(new Map());
  useEffect(() => {   // rechte Karten gleiten an ihren neuen Platz
    const neu = new Map(); ref.current?.querySelectorAll("[data-zuo-karte^='1:']").forEach(e => { const y = e.offsetTop + e.parentElement.offsetTop, k = e.dataset.zuoId, v = alt.current.get(k); neu.set(k, y); if (v != null && v !== y && !matchMedia("(prefers-reduced-motion: reduce)").matches) e.animate([{ transform: `translateY(${v - y}px)` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.3,.8,.3,1)" }); }); alt.current = neu;
  });
  const teil = (sp, i, erl) => { const k = z.karten[sp][i]; return <button key={sp} className={`dock-teil ${sp ? "r" : "l"}${!erl && wahl[sp] === i ? " an wahl" : ""}${erl === "richtig" ? " ok" : erl ? " falsch-erl" : ""}${z.blink?.s === sp && z.blink?.i === i ? " blink" : ""}`} data-zuo-karte={`${sp}:${i}`} data-zuo-id={k.id} onClick={() => tippe(sp, i)}
    {...tt(ende ? "Antippen: vorlesen" : "Antippen: Karte wählen – dann das passende Gegenstück")}><span>{mitHinweis(umbruch(k.text))}</span></button>; };
  return <div className="dock" ref={ref} data-andocken>{dockReihen(z).map(([l, r]) => { const erl = z.erledigt[z.karten[0][l].id]; return <div key={l} data-zuo-reihe={ende ? z.karten[0][l].id : undefined} data-zuo-status={ende ? erl || "offen" : undefined} className={`dock-paar${erl ? ` zu ${erl === "richtig" ? "gut" : "nein"}` : ""}`}>{teil(0, l, erl)}{r != null && teil(1, r, erl)}{erl && <i className="dock-marke" data-zuo-marke={erl === "richtig" ? "richtig" : "falsch"}>{erl === "richtig" ? "✓" : "✗"}</i>}</div>; })}</div>;
}
/** statt des Zeitbalkens: eine kleine Rakete fliegt die Strecke ab */
export const ZeitRakete = ({ dauer, start }) => <div className="zeit-rakete" key={start} style={{ animationDuration: `${dauer}ms` }} aria-hidden="true"><RaketeKlein h={30} fliegt/></div>;

function Kopf({ f, g = 58 }) { const r = useRef(null); useEffect(() => { const c = r.current, d = Math.min(3, devicePixelRatio || 1), x = c.getContext("2d"); c.width = g * d; c.height = g * d; x.scale(d, d); x.translate(g / 2, g * .58); kopfMalen(x, g * .4, FELLE[f % FELLE.length], { freut: true, blick: [0, 0], t: 1 }); }, [f, g]); return <canvas ref={r} style={{ width: g, height: g }} aria-hidden="true"/>; }
/** 713 Ende einer Memory-Runde: bleibt in der Memory-Welt – jedes Paar eine bunte Karte mit seiner Katze */
export function MemoryEnde({ paare, onLies, tt }) {
  return <div className="memory-ende" data-memory-ende>{paare.map((p, i) => <button key={p.id} className={`memory-paar f${i % 4}`} data-zuo-reihe={p.id} data-zuo-status={p.status} onClick={() => onLies(p)} {...tt("Antippen: vorlesen")}><span>{mitHinweis(umbruch(p.a))}</span><Kopf f={i % 4}/><span>{mitHinweis(umbruch(p.b))}</span></button>)}</div>;
}
