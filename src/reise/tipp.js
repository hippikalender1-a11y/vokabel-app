// 696 Hilfe in zwei Stufen, in allen Spielen gleich (Wunsch des Nutzers): zuerst sagt die Katze einen klaren Hinweis, beim zweiten Drücken hilft das Spiel
// selbst mit (wie bisher). Beides zählt als Tipp: das Wort ist dann nicht mehr fehlerfrei.
/** Ergebnis: drücken(worum es gerade geht, Satz, sag, hilf) → 1 = Hinweis, 2 = Hilfe. Ohne Satz wird gleich geholfen */
export function tippStufen() { let war = null; return (worum, satz, sag, hilf) => { if (satz && war !== worum) { war = worum; sag(satz, 6); return 1; } hilf(); return 2; }; }
const ARTIKEL = new Set("der die das den dem ein eine the a an to le la les l' l’ un une des el los las una il lo gli i uno".split(" "));
/** erster Buchstabe ohne Artikel: „the cloud“ → c */
export function anfang(t) { const w = String(t).trim().replace(/^(l|un|d)['’]/i, "").replace(/^\(.*?\)\s*/, "").split(/\s+/); while (w.length > 1 && ARTIKEL.has(w[0].toLowerCase())) w.shift(); return [...(w[0] || "")].find(z => /\p{L}/u.test(z)) || ""; }
export const beginnt = t => { const z = anfang(t); return z ? `Es beginnt mit „${z}“.` : ""; };
/** Hinweis, der das gesuchte Wort von den anderen zur Wahl unterscheidet: Anfang, sonst Ende, sonst Länge */
export function hinweisWort(wort, andere = []) {
  const L = andere.filter(x => x !== wort), ende = t => [...String(t).trim()].filter(z => /\p{L}/u.test(z)).at(-1) || "", lang = t => [...String(t)].filter(z => /\p{L}/u.test(z)).length;
  if (!L.some(x => anfang(x).toLowerCase() === anfang(wort).toLowerCase())) return beginnt(wort);
  if (ende(wort) && !L.some(x => ende(x) === ende(wort))) return `Es endet mit „${ende(wort)}“.`;
  return L.some(x => lang(x) === lang(wort)) ? beginnt(wort) : `Es hat ${lang(wort)} Buchstaben.`;
}
export const zahlwort = n => ["ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten", "siebten", "achten", "neunten", "zehnten"][n] || `${n + 1}.`;
/** was die Katze gerade sagt, für Spiele ohne eigenen Streifen; uhr = Zeit des Spiels */
export function rede(uhr) { let s = { t: "", ab: 0, bis: 0 }; return { sag(t, d = 3) { s = { t, ab: uhr(), bis: uhr() + d }; }, still() { s.bis = 0; }, get text() { return uhr() < s.bis ? s.t : ""; }, get seit() { return uhr() - s.ab; } }; }
