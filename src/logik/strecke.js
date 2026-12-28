// 587 Reise: die Tagesvokabeln als Strecke. Abschnitte nach Antwortart (je Abschnitt ein Planet), gleiche Arten gebündelt,
// Wiederholungen (gelernte, fällige Wörter) ins Raketen-Minispiel. Rein rechnend – welche Antwortart eine Vokabel bekommt,
// entscheidet wie bisher der Lernmodus (nach Lernstand gezogen) und wird hier nur übergeben.

export const RUNDEN_ARTEN = ["zuordnung", "memory"];   // bearbeiten viele Wörter auf einmal: je eigener Abschnitt, nie zwei direkt hintereinander
export const MUEDE_ARTEN = ["tippen"];                 // ermüdend: nie zwei Abschnitte direkt hintereinander
// leicht -> schwer: Erkennen, Bauen, Sätze, Abrufen
export const ART_STUFE = { mc: 1, hoeren: 1, artikel: 1, zuordnung: 1, memory: 1, puzzle: 2, luecke: 2, akzent: 2, satzfinden: 3, lueckensatz: 3, satzbauen: 3, karte: 4, tippen: 4 };
// 594: Spielstationen zwischen den Planeten – je SPIEL_JE Wörter des Tages eine, welches Minispiel, entscheidet spielstation.js (die Rakete bleibt am Ende)
export const SPIEL_ARTEN = ["labyrinth", "ballons", "kreuzwort", "katze", "tausch", "sudoku", "flagge", "rubbeln", "leitungen", "fernrohr",
  "sprung", "klingel", "domino", "planeten", "schnuppen", "wende", "mahjong"];   // 686: dazu die sieben Spiele aus der Spielhalle
export const SPIEL_JE = 25, SPIEL_RUNDEN = 1;   // 603: ein Labyrinth je Spiel
export const istSpiel = a => a?.art === "spiel";
export const STRECKE_STANDARD = { wunsch: 8, wiederholNach: 1, maxNachholen: 3, reihenfolge: "leicht", minispielMin: 3 };

/**
 * 696 Ausgleich (Wunsch des Nutzers): stehen viele Wiederholungen an und wenig Neues, kommen die wackligsten davon auf die Planeten, bis dort etwa
 * PLANETEN_ANTEIL der Wörter sind; die sichersten bleiben für den Raketenflug (knappe Zeit). sicher = Stufe, kleiner = wackliger.
 */
export const PLANETEN_ANTEIL = .4, AUSGLEICH_AB = 10, FLUG_MAX = 20;
export function ausgleich(eintraege) {
  const wdh = eintraege.filter(e => e.wdh); if (wdh.length < AUSGLEICH_AB) return eintraege;
  const fehlt = Math.round(eintraege.length * PLANETEN_ANTEIL) - (eintraege.length - wdh.length); if (fehlt < 3) return eintraege;
  const runter = new Set(wdh.map((e, i) => [e.sicher ?? 0, i, e.key]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, fehlt).map(x => x[2]));
  return eintraege.map(e => runter.has(e.key) ? { ...e, wdh: false } : e);
}
/** 696: ein langer Raketenflug wird in Etappen von höchstens etwa FLUG_MAX Wörtern geteilt (ab einem Viertel mehr); die letzte steht am Ende der Reise */
export function teileFluege(keys, max = FLUG_MAX) {
  const n = keys.length, k = n <= max * 1.25 ? 1 : Math.ceil(n / max), l = []; let p = 0;
  for (let i = 0; i < k && n; i++) { const g = Math.floor(n / k) + (i < n % k ? 1 : 0); l.push(keys.slice(p, p + g)); p += g; }
  return l;
}
/** Etappen (außer der letzten) als Stationen gleichmäßig zwischen die Planeten setzen: nie direkt vor den letzten Flug und nicht neben eine Spielstation, wenn es anders geht */
export function fuegeFluegeEin(abschnitte, etappen) {
  const l = [...abschnitte], P = () => l.map((a, i) => istSpiel(a) ? -1 : i).filter(i => i >= 0), n = etappen.length, S = P().length; if (!n || !S) return l;
  for (let j = n - 1; j >= 0; j--) {
    const pl = P(), stellen = (S > 1 ? pl.slice(0, -1) : pl).map(i => i + 1), soll = Math.max(1, Math.round((j + 1) * S / (n + 1))) - 1, hier = stellen[Math.min(soll, stellen.length - 1)];
    const strafe = i => Math.abs(stellen.indexOf(i) - soll) * 2 + (istFlug(l[i]) || istFlug(l[i - 1]) || istFlug(l[i + 1]) ? 9 : 0) + (istSpiel(l[i]) ? 1.5 : 0), wahl = [...stellen].sort((a, b) => strafe(a) - strafe(b))[0] ?? hier;
    l.splice(wahl, 0, { art: "spiel", spiel: "flug", keys: [], etappe: j + 1, woerter: etappen[j] });
  }
  return l;
}
export const istFlug = a => istSpiel(a) && a.spiel === "flug";

