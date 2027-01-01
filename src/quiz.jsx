import { useEffect, useState } from "react";
import { SK, TYPEN, lsGet, lsLesen, lsSet } from "./speicher.js";
import { GelerntSterne } from "./komponenten.jsx";
import { NSym } from "./symbole.jsx";
import { HINWEIS_RE, antwortText, fastGleich, formen, nachForm, ohneHinweis, sindVerbformen, tippFormen, tippKlar, trenne, ueberschneidet, wortart } from "./logik/antworten.js";
export { HINWEIS_RE, ohneHinweis };
import { GELERNT_SCHWELLE, LERN_GRUPPEN, LERN_REGELN_STANDARD, aufstiegGesperrt, istPruefform, lernRegeln, MAX_STUFE, NEGATIV_MIN, STANDARD_WIEDERHOL_TAGE, WIEDERHOL_TAGE_WAHL, berechneDiktatScore, berechneNeuenScore, gelerntScore, heuteAbgefragt, heuteAnteil, imFilter, istFaellig, langStufeVon, lernGruppe, lernProzent, negativRegel, schalterGruppe, stufeVon, stufenRegel, tagesSperre, vokStand, wiederholTage, zuLernenAnzahl } from "./logik/lernstand.ts";
export { GELERNT_SCHWELLE, LERN_GRUPPEN, LERN_REGELN_STANDARD, aufstiegGesperrt, istPruefform, lernRegeln, MAX_STUFE, NEGATIV_MIN, STANDARD_WIEDERHOL_TAGE, WIEDERHOL_TAGE_WAHL, berechneDiktatScore, berechneNeuenScore, gelerntScore, heuteAbgefragt, heuteAnteil, imFilter, istFaellig, langStufeVon, lernGruppe, lernProzent, negativRegel, schalterGruppe, stufeVon, stufenRegel, tagesSperre, vokStand, wiederholTage, zuLernenAnzahl };   // Stufe C: die Regeln des Lernstands stehen in logik/lernstand.ts


// ── Quiz-Feedback ───────────────────────────────────────────────────────────
// Quiz-Durchlauf geschafft: große Überschrift (zufällig, bleibt für denselben Durchlauf gleich)
export const JUBEL = ["Geschafft!", "Super gemacht!", "Quiz gemeistert!", "Stark!", "Ziel erreicht!", "Bravo!", "Klasse!", "Alles durch!"];
export const jubelGemerkt = { key: null, text: "" };
export function jubelText(key) {
  if (jubelGemerkt.key !== key) { jubelGemerkt.key = key; jubelGemerkt.text = JUBEL[Math.floor(Math.random() * JUBEL.length)]; }
  return jubelGemerkt.text;
}

export function getQuizFeedback(richtig, gesamt) {
  if (gesamt === 0) return "";
  const pct = richtig / gesamt;
  const t = pct >= 0.9 ? [
    "Hervorragend! Du hast das wirklich drauf.",
    "Ausgezeichnet – fast fehlerfrei!",
    "Brilliant! So macht Lernen Spaß.",
    "Beeindruckend. Weiter so!",
    "Wow – kaum Fehler. Du bist gut!",
  ] : pct >= 0.7 ? [
    "Gut gemacht! Ein solides Ergebnis.",
    "Sehr schön – die meisten Vokabeln sitzen.",
    "Gut! Noch ein bisschen Feinschliff.",
    "Starke Leistung! Die Lücken werden kleiner.",
    "Das war gut. Beim nächsten Mal noch besser.",
  ] : pct >= 0.5 ? [
    "Nicht schlecht! Du lernst Schritt für Schritt.",
    "Okay – noch etwas Übung, dann sitzen die Vokabeln.",
    "Guter Ansatz. Regelmäßiges Wiederholen hilft.",
    "Solide – noch ein paar Runden, dann klappt das.",
    "Du bist auf dem richtigen Weg.",
  ] : pct >= 0.3 ? [
    "Noch nicht ganz drin – aber das ist normal am Anfang.",
    "Nicht aufgeben! Wiederholen ist der Schlüssel.",
    "Manches braucht Zeit. Morgen schon besser.",
    "Die kniffligen Vokabeln – bleib dran!",
    "Kein Meister fällt vom Himmel. Nächster Anlauf!",
  ] : [
    "Da ist noch Luft nach oben – aber du hast angefangen!",
    "Das war ein harter Brocken. Öfter üben hilft wirklich.",
    "Die Vokabeln kennen dich noch nicht. Noch nicht.",
    "Heute schwer – morgen leichter. Wirklich.",
    "Ausbaufähig – aber immerhin gemacht!",
  ];
  return t[(richtig * 7 + gesamt) % t.length];
}

// ── MC-Buttons generieren ─────────────────────────────────────────────────
// Multiple Choice: immer 4 Antworten (2×2-Raster) – alle richtigen Teile, mit falschen aufgefüllt
export const MC_ANZAHL = 4;
export function generiereButtons(vokabeln, aktVok, antwortTyp, modus) {
  if (modus === "artikel") {
    const info = artikelInfo(aktVok[antwortTyp]?.wert, vokSprache(aktVok));
    if (info) return { buttons: info.kategorien.map(k => ({ text: k, korrekt: k === info.kat, status: "neutral" })), richtig: [info.kat] };
  }
  const eineAlt = x => { const a = alternativen(x); return a.length ? a[Math.floor(Math.random() * a.length)] : x; };
  // 713: eine Antwort bleibt ein Knopf – „to catch a cold/cough/fever“ wurde sonst zu drei richtigen und einer falschen
  const richtigTeile = [eineAlt(aktVok[antwortTyp]?.wert || "")];
  const richtigLower = alternativen(aktVok[antwortTyp]?.wert).map(r => r.toLowerCase());
  const nFalsch = Math.max(0, MC_ANZAHL - richtigTeile.length);
  // 697: eine falsche darf nie auch richtig sein – eigene falsche nur bei genau gleicher Schreibweise (der/das, mit/ohne „to“ ist Absicht)
  const richtigWert = aktVok[antwortTyp]?.wert || "", bedeutung = v => Object.keys(v).filter(t => /^[ED]\d/.test(t) && t[0] !== antwortTyp[0]).map(t => v[t]?.wert).filter(Boolean).join("; "), meine = bedeutung(aktVok);
  const eigenesFalsch = (aktVok[antwortTyp]?.falsch || []).filter(f => !richtigLower.includes(f.toLowerCase()) && !ueberschneidet(f, richtigWert, { genau: true }));
  const gewaehltesFalsch = [...eigenesFalsch].sort(() => Math.random() - 0.5).slice(0, nFalsch);
  if (gewaehltesFalsch.length < nFalsch) {
    const richtig = formen(richtigWert), sinn = formen(meine), trifft = (S, t) => [...formen(t)].some(x => S.has(x)), auchRichtig = new Set(), andere = new Map(), artVon = v => wortart(v.D1?.wert || v.D2?.wert, v.E1?.wert);
    for (const v of vokabeln) {
      if (v.id === aktVok.id || !v[antwortTyp]?.wert) continue;
      const doppelt = sinn.size > 0 && trifft(sinn, bedeutung(v));
      if (doppelt) for (const a of alternativen(v[antwortTyp].wert)) auchRichtig.add(antwortText(a)); else andere.set(eineAlt(v[antwortTyp].wert), artVon(v));
    }
    for (const { t: a } of nachForm(richtigTeile[0], artVon(aktVok), [...andere].map(([t, art]) => ({ t, art })))) {   // 713: gleiche Wortart, ähnliche Länge
      if (gewaehltesFalsch.length >= nFalsch) break;
      if (!auchRichtig.has(antwortText(a)) && !trifft(richtig, a) && !gewaehltesFalsch.some(x => ueberschneidet(x, a))) gewaehltesFalsch.push(a);
    }
  }
  const alle = [
    ...richtigTeile.map(t => ({ text: t, korrekt: true, status: "neutral" })),
    ...gewaehltesFalsch.map(t => ({ text: t, korrekt: false, status: "neutral" })),
  ].sort(() => Math.random() - 0.5);
  return { buttons: alle, richtig: richtigTeile };
}
// Reihenfolge der Abfrage (Quiz, Diktat, Lernen): Schlechteste / Zufällig / Listen-Nr., ggf. unbeantwortete zuerst
export function ordneVokabeln(voks, scoreFeld, reihenfolge, unbeantwortet) {
  const zufall = a => [...a].sort(() => Math.random() - 0.5);
  if (reihenfolge === "schlechteste") {
    if (unbeantwortet.schlechteste) {
      const unb = voks.filter(v => !v[scoreFeld]);
      const bea = [...voks.filter(v => v[scoreFeld])].sort((a, b) => (a[scoreFeld].score ?? 0) - (b[scoreFeld].score ?? 0));
      return [...unb, ...bea];
    }
    return [...voks].sort((a, b) => (a[scoreFeld]?.score ?? 0) - (b[scoreFeld]?.score ?? 0));
  }
  if (unbeantwortet[reihenfolge]) {
    const unb = voks.filter(v => !v[scoreFeld]);
    const bea = voks.filter(v => v[scoreFeld]);
    return reihenfolge === "listennr" ? [...unb, ...bea] : [...zufall(unb), ...zufall(bea)];
  }
  return reihenfolge === "listennr" ? voks : zufall(voks);
}

// Lernen: Standard-Einstellungen (Zuerst-Seite, Pausen in Sekunden nach Wort / Übersetzung / Info, Zusatzinfo,
// Vorlesen je Seite, Einstellungen auf dem Lernbildschirm aufgeklappt)
export const LERNEN_STANDARD = { aktiv: false, zuerst: "fremd", pauseWort: 1, pauseUeb: 1, pauseInfo: 3, info: true,
  vorlesen1: true, vorlesen2: false, vorlesen3: false, infoSprache: "fremd", quizStufe: "ohne", einstOffen: false };
