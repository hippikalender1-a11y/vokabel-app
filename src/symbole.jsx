// 270: eigene Zeichen statt bunter Emojis – sie übernehmen Farbe und Größe der Schrift daneben.
// Stilregeln für alle Zeichen hier: Raster 24×24, nur Linien (keine Flächen), Strichstärke 2.2, runde Enden/Ecken,
// Farbe currentColor, Größe 1em. Neue Zeichen bitte nach denselben Regeln anlegen (Entwürfe: Ordner symbole-entwuerfe/).
import { Fragment } from "react";
import { NEB_SYMBOLE } from "./symboleNebula.js";

const PFADE = {
  // Wiederholung (Langzeit/Fällige, „Nochmal“) – Schleife: oben nach rechts, unten nach links
  wiederholung: ["M3 11V9a3 3 0 0 1 3-3h14", "M17 2.5 20.5 6 17 9.5", "M21 13v2a3 3 0 0 1-3 3H4", "M7 21.5 3.5 18 7 14.5"],
  // 416: Neu (noch nie abgefragt) – drei Karten wie in der Hand aufgefächert (Entwurf D)
  neu: ["M6.2 6.75 3.15 7.85 6.19 16.2", "M17.8 6.75 20.85 7.85 17.81 16.2", "M9 5.5h6a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 9 5.5Z"],
};
const NAMEN = { wiederholung: "Wiederholung", neu: "Neu" };
// Emoji im Text → eigenes Zeichen (für Texte, die als Zeichenkette kommen: Menüs, Info-Tafel)
const ERSATZ = { "🔁": "wiederholung" };
const ERSATZ_RE = new RegExp(`(${Object.keys(ERSATZ).join("|")})`, "u");

export function Sym({ name, groesse = "1em", style, ...rest }) {
  const d = PFADE[name];
  if (!d) return null;
  return (
    <svg className="sym" data-sym={name} role="img" aria-label={NAMEN[name] || name} width={groesse} height={groesse} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={style} {...rest}>
      {d.map((p, i) => <path key={i} d={p}/>)}
    </svg>
  );
}

export const SymWdh = props => <Sym name="wiederholung" {...props}/>;
export const SymNeu = props => <Sym name="neu" {...props}/>;
// 416: Fällige = leere Raute, Langzeitgedächtnis = gefüllte Raute, gelernt = gefüllter Kreis (statt ✓)
export const FAELLIG_ZEICHEN = "◇", LANGZEIT_ZEICHEN = "◆", GELERNT_ZEICHEN = "●";

// Zeichenkette mit Emojis aus ERSATZ → Teile mit eigenen Zeichen; alles andere bleibt unverändert
// 573: in Nebula wird der Hut 🎓 zum Symbol „schule“ (dunkles Emoji auf dunklem Grund schlecht sichtbar); Klassisch behält das Emoji
let nebAktiv = false;
export const setzeNebAktiv = an => { nebAktiv = !!an; };
const SCHUL_RE = /(🎓\uFE0F?\s?)/u;
export function mitSymbolen(text) {
  if (typeof text !== "string") return text;
  if (nebAktiv && SCHUL_RE.test(text)) return text.split(SCHUL_RE).map((t, i) => SCHUL_RE.test(t) ? <NSym key={i} name="schule" className="schul-sym"/> : <Fragment key={i}>{mitSymbolen(t)}</Fragment>);
  if (!ERSATZ_RE.test(text)) return text;
  return text.split(ERSATZ_RE).map((t, i) => ERSATZ[t] ? <Sym key={i} name={ERSATZ[t]}/> : <Fragment key={i}>{t}</Fragment>);
}

// 470: Elementart „Schalter“ (Entscheidung Symbole 4: Ein/Aus ohne Symbol) – an = Hauptfarbe, aus = Rahmen; nur in Nebula eingesetzt
export function Schalter({ an, onClick, ...rest }) {
  return <button type="button" role="switch" aria-checked={!!an} className={`schalter${an ? " an" : ""}`} data-schalter-an={an ? "an" : "aus"}
    onClick={e => { e.stopPropagation(); onClick?.(e); }} {...rest}><span className="schalter-knopf"/></button>;
}

// 467: Symbol aus dem Nebula-Satz (symboleNebula.js) – Größe 1em, Farbe der Schrift daneben.
// „klappe“ mit offen={true} dreht sich um 180° (sanft, per CSS-Übergang).
export function NSym({ name, groesse = "1em", offen, style, className, ...rest }) {
  const s = NEB_SYMBOLE[name];
  if (!s) return null;
  return (
    <svg className={`nsym${offen ? " offen" : ""}${className ? ` ${className}` : ""}`} data-nsym={name} role="img" aria-label={s[0]} width={groesse} height={groesse} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style} {...rest}
      dangerouslySetInnerHTML={{ __html: s[1] }}/>
  );
}
