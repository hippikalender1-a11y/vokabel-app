import { Component } from "react";

// 692: Fängt einen Fehler beim Zeichnen ab – React nimmt sonst alles weg und der Bildschirm bleibt weiß.
// Der Update-Hinweis liegt außerhalb (main.jsx), eine Reparatur lässt sich also trotzdem einspielen.
export default class Absturz extends Component {
  state = { fehler: null };
  static getDerivedStateFromError(fehler) { return { fehler }; }
  // 693: die ersten Stellen aus dem Fehlerweg mit anzeigen – ein Bildschirmfoto genügt dann, um die Ursache zu finden
  static stelle(fehler) { return [...String(fehler?.stack || "").matchAll(/\/([\w-]+)\.js:(\d+):(\d+)/g)].slice(0, 5).map(m => `${m[1].slice(-8)}:${m[2]}:${m[3]}`).join(" · "); }
  render() {
    const { fehler } = this.state; if (!fehler) return this.props.children;
    return (
      <div data-absturz style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, padding: 24, textAlign: "center",
        fontFamily: "system-ui,sans-serif", background: "#141a3c", color: "#eef0ff" }}>
        <b style={{ fontSize: "1.25rem" }}>Da ist etwas schiefgegangen</b>
        <span style={{ lineHeight: 1.5 }}>Listen und Lernstände liegen weiter auf dem Gerät.<br/>Bitte keine Websitedaten löschen.</span>
        <button data-absturz-neu onClick={() => location.reload()} style={{ border: "none", borderRadius: 14, padding: "13px 26px", background: "#35d0c0", color: "#0b1030", font: "700 1.05rem system-ui,sans-serif", cursor: "pointer" }}>Neu laden</button>
        <small style={{ opacity: .6, maxWidth: 320, overflowWrap: "anywhere" }}>{String(fehler?.message || fehler).slice(0, 200)}<br/><span data-absturz-stelle>{Absturz.stelle(fehler)}</span></small>
      </div>
    );
  }
}