/** n Wörter in möglichst gleich große Abschnitte nah an der Wunschmenge (kein kleiner Rest) */
export function teileGleich(n, wunsch = STRECKE_STANDARD.wunsch) {
  if (n <= 0) return [];
  const k = Math.max(1, Math.round(n / Math.max(1, wunsch))), g = Math.floor(n / k), r = n % k;
  return Array.from({ length: k }, (_, i) => g + (i < r ? 1 : 0));
}

const istRundenArt = a => RUNDEN_ARTEN.includes(a);
const SATZ_ARTEN = ["satzfinden", "lueckensatz", "satzbauen"];
const konflikt = (a, b) => !!a && !!b && ((istRundenArt(a.art) && istRundenArt(b.art)) || (MUEDE_ARTEN.includes(a.art) && MUEDE_ARTEN.includes(b.art)));

/** Reihenfolge reparieren: steht ein Abschnitt im Konflikt mit seinem Vorgänger, rückt der nächste passende nach vorn */
function entzerre(liste) {
  const l = [...liste];
  for (let i = 1; i < l.length; i++) {
    if (!konflikt(l[i - 1], l[i])) continue;
    const j = l.findIndex((x, k) => k > i && !konflikt(l[i - 1], x) && !konflikt(x, l[i]));
    if (j > i) l.splice(i, 0, l.splice(j, 1)[0]);
  }
  return l;
}

/**
 * Strecke planen.
 * eintraege: [{ key, art, wdh, lang? }] – art = gezogene Antwortart, wdh = Wiederholung (gelernt und fällig) -> Minispiel; lang = zu lang für den Raketenflug (697)
 * Ergebnis: { abschnitte: [{ art, keys }], minispiel: { gewertet: keys, extra: keys } }
 *   extra = Tageswörter, die das Minispiel ungewertet auffüllen (unter minispielMin Wiederholungen bzw. ohne Wiederholungen)
 */
