import { useEffect, useState } from "react";
import { SPEICHER_FEHLER_EVENT, SPEICHER_GRENZE, speicherBelegt, speicherMB } from "./speicher.js";

// 454: Warnung, wenn der Browser-Speicher voll ist (eine Änderung konnte nicht gespeichert werden),
// und Hinweis, wenn er fast voll ist (ab 80 %; „Später“ blendet ihn für einen Tag aus)
const SPAETER_KEY = "vokabel_speicher_spaeter";
const FAST_VOLL = 0.8, TAG_MS = 24 * 60 * 60 * 1000, PRUEF_MS = 5 * 60 * 1000;

export default function SpeicherWarnung() {
  const [fehler, setFehler] = useState(false);
  const [belegt, setBelegt] = useState(() => speicherBelegt());
  const [spaeter, setSpaeter] = useState(() => { try { return Number(localStorage.getItem(SPAETER_KEY)) || 0; } catch { return 0; } });

  useEffect(() => {
    const beiFehler = () => { setFehler(true); setBelegt(speicherBelegt()); };
    window.addEventListener(SPEICHER_FEHLER_EVENT, beiFehler);
    const t = setInterval(() => setBelegt(speicherBelegt()), PRUEF_MS);
    return () => { window.removeEventListener(SPEICHER_FEHLER_EVENT, beiFehler); clearInterval(t); };
  }, []);

  const anteil = belegt / SPEICHER_GRENZE;
  const fastVoll = anteil >= FAST_VOLL && Date.now() - spaeter > TAG_MS;
  if (!fehler && !fastVoll) return null;

  const farbe = fehler ? "var(--falsch)" : "var(--bestaetigen)";
  const boxStil = {
    position: "fixed", left: 16, right: 16, top: 16, zIndex: 10001,
    background: "var(--karte)", border: `2px solid ${farbe}`, borderRadius: 12,
    boxShadow: "0 4px 16px rgba(0,0,0,0.18)", padding: "12px 14px",
    display: "flex", alignItems: "center", gap: 10, fontFamily: "system-ui,sans-serif",
  };
  const stand = `${speicherMB(belegt)} MB von ca. ${speicherMB(SPEICHER_GRENZE)} MB (${Math.round(anteil * 100)} %)`;
  const knopf = (text, fn, data) => (
    <button onClick={fn} data-speicher-knopf={data} style={{
      background: "transparent", border: `1.5px solid ${farbe}`, color: farbe, fontWeight: 600,
      borderRadius: 10, padding: "6px 12px", fontSize: "0.8rem", fontFamily: "inherit", cursor: "pointer",
    }}>{text}</button>
  );
  return (
    <div style={boxStil} data-speicher-warnung={fehler ? "voll" : "fast"}>
      <span style={{ flex: 1, fontSize: "0.88rem", color: "var(--text-stark)", lineHeight: 1.45 }}>
        {fehler
          ? <><b style={{ color: farbe }}>⚠ Speicher voll</b> – eine Änderung (z. B. Fortschritt) wurde nicht gespeichert. Bitte alles sichern und nicht mehr gebrauchte Listen löschen. · {stand}</>
          : <><b style={{ color: farbe }}>Speicher fast voll</b> · {stand}</>}
      </span>
      {fehler
        ? knopf("OK", () => setFehler(false), "ok")
        : knopf("Später", () => { const t = Date.now(); try { localStorage.setItem(SPAETER_KEY, String(t)); } catch { /* egal */ } setSpaeter(t); }, "spaeter")}
    </div>
  );
}
