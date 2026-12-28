// 605: kurze Spielanleitung, sobald eine Spielstation zu sehen ist – 608: frei im Himmel über dem Horizont, ohne Fläche dahinter (die Sterne treten
// so lange zurück, siehe daempfe in buehne.js). Oben die Geste als kleine Schleife, darunter ein, zwei Sätze, die Wort für Wort erscheinen.
export const ANLEITUNGEN = {
  labyrinth: ["wischen", "Wische: Die Rakete fliegt geradeaus bis zur nächsten Ecke. Such den Ausgang mit der richtigen Antwort."],
  ballons: ["tippen", "Tippe die Ballons mit den Buchstaben des Worts an, der Reihe nach. Falsche lässt du steigen."],
  kreuzwort: ["legen", "Oben steht die Bedeutung. Leg das Wort aus den Buchstaben."],
  katze: ["tippen", "Errate das Wort. Jeder falsche Buchstabe löst einen Strang vom Seil der Katze."],
  tausch: ["tauschen", "Tippe zwei Buchstaben an, sie tauschen den Platz. Was richtig liegt, leuchtet und bleibt."],
  leitungen: ["verbinden", "Zieh ein Kabel von jedem Wort zu seiner Übersetzung. Kabel dürfen sich nicht kreuzen."],
  fernrohr: ["tippen", "Was haben die beiden Planeten gemeinsam? Tippe das Wort und seine Übersetzung an."],
  sudoku: ["legen", "Jeder Buchstabe nur einmal je Reihe, Spalte und Block. Die goldene Reihe füllt sich von selbst."],
  flagge: ["legen", "Leg drei Wörter aus den Buchstaben. Je länger sie sind, desto höher steigt die Flagge."],
  rubbeln: ["rubbeln", "Erkenne das richtige Wort an den Kratzern und rubble es in einem Zug frei."],
  sprung: ["tippen", "Tippe die Scholle mit der richtigen Übersetzung an, bevor die unter der Katze zerbröckelt."],
  klingel: ["tippen", "Liegen Wort und Übersetzung offen? Drück zuerst die Klingel, dann tippe beide Karten an."],
  domino: ["legen", "Leg den Stein an, dessen Wort zur Übersetzung am Ende der Reihe passt."],
  planeten: ["tippen", "Lass jedes Wort auf seine Übersetzung fallen. Dann verschmelzen die beiden Kugeln."],
  schnuppen: ["tippen", "Oben steht ein Wort. Tippe seine Übersetzung an, bevor sie vorbeigeflogen ist."],
  wende: ["tippen", "Tippe Kacheln an. Sie drehen sich um, bis das richtige Wort dasteht."],
  flug: ["wischen", "Zwischen den Planeten geht es schnell: Lenk die Rakete durch die richtige Antwort."],
  mahjong: ["tippen", "Tippe ein Wort und seine Übersetzung an. Nur freie Steine lassen sich nehmen."],
};

// kleine Schleifen (72 × 72), bewegt über CSS (.geste-…)
const GESTEN = {
  wischen: <><path className="geste-spur" d="M14 40H54"/><path className="geste-pfeil" d="M48 32l9 8-9 8"/><circle className="geste-finger geste-wischt" cx="16" cy="40" r="9"/></>,
  tippen: <><circle className="geste-ziel geste-platzt" cx="36" cy="33" r="17"/><circle className="geste-ring" cx="36" cy="38" r="9"/><circle className="geste-finger geste-tippt" cx="36" cy="38" r="9"/></>,
  legen: <><rect className="geste-feld" x="24" y="10" width="24" height="24" rx="6"/><g className="geste-legt"><rect className="geste-ziel" x="24" y="40" width="24" height="24" rx="6"/><circle className="geste-finger" cx="36" cy="55" r="7"/></g></>,
  tauschen: <><g className="geste-tauschA"><rect className="geste-ziel" x="8" y="22" width="24" height="24" rx="6"/></g><g className="geste-tauschB"><rect className="geste-ziel zwei" x="40" y="22" width="24" height="24" rx="6"/></g><circle className="geste-finger geste-tauschF" cx="20" cy="38" r="7"/></>,
  verbinden: <><rect className="geste-ziel" x="4" y="12" width="20" height="14" rx="5"/><rect className="geste-ziel" x="48" y="46" width="20" height="14" rx="5"/><path className="geste-spur" d="M24 19H36V53H48" style={{ strokeDasharray: 60 }}/><circle className="geste-finger geste-kabel" cx="0" cy="0" r="7"/></>,
  rubbeln: <><rect className="geste-feld" x="8" y="18" width="56" height="36" rx="8"/><path className="geste-rubbel" d="M16 26L56 30L16 37L56 42L18 47"/><circle className="geste-finger geste-rubbelt" cx="0" cy="0" r="8"/></>,
};

/** hor = Höhe des Horizonts auf der Leinwand; geht = Station ist angetippt, die Anleitung blendet aus */
export function Anleitung({ spiel, name, hor, geht = false }) {
  const a = ANLEITUNGEN[spiel]; if (!a || !hor) return null;
  const [geste, text] = a;
  return (
    <div role="note" className={"reise-anleitung" + (geht ? " geht" : "")} data-reise-anleitung={spiel} aria-label={`${name}: ${text}`} style={{ height: Math.round(hor - 22) }}>
      <svg className="reise-geste" viewBox="0 0 72 72" width="68" height="68" aria-hidden="true">{GESTEN[geste]}</svg>
      <b aria-hidden="true">{name}</b>
      <span className="reise-anleitung-text" aria-hidden="true">{text.split(" ").map((w, i) => <span key={i} className="reise-wort" style={{ animationDelay: `${.5 + i * .05}s` }}>{w} </span>)}</span>
    </div>
  );
}