export function planeStrecke(eintraege, opt = {}) {
  const o = { ...STRECKE_STANDARD, ...opt };
  const wdh = eintraege.filter(e => e.wdh).map(e => e.key);
  const tag = eintraege.filter(e => !e.wdh);
  // gleiche Arten bündeln, in der Reihenfolge ihres ersten Auftretens
  const gruppen = new Map();
  for (const e of tag) { if (!gruppen.has(e.art)) gruppen.set(e.art, []); gruppen.get(e.art).push(e.key); }
  const stuecke = [];
  for (const [art, keys] of gruppen) { let p = 0; for (const n of teileGleich(keys.length, o.wunsch)) { stuecke.push({ art, keys: keys.slice(p, p + n) }); p += n; } }
  let abschnitte;
  if (o.reihenfolge === "gemischt") {   // abwechselnd: reihum je Art ein Abschnitt
    const reihen = [...new Set(stuecke.map(s => s.art))].map(a => stuecke.filter(s => s.art === a));
    abschnitte = [];
    while (reihen.some(r => r.length)) for (const r of reihen) if (r.length) abschnitte.push(r.shift());
  } else abschnitte = [...stuecke].sort((a, b) => (ART_STUFE[a.art] ?? 2) - (ART_STUFE[b.art] ?? 2));   // stabil: gleiche Art bleibt zusammen
  abschnitte = entzerre(abschnitte);
  // Minispiel: Wiederholungen gewertet; zu wenige -> mit Tageswörtern ungewertet auffüllen
  const fehlt = Math.max(0, o.minispielMin - wdh.length);
  const extra = fehlt ? tag.filter(e => !e.lang).map(e => e.key).slice(0, fehlt) : [];
  return { abschnitte, minispiel: { gewertet: wdh, extra } };
}

/**
 * 631: Selbstprüfung einer laufenden Reise (Wörter gelöscht oder herausgenommen, App zu ungünstiger Zeit beendet): ab dem Standort fallen
 * Wörter weg, die es nicht mehr gibt, und Planeten ohne Wörter. geht(key) = Wort abfragbar. Ohne Befund kommt dieselbe Reise zurück.
 */
export function pruefeStrecke(reise, geht) {
  if (!reise?.abschnitte) return reise;
  let neu = false; const idx = Math.max(0, Math.min(reise.idx || 0, reise.abschnitte.length)); if (idx !== reise.idx) neu = true;
  const rest = reise.abschnitte.slice(idx).map(a => { if (istSpiel(a)) return a; const keys = (a.keys || []).filter(geht); if (keys.length === a.keys?.length) return a; neu = true; return { ...a, keys }; }).filter(a => istSpiel(a) || a.keys.length || !(neu = true));
  if (!neu) return reise;
  return { ...reise, idx, abschnitte: [...reise.abschnitte.slice(0, idx), ...rest], sterne: (reise.sterne || []).map(k => k.every(x => geht(x) || !x.includes("__")) ? k : k.filter(x => geht(x) || !x.includes("__"))) };
}

/**
 * Nach einem Abschnitt: falsch beantwortete Wörter kommen im übernächsten (wiederholNach) Abschnitt wieder, in dessen Art.
 * Gibt es keinen, entsteht hinten ein Nachhol-Abschnitt (Runden-Arten werden dort zur Auswahl-Abfrage).
 * versuche: { key: bisherige Nachholversuche } – nach maxNachholen ruht das Wort bis morgen.
 * Ergebnis: { abschnitte, versuche, ruht: keys }
 */
export function nachholen(abschnitte, index, falsche, versuche = {}, opt = {}) {
  const o = { ...STRECKE_STANDARD, ...opt };
  const v = { ...versuche }, ruht = [], neu = [];
  for (const k of falsche) { const n = (v[k] || 0) + 1; if (n > o.maxNachholen) ruht.push(k); else { v[k] = n; neu.push(k); } }
  const l = abschnitte.map(a => ({ ...a, keys: [...a.keys] }));
  if (neu.length) {
    let ziel = index; for (let s = o.wiederholNach; s > 0 && ziel < l.length;) { ziel++; if (ziel < l.length && !istSpiel(l[ziel])) s--; }   // 594: Spielstationen zählen nicht
    if (ziel < l.length) l[ziel].keys.push(...neu.filter(k => !l[ziel].keys.includes(k)));
    else { const art = l[index]?.art; l.push({ art: !art || istRundenArt(art) ? "mc" : art, keys: neu, nachholen: true }); }
  }
  return { abschnitte: l, versuche: v, ruht };
}

