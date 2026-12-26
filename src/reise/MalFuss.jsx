import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { NAME_MAX } from "./NameFeld.jsx";

// 674 Fuß der Malfläche (Entwurf A1 des Nutzers): die Katze fragt „Wohin fliegen wir?“, daneben der Name des Ziels; darunter links Zurück und rechts genau
// ein großer Knopf – die Überraschung, solange nichts gemalt ist, sonst „Los“. Beim Tippen rutscht alles über die Handy-Tastatur.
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
/** so viele Pixel verdeckt die Tastatur unten, solange das Feld offen ist */
function useTastatur(offen) {
  const [hoch, setHoch] = useState(0);
  useLayoutEffect(() => {
    const vv = window.visualViewport; if (!offen || !vv) { setHoch(0); return; }
    const neu = () => setHoch(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))); neu();
    vv.addEventListener("resize", neu); vv.addEventListener("scroll", neu); return () => { vv.removeEventListener("resize", neu); vv.removeEventListener("scroll", neu); };
  }, [offen]);
  return hoch;
}
const Strich = ({ d, g = 24 }) => <svg width={g} height={g} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
export const SymRueckgaengig = () => <Strich d="M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-2"/>;
export const SymLoeschen = () => <Strich g={22} d="M4 7h16M9.500 7V4h5v3M6 7l1.200 13h9.600L18 7M10.500 11v5M13.500 11v5"/>;
const Rakete = () => <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.500 3.500C18 2 21 2.300 21.600 2.400c.1.600.4 3.600-1.100 7.100-1.200 2.700-3.400 5-6.200 6.800l-.6 4.200-3.300 1.300-.9-4.300-3-3-4.300-.9 1.300-3.300 4.200-.6c1.800-2.800 4.100-5 6.800-6.200z"/><circle cx="15.800" cy="8.200" r="2" fill="#12a9a4"/></svg>;
const Raetselplanet = () => <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="malPlanet" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffe0b0"/><stop offset=".5" stopColor="#ff8fb8"/><stop offset="1" stopColor="#7a3fd0"/></radialGradient></defs><path d="M4 26C1 23 10 15 21 11s17-2 16 1" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.600" strokeLinecap="round"/><circle cx="20" cy="20" r="12.500" fill="url(#malPlanet)"/><text x="20" y="26.300" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">?</text><path d="M4 26c2 4 14 2 23-3.500S39 13 37 12" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round"/></svg>;

export function MalFuss({ fussRef, gemalt, name, onName, onZurueck, onLos, onUeberraschung, tt }) {
  const [offen, setOffen] = useState(false), hoch = useTastatur(offen);
  return (
    <div ref={fussRef} className={"mal-fuss" + (hoch ? " tippt" : "")} data-mal-fuss={hoch || ""} style={hoch ? { transform: `translateY(-${hoch}px)` } : undefined}>
      <div className="mal-frage">
        <Katze froh={gemalt}/>
        <div>
          <label className="mal-blase" htmlFor="mal-name">Wohin fliegen wir?</label>
          <input id="mal-name" className="mal-name" data-reise-mal-name value={name} maxLength={NAME_MAX} placeholder="Name deines Ziels" autoComplete="off" enterKeyHint="done" onChange={e => onName(e.target.value)} onFocus={() => setOffen(true)} onBlur={() => setOffen(false)}
            onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }} {...tt("Name für dein Sternbild – leer: „Bild vom …“; später änderbar")}/>
        </div>
      </div>
      <div className="mal-knoepfe">
        <button className="mal-rund" data-reise-zurueck onClick={onZurueck} aria-label="Zurück" {...tt("Zurück zum Schulordner – die Reise bleibt stehen und geht mit „Weiter ▶“ weiter")}><Strich g={26} d="M14.500 5L8 12l6.500 7"/></button>
        {gemalt ? <button key="los" className="mal-gross mal-los" data-reise-los onClick={onLos} {...tt("Das Bild wird zum Sternbild des Tages")}><Rakete/>Los</button>
          : <button key="ueb" className="mal-gross mal-ueberraschung" data-reise-ueberraschung onClick={onUeberraschung} {...tt("Ohne Malen: ein Überraschungsbild")}><Raetselplanet/>Überrasch mich!</button>}
      </div>
    </div>
  );
}
