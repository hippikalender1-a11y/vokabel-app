import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { licht, machSterne, sterneMalen } from "../reise/spielbau.js";
import { nach } from "../reise/strombild.js";
import { KleineKatze } from "./Funkspruch.jsx";

// 713 Alle Abfrage-Bildschirme in der Spiel-Optik: Sternenhimmel über die ganze Seite, die Frage auf einer gemalten Karte (714), Antworten darunter, unten die Katze.
// Die Katze sagt, was zu tun ist; „?“ hilft in zwei Stufen (erst ein Hinweis, dann die Lösung). Aussehen: CSS_SPIEL in stil.js.
let BILD = null;   // einmal gemalt, bleibt beim Wechsel der Frage stehen
function male(W, H) {
  const key = `${W}x${H}`; if (BILD?.key === key) return BILD.url; const c = document.createElement("canvas"), d = Math.min(2, window.devicePixelRatio || 1), g = c.getContext("2d"); c.width = W * d; c.height = H * d; g.scale(d, d);
  g.fillStyle = nach(g, 0, 0, 0, H, [0, "#0c0a38"], [1, "#2a1e78"]); g.fillRect(0, 0, W, H); licht(g, W * .8, 100, 260, "90,120,250", .25); licht(g, W * .1, H * .5, 300, "110,80,250", .3); sterneMalen(g, W, H * .85, machSterne(Math.round(W * H / 3600)), 1); g.globalAlpha = 1;
  g.fillStyle = nach(g, 0, H - 110, 0, H, [0, "#5b45b4"], [1, "#1b1059"]); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, H - 54 - Math.sin(x / W * 3 + .5) * 14); g.lineTo(W, H); g.fill();
  BILD = { key, url: c.toDataURL("image/jpeg", .92) }; return BILD.url;
}
export function SpielHimmel() {
  const [m, setM] = useState([innerWidth, innerHeight]); useEffect(() => { let id = 0; const f = () => { clearTimeout(id); id = setTimeout(() => setM(a => a[0] === innerWidth && Math.abs(a[1] - innerHeight) < 130 ? a : [innerWidth, innerHeight]), 120); }; addEventListener("resize", f); return () => { clearTimeout(id); removeEventListener("resize", f); }; }, []);   // die Adressleiste des Handys zählt nicht
  return <div className="spiel-himmel" style={{ backgroundImage: `url(${male(...m)})` }} aria-hidden="true"/>;
}
/** 714 der gemalte Streifen der Welt des Tages und die Karte dahinter (Farben als CSS-Variablen aus szenen.js) */
export const Szene = () => <div className="szene" aria-hidden="true"/>;
/* 715: die Karte springt nicht mehr zwischen Frage und Lösung, sie gleitet: zuletzt gesehene Höhe merken, von dort auf die neue */
const letzte = { h: 0, t: 0 };
function useGleiten(ref, wie) {
  useLayoutEffect(() => {
    const e = wie === "loesung" ? ref.current.closest(".ek-offen") : ref.current, h = e?.getBoundingClientRect().height, von = letzte.h; if (!h) return;
    const a = performance.now() - letzte.t < 400 && Math.abs(von - h) > 3 && !matchMedia("(prefers-reduced-motion: reduce)").matches && e.animate(wie === "loesung" ? [{ height: `${von}px` }, { height: `${h}px` }] : [{ marginBottom: `${h - von}px` }, { marginBottom: "0px" }], { duration: 280, easing: "cubic-bezier(.3,.7,.2,1)" });
    return () => { letzte.h = e.getBoundingClientRect().height || h; letzte.t = performance.now(); if (a) a.cancel(); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
}
export function KartenGrund({ nr }) { const ref = useRef(null), alt = useRef({ nr, h: 0 }); useGleiten(ref, "frage");
  useLayoutEffect(() => { const e = ref.current, o = new ResizeObserver(() => { alt.current.h = e.offsetHeight; }); o.observe(e); return () => o.disconnect(); }, []);
  useLayoutEffect(() => { const e = ref.current, von = alt.current.h, h = e.offsetHeight; if (alt.current.nr === nr) return; alt.current.nr = nr; if (von && Math.abs(von - h) > 3 && !matchMedia("(prefers-reduced-motion: reduce)").matches) e.animate([{ marginBottom: `${h - von}px` }, { marginBottom: "0px" }], { duration: 280, easing: "cubic-bezier(.3,.7,.2,1)" }); }, [nr]); /* 716: nächste Frage derselben Art */ return <div className="karten-grund" aria-hidden="true" ref={ref}><Szene/></div>; }
export function LoesungsSzene() { const ref = useRef(null); useGleiten(ref, "loesung"); return <span ref={ref} hidden/>; }
const PFADE = { laut: <><path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.400 7.400 0 0 1 0 10.400"/></>, haken: <path d="M5 12.800l4.600 4.600L19.500 7"/>, nochmal: <path d="M19 12a7 7 0 1 1-2.200-5.100M19.400 3.600v4.600h-4.600"/>, drehen: <path d="M4 12a8 8 0 0 1 13.600-5.700L20 8.600M20 4v4.600h-4.600M20 12a8 8 0 0 1-13.600 5.700L4 15.400M4 20v-4.600h4.600"/> };
export const Zeichen = ({ art }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={art === "laut" ? 2.2 : 3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PFADE[art]}</svg>;
/** Schriftgröße nach Länge: kurze Wörter groß, lange so, dass auch das längste Wort in eine Zeile passt */
export function wortGroesse(text, k = 1) { const t = String(text || ""), n = t.length, lang = Math.max(1, ...t.split(/[\s/-]+/).map(w => w.length)), a = Math.min((n <= 8 ? 13.5 : n <= 14 ? 10.6 : n <= 26 ? 8.4 : n <= 48 ? 6.6 : 5.4) * (n <= 26 ? k : 1), 132 / lang); return `clamp(${Math.min(20, a * 4).toFixed(1)}px,${a.toFixed(2)}vw,${(a * 4.3).toFixed(1)}px)`; }
/** Fuß der Seite: Katze, Sprechblase und rechts „?“ oder „Weiter“ */
export function SpielFuss({ sagt, art = "", froh, traurig, stufe = 0, onHilfe, children, tt }) {
  return (
    <div className="spiel-fuss" onClick={e => e.stopPropagation()}><KleineKatze froh={froh} traurig={traurig}/><div className={`katzen-blase ${art}`} data-spiel-blase>{sagt}</div>
      {onHilfe && <button className="app-hilfe" data-hilfe={stufe} onClick={onHilfe} aria-label={stufe ? "Lösung anzeigen" : "Hilfe"} {...tt(stufe ? "Lösung anzeigen – zählt als nicht gewusst" : "Hilfe: erst ein Hinweis, beim zweiten Mal die Lösung")}>?</button>}{children}</div>);
}
/** Lernstand als goldene Punkte */
export const Stufe = ({ score = 0, von = 3 }) => <span className="spiel-stufe" data-stufe={score} aria-label={`Lernstand ${score} von ${von}`}>{Array.from({ length: von }, (_, i) => <i key={i} className={i < score ? "an" : ""}/>)}</span>;
