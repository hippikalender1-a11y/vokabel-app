// 697 Antworten zur Wahl: eine falsche darf nie auch richtig sein, nichts darf die Lösung verraten, und für den Raketenflug muss alles kurz sein. Rein rechnend.

// Klammerhinweise: Klammern ( ) oder [ ], die frei stehen (Leerzeichen bzw. Anfang/Ende davor und danach),
// z. B. „point (= Punkt)“ oder „Komma (bei Zahlen)“ – werden nicht vorgelesen, nicht verlangt und dezent gezeigt.
// Angehängte Klammern wie „(un)lucky“ gehören zum Wort.
export const HINWEIS_RE = /(^|\s)(\([^()]*\)|\[[^[\]]*\])(?=\s|$|[,;.!?])/g;
export function ohneHinweis(t) { return (t || "").replace(HINWEIS_RE, "$1").replace(/\s{2,}/g, " ").replace(/\s+([,;.!?])/g, "$1").trim(); }
/** Text einer Antwort zur Wahl: ohne Klammerhinweise (sie zeigen oft die Übersetzung); besteht er nur daraus, bleibt er */
export const antwortText = t => ohneHinweis(String(t || "").replace(/\s+(\([^()]*\)|\[[^[\]]*\])(?=\/)/g, "")) || String(t || "").trim();

