import { useState } from "react";

// 591/718 Lücken schließen: kurzes Quiz mit genau den Wörtern, die im Sternbild fehlen (zählt nicht im Lernstand). Gebraucht gleich nach der Reise (ReiseAnsicht.jsx)
// und am Sternenhimmel für ältere Tage (HimmelAnsicht.jsx).
const mischen = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** fragen aus himmelFragen(); onRichtig(f) sofort bei einer richtigen Antwort, onEnde nach der letzten oder bei „später“ */
export function LueckenQuiz({ name, fragen: f0, onRichtig, onEnde }) {
  const [fragen] = useState(() => f0.map(f => ({ ...f, w: mischen(f.w) }))), [{ k, wahl }, setStand] = useState({ k: 0, wahl: null }), f = fragen[k];
  const antworte = w => {
    if (wahl != null) return; const ok = w === f.a; setStand({ k, wahl: w }); if (ok) onRichtig(f);
    setTimeout(() => { if (k + 1 >= fragen.length) onEnde(); else setStand({ k: k + 1, wahl: null }); }, ok ? 900 : 1500);
  };
  return (
    <div className="himmel-quiz" data-himmel-quiz={`${k + 1}/${fragen.length}`}>
      <div className="himmel-quiz-stand">{name} · {k + 1} / {fragen.length}</div>
      <div className="himmel-quiz-frage" data-himmel-frage>{f.f}</div>
      <div className="himmel-quiz-wahl">
        {f.w.map(w => <button key={w} className={"himmel-wahl" + (wahl != null && w === f.a ? " ok" : wahl === w ? " falsch" : "")} data-himmel-wahl={w} onClick={() => antworte(w)}>{w}</button>)}
      </div>
      <button className="himmel-spaeter" data-himmel-spaeter onClick={onEnde}>später</button>
    </div>);
}
