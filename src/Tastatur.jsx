// 505: eigene Tastatur statt der Handy-Tastatur – schiebt den Bildschirm nicht hoch (das Eingabefeld bekommt inputMode="none").
// 506: sie sitzt im Antwortkasten (wie die anderen Antwortarten), nicht mehr am unteren Bildschirmrand.
// Die Tasten schreiben ins sichtbare Eingabefeld [data-eigene-tastatur] (über das native input-Ereignis, damit Reacts onChange
// wie beim Tippen läuft); ↵ löst Enter aus (prüft wie bisher). Eine echte Tastatur (PC, iPad) funktioniert weiter.
// Puzzle-Tastatur: nur die Buchstaben des Worts sind eingefärbt und antippbar (Zahl = wie oft noch), verbrauchte werden grau.
import { useLayoutEffect, useRef, useState } from "react";

// 697: größere Tasten – Umlaute und ß in eigener Reihe nur bei deutschen Antworten, ⇧ nur dort (geprüft wird ohne Groß/Klein), Apostroph nur, wo die Sprache ihn kennt
const REIHEN = ["qwertzuiop", "asdfghjkl", "yxcvbnm"], DEUTSCH = "äöüß", MIT_APOSTROPH = ["en", "fr", "it", "nl"];
const BASIS = new Set(REIHEN.join(""));
export const SONDER = { fr: "éèêàâçîïôûùëœ", es: "áéíóúñ¿¡", it: "àèéìòù", pt: "áàâãéêíóôõúç", nl: "éëï", tr: "çğışİ", pl: "ąćęłńśźż" };
export const TASTATUR_WAHL = [["system", "Handy-Tastatur", "die des Geräts"], ["handy", "Eigene auf Handy/Tablet", "nur auf Touch-Geräten, Vorgabe"], ["immer", "Eigene immer", "auch am PC"]];

/** eigene Tastatur an? Vorgabe (691): auf Handy und Tablet die eigene, am PC keine */
export function tastaturAn(einst) {
  const t = einst?.tastatur || "handy";
  if (t === "immer") return true;
  if (t !== "handy") return false;
  try { return window.matchMedia("(pointer: coarse)").matches; } catch { return false; }
}
/** Eigenschaften fürs Eingabefeld */
export const tastaturFeld = an => an ? { inputMode: "none", "data-eigene-tastatur": "" } : {};

/**
 * 712: Tasten und Kacheln reagieren schon beim Berühren, jeder Finger für sich. Auf „click“ zu warten verlor Buchstaben: überlappen sich zwei Finger (Tippen mit zwei Daumen),
 * löst der Browser für beide keinen Klick aus. Maus, echte Tastatur und Bedienhilfen gehen weiter über den Klick. Nach der Berührung wird der nachgereichte Klick
 * unterdrückt – er träfe sonst, was inzwischen an derselben Stelle steht (nach dem letzten Buchstaben schon die nächste Frage).
 */
export const fingerTipp = f => ({
  onPointerDown: e => { if (e.pointerType !== "touch" && e.pointerType !== "pen") return; const el = e.currentTarget, weg = x => { if (x.cancelable) x.preventDefault(); }; el.addEventListener("touchend", weg, { once: true, passive: false }); f(); },
  onClick: f,
});

const zielFeld = () => document.querySelector("input[data-eigene-tastatur]");
function setzeWert(el, wert, pos) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, wert);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  try { if (document.activeElement === el) el.setSelectionRange(pos, pos); } catch { /* egal */ }
}
function schreibe(text) {
  const el = zielFeld(); if (!el) return;
  const fokus = document.activeElement === el;
  const a = fokus ? el.selectionStart ?? el.value.length : el.value.length, b = fokus ? el.selectionEnd ?? a : a;
  setzeWert(el, el.value.slice(0, a) + text + el.value.slice(b), a + text.length);
}
function loesche() {
  const el = zielFeld(); if (!el) return;
  const fokus = document.activeElement === el;
  const a = fokus ? el.selectionStart ?? el.value.length : el.value.length, b = fokus ? el.selectionEnd ?? a : a;
  if (a !== b) { setzeWert(el, el.value.slice(0, a) + el.value.slice(b), a); return; }
  if (a === 0) return;
  const vor = [...el.value.slice(0, a)]; vor.pop();
  setzeWert(el, vor.join("") + el.value.slice(a), vor.join("").length);
}
function enter() { zielFeld()?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true })); }