const klar = s => s.toLowerCase().replace(/[’‘ʼ`´]/g, "'").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/[.!?…=:„“"»«¿¡]/g, " ").replace(/\s+/g, " ").trim();
const VORNE = /^(?:(?:to|the|an?|der|die|das|den|dem|ein|eine|einen|sich|le|la|les|un|une|des|du|se|el|los|las|una|il|lo|gli|uno|si|o|os|as|um|uma|de|het|een)\s+|(?:l|s|d|un)')+(?=\S)/;
const FUELL = /(^|\s)(?:sb|sth|smb|smth|somebody|someone|something|jdn|jdm|jmd|jmdn|jmdm|jemanden|jemandem|etw|etwas|qn|qc|qqn|qqch|qc|alguien|algo|alg)(?:'s)?(?=\s|$)/g;
const MAX_FORMEN = 60;
/** alle Schreibweisen, die in einem Eintrag stecken: „to feel bad/sick; ill“ → feel bad, feel sick, ill … (genau: Artikel und „to“ bleiben stehen) */
export function formen(text, { genau = false } = {}) {
  const erg = new Set(), dazu = s => { let k = klar(s); if (!genau) { const f = k.replace(FUELL, " ").replace(/\s+/g, " ").trim(); if (f) k = f; k = k.replace(VORNE, ""); } if (k) erg.add(k); };
  for (const alt of antwortText(text).split(/[;,]/)) {
    const klammern = /\(([^()]*)\)/.test(alt) ? [alt.replace(/\(([^()]*)\)/g, "$1"), alt.replace(/\([^()]*\)/g, "")] : [alt];   // „(un)lucky“: mit und ohne
    for (const a of klammern) {
      if (!a.includes("/")) { dazu(a); continue; }
      a.split("/").forEach(dazu);   // ganze Stücke: „to go/to walk“
      let l = [""]; for (const w of a.replace(/\s*\/\s*/g, "/").trim().split(/\s+/)) { const t = w.split("/").filter(Boolean); l = l.flatMap(x => t.map(y => `${x} ${y}`)).slice(0, MAX_FORMEN); }   // Wort für Wort: „to feel bad/sick“
      l.forEach(dazu);
    }
  }
  return erg;
}
export const ueberschneidet = (a, b, opt) => { const A = formen(a, opt); for (const x of formen(b, opt)) if (A.has(x)) return true; return false; };

/** Klammern aus einer Frage nehmen, die die gesuchte Antwort nennen („Punkt (point)“ → „Punkt“); andere bleiben, sie grenzen oft die Bedeutung ein */
export function ohneVerrat(text, ...antworten) {
  const woerter = new Set(antworten.flatMap(a => [...formen(a)].flatMap(f => f.split(" "))).filter(w => w.length > 3));
  return String(text || "").replace(HINWEIS_RE, (ganz, vor, k) => {
    const innen = k.slice(1, -1); return antworten.some(a => ueberschneidet(innen, a)) || [...formen(innen)].some(f => f.split(" ").some(w => woerter.has(w))) ? vor : ganz;
  }).replace(/\s{2,}/g, " ").replace(/\s+([,;.!?])/g, "$1").trim() || String(text || "");
}
/** Karten eines Paarspiels: auf der fremdsprachigen Seite keine Klammern, auf der deutschen keine, die das Gegenstück nennen */
export const kartenText = (vok, typ, spalten) => { const wert = vok?.[typ]?.wert || ""; return typ.startsWith("E") ? antwortText(wert) : ohneVerrat(wert, ...spalten.filter(t => t !== typ).map(t => vok?.[t]?.wert)); };

const buchstabenpaare = w => { const s = ` ${w.toLowerCase()} `, b = new Set(); for (let i = 0; i < s.length - 1; i++) b.add(s.slice(i, i + 2)); return b; };
const teilt = (A, B) => { for (const x of A) if (B.has(x)) return true; return false; };
const VORBEREITET = new WeakMap();   // je Vorrat einmal zerlegen: bei 500 Wörtern am Tag wird er sehr oft durchsucht
const bereite = pool => {
  let l = VORBEREITET.get(pool); if (l) return l;
  const m = new Map(); for (const p of pool) { const t = p.z ?? antwortText(p.a); if (!t) continue; if (!m.has(t)) m.set(t, { t, A: formen(p.a), F: new Set(), B: buchstabenpaare(t) }); for (const x of formen(p.f)) m.get(t).F.add(x); }
  l = [...m.values()]; VORBEREITET.set(pool, l); return l;
};
/**
 * Zwei falsche Antworten, die der richtigen ähnlich sehen (gleiche Buchstabenpaare, ähnliche Länge) – aber nie eine, die auch stimmt:
 * keine gemeinsame Schreibweise mit der richtigen und keine gemeinsame Bedeutung. pool: [{ a: Antwort, f: Frage, z?: gezeigte Fassung }]; passt = zusätzliche Bedingung
 */
export function aehnlicheFalsche(richtig, frage, pool, { anzahl = 2, passt = () => true, zuf = Math.random } = {}) {
  const r = antwortText(richtig), A = formen(richtig), F = formen(frage), B = buchstabenpaare(r), l = [];
  const aehnlich = p => { let n = 0; for (const x of B) if (p.B.has(x)) n++; return 2 * n / (B.size + p.B.size) - Math.abs(r.length - p.t.length) * .02 + zuf() * .15; };
  for (const [, p] of bereite(pool).map(p => [aehnlich(p), p]).sort((x, y) => y[0] - x[0])) {
    if (l.length >= anzahl) break;
    if (!teilt(p.A, A) && !teilt(p.F, F) && passt(p.t) && !l.some(q => teilt(q.A, p.A))) l.push(p);
  }
  return l.map(p => p.t);
}

// ── Raketenflug: nur, was sich im Vorbeifliegen lesen lässt ──
export const FLUG_WORTE = 3, FLUG_ZEICHEN = 20;
const zahlWorte = t => t.replace(VORNE, "").split(/\s+/).filter(Boolean).length;
export const flugKurz = t => { const s = String(t || "").trim(); return !!s && s.length <= FLUG_ZEICHEN && zahlWorte(s) <= FLUG_WORTE; };
/** kürzeste brauchbare Fassung: ohne Klammern, bei „a; b; c“ so viele Bedeutungen, wie hineinpassen; null = zu lang für den Flug */
export function flugText(text) {
  const l = antwortText(text).split(";").map(s => s.trim()).filter(Boolean); let erg = l.find(flugKurz); if (!erg) return null;
  for (const s of l) if (s !== erg && flugKurz(`${erg}; ${s}`)) erg = `${erg}; ${s}`;
  return erg;
}
