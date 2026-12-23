// 605: kurze Spielanleitung über der Spielstation, sobald die Rakete dort hält – links die Geste als kleine Schleife, rechts ein, zwei Sätze,
// die Wort für Wort erscheinen. Antippen startet das Spiel wie das Antippen der Station.
export const ANLEITUNGEN = {
  labyrinth: ["wischen", "Wische: Die Rakete fliegt geradeaus bis zur nächsten Ecke. Such den Ausgang mit der richtigen Antwort."],
  ballons: ["tippen", "Tippe die Ballons mit den Buchstaben des Worts an, der Reihe nach. Falsche lässt du steigen."],
  kreuzwort: ["legen", "Oben steht die Bedeutung. Setz das Wort ein oder leg es aus Buchstaben."],
  katze: ["tippen", "Errate das Wort. Jeder falsche Buchstabe löst einen Strang vom Seil der Katze."],
  schiebe: ["schieben", "Schieb die Kacheln, bis das Wort dasteht und das freie Feld unten rechts ist."],
  sudoku: ["legen", "Jeder Buchstabe nur einmal je Reihe, Spalte und Block. Die goldene Reihe füllt sich von selbst."],
  flagge: ["legen", "Leg drei Wörter aus den Buchstaben. Je länger sie sind, desto höher steigt die Flagge."],
  rubbeln: ["rubbeln", "Erkenne das richtige Wort an den Kratzern und rubble es in einem Zug frei."],
};

// kleine Schleifen (72 × 72), bewegt über CSS (.geste-…)
const GESTEN = {
  wischen: <><path className="geste-spur" d="M14 40H54"/><path className="geste-pfeil" d="M48 32l9 8-9 8"/><circle className="geste-finger geste-wischt" cx="16" cy="40" r="9"/></>,
  tippen: <><circle className="geste-ziel geste-platzt" cx="36" cy="33" r="17"/><circle className="geste-ring" cx="36" cy="38" r="9"/><circle className="geste-finger geste-tippt" cx="36" cy="38" r="9"/></>,
  legen: <><rect className="geste-feld" x="24" y="10" width="24" height="24" rx="6"/><g className="geste-legt"><rect className="geste-ziel" x="24" y="40" width="24" height="24" rx="6"/><circle className="geste-finger" cx="36" cy="55" r="7"/></g></>,
  schieben: <><rect className="geste-feld" x="10" y="24" width="24" height="24" rx="6"/><g className="geste-schiebt"><rect className="geste-ziel" x="38" y="24" width="24" height="24" rx="6"/><circle className="geste-finger" cx="50" cy="39" r="7"/></g></>,
  rubbeln: <><rect className="geste-feld" x="8" y="18" width="56" height="36" rx="8"/><path className="geste-rubbel" d="M16 26L56 30L16 37L56 42L18 47"/><circle className="geste-finger geste-rubbelt" cx="0" cy="0" r="8"/></>,
};

/** ort = Lage der Station auf der Leinwand { x, y, r, H }; geht = Station ist angetippt, die Anleitung blendet aus */
export function Anleitung({ spiel, name, ort, geht = false, onStart }) {
  const a = ANLEITUNGEN[spiel]; if (!a || !ort) return null;
  const [geste, text] = a;
  return (
    <button type="button" className={"reise-anleitung" + (geht ? " geht" : "")} data-reise-anleitung={spiel} onClick={onStart} aria-label={`${name}: ${text}`}
      style={{ bottom: Math.round(ort.H - ort.y + ort.r * 1.35 + 14), "--spitze": `${Math.round(ort.x)}px` }}>
      <svg className="reise-geste" viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">{GESTEN[geste]}</svg>
      <span className="reise-anleitung-text" aria-hidden="true">
        <b>{name}</b>
        <span>{text.split(" ").map((w, i) => <span key={i} className="reise-wort" style={{ animationDelay: `${.45 + i * .045}s` }}>{w} </span>)}</span>
      </span>
    </button>
  );
}
