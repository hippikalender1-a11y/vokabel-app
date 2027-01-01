// 718 Kacheln der Reihe nach legen: eine zurückgenommene Stelle (null) wird als Nächstes gefüllt, alles andere bleibt stehen
export const gelegtVon = wahl => wahl.filter(x => x != null).length;
export const lege = (wahl, k) => { const i = wahl.indexOf(null); return i < 0 ? [...wahl, k] : wahl.map((x, j) => j === i ? k : x); };
export const nimm = (wahl, j) => { const n = wahl.map((x, i) => i === j ? null : x); while (n.length && n.at(-1) == null) n.pop(); return n; };

// 716 Korrektur an Ort und Stelle: die eigene Eingabe bleibt stehen, die Lösung erscheint Buchstabe unter Buchstabe darunter.
const gleich = (a, b) => a != null && b != null && a.toLowerCase() === b.toLowerCase();
/** kürzester Weg von der Eingabe zur Lösung, Spalte für Spalte: [{ e: Zeichen der Eingabe | null, l: Zeichen der Lösung | null, gut }] */
export function gegenueber(eingabe, loesung) {
  const E = [...(eingabe || "")], L = [...(loesung || "")], D = Array.from({ length: E.length + 1 }, (_, i) => Array.from({ length: L.length + 1 }, (_, j) => i && j ? 0 : i + j));
  for (let i = 1; i <= E.length; i++) for (let j = 1; j <= L.length; j++) D[i][j] = Math.min(D[i - 1][j - 1] + (gleich(E[i - 1], L[j - 1]) ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const s = []; let i = E.length, j = L.length;
  while (i || j) { if (i && j && D[i][j] === D[i - 1][j - 1] + (gleich(E[i - 1], L[j - 1]) ? 0 : 1)) { i--; j--; s.push({ e: E[i], l: L[j], gut: gleich(E[i], L[j]) }); } else if (j && D[i][j] === D[i][j - 1] + 1) { j--; s.push({ e: null, l: L[j], gut: false }); } else { i--; s.push({ e: E[i], l: null, gut: false }); } }
  return s.reverse();
}
/** ganz anderes Wort? Dann hilft kein Buchstabenvergleich, beides steht einfach untereinander */
export const verwandt = (eingabe, loesung) => { const s = gegenueber(eingabe, loesung); return s.filter(x => x.gut && x.l !== " ").length >= Math.max(1, Math.max([...eingabe].length, [...loesung].length) * .45); };
/** in Wörter zerlegt (umbrochen wird nur an den Leerzeichen der Lösung) */
const inWorte = s => { const w = [[]]; s.forEach(x => { if (x.l === " " && (x.e === " " || x.e == null)) w.push([]); else w.at(-1).push(x); }); return w.filter(x => x.length); };

/** getippte Antwort gegen die Lösung (Tippen, Lückensatz); stimmt sie oder wurde nichts eingegeben, steht nur die Lösung da */
export function Vergleich({ eingabe, loesung, richtig }) {
  const e = (eingabe || "").trim();
  if (richtig || !e) return <div className="korr-zeile" data-korrektur={richtig ? "richtig" : "leer"}><b className={richtig ? "korr-gut" : "korr-neu"}>{loesung}</b></div>;
  if (!verwandt(e, loesung)) return <div className="korr-zeile ganz" data-korrektur="anders"><s data-korr-eingabe>{e}</s><b className="korr-neu" data-korr-loesung>{loesung}</b></div>;
  const W = inWorte(gegenueber(e, loesung)); let n = 0;
  return <div className="korr-zeile spalten" data-korrektur="vergleich" style={{ "--lang": Math.max(8, ...W.map(w => w.length)) }}>{W.map((w, i) => <span className="korr-wort" key={i}>{w.map((x, k) => <span className={`korr-spalte${x.gut ? " gut" : ""}`} key={k} style={{ "--i": n++ }}><i>{x.e ?? ""}</i><b>{x.l ?? ""}</b></span>)}</span>)}</div>;
}
/**
 * Buchstabenfelder (Puzzle, Lücken): eigen = Zeichen je Platz (null = noch leer), fest = vorgegebene Plätze.
 * Falsches bleibt rot stehen, darunter kommt die richtige Reihe; war nur etwas offen, füllt es sich an Ort und Stelle.
 */
export function FelderKorrektur({ ziel, eigen, fest = () => false, jeWort }) {
  const Z = [...ziel], da = i => eigen?.[i] ?? null, falsch = Z.some((c, i) => da(i) != null && !gleich(da(i), c)), klasse = c => c === " " ? " luecke-leer" : "";
  const offen = i => da(i) == null && !fest(i) && Z[i] !== " ";
  return <div className="korr-felder" data-korrektur={falsch ? "vergleich" : Z.some((_, i) => offen(i)) ? "leer" : "richtig"}>
    <div className="puzzle-zeile" data-korr-eingabe>{jeWort(Z, (c, i) => falsch ? <span key={i} className={`puzzle-feld${klasse(c)}${c === " " || fest(i) ? "" : da(i) == null ? " frei" : gleich(da(i), c) ? " gut" : " daneben"}`}>{fest(i) ? c : da(i) ?? ""}</span>
      : <span key={i} className={`puzzle-feld${klasse(c)}${c === " " || fest(i) ? "" : offen(i) ? " neu" : " gut"}`} style={{ "--i": i }}>{c}</span>)}</div>
    {falsch && <div className="puzzle-zeile korr-unten" data-korr-loesung>{jeWort(Z, (c, i) => <span key={i} className={`puzzle-feld${klasse(c)}${c === " " || fest(i) ? "" : gleich(da(i), c) ? " gut" : " neu"}`} style={{ "--i": i }}>{c}</span>)}</div>}</div>;
}
