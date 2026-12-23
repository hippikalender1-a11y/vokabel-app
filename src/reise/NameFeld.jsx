import { useRef, useState } from "react";

// 619: Name eines Sternbilds – antippen = umbenennen (Himmel und Karte „Tagesziel erreicht“). Enter oder Verlassen speichert,
// Escape verwirft, leer lässt den alten Namen. attr = Kennzeichen für Tests, das Feld bekommt zusätzlich „-feld“.
export const NAME_MAX = 40;
export function NameFeld({ name, onName, attr, tt = () => ({}) }) {
  const [text, setText] = useState(null), offen = useRef(false);
  const zu = speichern => {
    if (!offen.current) return;   // Enter schließt das Feld, das Verlassen danach zählt nicht noch einmal
    offen.current = false;
    const n = (text ?? "").trim();
    if (speichern && n && n !== name) onName?.(n);
    setText(null);
  };
  return text != null
    ? <input className="himmel-name-feld" {...{ [attr + "-feld"]: "" }} autoFocus value={text} maxLength={NAME_MAX} enterKeyHint="done" onChange={e => setText(e.target.value)}
        onBlur={() => zu(true)} onKeyDown={e => { if (e.key === "Enter") zu(true); if (e.key === "Escape") zu(false); }}/>
    : <button className="himmel-name" {...{ [attr]: "" }} onClick={() => { offen.current = true; setText(name); }} {...tt("Antippen: Sternbild umbenennen")}>{name}</button>;
}
