import { useLayoutEffect, useRef } from "react";
import { NSym } from "../symbole.jsx";

// 582: Bereichsleiste statt der Tabs Statistik · Quiz · Einstellungen – alle sechs Bereiche in einer Reihe.
// Der aktive steht genau in der Mitte als heller Streifen (Symbol links, Name rechts), die anderen als Symbole links und rechts daneben.
// Wechsel: Symbol antippen oder seitlich wischen (am Ende der Reihe ist Schluss); die Reihe gleitet, bis der neue Bereich in der Mitte steht.
// Klassisch zeigt statt der Nebula-Symbole Emojis (wie 🎓 im Schulordner) – per CSS, damit der Knopftext nur der Name ist.
// Die Namen der inaktiven stehen unsichtbar im Knopf (Vorlesen, Tests).
export const BEREICHE = [
  { id: "schule", name: "Schule", symbol: "schule", emoji: "🎓", tipp: "Schule: Schulordner mit Tagesplan, Aufgaben und Schulaufgaben" },
  { id: "quiz", name: "Quiz", symbol: "quiz", emoji: "❓", tipp: "Quiz: gespeicherte Quiz – einstellen und starten" },
  { id: "sammlungen", name: "Sammlungen", symbol: "aufgabenliste", emoji: "📋", tipp: "Sammlungen: „Alles von heute“, „Markiert“ und die Listen mit heute abgefragten Vokabeln" },
  { id: "listen", name: "Listen", symbol: "vokabeln", emoji: "📚", tipp: "Listen: Vokabellisten abfragen und bearbeiten" },
  { id: "statistik", name: "Statistik", symbol: "statistik", emoji: "📊", tipp: "Lernfortschritt und Scores des zuletzt Geöffneten ansehen" },
  { id: "einstellungen", name: "Einstellungen", symbol: "einstellungen", emoji: "⚙️", tipp: "Sicherung, Einstellungen, Info und Anleitung" },
];

export function BereichLeiste({ bereich, wahl, tt, lang = null, quizTab = null, nebula = true }) {
  const fenster = useRef(null), reihe = useRef(null), erstes = useRef(true);
  useLayoutEffect(() => {
    const setze = () => {
      const f = fenster.current, r = reihe.current, a = r?.querySelector(".bereich-knopf.aktiv");
      if (!f || !a) return;
      const x = f.clientWidth / 2 - (a.offsetLeft + a.offsetWidth / 2);
      r.classList.toggle("ohne-gleiten", erstes.current); erstes.current = false;
      r.style.transform = `translateX(${Math.round(x)}px)`;
    };
    setze();
    window.addEventListener("resize", setze);
    return () => window.removeEventListener("resize", setze);
  }, [bereich]);
  return (
    <div className="tabs bereich-leiste" data-bereich-leiste={bereich}>
      {/* unsichtbarer Anker mit dem Verhalten des früheren Quiz-Tabs (zurück in den Quiz-Tab, Rubrik bleibt) – für die älteren Tests */}
      {quizTab && <button className="tab" data-quiz-tab style={{display:"none"}} onClick={quizTab}>Quiz</button>}
      <div ref={fenster} className="bereich-fenster">
        <div ref={reihe} className="bereich-reihe">
          {BEREICHE.map(b => {
            const aktiv = b.id === bereich;
            return (
              <button key={b.id} data-auswahl-durchlass data-bereich={b.id} className={`tab bereich-knopf${aktiv ? " aktiv" : ""}`}
                onClick={() => wahl(b.id, aktiv)} {...tt(b.tipp, null, aktiv && lang ? { lang } : {})}>
                {nebula ? <NSym name={b.symbol}/> : <span className="bereich-emoji" aria-hidden="true" data-emoji={b.emoji}/>}<span className="bereich-name">{b.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
