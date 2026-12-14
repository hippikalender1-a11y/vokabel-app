import { useState } from "react";
import { zeitVersatz, setzeZeitVersatz, kopiereEchteDaten, loescheTestdaten, TAG_MS } from "./testmodus.js";

// 503: nur in der Testversion – kleines Schild mit dem (simulierten) Datum; Antippen öffnet die Zeitreise.
export default function TestLeiste() {
  const [offen, setOffen] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const tage = Math.round(zeitVersatz() / TAG_MS);
  const datum = new Date().toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
  const springe = n => setzeZeitVersatz(n * TAG_MS);

  async function kopieren() {
    if (!window.confirm("Daten aus der echten App in die Testversion kopieren?\nDie bisherigen Testdaten werden ersetzt, die echten Daten werden nur gelesen.")) return;
    setLaeuft(true);
    await kopiereEchteDaten();
    location.reload();
  }
  async function loeschen() {
    if (!window.confirm("Alle Daten der Testversion löschen?\nDie echte App bleibt unberührt.")) return;
    setLaeuft(true);
    await loescheTestdaten();
    location.reload();
  }
  function heute() {
    if (tage > 0 && window.confirm("Zurück auf heute.\nLernstände aus der „Zukunft“ würden sonst stören. Testdaten dabei neu aus der echten App kopieren?")) {
      setLaeuft(true);
      kopiereEchteDaten().then(() => springe(0));
    } else springe(0);
  }

  const knopf = {
    background: "var(--karte)", border: "1.5px solid var(--haupt)", color: "var(--haupt)", borderRadius: 10,
    padding: "7px 10px", fontSize: "0.85rem", fontFamily: "inherit", cursor: "pointer", fontWeight: 600,
  };
  if (!offen) return (
    <button data-testleiste onClick={() => setOffen(true)} style={{
      position: "fixed", left: 8, bottom: "calc(8px + env(safe-area-inset-bottom))", zIndex: 9999, ...knopf, padding: "4px 9px", fontSize: "0.75rem",
      background: tage ? "var(--haupt)" : "var(--karte)", color: tage ? "var(--karte)" : "var(--haupt)", opacity: 0.92,
    }}>TEST · {datum}{tage ? ` (+${tage})` : ""}</button>
  );
  return (
    <div data-testleiste-offen style={{
      position: "fixed", left: 8, right: 8, bottom: "calc(8px + env(safe-area-inset-bottom))", zIndex: 9999, background: "var(--karte)",
      border: "1.5px solid var(--haupt)", borderRadius: 12, boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
      padding: 12, display: "flex", flexDirection: "column", gap: 10, fontFamily: "system-ui,sans-serif", color: "var(--text-stark)",
    }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <b style={{ flex: 1 }}>Testversion · {new Date().toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}</b>
        <span style={{ fontSize: "0.8rem" }}>{tage ? `+${tage} Tage` : "heute"}</span>
      </div>
      {laeuft ? <div>Einen Moment …</div> : (<>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button data-zeitreise="-1" style={knopf} disabled={tage <= 0} onClick={() => springe(tage - 1)}>−1 Tag</button>
          <button data-zeitreise="+1" style={knopf} onClick={() => springe(tage + 1)}>+1 Tag</button>
          <button data-zeitreise="+7" style={knopf} onClick={() => springe(tage + 7)}>+1 Woche</button>
          <button data-zeitreise="0" style={knopf} disabled={tage === 0} onClick={heute}>Heute</button>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button data-testdaten="kopieren" style={knopf} onClick={kopieren}>Daten aus echter App kopieren</button>
          <button data-testdaten="loeschen" style={knopf} onClick={loeschen}>Testdaten löschen</button>
          <button style={{ ...knopf, marginLeft: "auto" }} onClick={() => setOffen(false)}>Schließen</button>
        </div>
      </>)}
    </div>
  );
}
