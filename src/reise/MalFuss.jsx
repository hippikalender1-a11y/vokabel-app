import { useEffect, useRef } from "react";
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { NAME_MAX } from "./NameFeld.jsx";
import { Rund } from "./Knoepfe.jsx";

// 696 Kopf und Fuß der Malfläche: oben fragt die Katze „Wohin fliegen wir?“, daneben der Name des Ziels; unten Zurück und genau ein großer Knopf –
// die Überraschung, solange nichts gemalt ist, sonst „Los“.
const B = 72, H = 96;
function Katze({ froh }) {
  const ref = useRef(null), frohRef = useRef(froh); frohRef.current = froh;
  useEffect(() => {
    const cv = ref.current, g = cv.getContext("2d"), d = Math.min(3, window.devicePixelRatio || 1); cv.width = B * d; cv.height = H * d; let id = 0, t = 0, alt = performance.now(), start = 1.6;
    const bild = jetzt => { const dt = Math.min(.05, (jetzt - alt) / 1000); alt = jetzt; t += dt; start -= dt; const f = frohRef.current; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, B, H);
      g.translate(37, 25 + (f ? -Math.abs(Math.sin(t * 5)) * 2 : 0)); katzeMalen(g, 20, FELLE[0], { t, freut: f, winkt: start > 0, blinzelt: t % 3.7 < .12, blick: [.5, -.5], schweif: -1 }); id = requestAnimationFrame(bild); };
    id = requestAnimationFrame(bild); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} style={{ width: B, height: H }} aria-hidden="true"/>;
}
const Strich = ({ d, g = 24 }) => <svg width={g} height={g} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
export const SymRueckgaengig = () => <Strich d="M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-2"/>;
export const SymLoeschen = () => <Strich g={22} d="M4 7h16M9.500 7V4h5v3M6 7l1.200 13h9.600L18 7M10.500 11v5M13.500 11v5"/>;
const Raetselplanet = () => <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="malPlanet" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffe0b0"/><stop offset=".5" stopColor="#ff8fb8"/><stop offset="1" stopColor="#7a3fd0"/></radialGradient></defs><path d="M4 26C1 23 10 15 21 11s17-2 16 1" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.600" strokeLinecap="round"/><circle cx="20" cy="20" r="12.500" fill="url(#malPlanet)"/><text x="20" y="26.300" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">?</text><path d="M4 26c2 4 14 2 23-3.500S39 13 37 12" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round"/></svg>;

/** über der Malfläche: die Katze fragt, daneben der Name des Ziels (oben verdeckt ihn die Handy-Tastatur nicht) */
export function MalKopf({ kopfRef, gemalt, name, onName, tt }) {
  return (
    <div ref={kopfRef} className="mal-kopf" data-mal-kopf>
      <Katze froh={gemalt}/>
      <div>
        <label className="mal-blase" htmlFor="mal-name">Wohin fliegen wir?</label>
        <input id="mal-name" className="mal-name" data-reise-mal-name value={name} maxLength={NAME_MAX} placeholder="Name deines Ziels" autoComplete="off" enterKeyHint="done" onChange={e => onName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }} {...tt("Name für dein Sternbild – leer: „Bild vom …“; später änderbar")}/>
      </div>
    </div>
  );
}
/** darunter: links Zurück, rechts die Überraschung („oder“, solange nichts gemalt ist), sonst „Los“ */
export function MalFuss({ fussRef, gemalt, onZurueck, onLos, onUeberraschung, text = "Los", tt }) {
  return (
    <div ref={fussRef} className="mal-fuss" data-mal-fuss>
      <div className="mal-knoepfe">
        <Rund art="zurueck" data-reise-zurueck onClick={onZurueck} aria-label="Zurück" {...tt("Zurück zum Schulordner – die Reise bleibt stehen und geht mit „Weiter ▶“ weiter")}/>
        {gemalt ? <button key="los" className="app-weiter" data-reise-los onClick={onLos} {...tt("Das Bild wird zum Sternbild des Tages")}>{text}</button>
          : <><span className="mal-oder">oder</span><button key="ueb" className="app-weiter bunt" data-reise-ueberraschung onClick={onUeberraschung} {...tt("Ohne Malen: ein Überraschungsbild")}><Raetselplanet/>Überrasch mich!</button></>}
      </div>
    </div>
  );
}
