import { useEffect, useState } from "react";
import { licht, machSterne, sterneMalen } from "../reise/spielbau.js";
import { nach } from "../reise/strombild.js";
import { KleineKatze } from "./Funkspruch.jsx";

// 713 Alle Abfrage-Bildschirme in der Spiel-Optik: Sternenhimmel über die ganze Seite, die Frage auf dem Bildschirm der Rakete, Antworten aus Glas, unten die Katze.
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
const WELLE = Array.from({ length: 151 }, (_, i) => { const x = i * 2, q = (x - 150) / 62; return `${i ? "L" : "M"}${x} ${(17 + Math.sin(x * .34) * 13 * Math.exp(-q * q) + Math.sin(x * .1) * 1.6).toFixed(1)}`; }).join("");
export const Welle = () => <svg className="funk-welle" viewBox="0 0 300 34" preserveAspectRatio="none" aria-hidden="true"><path d={WELLE}/></svg>;
/** Fuß der Seite: Katze, Sprechblase und rechts „?“ oder „Weiter“ */
export function SpielFuss({ sagt, art = "", froh, traurig, stufe = 0, onHilfe, children, tt }) {
  return (
    <div className="spiel-fuss" onClick={e => e.stopPropagation()}><KleineKatze froh={froh} traurig={traurig}/><div className={`katzen-blase ${art}`} data-spiel-blase>{sagt}</div>
      {onHilfe && <button className="app-hilfe" data-hilfe={stufe} onClick={onHilfe} aria-label={stufe ? "Lösung anzeigen" : "Hilfe"} {...tt(stufe ? "Lösung anzeigen – zählt als nicht gewusst" : "Hilfe: erst ein Hinweis, beim zweiten Mal die Lösung")}>?</button>}{children}</div>);
}
/** Lernstand als goldene Punkte */
export const Stufe = ({ score = 0, von = 3 }) => <span className="spiel-stufe" data-stufe={score} aria-label={`Lernstand ${score} von ${von}`}>{Array.from({ length: von }, (_, i) => <i key={i} className={i < score ? "an" : ""}/>)}</span>;