/**
 * Antwortart je Wort festlegen, damit Abschnitte entstehen (statt jedes Wort einzeln zu ziehen):
 * je Lernstand (leicht, mittel, pruef) Stücke nah an der Wunschmenge; je Stück die Art, die die meisten seiner Wörter können –
 * bei Gleichstand eine noch nicht benutzte (Abwechslung), sonst zufällig. Wörter, die sie nicht können, nehmen ihre erste mögliche Art.
 * 603: Satz-Arten stehen schon zur Wahl, wenn etwa die Hälfte der Wörter des Stücks sie kann (sonst fielen sie wegen eines einzigen Worts ohne
 * Beispielsätze weg); die übrigen Wörter bekommen eine gemeinsame andere Art.
 * eintraege: [{ key, stufe, moeglich: [arten], wdh }] -> gleiche Einträge mit art
 */
export function waehleArten(eintraege, opt = {}) {
  const o = { ...STRECKE_STANDARD, ...opt }, zuf = o.zufall || Math.random, art = new Map(), benutzt = new Set();
  for (const st of ["leicht", "mittel", "pruef", null]) {
    const liste = eintraege.filter(e => !e.wdh && (e.stufe ?? null) === st);
    let p = 0;
    for (const n of teileGleich(liste.length, o.wunsch)) {
      const stueck = liste.slice(p, p + n); p += n;
      const zahl = new Map(); for (const e of stueck) for (const a of e.moeglich || []) if (stueck.length >= 3 || !istRundenArt(a)) zahl.set(a, (zahl.get(a) || 0) + 1);   // Memory/Zuordnung erst ab 3 Wörtern
      if (!zahl.size) continue;
      const max = Math.max(...zahl.values()), beste = [...zahl.keys()].filter(a => zahl.get(a) === max || (SATZ_ARTEN.includes(a) && zahl.get(a) >= stueck.length / 2)), frisch = beste.filter(a => !benutzt.has(a));
      const wahl = (frisch.length ? frisch : beste)[Math.floor(zuf() * (frisch.length || beste.length))];
      benutzt.add(wahl);
      const rest = stueck.filter(e => !(e.moeglich || []).includes(wahl)), sonst = beste.filter(a => a !== wahl && !istRundenArt(a) && rest.every(e => (e.moeglich || []).includes(a)));
      const ersatz = sonst[Math.floor(zuf() * sonst.length)];
      for (const e of stueck) art.set(e.key, (e.moeglich || []).includes(wahl) ? wahl : ersatz ?? (e.moeglich || [])[0]);
    }
  }
  return eintraege.map(e => ({ ...e, art: e.wdh ? "karte" : art.get(e.key) ?? (e.moeglich || [])[0] ?? "karte" }));
}

/**
 * 594: Spielstationen einfügen – je volle `je` Wörter eine, gleichmäßig zwischen die Planeten verteilt (nach den Wörtern k/(n+1)),
 * höchstens eine je Lücke, nie vor dem ersten Planeten. Das Spiel selbst wird danach passend zu den Wörtern gewählt (595).
 * Ergebnis: { abschnitte, n } – n = eingefügte Stationen
 */
export function fuegeSpieleEin(abschnitte, woerter, je = SPIEL_JE) {
  const S = abschnitte.length, soll = Math.min(Math.floor(woerter / je), S);
  if (!soll) return { abschnitte, n: 0 };
  const kum = []; let s = 0; for (const a of abschnitte) { s += a.keys.length; kum.push(s); }
  const nach = new Set();
  for (let k = 1; k <= soll; k++) {
    let i = kum.findIndex(x => x >= s * k / (soll + 1)); if (i < 0) i = S - 1;
    while (nach.has(i) && i < S - 1) i++;
    if (nach.has(i)) { i = S - 1; while (nach.has(i) && i > 0) i--; }
    nach.add(i);
  }
  const neu = []; let n = 0;
  abschnitte.forEach((a, i) => { neu.push(a); if (nach.has(i)) { neu.push({ art: "spiel", keys: [] }); n++; } });
  return { abschnitte: neu, n };
}