// Taste: Fokus bleibt im Eingabefeld (mousedown verhindert), ausgelöst wird beim Klick
const Taste = ({ k, an = true, zahl, breit, klasse = "", onTaste, attr }) => (
  <button type="button" className={`tast-taste${breit ? " breit" : ""}${an ? "" : " aus"}${klasse ? ` ${klasse}` : ""}`} disabled={!an}
    onMouseDown={e => e.preventDefault()} {...fingerTipp(onTaste)} {...attr}>
    {k}{zahl > 1 && <span className="tast-zahl">{zahl}</span>}
  </button>);

/**
 * sprache: Sprache der Antwort (Sonderzeichen-Zeile); puzzle: { frei: Map(klein → [{ z, i }]) , waehle(i), zurueck(), kannZurueck }
 */
export default function Tastatur({ sprache = null, puzzle = null }) {
  const [gross, setGross] = useState(false);
  const ref = useRef(null);
  // beim Erscheinen ganz in den Blick (nur so weit wie nötig)
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom > window.innerHeight) window.scrollBy({ top: Math.min(r.bottom - window.innerHeight + 8, Math.max(0, r.top - 60)) });
  }, []);
  const gr = z => gross ? z.toUpperCase() : z;
  const tippe = z => { schreibe(gr(z)); if (gross) setGross(false); };
  // Puzzle: Taste → erster noch freier Buchstabe (Groß/Klein wie im Wort)
  const pTaste = z => {
    const frei = puzzle.frei.get(z) || [];
    return <Taste key={z} k={frei[0]?.z ?? z} an={frei.length > 0} zahl={frei.length} klasse={frei.length ? "puzzle-an" : ""}
      attr={{ "data-tast": z, "data-tast-frei": frei.length || undefined }} onTaste={() => frei.length && puzzle.waehle(frei[0].i)} />;
  };
  const normal = z => <Taste key={z} k={gr(z)} attr={{ "data-tast": z }} onTaste={() => tippe(z)} />;
  const sonder = puzzle ? [...puzzle.frei.keys()].filter(z => !BASIS.has(z)) : [...(sprache && sprache !== "de" ? SONDER[sprache] || "" : DEUTSCH)], deutsch = !sprache || sprache === "de";
  return (
      <div ref={ref} className={`tastatur${puzzle ? " tast-puzzle" : ""}`} data-tastatur={puzzle ? "puzzle" : "eingabe"} onClick={e => e.stopPropagation()}>
        {Array.from({ length: Math.ceil(sonder.length / 9) }, (_, i, je = Math.ceil(sonder.length / Math.ceil(sonder.length / 9))) => <div key={"s" + i} className="tast-reihe tast-sonder">{sonder.slice(i * je, (i + 1) * je).map(z => puzzle ? pTaste(z) : normal(z))}</div>)}
        {REIHEN.map((r, ri) => (
          <div key={ri} className="tast-reihe">
            {ri === 2 && !puzzle && deutsch && <Taste k="⇧" breit klasse={gross ? "aktiv" : ""} attr={{ "data-tast-gross": "" }} onTaste={() => setGross(g => !g)} />}
            {[...r].map(z => puzzle ? pTaste(z) : normal(z))}
            {ri === 2 && <Taste k="⌫" breit an={puzzle ? puzzle.kannZurueck : true} attr={{ "data-tast-loeschen": "" }} onTaste={() => puzzle ? puzzle.zurueck() : loesche()} />}
          </div>))}
        {!puzzle && (
          <div className="tast-reihe">
            {MIT_APOSTROPH.includes(sprache) && <Taste k="'" attr={{ "data-tast": "'" }} onTaste={() => tippe("'")} />}
            <Taste k="-" attr={{ "data-tast": "-" }} onTaste={() => tippe("-")} />
            <Taste k="Leerzeichen" klasse="tast-leer" attr={{ "data-tast-leer": "" }} onTaste={() => tippe(" ")} />
            <Taste k="Prüfen ↵" klasse="tast-enter" attr={{ "data-tast-enter": "" }} onTaste={enter} />
          </div>)}
      </div>);
}
