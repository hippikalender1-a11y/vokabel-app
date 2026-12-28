// 595 Spielstationen der Reise: welches Minispiel passt zu den Wörtern, und welche Wörter kommen hinein.
// Rein rechnend. Ein Eintrag des Vorrats (Wörter der Planeten davor):
//   { key, f: Frage, a: Antwort, w: [3 Antworten], ok: Index der richtigen, sprache: "fr", art: Artikel ("" ohne), wort: einzelnes Wort ("" bei Sätzen), neu: noch kaum gekonnt, stand: Lernstand −6…+6 }
import { alternativen, artikelInfo, ohneHinweis } from "../quiz.jsx";
import { waehlePaare } from "../reise/paarspiel.js";
import { T_MAX, zeile } from "../reise/tausch.js";
import { sudokuZeichen } from "../reise/sudoku.js";
import { wendeWort } from "../reise/wende.js";
import { SPIEL_ARTEN, SPIEL_RUNDEN } from "./strecke.js";

export const BALLON_WOERTER = 4, KREUZ_WOERTER = 5, KREUZ_MIN = 3, KREUZ_C = 8, KREUZ_R = 9;
// was artikelInfo nicht kennt: Mehrzahl-Artikel, l', „to“, „se“
const VORNE = { fr: /^(les\s|des\s|se\s|l['’]|s['’])\s*(.+)$/i, en: /^(to\s|the\s|an?\s)\s*(.+)$/i, es: /^(los\s|las\s)\s*(.+)$/i, it: /^(gli\s|i\s|le\s|l['’])\s*(.+)$/i };
const NUR_BUCHSTABEN = /^\p{L}+$/u;
const mische = (l, zuf) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Antwort in Artikel (bzw. „to“, „se“, „l'“) und einzelnes Wort zerlegen; mehrere Wörter, „/“ oder Zeichen außer Buchstaben -> null */
export function zerlegeWort(wert, sprache) {
  for (const a of alternativen(wert)) {
    if (a.includes("/")) continue;
    let w = ohneHinweis(a), art = "";
    const ai = artikelInfo(w, sprache);
    if (ai) { art = w.slice(0, w.length - ai.rest.length).trim(); w = ai.rest.trim(); }
    else { const m = VORNE[sprache] && w.match(VORNE[sprache]); if (m) { art = m[1].trim(); w = m[2].trim(); } }
    if (NUR_BUCHSTABEN.test(w)) return { art, wort: w };
  }
  return null;
}
const ballonWort = e => !!e.wort && [...e.wort].length >= 2 && [...e.wort].length <= 11;
const tauschWort = e => !!e.wort && [...e.wort].length >= 3 && zeile(e).length <= T_MAX;
export const LEITUNG_MIN = 4, FERNROHR_MIN = 9, WENDE_MIN = 3;   // so viele verschiedene Paare (Wörter) braucht das Spiel
export const PAAR_MIN = { sprung: 8, klingel: 6, domino: 7, planeten: 8, schnuppen: 8, mahjong: 6 };   // 686: ab hier lohnt sich das Spiel; nach oben nimmt es, was da ist
const paare = l => l.filter(e => e.f && e.a && e.f.length <= 24 && e.a.length <= 24).map(e => ({ key: e.key, frage: e.f, antwort: e.a }));   // Paarspiele: auch kurze Wendungen
const kurz = /^[\p{L}][\p{L} '’-]{1,15}$/u, rubbelWort = e => e.w?.length === 3 && e.w.every(w => kurz.test(w)) && new Set(e.w.map(w => w.toLowerCase())).size === 3;   // passt groß auf eine Scheibe
const sudokuWort = e => !!e.wort && (e.stand ?? 0) < 0 && !!sudokuZeichen(e);   // nur Wörter mit negativem Stand: man hat sie lange vor Augen
const sudokuGroesse = e => sudokuZeichen(e).z.length, SECHS_ALLEIN = .3, SECHS_NEBEN_VIER = .2;   // 598: 6×6 dauert lange und kommt deshalb seltener: neben einem 4×4-Wort jedes fünfte Mal, allein steht das Sudoku nur in 30 % zur Wahl
const kreuzWort = e => !!e.wort && [...e.wort].length >= 3 && [...e.wort].length <= KREUZ_C;

/** Zeichen fürs Gitter: klein, wie im Wörterbuch – hat ein Wort Großbuchstaben (deutsche Nomen), stehen alle groß (sonst kreuzen sie sich nie) */
export function gitterZeichen(liste) {
  const gross = liste.some(e => e.wort !== e.wort.toLowerCase());
  return e => [...e.wort].map(c => c === "ß" ? "ß" : gross ? c.toUpperCase() : c);
}

/**
 * Kreuzwortgitter: möglichst `anzahl` Wörter, zusammenhängend, höchstens KREUZ_C × KREUZ_R Felder.
 * woerter: [{ z: [Zeichen], bedarf }] – Wörter mit bedarf kommen bevorzugt hinein.
 * Ergebnis: { R, C, liste: [{ i: Index, r, c, s: 0 waagrecht | 1 senkrecht }] }
 */
export function baueGitter(woerter, { anzahl = KREUZ_WOERTER, zuf = Math.random, versuche = 200 } = {}) {
  let bestes = null;
  const alle = woerter.map((w, i) => ({ ...w, i })).filter(w => w.z.length <= KREUZ_C);
  const doppelt = new Set(), einmal = alle.filter(w => { const k = w.z.join(""); if (doppelt.has(k)) return false; doppelt.add(k); return true; });
  for (let v = 0; v < versuche && einmal.length; v++) {
    const pool = [...mische(einmal.filter(w => w.bedarf), zuf), ...mische(einmal.filter(w => !w.bedarf), zuf)].slice(0, 26), z = new Map(), liste = [];
    let kreuz = 0, r0 = 0, r1 = 0, c0 = 0, c1 = 0, bedarf = 0;
    const at = (r, c) => z.get(r + "," + c);
    const setze = (w, r, c, s) => {
      w.z.forEach((b, i) => { const k = (r + (s ? i : 0)) + "," + (c + (s ? 0 : i)), e = z.get(k); if (e) e.s.push(s); else z.set(k, { b, s: [s] }); });
      liste.push({ i: w.i, r, c, s }); if (w.bedarf) bedarf++;
      const n = w.z.length - 1; r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r + (s ? n : 0)); c1 = Math.max(c1, c + (s ? 0 : n));
    };
    const erst = pool.splice(Math.floor(zuf() * Math.min(pool.length, 6)), 1)[0]; setze(erst, 0, 0, zuf() < .5 ? 0 : 1);
    for (const q of pool) {
      if (liste.length >= anzahl) break;
      let gut = null; const n = q.z.length;
      for (const [k, e] of z) {
        if (e.s.length > 1) continue;
        const s = e.s[0] ? 0 : 1, dr = s, dc = 1 - s, [zr, zc] = k.split(",").map(Number);   // quer zum vorhandenen Wort
        q.z.forEach((b, i) => {
          if (b !== e.b) return;
          const r = zr - dr * i, c = zc - dc * i; if (at(r - dr, c - dc) || at(r + dr * n, c + dc * n)) return;
          let kr = 0;
          for (let j = 0; j < n; j++) { const y = r + dr * j, x = c + dc * j, o = at(y, x);
            if (o) { if (o.b !== q.z[j] || o.s.includes(s)) return; kr++; } else if (at(y + dc, x + dr) || at(y - dc, x - dr)) return; }
          const R = Math.max(r1, r + dr * (n - 1)) - Math.min(r0, r) + 1, C = Math.max(c1, c + dc * (n - 1)) - Math.min(c0, c) + 1; if (R > KREUZ_R || C > KREUZ_C) return;
          const p = kr * 9 - R * C * .3 + zuf() * 3; if (!gut || p > gut.p) gut = { p, r, c, s, kr };
        });
      }
      if (gut) { setze(q, gut.r, gut.c, gut.s); kreuz += gut.kr; }
    }
    const p = liste.length * 100 + bedarf * 18 + kreuz * 10 - (r1 - r0 + 1) * (c1 - c0 + 1) * .4 + zuf() * 6;
    if (!bestes || p > bestes.p) bestes = { p, R: r1 - r0 + 1, C: c1 - c0 + 1, liste: liste.map(q => ({ ...q, r: q.r - r0, c: q.c - c0 })) };
  }
  return bestes;
}

/** Welche Spiele gehen mit diesem Vorrat? Labyrinth immer (auch Sätze), die anderen brauchen einzelne Wörter */
export function passendeSpiele(vorrat, zuf = Math.random, mehr = []) {   // mehr = weitere Wörter des Tages, mit denen das Fernrohr auffüllt (696)
  const da = { labyrinth: vorrat.some(e => e.w?.length === 3), ballons: vorrat.filter(ballonWort).length >= 2, kreuzwort: false, katze: vorrat.filter(ballonWort).length >= 2, tausch: vorrat.filter(tauschWort).length >= 3, leitungen: waehlePaare(paare(vorrat), LEITUNG_MIN).length >= LEITUNG_MIN, fernrohr: waehlePaare(paare(vorrat), 4).length >= 4 && waehlePaare(paare([...vorrat, ...mehr]), FERNROHR_MIN).length >= FERNROHR_MIN, sudoku: false, flagge: vorrat.filter(e => ballonWort(e) && e.wort.length >= 3 && e.wort.length <= 9).length >= 3, rubbeln: vorrat.filter(rubbelWort).length >= 3, wende: vorrat.filter(wendeWort).length >= WENDE_MIN };
  const paarZahl = waehlePaare(paare(vorrat), 8).length; for (const s in PAAR_MIN) da[s] = paarZahl >= PAAR_MIN[s];
  const su = vorrat.filter(sudokuWort); da.sudoku = su.some(e => sudokuGroesse(e) === 4) || (su.length > 0 && zuf() < SECHS_ALLEIN);
  const k = vorrat.filter(kreuzWort);
  if (k.length >= KREUZ_MIN) { const z = gitterZeichen(k); da.kreuzwort = (baueGitter(k.map(e => ({ z: z(e) })), { zuf, versuche: 40 })?.liste.length || 0) >= KREUZ_MIN; }
  return SPIEL_ARTEN.filter(a => da[a]);
}
/** Zufällig unter den passenden. zuletzt = die letzten Spiele, das jüngste hinten (früher nur eines): erst kommen alle anderen dran (686), so wechselt es bei wenigen Stationen am Tag */
export function waehleSpiel(passend, zuletzt, zuf = Math.random) {
  const alt = [].concat(zuletzt || []), frisch = passend.filter(s => !alt.includes(s)), l = frisch.length ? frisch : [...passend].sort((a, b) => alt.lastIndexOf(a) - alt.lastIndexOf(b)).slice(0, Math.max(1, passend.length >> 1));   // alle waren schon dran: eines von denen, die am längsten her sind
  return l[Math.floor(zuf() * l.length)] || null;
}

/** gemerkte Liste nach einem neuen Spiel: die letzten zwölf von siebzehn, damit die Reihenfolge trotzdem nicht vorhersehbar wird */
export const merkeSpiel = (zuletzt, spiel) => [...[].concat(zuletzt || []).filter(s => s !== spiel), spiel].slice(-12);

/**
 * Inhalt beim Öffnen der Station: Wörter mit Bedarf (auf den Planeten falsch oder erst nachgeholt) zuerst, sonst zufällig.
 * erst: { key: "richtig" | "falsch" | "nachgeholt" }
 */
export function spielInhalt(spiel, vorrat, erst = {}, zuf = Math.random) {
  const bedarf = e => erst[e.key] === "falsch" || erst[e.key] === "nachgeholt";
  const l = mische(vorrat, zuf).sort((a, b) => !!a.fremd - !!b.fremd || bedarf(b) - bedarf(a));
  if (spiel === "ballons" || spiel === "katze") return { woerter: mische(l.filter(ballonWort).slice(0, BALLON_WOERTER), zuf).map(e => ({ key: e.key, frage: e.f, art: e.art, wort: e.wort, sprache: e.sprache })) };
  if (spiel === "tausch" && l.some(tauschWort)) { const t = l.filter(tauschWort).slice(0, 3); return { woerter: t.map(e => ({ key: e.key, frage: e.f, art: e.art, wort: e.wort })), ueberall: t.filter(e => e.neu).length * 2 <= t.length }; }   // meist neue Wörter: nur innerhalb der Zeile gemischt
  if (spiel === "leitungen" || spiel === "fernrohr" || PAAR_MIN[spiel]) return { paare: paare(l) };   // wie viele, entscheidet das Spiel
  if (spiel === "wende" && l.some(wendeWort)) return { woerter: l.filter(wendeWort).map(e => ({ key: e.key, frage: e.f, art: e.art, wort: e.wort, sprache: e.sprache })) };
  if (spiel === "rubbeln") { const r = l.filter(rubbelWort).slice(0, 3).sort((a, b) => (a.stand ?? 0) - (b.stand ?? 0)); if (r.length) return { fragen: r.map(e => ({ key: e.key, frage: e.f, w: e.w, ok: e.ok })), rubbeln: true }; }   // leicht → schwer: das am wenigsten gekonnte zuerst
  if (spiel === "sudoku" && l.some(sudokuWort)) {
    const su = l.filter(sudokuWort), n = zuf() < SECHS_NEBEN_VIER ? 6 : 4, passt = su.filter(e => sudokuGroesse(e) === n);
    return { woerter: (passt.length ? passt : su).sort((a, b) => a.stand - b.stand).slice(0, 1).map(e => ({ key: e.key, frage: e.f, art: e.art, wort: e.wort })) };   // das schwierigste
  }
  if (spiel === "kreuzwort") {
    const k = l.filter(kreuzWort), z = gitterZeichen(k), g = baueGitter(k.map(e => ({ z: z(e), bedarf: bedarf(e) })), { zuf });
    if (g && g.liste.length >= 2) {
      const drin = new Set(g.liste.map(q => z(k[q.i]).join("")));
      const frei = k.filter(e => !drin.has(z(e).join("")));
      return { R: g.R, C: g.C, woerter: g.liste.map(({ i, r, c, s }) => ({ key: k[i].key, frage: k[i].f, antwort: k[i].a, sprache: k[i].sprache, z: z(k[i]), r, c, s, neu: !!k[i].neu })),   // 696: neue Wörter bekommen den ersten Buchstaben geschenkt
        weitere: frei.map(e => ({ frage: e.f, antwort: e.a, z: z(e) })), fragen: [...new Set(vorrat.map(e => e.f))] };
    }
  }
  return { fragen: l.filter(e => e.w?.length === 3).slice(0, SPIEL_RUNDEN).map(e => ({ key: e.key, frage: e.f, w: e.w, ok: e.ok })) };
}

/**
 * 606 Wertung nach dem Spiel. ergebnis = [{ key, ok: true | false | null }] (null = nicht eindeutig, zählt nicht); jede Vokabel einmal, falsch geht vor.
 * gut = kein Fehler und mindestens die Hälfte eindeutig richtig -> helle Sterne, sonst schwache; hoehe (Flagge): ganz oben = gut
 */
export function spielWertung(erg) {
  const l = (erg?.ergebnis || []).filter(x => x.key), m = new Map(); for (const x of l) if (x.ok != null) m.set(x.key, m.get(x.key) === false ? false : x.ok);
  const alle = erg?.ergebnis || [], gut = !!erg && (erg.hoehe != null ? erg.hoehe >= 1 : alle.length > 0 && !alle.some(x => x.ok === false) && alle.filter(x => x.ok).length * 2 >= alle.length);
  return { gut, worte: [...m].map(([key, ok]) => ({ key, ok })) };
}