export const LERNEN_TIPPEN = 10;   // Regler ganz rechts: nicht weiterlaufen, sondern auf Antippen warten
// geschätzte Lesezeit (ohne Vorlesen), etwa Sprechtempo: ~14 Zeichen je Sekunde
export const lernLesezeit = text => Math.max(600, 400 + (text || "").length / 14 * 1000);

export const BLITZ_SEKUNDEN = 60;
export const REKORDE_KEY = "vokabel_rekorde";   // Rekorde Blitzrunde / Serie je Quiz bzw. Liste
// Antwortarten einer Spalte: eine (Text) oder mehrere (Liste – je Frage wird zufällig eine gewählt)
// Start-Knopf im Quiz-Tab: nennt die gewählte Abfrageart
export const START_TEXT = { uebersetzung: "Übersetzung starten", diktat: "Diktat starten", akzente: "Akzente starten" };
export const MODI_REIHENFOLGE = ["karte", "mc", "hoeren", "tippen", "puzzle", "luecke", "artikel", "satzfinden", "lueckensatz", "satzbauen", "akzent", "zuordnung", "memory"];
// Satz-Arten brauchen Beispielsätze (SATZ_CACHE, aus IndexedDB geladen); ohne Sätze wird eine andere Art gezogen
export const SATZ_ARTEN = ["satzfinden", "lueckensatz", "satzbauen"];
export let SATZ_CACHE = {};
export const hatSaetze = vok => (SATZ_CACHE[vok?.id] || []).length > 0;
// 713: „Satz bauen“ nur mit 4 bis 9 Wörtern (kürzer ist geschenkt, länger wird zum Suchspiel); Lückensatz nur, wenn höchstens 4 Wörter fehlen
export const SATZ_WORTE = [4, 9], LUECKE_MAX = 4;
const satzWorte = s => s.replace(/\*/g, "").trim().split(/\s+/).length, satzPasst = (x, art) => art === "satzbauen" ? satzWorte(x.s) >= SATZ_WORTE[0] && satzWorte(x.s) <= SATZ_WORTE[1] : art === "lueckensatz" ? satzWorte((x.s.match(/\*([^*]+)\*/) || [])[1] || "") <= LUECKE_MAX : true;
const saetzeFuer = (vok, art) => (SATZ_CACHE[vok?.id] || []).filter(x => satzPasst(x, art));
/** 603: Vokabel, die selbst ein Satz bzw. eine Wendung ist (ab 3 Wörtern, fremde Spalte) – dann geht „Satz bauen“ mit ihr selbst, ohne Beispielsätze */
export function eigenerSatz(vok, t) {
  if (!t?.startsWith("E")) return null;
  const w = ersteAlt(ohneHinweis(vok?.[t]?.wert)), n = w ? w.split(/\s+/).length : 0;
  return n >= SATZ_WORTE[0] && n <= SATZ_WORTE[1] && !w.includes("/") && !/\s[–—-]\s/.test(w) ? { s: w, u: "" } : null;
}
/** Geht diese Satz-Art mit der Vokabel? Beispielsätze – oder „Satz bauen“ mit der Vokabel selbst */
export const satzArtGeht = (x, vok, t) => saetzeFuer(vok, x).length > 0 || (x === "satzbauen" && !!eigenerSatz(vok, t));
// Satz für eine Frage (gleicher Satz beim Neuzeichnen): Wörter mit Satzzeichen, markiertes Wort, Übersetzung; eigen = die Vokabel selbst (603)
export function satzFuer(vok, seed, eigen = null, art = null) {
  const liste = eigen ? [eigen] : saetzeFuer(vok, art);
  if (!liste.length) return null;
  const x = liste[Math.floor(zufallMitSeed(seed)() * liste.length)];
  const woerter = x.s.replace(/\*([^*]+)\*/g, (m, w) => `*${w.replace(/\s+/g, "\ue000")}*`).split(/\s+/).filter(w => /[^*]/.test(w))   // 693: Platzhalter – ein geschütztes Leerzeichen zählt für \s als Leerzeichen und trennte „*give up*“ wieder
    .map(w => { const kern = (w.match(/\*([^*]+)\*/) || [])[1]?.replace(/\ue000/g, " ").trim() || null; return { text: w.replace(/\*/g, "").replace(/\ue000/g, " ").trim(), ziel: !!kern, kern }; });
  const form = (x.s.match(/\*([^*]+)\*/) || [])[1] || "";
  return { satz: x.s.replace(/\*/g, ""), woerter, form, ueb: x.u };
}
// 260: „Satz finden“ – jedes Wort einzeln; Ziel = markiertes Stück, erweitert um die Nachbarwörter, die mit ihm zusammen eine
// Form der Lösung bilden (Lösung „exciting – more exciting – the most exciting“, Satz „… the *most exciting* day …“ → the, most, exciting)
export function satzFindenWoerter(satz, antwort) {
  const norm = w => w.toLowerCase().replace(/[^\p{L}\p{N}'’]/gu, "");
  const woerter = satz.woerter.flatMap(w => w.text.split(" ").filter(Boolean).map(t => ({ text: t, ziel: w.ziel })));
  const n = woerter.map(w => norm(w.text));
  const ziele = woerter.map((w, i) => w.ziel ? i : -1).filter(i => i >= 0);
  if (ziele.length) {
    const formen = ohneHinweis(antwort || "").split(/\s[–—-]\s|[;,/|]/).map(f => f.trim().split(/\s+/).map(norm).filter(Boolean)).filter(f => f.length > 1);
    let best = null;
    for (const f of formen) for (let a = 0; a + f.length <= n.length; a++) {
      const b = a + f.length - 1;
      if (b < ziele[0] || a > ziele[ziele.length - 1]) continue;   // muss das markierte Stück berühren
      if (f.every((t, k) => n[a + k] === t) && (!best || f.length > best[1] - best[0] + 1)) best = [a, b];
    }
    if (best) for (let i = best[0]; i <= best[1]; i++) woerter[i].ziel = true;
  }
  // 585: Absicherung – ein Wort, das genau wie ein markiertes Wort oder eine einteilige Form der Lösung lautet, zählt auch
  // ohne Markierung (gleiches Wort zweimal im Satz, Satz ohne Markierung)
  const einzeln = new Set([...ohneHinweis(antwort || "").split(/\s[–—-]\s|[;,/|]/).map(f => f.trim().split(/\s+/).map(norm).filter(Boolean))
    .filter(f => f.length === 1).map(f => f[0]), ...woerter.filter(w => w.ziel).map(w => norm(w.text))].filter(Boolean));
  woerter.forEach((w, i) => { if (!w.ziel && einzeln.has(n[i])) w.passt = true; });
  return woerter;
}
// Runden-Arten: eine Ziehung startet eine Runde mit mehreren Vokabeln
export const RUNDEN_ARTEN = ["zuordnung", "memory"];
export const istRunde = m => RUNDEN_ARTEN.includes(m);
export const istMC = m => m === "mc" || m === "hoeren" || m === "artikel";   // „Hören“ = MC mit verdeckter Frage, „Artikel“ = MC mit den Artikeln
// Artikel je Sprache: Kategorien (Knöpfe) und welche Artikel dazu gehören; „l'“ u. Ä. verraten das Geschlecht nicht
export const ARTIKEL_KAT = {
  fr: { kat: ["le", "la"], map: { le: "le", un: "le", la: "la", une: "la" } },
  es: { kat: ["el", "la"], map: { el: "el", un: "el", la: "la", una: "la" } },
  it: { kat: ["il / lo", "la"], map: { il: "il / lo", lo: "il / lo", un: "il / lo", uno: "il / lo", la: "la", una: "la" } },
  pt: { kat: ["o", "a"], map: { o: "o", um: "o", a: "a", uma: "a" } },
  nl: { kat: ["de", "het"], map: { de: "de", het: "het" } },
  de: { kat: ["der", "die", "das"], map: { der: "der", die: "die", das: "das" } },
};
export function artikelInfo(wert, sprache) {
  const def = ARTIKEL_KAT[sprache];
  if (!def) return null;
  const m = ohneHinweis((wert || "").split("/")[0]).trim().match(/^(\S+)\s+(.+)$/);
  const kat = m && def.map[m[1].toLowerCase()];
  return kat ? { kat, rest: m[2], kategorien: def.kat } : null;
}
// Sprache einer Vokabel aus ihrer Liste (Index im Speicher)
export function vokSprache(vok) {
  const id = vok?._listeId;
  if (!id) return null;
  try { return (lsLesen(SK.listenIndex, []) || []).find(l => l.id === id)?.sprache || "en"; } catch { return null; }   // 257: gepuffert gelesen
}
export const modiVon = m => Array.isArray(m) ? m : [m || STANDARD_ANTWORT_MODUS];
// je Frage und Spalte: aus mehreren angehakten Antwortarten gleich verteilt eine wählen;
// Akzente nur bei Wörtern mit Akzent (und eingeschalteten Akzenten der Sprache)
// Gewichtung der Antwortarten beim Mischen (Prozent, werden auf die angehakten Arten umgerechnet);
// Zuordnung: Anteil je Ziehung (eine Ziehung startet eine Runde mit mehreren Vokabeln)
export const STANDARD_ANTWORT_GEWICHTE = { karte: 50, mc: 30, hoeren: 15, akzent: 30, tippen: 15, puzzle: 15, luecke: 15, artikel: 15, satzfinden: 20, lueckensatz: 20, satzbauen: 25, zuordnung: 5, memory: 5 };

// ── Puzzle / Lücken: gleiche Zufallsfolge je Frage (Seed), damit sich beim Neuzeichnen nichts verschiebt ──
export function zufallMitSeed(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const FESTES_ZEICHEN = /[\s'’\-.,!?;:()]/;   // bleibt stehen (keine Kachel, keine Lücke)
// Lücken: typische Stolperstellen werden bevorzugt (Akzente, Buchstabengruppen, Doppelkonsonanten, stumme Endungen);
// Anzahl wächst mit dem Score (Schwer: eine Stufe mehr); der erste Buchstabe bleibt stehen
export const LUECKEN_GRUPPEN = ["eau", "aux", "eux", "ou", "ai", "ei", "oi", "au", "eu", "ie", "ea", "ee", "oo", "ph", "th", "ch", "sh", "gh", "gn", "qu", "ck", "tion"];
export function lueckenPositionen(wort, score, schwer, seed) {
  const zufall = zufallMitSeed(seed);
  const w = wort.toLowerCase();
  const kand = [...wort].map((c, i) => i).filter(i => !FESTES_ZEICHEN.test(wort[i]) && (i > 0 || wort.length <= 2));
  if (!kand.length) return [];
  const gewicht = i => {
    let g = 1;
    if (/[àâäéèêëîïôöûùüÿçœæñßáíóú]/i.test(wort[i])) g += 5;
    if (LUECKEN_GRUPPEN.some(gr => { for (let a = Math.max(0, i - gr.length + 1); a <= i; a++) if (w.startsWith(gr, a)) return true; return false; })) g += 2;
    if (w[i] === w[i - 1] || w[i] === w[i + 1]) g += 2;
    if (i >= w.length - 3 && /(e|es|s|t|x|d|ent)$/.test(w)) g += 1;
    return g;
  };
  const anteil = (score <= 0 ? 0.2 : score <= 2 ? 0.35 : 0.5) + (schwer ? 0.1 : 0);
  const n = Math.max(1, Math.min(kand.length, Math.round(kand.length * anteil)));
  const pool = kand.map(i => [i, gewicht(i)]), gewaehlt = [];
  while (gewaehlt.length < n && pool.length) {
    let r = zufall() * pool.reduce((x, [, g]) => x + g, 0), k = 0;
    while (k < pool.length - 1 && (r -= pool[k][1]) >= 0) k++;
    gewaehlt.push(pool[k][0]); pool.splice(k, 1);
  }
  return gewaehlt.sort((a, b) => a - b);
}
export function puzzleKacheln(wort, seed) {
  const zufall = zufallMitSeed(seed);
  const k = [...wort].map((z, i) => ({ z, i })).filter(x => !FESTES_ZEICHEN.test(x.z));
  for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  return k;
}
export let ANTWORT_GEWICHTE = { ...STANDARD_ANTWORT_GEWICHTE };
export function setzeANTWORT_GEWICHTE(wert) { ANTWORT_GEWICHTE = wert; }   // die Komponente setzt den Wert neu
export const gewichtVon = m => Math.max(0, ANTWORT_GEWICHTE[m] ?? STANDARD_ANTWORT_GEWICHTE[m] ?? 0);
export function gewichtetWaehlen(kand) {
  const summe = kand.reduce((s, m) => s + gewichtVon(m), 0);
  if (summe <= 0) return kand[Math.floor(Math.random() * kand.length)];
  let r = Math.random() * summe;
  for (const m of kand) { r -= gewichtVon(m); if (r < 0) return m; }
  return kand[kand.length - 1];
}
// Richtung je Antwortart: Hören nur mit fremdsprachiger Frage, Lücken nur mit fremdsprachiger Antwort,
// Memory nur, wenn die Fremdsprache unter den Karten liegt (übrige Arten: beide Richtungen)
export function passtRichtung(m, antwortTyp, frageTyp) {
  const fremd = t => !!t && t.startsWith("E");
  if (m === "hoeren") return fremd(frageTyp);
  if (m === "luecke") return fremd(antwortTyp);
  if (m === "memory") return fremd(antwortTyp) || fremd(frageTyp);
  return true;
}
// Antwortarten, die nur mit einer Antwort in der Fremdsprache (E-Spalte) bzw. auf Deutsch Sinn ergeben
export const NUR_FREMD = ["tippen", "akzent", "puzzle", "luecke", "artikel", "satzfinden", "satzbauen", "lueckensatz"];
export const NUR_DEUTSCH = ["hoeren"];
export const modusErlaubt = (antwortTyp, m) => antwortTyp.startsWith("E") ? !NUR_DEUTSCH.includes(m) : !NUR_FREMD.includes(m);
// 592: Tastatur nur bei einzelnen Wörtern – ein Artikel, „to“ oder „se“ davor zählt nicht mit; „/“ (mehrere verlangte Teile) und
// Leerzeichen machen es zu mehreren Wörtern; bei Alternativen („;“) genügt eine (Einstellung tastaturKurz).
export function einzelnesWort(wert, sprache) {
  return alternativen(wert).some(a => {
    if (trenne(a, "/").length > 1) return !sindVerbformen(trenne(a, "/")) && trenne(a, "/").some(x => einzelnesWort(x, sprache));   // 713: ein Teil genügt
    let w = ohneHinweis(a);
    const ai = artikelInfo(w, sprache);
    if (ai) w = ai.rest.trim();
    w = w.replace(/^(?:to|se)\s+/i, "");
    return !!w && !/\s/.test(w);
  });
}
// 593: Antwortarten mit Eingabe (Tastatur bzw. Buchstaben legen) – 603: im Lernmodus nie zwei Fragen hintereinander
export const EINGABE_ARTEN = ["tippen", "puzzle", "luecke", "lueckensatz"];
export const LEGE_ARTEN = ["puzzle", "luecke"];   // aus Buchstaben gelegt
// 603: Puzzle und Lücken im Lernmodus nur bei einzelnen Vokabeln (gelegt wird die erste Alternative)
export const legenZuLang = (vok, t, r = lernRegeln()) => !!r.an && !!t && !einzelnesWort(ersterTeil(vok?.[t]?.wert), vokSprache(vok));
export const tastaturZuLang = (vok, t, r = lernRegeln()) => !!r.tastaturKurz && !!t && !einzelnesWort(vok?.[t]?.wert, vokSprache(vok));
let letzteMitTastatur = false;   // 592/593: kam in der vorigen Frage eine Eingabe-Art dran?
export function setzeLetzteTastatur(w) { letzteMitTastatur = !!w; }
// 503 Lernmodus: Antwortarten des Modus (angehakt, Vorgabe alle) – ersetzen beim Start eines Übersetzungs-Quiz die Auswahl des Quiz
// 538: Vorgabe (arten null) = alle außer Tastatur
export const LERN_ARTEN_STANDARD = MODI_REIHENFOLGE.filter(m => m !== "tippen");
export function lernArten(r = lernRegeln()) {
  const a = Array.isArray(r.arten) ? MODI_REIHENFOLGE.filter(m => r.arten.includes(m)) : LERN_ARTEN_STANDARD;
  return a.length ? a : MODI_REIHENFOLGE;
}
/** Spalten-Modi für den Quiz-Start: im Lernmodus jede Spalte mit allen Arten des Modus (nicht bei reinen Akzent-Quiz) */
// 587 Reise: Antwortart eines Abschnitts fest vorgeben (null = wie bisher). Gilt nur für den Start der Abschnitts-Abfrage.
// 589: auch eine Liste von Arten (gemischter Planet) – dann zieht jede Frage wie im Lernmodus
let reiseArtWert = null;
export function setzeReiseArt(art) { reiseArtWert = art || null; }
export const inReise = () => !!reiseArtWert;   // 713: auf der Reise dockt die Zuordnung sofort an (kein Prüfen am Ende)
/** 587: Antwortarten, mit denen der Lernmodus diese Vokabel jetzt abfragen würde (Antwortspalte t, Fragespalte frageTyp):
 *  nur wirklich mögliche (Akzente, Artikel, Beispielsätze, Richtung, Sprache) und passend zum Lernstand (leicht/mittel/Prüffrage) */
/** 713: ist die Frage fast die Antwort („das Album“ – „album“), ist eine Auswahl geschenkt – dann lieber Lücken, Puzzle oder eine andere Art */
const ohneGeschenkt = (kand, vok, t, frageTyp) => { if (!frageTyp || !kand.some(x => x === "mc" || x === "hoeren") || !fastGleich(vok?.[frageTyp]?.wert, vok?.[t]?.wert)) return kand; const l = kand.filter(x => x !== "mc" && x !== "hoeren"); return l.length ? l : kand; };
export function reiseArten(vok, t, frageTyp, arten) {
  const regeln = lernRegeln(), stufe = regeln.an ? steigendStufe(vok?.fortschritt) : null;
  const moeglich = arten.filter(x => modusErlaubt(t, x) && (x !== "tippen" || !tastaturZuLang(vok, t, regeln)) && (!LEGE_ARTEN.includes(x) || !legenZuLang(vok, t, regeln)) && (x !== "akzent" || (t.startsWith("E") && hatAkzente(vok?.[t]?.wert) && AKZENTE_FUER_LISTE(vok?._listeId)))
    && (x !== "artikel" || !!artikelInfo(vok?.[t]?.wert, vokSprache(vok))) && (!SATZ_ARTEN.includes(x) || satzArtGeht(x, vok, t)) && (!frageTyp || passtRichtung(x, t, frageTyp)));
  if (!moeglich.length) return [STANDARD_ANTWORT_MODUS];
  const k = ohneGeschenkt(stufe ? steigendKandidaten(moeglich, stufe, t, regeln, moeglich.includes("tippen"), !!eigenerSatz(vok, t)) : moeglich, vok, t, frageTyp);
  // 592/593: je Planet eine Art – ein Planet mit Eingabe-Art wären lauter Eingaben hintereinander; bleibt nur, wenn es nicht anders geht
  const ohne = k.filter(x => !EINGABE_ARTEN.includes(x));
  return regeln.an && ohne.length ? ohne : k;
}
// 590: gemischte Planeten der Reise – Grenzen für die Folge der Antwortarten über den ganzen Tag (alle Planeten zusammen):
// Tastatur und Memory nie zweimal hintereinander und höchstens reiseTagesGrenze(n) mal am Tag; keine Art öfter als 4-mal hintereinander.
// Geht es nicht anders (z. B. Prüffrage nur mit Karte), bleibt die Art. Aktiv nur während einer Abfrage auf einem gemischten Planeten.
export const REISE_FOLGE = { einmal: ["tippen", "memory"], maxGleich: 4 };
export const reiseTagesGrenze = n => Math.max(3, Math.round((n || 0) / 8));   // 3 am Tag, bei großen Tagesmengen 1 je 8 Wörter
let reiseBuch = null;   // { datum, verlauf: [arten], tag: { art: n }, grenze }
export function setzeReiseBuch(opt) {
  if (!opt) { reiseBuch = null; return; }
  const alt = lsGet(SK.reiseBuch, null), gleich = alt?.datum === opt.datum;
  reiseBuch = { datum: opt.datum, grenze: opt.grenze, verlauf: gleich ? [...(alt.verlauf || [])] : [], tag: gleich ? { ...(alt.tag || {}) } : {} };
}
export function reiseFolgeFilter(kand, buch = reiseBuch) {
  if (!buch || !kand.length) return kand;
  const v = buch.verlauf || [], letzte = v[v.length - 1], k = REISE_FOLGE.maxGleich;
  const zuOft = v.length >= k && v.slice(-k).every(x => x === letzte) ? letzte : null;
  // erst die harten Grenzen (Tastatur/Memory), dann „nicht öfter als 4-mal“ – was nicht geht, fällt weg, statt alles aufzuheben
  const hart = kand.filter(x => !(REISE_FOLGE.einmal.includes(x) && (x === letzte || (buch.tag?.[x] || 0) >= buch.grenze)));
  const f1 = hart.length ? hart : kand, f2 = f1.filter(x => x !== zuOft);
  return f2.length ? f2 : f1;
}
function merkeReiseArt(a) {
  if (!reiseBuch || !a) return;
  reiseBuch.verlauf = [...reiseBuch.verlauf, a].slice(-8); reiseBuch.tag = { ...reiseBuch.tag, [a]: (reiseBuch.tag[a] || 0) + 1 };
  lsSet(SK.reiseBuch, reiseBuch);
}
export function lernModusSpalten(spalteModus, typen, nurAkzent) {
  if (reiseArtWert) return Object.fromEntries([...new Set([...Object.keys(spalteModus || {}), ...typen])].map(t => [t, Array.isArray(reiseArtWert) ? reiseArtWert : [reiseArtWert]]));
  const r = lernRegeln();
  if (!r.an || nurAkzent) return spalteModus;
  const arten = lernArten(r);
  return Object.fromEntries([...new Set([...Object.keys(spalteModus || {}), ...typen])].map(t => [t, arten]));
}
// Stand der Vokabel: leicht (Neu/Vergessen) · mittel (Gewusst) · pruef (letzter Schritt zu „gelernt“ bzw. fällig) · null (gelernt, nicht fällig)
export const STEIGEND_LEICHT = ["mc", "hoeren", "puzzle", "artikel", "zuordnung", "memory"];
export const STEIGEND_MITTEL = ["luecke", "puzzle", "artikel", "satzfinden", "lueckensatz", "satzbauen", "akzent"];
export function steigendStufe(f) {
  const sc = f?.score;
  if (sc == null || sc <= 0) return "leicht";
  if (sc < GELERNT_SCHWELLE - 1) return "mittel";
  if (sc === GELERNT_SCHWELLE - 1 || istFaellig(f)) return "pruef";
  return null;
}
function steigendKandidaten(kand, stufe, t, regeln, tippOk = modusErlaubt(t, "tippen"), satz = false) {   // tippOk: Tastatur für dieses Wort möglich (592: nicht zu lang); satz: Vokabel ist selbst ein Satz (603: „Satz bauen“ schon am Anfang)
  if (!stufe) return kand;
  if (stufe === "pruef") {
    const tippenOk = tippOk && modusErlaubt(t, "tippen") && regeln.pruefform !== "nurkarte", nurTippen = regeln.pruefform === "tastatur" && tippenOk;   // 538: nur Karte
    const pruef = nurTippen ? ["tippen"] : tippenOk ? ["karte", "tippen"] : ["karte"];
    const k = kand.filter(x => pruef.includes(x));
    return k.length ? k : [nurTippen ? "tippen" : "karte"];
  }
  if (!regeln.leichtMittel) return kand;
  const k = kand.filter(x => (stufe === "leicht" ? STEIGEND_LEICHT : STEIGEND_MITTEL).includes(x) || (satz && x === "satzbauen"));
  return k.length ? k : kand;
}
// haupt: abgefragte Spalte – ihre Art zählt für die Reise-Folge (590); rest: so viele Fragen kommen noch (samt dieser) – 620: unter
// RUNDE_AB reicht es nicht für eine Runde (Zuordnung, Memory), dann wird gleich unter den übrigen Arten gezogen
export const RUNDE_AB = 3;
export function loeseSpaltenModusAuf(basis, vok, frageTyp, haupt, rest = RUNDE_AB) {
  if (rest < RUNDE_AB) basis = Object.fromEntries(Object.entries(basis || {}).map(([t, m]) => { const ohne = Array.isArray(m) ? m.filter(x => !istRunde(x)) : []; return [t, ohne.length ? ohne : m]; }));
  const r = {};
  const regeln = lernRegeln();
  const stufe = regeln.an ? steigendStufe(vok?.fortschritt) : null;
  const artikelOk = t => !!artikelInfo(vok?.[t]?.wert, vokSprache(vok));
  const zuLang = t => tastaturZuLang(vok, t, regeln);
  const kandidaten = (t, m) => {
    const moeglich = m.filter(x => (x !== "tippen" || !zuLang(t)) && (!LEGE_ARTEN.includes(x) || !legenZuLang(vok, t, regeln)) && (x !== "akzent" || (t.startsWith("E") && hatAkzente(vok?.[t]?.wert) && AKZENTE_FUER_LISTE(vok?._listeId))) && (x !== "artikel" || artikelOk(t)) && (!SATZ_ARTEN.includes(x) || satzArtGeht(x, vok, t)));
    let kand = frageTyp ? moeglich.filter(x => passtRichtung(x, t, frageTyp)) : moeglich;
    if (!kand.length) kand = moeglich;
    if (!kand.length) kand = m.filter(x => x !== "akzent");
    return kand;
  };
  // Runden-Arten (Zuordnung, Memory): eine Ziehung je Frage – gilt dann für alle Spalten mit dieser Art
  const mitZ = Object.entries(basis || {}).find(([, m]) => Array.isArray(m) && m.some(istRunde));
  const gezogen = mitZ && stufe !== "pruef" && (stufe !== "mittel" || !regeln.leichtMittel) ? gewichtetWaehlen(reiseFolgeFilter(kandidaten(mitZ[0], mitZ[1]))) : null;
  const zuo = istRunde(gezogen) ? gezogen : null;
  let getippt = false;   // 592/593: in dieser Frage schon eine Spalte mit Eingabe-Art
  Object.entries(basis || {}).forEach(([t, m]) => {
    if (!Array.isArray(m)) { r[t] = m; return; }
    if (zuo && m.includes(zuo)) { r[t] = zuo; return; }
    let kand = kandidaten(t, m).filter(x => !istRunde(x));
    if (!kand.length) kand = [STANDARD_ANTWORT_MODUS];
    if (stufe) kand = steigendKandidaten(kand, stufe, t, regeln, !zuLang(t), !!eigenerSatz(vok, t));
    kand = ohneGeschenkt(kand, vok, t, frageTyp);
    // 592/593, 603 im Lernmodus immer: Eingabe-Arten nie zweimal hintereinander – außer es geht nicht anders (Prüffrage „nur Tastatur“)
    if (regeln.an && (letzteMitTastatur || getippt)) { const ohne = kand.filter(x => !EINGABE_ARTEN.includes(x)); if (ohne.length) kand = ohne; }
    r[t] = gewichtetWaehlen(reiseFolgeFilter(kand));
    if (EINGABE_ARTEN.includes(r[t])) getippt = true;
  });
  // 620: Absicherung – nie eine Satz-Art ohne Beispielsatz oder „Artikel“ ohne Artikel (auch wenn sonst keine Art übrig ist, z. B. ein
  // mitgenommenes Wort auf einem Planeten mit fester Art): dann Karte
  Object.keys(r).forEach(t => { if ((SATZ_ARTEN.includes(r[t]) && !satzArtGeht(r[t], vok, t)) || (r[t] === "artikel" && !artikelOk(t))) r[t] = STANDARD_ANTWORT_MODUS; });
  // Absicherung (auch für Quiz aus Statistik, Multiquiz, nach dem Lernen): nie Deutsch eintippen, nie Hören bei fremder Antwort
  Object.keys(r).forEach(t => { if (!modusErlaubt(t, r[t])) r[t] = ["tippen", "puzzle", "luecke", "hoeren"].includes(r[t]) ? "mc" : STANDARD_ANTWORT_MODUS; });
  if (haupt) { merkeReiseArt(r[haupt]); letzteMitTastatur = Object.values(r).some(m => EINGABE_ARTEN.includes(m)); }   // 590, 592/593
  return r;
}

export function antwortStatus(klasse) {
  const st = /gelernt-blitz| richtig/.test(klasse) ? "richtig" : / falsch/.test(klasse) ? "falsch" : / aufgedeckt/.test(klasse) ? "aufgedeckt" : null;
  return st ? <span className={`antwort-status ${st}`} data-antwort-status={st} aria-label={st}><NSym name={st === "aufgedeckt" ? "aufdecken" : st}/></span> : null;
}

// ── Antwort-Varianten ──────────────────────────────────────────────────────
// Klammerhinweise und Antworten zur Wahl: logik/antworten.js (697)
export function hinweiseAus(t) { return [...(t || "").matchAll(HINWEIS_RE)].map(m => m[2].slice(1, -1).trim()).filter(Boolean); }
// Text mit dezent dargestellten Klammerhinweisen (für die Anzeige)
// 177: nach „/“ ohne Leerzeichen darf umgebrochen werden (unsichtbarer Trennpunkt)
export function umbruch(t) { return (t || "").replace(/\/(?=\S)/g, "/\u200B"); }
export function mitHinweis(t) {
  const teile = []; let last = 0;
  for (const m of (t || "").matchAll(HINWEIS_RE)) {
    const start = m.index + m[1].length;
    teile.push(t.slice(last, start), <span key={start} className="klammer-hinweis">{m[2]}</span>);
    last = start + m[2].length;
  }
  if (!teile.length) return t;
  teile.push(t.slice(last));
  return teile;
}
export function generiereVarianten(wert) {
  // (prefix)rest am Anfang, z.B. "(un)lucky"
  const matchLeading = wert.match(/^\(([^)]*?)-?\)(.*)$/);
  if (matchLeading) {
    const prefix = matchLeading[1].replace(/-$/, "");
    const rest = matchLeading[2].trim();
    return [wert, rest, prefix+rest, prefix+"-"+rest,
      `(${prefix})${rest}`, `(${prefix}-)${rest}`, `(${prefix}-) ${rest}`
    ].map(v => v.toLowerCase().trim());
  }
  // base (suffix) am Ende, z.B. "blow (out)"
  const matchTrailing = wert.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (matchTrailing) {
    const base = matchTrailing[1].trim();
    const suffix = matchTrailing[2].trim();
    return [wert, `${base} ${suffix}`, base, ohneHinweis(wert)].map(v => v.toLowerCase().trim());
  }
  return [...new Set([wert, ohneHinweis(wert)].map(v => v.toLowerCase().trim()))];
}
// iPad-Tastatur setzt typografische Apostrophe (l’école) → immer vereinheitlichen
export function normApostroph(s) { return s.replace(/[’‘ʼ`´]/g, "'"); }
export function ohneAkzente(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/æ/g, "ae");
}
// „;“ trennt gleichwertige Alternativen (eine genügt), „/“ trennt Teile, die alle verlangt werden
export const alternativen = t => trenne(t, ";");
/** erster Teil einer Antwort mit „/“ (Puzzle, Lücken: gelegt wird ein Teil) */
export const ersterTeil = t => trenne(ersteAlt(t), "/")[0] || String(t || "").trim();
export function ersteAlt(t) { return alternativen(t)[0] || String(t || "").trim(); }
// true = exakt richtig, "akzent" = nur ohne Akzente richtig (nur wenn tolerant), false = falsch; bei Alternativen genügt eine
export function istRichtigeAntwort(eingabe, wert, akzentTolerant = false) {
  const alts = alternativen(wert);
  if (alts.length < 2) return istRichtigeEinzeln(eingabe, wert, akzentTolerant);
  let ergebnis = false;
  for (const w of [wert, ...alts]) { const r = istRichtigeEinzeln(eingabe, w, akzentTolerant); if (r === true) return true; if (r) ergebnis = r; }
  return ergebnis;
}
export function istRichtigeEinzeln(eingabe, wert, akzentTolerant = false) {
  const varianten = generiereVarianten(normApostroph(wert));
  const e = normApostroph(eingabe.toLowerCase().trim());
  if (varianten.includes(e)) return true;
  // 713: bei „a/b/c“ genügt ein Teil, auch ausgeschrieben („to catch a cough“); mit Akzenten nur, wenn sie stimmen
  const teile = trenne(wert, "/"); if (teile.length > 1) { if (teile.some(t => generiereVarianten(normApostroph(t)).includes(e))) return true; if (tippFormen(wert).has(tippKlar(e))) { const buchst = s => s.normalize("NFC").match(/[à-ÿœæ]/gi)?.join("") || ""; if ([...buchst(e)].every(c => wert.toLowerCase().includes(c)) && (buchst(e) || !buchst(wert.toLowerCase()))) return true; if (akzentTolerant) return "akzent"; } }
  if (akzentTolerant && varianten.map(ohneAkzente).includes(ohneAkzente(e))) return "akzent";
  return false;
}
// Antwort-Modus, wenn für eine Spalte nichts festgelegt ist (Karte aufdecken)
export const STANDARD_ANTWORT_MODUS = "karte";
export const ANTWORT_MODUS_NAMEN = { karte: "Karte", mc: "MC", hoeren: "Hören", tippen: "Tastatur", puzzle: "Puzzle", luecke: "Lücken", artikel: "Artikel", satzfinden: "Satz finden", lueckensatz: "Lückensatz", satzbauen: "Satz bauen", akzent: "Akzente", zuordnung: "Zuordnung", memory: "Memory" };
// Abfrageart einer Quiz-Konfiguration: eigener Quiz-Fortschritt je Art
export function abfrageArtVon(modus, antwortTypen, spalteModus) {
  if (modus === "diktat") return "diktat";
  return modus === "sequenziell" && antwortTypen?.length > 0 && antwortTypen.every(t => spalteModus?.[t] === "akzent")
    ? "akzente" : "uebersetzung";
}
export const ABFRAGE_ART_NAMEN = { uebersetzung: "Übersetzung", diktat: "Diktat", akzente: "Akzente" };
// Fortschritte eines Slot-Eintrags je Art (altes Format: ein Fortschritt = Übersetzung)
export function slotSFAlle(eintrag) {
  return eintrag?.sessionFortschritte || (eintrag?.sessionFortschritt ? { uebersetzung: eintrag.sessionFortschritt } : {});
}
export function slotKonfigArt(eintrag) { return artVonKonfig(eintrag?.konfiguration); }
// Jede Konfiguration hat für Übersetzung, Diktat und Akzente eigene Einstellungen (konfiguration.arten);
// die oberste Ebene enthält die zuletzt gewählte Art (konfiguration.art). Alte Einträge: Art aus den Einstellungen.
export const QUIZ_ARTEN = ["uebersetzung", "diktat", "akzente"];
export const ART_KURZ = { uebersetzung: "Ü", diktat: "D", akzente: "A" };
export const ART_FELDER = ["quizAusgewaehlt", "quizFrageTyp", "quizAntwortTypenGeordnet", "quizInfoTypenSession", "quizSpalteModus", "quizZeigeInfo",
  "quizModus", "quizReihenfolge", "quizSchlechtesteMaxScore", "quizUnbeantwortetZuerst", "quizDiktatSpalte", "quizDiktatUebersetzung"];
export const artFelderAus = k => Object.fromEntries(ART_FELDER.filter(f => k?.[f] !== undefined).map(f => [f, k[f]]));
export function artVonKonfig(k) {
  return k?.art || abfrageArtVon(k?.quizModus || "sequenziell", k?.quizAntwortTypenGeordnet, k?.quizSpalteModus);
}
// Standard-Einstellungen einer Art für die Spalten der gewählten Listen
export function standardArtEinstellungen(art, spalten) {
  const aktiv = t => spalten ? !!spalten[t]?.aktiv : ["E1", "D1"].includes(t);
  const abfragbar = TYPEN.filter(t => !t.startsWith('i') && aktiv(t));
  const e = abfragbar.find(t => t.startsWith('E')) || abfragbar[0] || "E1";
  const d = abfragbar.find(t => t.startsWith('D')) || abfragbar.find(t => t !== e) || "";
  const basis = { quizInfoTypenSession: [], quizZeigeInfo: { i1: true, i2: true }, quizReihenfolge: STANDARD_REIHENFOLGE,
    quizSchlechtesteMaxScore: STANDARD_MAX_SCORE, quizUnbeantwortetZuerst: STANDARD_UNBEANTWORTET_ZUERST,
    quizDiktatSpalte: e, quizDiktatUebersetzung: d, quizAusgewaehlt: [e, d].filter(Boolean), quizFrageTyp: d, quizAntwortTypenGeordnet: [e] };
  if (art === "diktat") return { ...basis, quizModus: "diktat", quizSpalteModus: { [e]: "karte" } };
  return { ...basis, quizModus: "sequenziell", quizSpalteModus: { [e]: art === "akzente" ? "akzent" : "karte" } };
}
// Einstellungen passend zur Art: Akzente nur als eigene Art (kein Mischen mit Karte/Tastatur/MC)
export function artBereinigt(art, k, spalten) {
  if (art === "diktat") return { ...k, quizModus: "diktat" };
  const sm = { ...(k.quizSpalteModus || {}) };
  if (art === "akzente") {
    const antw = (k.quizAntwortTypenGeordnet || []).filter(t => t.startsWith('E'));
    if (antw.length === 0) return standardArtEinstellungen("akzente", spalten);
    antw.forEach(t => { sm[t] = "akzent"; });
    return { ...k, quizModus: "sequenziell", quizAntwortTypenGeordnet: antw, quizSpalteModus: sm };
  }
  Object.keys(sm).forEach(t => {
    if (sm[t] === "akzent") sm[t] = STANDARD_ANTWORT_MODUS;
    else if (Array.isArray(sm[t]) && !sm[t].some(x => x !== "akzent")) sm[t] = STANDARD_ANTWORT_MODUS;
  });
  return { ...k, quizModus: k.quizModus === "diktat" || !k.quizModus ? "sequenziell" : k.quizModus, quizSpalteModus: sm };
}
// Listen-Nummern zu zusammenhängenden Stücken: [1,2,3,7] → [[1,3],[7,7]]; Text „1–3, 7“
export function nrStuecke(nrs) { const r = []; nrs.forEach(n => { const l = r[r.length - 1]; if (l && n === l[1] + 1) l[1] = n; else r.push([n, n]); }); return r; }
export function nrText(nrs) { return nrStuecke(nrs).map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(", "); }
// Statistik-Gruppen in Anzeige-Reihenfolge mit Farbe (Gruppen-Balken) – 275: links nie/schlecht → rechts gelernt
// 284: Lernstand-Balken – Teile von unten nach oben, Farbe nur angedeutet zur Nachbargruppe überblendet
// (Negativ: unten tief rot, oben leicht gelb · Auf einem guten Weg: unten gelb, oben leicht türkis)
export const LERNSTAND_TEILE = {
  negativ: [["-2", sc => sc <= -4, "var(--falsch-dunkel, var(--falsch))"], ["-1", sc => sc < 0 && sc > -4, "color-mix(in srgb, var(--arbeit) 25%, var(--falsch))"]],
  arbeit: [["0", sc => sc === 0, "var(--arbeit)"], ["1", sc => sc === 1, "color-mix(in srgb, var(--gelernt) 15%, var(--arbeit))"], ["2", sc => sc === 2, "color-mix(in srgb, var(--gelernt) 30%, var(--arbeit))"]],
};
export const GRUPPE_BALKEN = [["negativ", "var(--negativ)"], ["arbeit", "var(--arbeit)"], ["gelernt", "var(--gelernt)"], ["nie", "var(--nie)"]];   // 354: nie ganz rechts
// Fortschrittsbalken im Statistik-Kopf: eigene Rollen, unabhängig vom Kreisdiagramm
export const FORTSCHRITT_BALKEN = [["negativ", "var(--fortschritt-negativ)"], ["arbeit", "var(--fortschritt-arbeit)"], ["gelernt", "var(--fortschritt-gelernt)"], ["nie", "var(--fortschritt-nie)"]];   // 354: nie abgefragt ganz rechts
// Quiz-Standard: in Paketen abfragen
export const STANDARD_SESSION_MODUS = "pakete";
// Standard-Reihenfolge: zufällig (352; vorher schlechteste zuerst), nur Score ≤ 3, unbeantwortete zuerst
export const STANDARD_REIHENFOLGE = "zufall";
export const STANDARD_MAX_SCORE = "3";
export const STANDARD_UNBEANTWORTET_ZUERST = { zufall: true, schlechteste: true, listennr: true };
// „Alle“: ein Paket mit allen Vokabeln des Quiz (Fortschritt, Fortsetzen und Auswertung bleiben) – Standard
export const PAKET_ALLE = 10000;
export const STANDARD_PAKET_GROESSE = PAKET_ALLE;
// Abfrage-Ziel-Standard: jede Vokabel wird wiederholt, bis sie 1× richtig war
export const STANDARD_ABFRAGE_ZIEL = "wiederholung";
export const AKZENT_HINWEIS = "Richtig – achte auf die Akzente.";

// Schwierigkeitsgrad: welche Regel in "Einfach" bzw. "Schwer" gilt (in den Einstellungen per Haken änderbar)
export const STUFEN_REGELN = [
  { key: "akzenteTolerant", label: "Fehlende Akzente beim Tippen gelten als richtig", sub: "z. B. ete statt été", einfach: true, schwer: false },
  { key: "aufdeckenAbzug", label: "„Lösung anzeigen“ zieht 1 Punkt ab", sub: "sonst ohne Score-Einfluss", einfach: true, schwer: true },
  { key: "falschAbzug", label: "Nicht gewusst zieht 1 Punkt ab", sub: "sonst bleibt der Score gleich – die Vokabel wird trotzdem wiederholt", einfach: false, schwer: true },
  { key: "akzentOhneMischen", label: "Akzent-Modus: auch Wörter ohne Akzent abfragen", sub: "dann muss man erkennen, dass nichts zu ändern ist", einfach: false, schwer: false },
  { key: "akzentHervorheben", label: "Akzent-Modus: Buchstaben mit Akzent hervorheben", sub: "zeigt, wo ein Akzent hingehört; Tippen auf andere Buchstaben zählt dann nicht als Fehler", einfach: true, schwer: true },
  { key: "akzentZaehler", label: "Akzent-Modus: anzeigen, wie viele Akzente noch fehlen", sub: "z. B. „Akzente 2 / 3“", einfach: true, schwer: true },
  { key: "akzentAutoUebernahme", label: "Akzent-Modus: alle Akzente richtig → automatisch übernehmen", sub: "sonst muss man „Prüfen“ antippen", einfach: true, schwer: true },
  { key: "zuordnungAbzug", label: "Zuordnung: Fehlgriff zieht 1 Punkt ab", sub: "bewertet wird die Vokabel der zuerst angetippten Karte", einfach: false, schwer: true },
  { key: "zuordnungAmEnde", label: "Zuordnung: erst am Ende prüfen", sub: "Gruppen werden farbig markiert und mit „Prüfen“ ausgewertet; sonst wird jede Karte sofort geprüft", einfach: false, schwer: true },
];
// Akzent-Modus mit Wörtern ohne Akzent: höchstens so viele (Faktor × Wörter mit Akzent) – je Stufe; "alle" = unbegrenzt
export const AKZENT_OHNE_ANTEILE = [[0.25, "¼×"], [0.5, "½×"], [1, "1×"], [2, "2×"], ["alle", "∞"]];
export function akzentOhneAnteil(einst) {
  const stufe = einst?.modus === "einfach" ? "einfach" : "schwer";
  const w = einst?.stufen?.[stufe]?.akzentOhneAnteil ?? 1;
  return w === "alle" ? null : w;
}
// Regeln der aktuell gewählten Stufe (gespeicherte Haken, sonst Standard)
// Zuordnung je Stufe: Vokabeln je Runde, Zeitmodus (aus | runde | vokabel), Sekunden je Vokabel
export const ZUORDNUNG_ZEITEN = [["aus", "aus"], ["an", "an"]];
export const ZUORDNUNG_SEKUNDEN = [3, 5, 8, 10, 15];
// Gruppenfarben ohne Rot/Grün (die stehen für falsch/richtig)
export const ZUORDNUNG_FARBEN = ["#4363d8", "#f58231", "#911eb4", "#16a5c4", "#f032e6", "#9a6324", "#000075", "#808000", "#e377c2", "#469990", "#b8860b", "#7f7f7f"];
export const ZUORDNUNG_ZEITFAKTOR = { 2: 1, 3: 1.6, 4: 2 };
// 586: Memory liegt immer als Rechteck – nur 2, 3, 4, 6 oder 8 Paare (2×2, 3×2, 4×2, 3×4, 4×4)
export const MEMORY_PAARE = [8, 6, 4, 3, 2];
/** 717: Anordnung mit den größten Karten für diesen Bildschirm (hochkant 2 × 4 statt 4 × 2); nur volle Reihen. Ergebnis { sp: Spalten, kb: Kartenbreite } */
export function memoryRaster(karten, W = 390, H = 844) {
  let b = null; for (let sp = 2; sp <= Math.max(2, karten / 2); sp++) { if (karten % sp && karten > 2) continue; const z = Math.ceil(karten / sp), kb = Math.floor(Math.min((Math.min(W, 640) - 28 - (sp - 1) * 10) / sp, (H - 204 - (z - 1) * 10) / z * 108 / 124, 170)); if (!b || kb > b.kb) b = { sp, kb }; }
  return b;
}
/** 717: so lange bleiben zwei falsche Karten offen (ms) – je mehr Text, desto länger */
export const memoryZeit = (a, b) => Math.round(Math.min(5200, 2000 + 70 * Math.max(0, String(a).length + String(b).length - 12)));
// Paare der nächsten Memory-Runde: Einstellung abgerundet auf eine passende Zahl; der Rest wird so geteilt,
// dass möglichst wenige Runden entstehen, jede mit passender Zahl (5 → 3+2, 7 → 4+3, 9 → 6+3). Einzelpaar nur bei 1.
export function memoryPaare(soll, rest) {
  if (rest <= 1) return Math.max(0, rest);
  const grenze = MEMORY_PAARE.find(p => p <= Math.min(soll || 0, 8)) || 2;
  const teile = MEMORY_PAARE.filter(p => p <= grenze);
  const min = [0];
  for (let r = 1; r <= rest; r++) min[r] = Math.min(Infinity, ...teile.filter(p => p <= r).map(p => min[r - p] + 1));
  return teile.find(p => p <= rest && min[rest - p] + 1 === min[rest]) || Math.min(rest, grenze);
}
export function zuordnungEinst(einst) {
  const stufe = einst?.modus === "einfach" ? "einfach" : "schwer";
  const st = einst?.stufen?.[stufe] || {};
  const zeit = st.zuordnungZeit ?? (stufe === "einfach" ? "aus" : "an");
  return { paare: st.zuordnungPaare ?? (stufe === "einfach" ? 5 : 7), zeit: zeit === "aus" ? "aus" : "an", sek: st.zuordnungSek ?? 8 };
}
export function stufenRegeln(einst) {
  const stufe = einst?.modus === "einfach" ? "einfach" : "schwer";
  return Object.fromEntries(STUFEN_REGELN.map(r => [r.key, einst?.stufen?.[stufe]?.[r.key] ?? r[stufe]]));
}
export const MC_FEHLKLICK_HINWEIS = "Nicht auf Anhieb gefunden – zählt als nicht gewusst.";

// ── Score-Clamp (Anzeige: −10 bis +10) ────────────────────────────────────
export function clampScore(s) { return s ?? 0; }   // 179: Grenzen stecken in der Berechnung (−6 … +6)

// Score als Symbole: 3 Kreise (bis gelernt, je richtiger Antwort) + 3 Rauten (Wiederholungs-Stufen 2–4); negativ: alle leer, erster Kreis rot umrandet
// 310: Filter-Stufen – Auswahl (grund): true = alle nicht gelernten | "abgefragt" = ohne die nie abgefragten | false = aus;
// Gelernte (gelernt): an/aus. Negative gehören zur Auswahl (sie sind immer schon abgefragt)
// 400: lf – eingeschaltete Teile von „Zu lernen“ (nie = Neu, negativ, arbeit = Auf einem guten Weg)
export const LERN_GRUPPEN_NAMEN = { nie: "Neu", negativ: "Vergessen", arbeit: "Gewusst" };   // 416: Vergessen (Score < 0), Gewusst (0 bis 2)
export const GRUPPEN_NAMEN = { nie: "Neu", negativ: "Vergessen", arbeit: "Gewusst", gelernt: "Gelernt" };
// 414: Filter-Knöpfe mit Symbolen statt Namen, überall in der Reihenfolge Negativ · Auf einem guten Weg · Gelernt (bzw. Neu)
export const FILTER_REIHE = ["nie", "negativ", "arbeit"];   // 416: Zu lernen – Neu links (grau), dann Vergessen · Gewusst
// 172: fällige Vokabeln zwischen die übrigen einstreuen – je Karte mit faelligAnteil() % eine fällige (Reihenfolge je Teil bleibt)
export const STANDARD_FAELLIG_ANTEIL = 25;   // 267
export const FAELLIG_ANTEIL_WAHL = [10, 20, 25, 30, 50, 70, 100];   // 267: aus = Schalter im Quiz
export function faelligAnteil() { const a = lsGet(SK.einstellungen, {})?.faelligAnteil; return typeof a === "number" ? a : STANDARD_FAELLIG_ANTEIL; }
export function mischeFaellige(voks, feld) {
  const f = voks.filter(v => istFaellig(v[feld])), n = voks.filter(v => !istFaellig(v[feld]));
  if (!f.length || !n.length) return voks;
  const p = Math.max(0, Math.min(100, faelligAnteil())) / 100, erg = [];
  let i = 0, j = 0;
  while (i < f.length && j < n.length) erg.push(Math.random() < p ? f[i++] : n[j++]);
  return [...erg, ...f.slice(i), ...n.slice(j)];
}
// Klassen der drei Symbole: Kreise bis 2 (negativ rot, 178), ab gelernt (3) Rauten – 252: Score 3 = drei LEERE Rauten,
// jede bestandene Stufen-Prüfung füllt eine (drei volle = Stufe 4)
function symKlassen(s) {
  if (s < 0) { const tief = s <= -4, n = tief ? -s - 3 : -s;   // 458: −1…−3 hellrot gefüllt, −4…−6 füllen sich dunkelrot
    return [0, 1, 2].map(i => `kreis${tief || i < n ? " negativ" : ""}${tief && i < n ? " tief" : ""}`); }
  if (s < GELERNT_SCHWELLE) return [0, 1, 2].map(i => `kreis${s >= i + 1 ? " voll" : ""}`);
  return [0, 1, 2].map(i => `raute${s >= GELERNT_SCHWELLE + i + 1 ? " voll" : ""}`);
}
export function scoreSymbole(score, klein = false, puls = null, n = 0) {
  const s = score ?? 0;
  const st = stufeVon(s);
  const titel = s < 0 ? `${-s} × nicht gewusst` : st ? `Gelernt, Stufe ${st} von ${MAX_STUFE}` : `${Math.max(0, s)} von ${GELERNT_SCHWELLE} bis gelernt`;
  return (
    <span className={`score-symbole${klein ? " klein" : ""}`} data-score-symbole={s} title={titel}>
      {symKlassen(s).map((k, i) => puls?.has(i)
        ? <span key={`${i}p${n}`} className={`sym ${k} puls`} data-sym-puls=""/>
        : <span key={i} className={`sym ${k}`}/>)}
    </span>
  );
}
// 252: auf der Abfragekarte skaliert das Symbol, das sich gerade ändert, kurz hoch. Der letzte Stand liegt außerhalb
// der Komponente, damit er auch hält, wenn die Symbole zwischendurch kurz nicht gezeigt werden.
// 346: Schritt zu „gelernt“ (Kreise → Rauten) als Welle: die Kreise skalieren nacheinander hoch, der letzte füllt sich dabei;
// kurz danach skalieren alle drei gemeinsam, und mit der Landung auf Größe 1 werden sie zu den drei leeren Rauten.
export const WELLE_ZUSAMMEN_MS = 640, WELLE_ENDE_MS = 960;   // ab Beginn: gemeinsames Skalieren · Rauten
let pulsStand = null;
export function ScoreSymbolePuls({ score, id }) {
  const s = score ?? 0;
  const [, neuZeichnen] = useState(0);
  let p = pulsStand;
  if (!p || p.id !== id) p = pulsStand = { id, score: s, puls: null, n: 0, zeit: 0 };
  else if (p.score !== s) {
    const alt = symKlassen(p.score), neu = symKlassen(s);
    const welle = p.score >= 0 && p.score < GELERNT_SCHWELLE && s >= GELERNT_SCHWELLE;
    p = pulsStand = { id, score: s, n: p.n + 1, zeit: Date.now(), welle, puls: new Set([0, 1, 2].filter(i => alt[i] !== neu[i])) };
  }
  const { welle, n, zeit } = p;
  useEffect(() => {   // Phasenwechsel der Welle neu zeichnen
    if (!welle) return;
    const rest = ms => setTimeout(() => neuZeichnen(x => x + 1), Math.max(0, zeit + ms - Date.now()));
    const t = [rest(WELLE_ZUSAMMEN_MS), rest(WELLE_ENDE_MS)];
    return () => t.forEach(clearTimeout);
  }, [welle, n, zeit]);
  const vergangen = Date.now() - zeit;
  if (welle && vergangen < WELLE_ENDE_MS) {
    const zusammen = vergangen >= WELLE_ZUSAMMEN_MS;
    return (
      <span className="score-symbole" data-score-symbole={s} data-welle={zusammen ? "zusammen" : "welle"} title={`Gelernt, Stufe 1 von ${MAX_STUFE}`}>
        {[0, 1, 2].map(i => zusammen
          ? <span key={`z${i}${n}`} className="sym kreis voll zusammen"/>
          : <span key={`w${i}${n}`} className={`sym kreis welle${i === 2 ? " fuellen" : " voll"}`} style={{ animationDelay: `${i * 110}ms` }}/>)}
        <GelerntSterne key={`s${n}`}/>   {/* 353: Sternenregen mit dem Zentrum über den Punkten */}
      </span>);
  }
  return scoreSymbole(s, false, !welle && p.puls && vergangen < 700 ? p.puls : null, n);
}
// Stufen als Punkte (●●○○) neben dem Score
export function stufenPunkte(score) {
  const st = stufeVon(score);
  return st ? <span className="stufen-punkte" data-stufe={st} title={`Gelernt-Stufe ${st} von ${MAX_STUFE}`}>{"●".repeat(st)}{"○".repeat(MAX_STUFE - st)}</span> : null;
}
// einmalig: Scores über 3 → 3 (Stufe 1); die höheren Stufen verdient man sich über die Wiederholungen
export function negativUmstellen() {   // 179: alte Scores unter −6 (z. B. −100) einmalig auf −6
  try { if (localStorage.getItem("vokabel_negativ_v1")) return; } catch { return; }
  (lsGet(SK.listenIndex, []) || []).forEach(({ id }) => {
    const l = lsGet(SK.liste(id));
    if (!l) return;
    let geaendert = false;
    const vokabeln = l.vokabeln.map(v => {
      const n = { ...v };
      ["fortschritt", "diktatFortschritt", "akzentFortschritt"].forEach(k => {
        if ((v[k]?.score ?? 0) < NEGATIV_MIN) { n[k] = { ...v[k], score: NEGATIV_MIN }; geaendert = true; }
      });
      return n;
    });
    if (geaendert) lsSet(SK.liste(id), { ...l, vokabeln });
  });
  try { localStorage.setItem("vokabel_negativ_v1", "1"); } catch { /* egal */ }
}
export function stufenUmstellen() {
  try { if (localStorage.getItem("vokabel_stufen_v1")) return; } catch { return; }
  (lsGet(SK.listenIndex, []) || []).forEach(({ id }) => {
    const l = lsGet(SK.liste(id));
    if (!l) return;
    let geaendert = false;
    const vokabeln = l.vokabeln.map(v => {
      const n = { ...v };
      ["fortschritt", "diktatFortschritt", "akzentFortschritt"].forEach(k => {
        if ((v[k]?.score ?? 0) > GELERNT_SCHWELLE) { n[k] = { ...v[k], score: GELERNT_SCHWELLE, stufeSeit: v[k].letzteAbfrage || new Date().toISOString() }; geaendert = true; }
      });
      return n;
    });
    if (geaendert) lsSet(SK.liste(id), { ...l, vokabeln });
  });
  try { localStorage.setItem("vokabel_stufen_v1", "1"); } catch { /* egal */ }
}

// ── Scoring ────────────────────────────────────────────────────────────────
// falschAbzug (Regel je Stufe): falsche Antwort −1, sonst bleibt der Score gleich
export function speichereScore(liste, vokId, neuFortschritt) {
  const vok = liste.vokabeln.find(v => v.id === vokId);
  const listeId = vok?._listeId || liste.id;
  const origId = vok?._origId ?? vokId;
  if (listeId && listeId !== 'combined') {
    const origListe = listeId === liste.id ? liste : lsGet(SK.liste(listeId));
    if (origListe) lsSet(SK.liste(listeId), { ...origListe, vokabeln: origListe.vokabeln.map(v => v.id === origId ? {...v, fortschritt: neuFortschritt} : v) });
  }
  return { ...liste, vokabeln: liste.vokabeln.map(v => v.id === vokId ? {...v, fortschritt: neuFortschritt} : v) };
}

// ── Diktat-Hilfsfunktionen ─────────────────────────────────────────────────
export function diktatHint(wort, aufgedeckt) {
  if (!aufgedeckt) return null;
  return wort.split('').map((ch, i) => i < aufgedeckt ? ch : '·').join(' ');
}
export function speichereDiktatScore(liste, vokId, neuFortschritt) {
  const vok = liste.vokabeln.find(v => v.id === vokId);
  const listeId = vok?._listeId || liste.id;
  const origId = vok?._origId ?? vokId;
  if (listeId && listeId !== 'combined') {
    const origListe = listeId === liste.id ? liste : lsGet(SK.liste(listeId));
    if (origListe) lsSet(SK.liste(listeId), { ...origListe, vokabeln: origListe.vokabeln.map(v => v.id === origId ? {...v, diktatFortschritt: neuFortschritt} : v) });
  }
  return { ...liste, vokabeln: liste.vokabeln.map(v => v.id === vokId ? {...v, diktatFortschritt: neuFortschritt} : v) };
}
// Akzent-Modus: eigener Score (+1 richtig, −1 falsch/aufgedeckt) wie beim Diktat
export function speichereAkzentScore(liste, vokId, neuFortschritt) {
  const vok = liste.vokabeln.find(v => v.id === vokId);
  const listeId = vok?._listeId || liste.id;
  const origId = vok?._origId ?? vokId;
  if (listeId && listeId !== 'combined') {
    const origListe = listeId === liste.id ? liste : lsGet(SK.liste(listeId));
    if (origListe) lsSet(SK.liste(listeId), { ...origListe, vokabeln: origListe.vokabeln.map(v => v.id === origId ? {...v, akzentFortschritt: neuFortschritt} : v) });
  }
  return { ...liste, vokabeln: liste.vokabeln.map(v => v.id === vokId ? {...v, akzentFortschritt: neuFortschritt} : v) };
}

// ── Akzent-Modus ───────────────────────────────────────────────────────────
// Varianten je Grundbuchstabe und Sprache; Ligaturen ersetzen zwei Buchstaben (o+e → œ)
export const AKZENT_TABELLE = {
  fr: { a:"aàâ", e:"eéèêë", i:"iîï", o:"oô", u:"uùûü", c:"cç", y:"yÿ" },
  es: { a:"aá", e:"eé", i:"ií", o:"oó", u:"uúü", n:"nñ" },
  de: { a:"aä", o:"oö", u:"uü" },
  it: { a:"aà", e:"eèé", i:"iì", o:"oòó", u:"uù" },
  pt: { a:"aáàâã", e:"eéê", i:"ií", o:"oóôõ", u:"uú", c:"cç" },
};
export const AKZENT_LIGATUREN = { fr: { oe:"œ", ae:"æ" }, de: { ss:"ß" } };
export const LIGATUR_TEILE = { "œ":"oe", "Œ":"OE", "æ":"ae", "Æ":"AE", "ß":"ss" };
export function ohneAkzent(ch) { return ch.normalize("NFD").replace(/[̀-ͯ]/g, ""); }
// Wort → Kacheln { basis, richtig }; eine Ligatur belegt zwei Kacheln (zweite: richtig "")
export function akzentKacheln(wert) {
  const kacheln = [];
  for (const ch of wert || "") {
    const teile = LIGATUR_TEILE[ch];
    if (teile) { kacheln.push({ basis: teile[0], richtig: ch }, { basis: teile[1], richtig: "" }); }
    else kacheln.push({ basis: ohneAkzent(ch) || ch, richtig: ch });
  }
  return kacheln;
}
export function hatAkzente(wert) { return akzentKacheln(wert).some(k => k.richtig !== k.basis); }
// Antwortspalten einer Vokabel: Akzent-Spalten ohne Akzent ggf. auslassen (nieLeer: lieber ungefiltert als gar nichts)
// Mehrere Antworten einer Frage-Runde immer in Spalten-Reihenfolge abfragen: E1, E2, E3, D1, …
export function nachSpaltenReihenfolge(typen) {
  return [...typen].sort((a, b) => TYPEN.indexOf(a) - TYPEN.indexOf(b));
}
// 257: Spalte nur mit „Artikel“ – Wörter ohne erkennbaren Artikel lassen sie aus (wie Akzente)
export const nurArtikel = m => m === "artikel" || (Array.isArray(m) && m.length === 1 && m[0] === "artikel");
export function antwortSpaltenFuer(vok, typen, spalteModus, ohneAkzentAuslassen, nieLeer = false) {
  typen = nachSpaltenReihenfolge(typen);
  if (!vok) return typen;
  const r = typen.filter(t => (!ohneAkzentAuslassen || spalteModus?.[t] !== "akzent" || hatAkzente(vok[t]?.wert))
    && (!nurArtikel(spalteModus?.[t]) || !!artikelInfo(vok[t]?.wert, vokSprache(vok))));
  return nieLeer && r.length === 0 ? typen : r;
}
// Auswahl-Tasten für Kachel i (leer = nicht antippbar)
export function akzentVarianten(kacheln, i, lang) {
  const sp = (lang || "fr").split("-")[0].toLowerCase();
  const tabelle = AKZENT_TABELLE[sp] || AKZENT_TABELLE.fr;
  const k = kacheln[i];
  const klein = k.basis.toLowerCase();
  const gross = k.basis !== klein;
  const anpassen = v => gross ? v.toUpperCase() : v;
  let liste = [...(tabelle[klein] || "")].map(anpassen);
  const naechste = kacheln[i + 1]?.basis.toLowerCase();
  Object.entries(AKZENT_LIGATUREN[sp] || AKZENT_LIGATUREN.fr).forEach(([paar, lig]) => {
    if (paar[0] === klein && paar[1] === naechste) liste.push(anpassen(lig));
  });
  liste = liste.filter(v => v.length === 1);
  // Zeichen außerhalb der Tabelle (z. B. Liste mit falscher Sprache) trotzdem erreichbar machen
  if (k.richtig && k.richtig !== k.basis && !liste.includes(k.richtig)) liste.push(k.richtig);
  if (liste.length > 0 && !liste.includes(k.basis)) liste.unshift(k.basis);
  return liste.length > 1 ? liste : [];
}

// ── Statistik-Art: welcher Score ausgewertet wird (Tap in die Kreismitte wechselt) ──
export const STATISTIK_ARTEN = [["uebersetzung", "Übersetzung"], ["diktat", "Diktat"], ["akzente", "Akzente"]];
// Feld des Scores je Art (an der Vokabel)
export const SCORE_FELD = { uebersetzung: "fortschritt", diktat: "diktatFortschritt", akzente: "akzentFortschritt" };
// Sicht für die Statistik: "fortschritt" ist der Score der gewählten Art; Akzente nur Vokabeln mit Akzent
// Akzente: es zählen nur Wörter mit Akzent (100 % = alle Wörter mit Akzent); dazugenommene Wörter
// ohne Akzent sind reine Übung und fließen nicht in Statistik, Lernfortschritt und Auswertung ein
// Akzente je Sprache (Einstellungen): beim Rendern gesetzt; Vokabel ohne Listen-Bezug → an
export let AKZENTE_FUER_LISTE = () => true;
export function setzeAKZENTE_FUER_LISTE(wert) { AKZENTE_FUER_LISTE = wert; }   // die Komponente setzt den Wert neu
export const hatAkzentWort = (v, listeId = null) => AKZENTE_FUER_LISTE(v?._listeId ?? listeId) && TYPEN.some(t => t.startsWith('E') && hatAkzente(v?.[t]?.wert));
// 466 (Nutzer): neue (nie abgefragte) Vokabeln in allen Vokabellisten leicht grau hinterlegt – je Abfrageart (Übersetzung/Diktat/Akzente)
export const vokNeu = (v, art) => v?.[SCORE_FELD[art] || "fortschritt"]?.score == null;
export const VOK_NEU_BG = "var(--vok-neu)";
export function statistikSicht(voks, art, listeId = null) {
  if (art === "diktat") return voks.map(v => ({ ...v, fortschritt: v.diktatFortschritt }));
  if (art === "akzente") return voks.filter(v => hatAkzentWort(v, listeId)).map(v => ({ ...v, fortschritt: v.akzentFortschritt }));
  return voks;
}
