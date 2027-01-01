// 595 Gemeinsames der Minispiele: Leinwand mit Takt und Größe, umbrechender Text, Frage-Schild, Licht, Sternenhimmel (Schlussbild: schlussbild.js, Streifen unten: paarbuehne.js).
export const SCHRIFT = "system-ui,-apple-system,'Segoe UI',sans-serif";
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export const rnd = n => Math.floor(Math.random() * n);
export const mische = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const KOPF_Y = 62, KOPF_H = 50;   // Frage-Schild unter der Kopfzeile der Reise

/** Blatt für vorgemalte Bilder: liegt im Hauptspeicher, bleibt also erhalten, wenn der Browser seinen Grafikprozess neu startet, und entlastet ihn (681) */
export function blatt() { const c = document.createElement("canvas"); c.getContext("2d", { willReadFrequently: true }); return c; }
// 694: ab dem Schlussbild malt das fertige Spiel nicht mehr mit, es ist als Bild gemerkt und blendet aus (friere)
const NICHTS = () => {}, MALEN = ["fill", "stroke", "fillRect", "strokeRect", "clearRect", "drawImage", "fillText", "strokeText"];
export const TAKT = { mittel: 16, friert: null, schaerfe: 2, n: 0 }, LEINWAENDE = new WeakSet();
/** beim Schlussbild: das fertige Spiel als Bild (es selbst malt ab dem nächsten Bild nicht mehr); null, wenn die Leinwand nicht von starteLeinwand kommt */
export function friere(g) {
  const f = TAKT.friert; if (f?.g === g) { auftauen(g); f.dran = true; return f.bild; }
  if (!LEINWAENDE.has(g)) return null;
  const c = document.createElement("canvas"); c.width = g.canvas.width; c.height = g.canvas.height; c.getContext("2d").drawImage(g.canvas, 0, 0); TAKT.friert = { g, bild: c, dran: true }; return c;
}
/** Zeit seit dem letzten Bild (ms) mitrechnen; true = das Gerät kommt nicht mit, die Leinwand soll gröber werden (2 -> 1,5 -> 1,2, gilt bis zum Neuladen der App) */
export function miss(luecke) {
  if (!(luecke > 0 && luecke < 250)) return false; TAKT.mittel += (luecke - TAKT.mittel) * .06; TAKT.n++;
  if (TAKT.n < 40 || TAKT.mittel < 25 || TAKT.schaerfe <= 1.2) return false; TAKT.schaerfe = TAKT.schaerfe > 1.5 ? 1.5 : 1.2; TAKT.n = 0; TAKT.mittel = 21; return true;
}
const auftauen = g => { for (const k of MALEN) delete g[k]; };
/** Leinwand: zeichne(dt) je Bild, groesse(W, H) bei jeder Größenänderung; stop() beendet */
export const vorBild = g => { const f = TAKT.friert?.g === g ? TAKT.friert : null; if (!f) return; if (f.dran) { f.dran = false; for (const k of MALEN) g[k] = NICHTS; } else { auftauen(g); TAKT.friert = null; } };   // ohne Schlussbild im letzten Bild: das Spiel läuft wieder
export const nachBild = g => { if (TAKT.friert?.g === g) auftauen(g); };
export function starteLeinwand(cv, { groesse, zeichne }) {
  const g = cv.getContext("2d"); let lauf = true, steht = false, alt = performance.now(), alt0 = alt; LEINWAENDE.add(g); const sofort = () => { vorBild(g); zeichne(0); nachBild(g); };
  const messen = nurSchaerfe => { if (!cv.isConnected && cv.width > 300) return; /* 718: malt nur noch für die Überblendung */ if (TAKT.friert?.g === g) { auftauen(g); TAKT.friert = null; } const dpr = Math.min(TAKT.schaerfe, window.devicePixelRatio || 1), W = cv.clientWidth || 390, H = cv.clientHeight || 780;   // 708: ohne die Vergrößerung während der Kamerafahrt
   
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); if (nurSchaerfe !== true) groesse(W, H); if (steht) sofort(); };
  messen(); addEventListener("resize", messen); cv.addEventListener("contextrestored", messen);   // 681: Grafikprozess des Browsers neu gestartet – Größe und Skalierung wiederherstellen
  const bild = jetzt => { if (!lauf) return; if (steht) { alt = alt0 = jetzt; requestAnimationFrame(bild); return; } const dt = Math.min(.05, Math.max(0, (jetzt - alt) / 1000)); const luecke = jetzt - alt0; alt0 = jetzt; if (cv.isConnected && miss(luecke) && !TAKT.friert) messen(true);
    alt = jetzt; vorBild(g); zeichne(dt); nachBild(g); requestAnimationFrame(bild); };
  return { los: () => requestAnimationFrame(bild), sofort, /** 708: stehendes Bild – es wird nichts mehr gezeichnet, bis es weitergeht */ halte: v => { steht = v; }, stop: () => { lauf = false; if (TAKT.friert?.g === g) TAKT.friert = null; removeEventListener("resize", messen); cv.removeEventListener("contextrestored", messen); } };
}
/** Klick-/Zieh-Ereignisse mit Koordinaten auf der Leinwand; Rückgabe meldet wieder ab */
export function hoereZeiger(cv, { ab, bew, los }) {
  const p = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e]; };
  const l = [["pointerdown", e => ab?.(...p(e))], ["pointermove", e => bew?.(...p(e))], ["pointerup", e => los?.(true, ...p(e))], ["pointercancel", e => los?.(false, ...p(e))]];
  l.forEach(([n, f]) => cv.addEventListener(n, f)); return () => l.forEach(([n, f]) => cv.removeEventListener(n, f));
}
/** Text mittig in ein Feld: so groß wie möglich, bricht an Leerzeichen um, bevor er zu klein wird */
export function textFeld(g, t, x, y, maxW, maxH, fs, farbe = "#fff", gewicht = 800) {
  const woerter = String(t).split(/[ \t\n]+/);   // geschütztes Leerzeichen hält Artikel und Wort zusammen
  let zeilen = [String(t)], f = fs;
  for (; f >= 8; f -= .5) {
    g.font = `${gewicht} ${f}px ${SCHRIFT}`; zeilen = [];
    for (const w of woerter) { const z = zeilen.length ? zeilen[zeilen.length - 1] + " " + w : w; if (zeilen.length && g.measureText(z).width <= maxW) zeilen[zeilen.length - 1] = z; else zeilen.push(w); }
    if (zeilen.every(z => g.measureText(z).width <= maxW) && zeilen.length * f * 1.12 <= maxH) break;
  }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe;
  zeilen.forEach((z, i) => g.fillText(z, x, y + (i - (zeilen.length - 1) / 2) * f * 1.12));
  g.textBaseline = "alphabetic"; return Math.max(...zeilen.map(z => g.measureText(z).width));
}
export function schild(g, x, y, b, h, r, fuell, rand, breite = 2) { g.fillStyle = fuell; g.strokeStyle = rand; g.lineWidth = breite; g.beginPath(); g.roundRect(x, y, b, h, r); g.fill(); g.stroke(); }
export const machSterne = n => Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: .4 + Math.random() ** 3 * 1.6, a: .25 + Math.random() * .55, ph: Math.random() * 6.3 }));
export function sterneMalen(g, W, H, liste, UHR, dampf = () => 1) { for (const s of liste) { g.globalAlpha = s.a * (.7 + .3 * Math.sin(UHR * 1.6 + s.ph)) * dampf(s.y); g.fillStyle = "#fff"; g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill(); } g.globalAlpha = 1; }

// ── Licht und Flächen ──
/** weicher Lichtfleck; c = "r,g,b" */
export function licht(g, x, y, r, c, a = 1) { if (a <= .01 || r <= 0) return; const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${c},${a})`); v.addColorStop(.45, `rgba(${c},${a * .34})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
/** Fläche b × h um 0/0 mit Schatten, Verlauf und Glanz, ohne Umriss. o: { li, c } = Leuchten in der Farbe c, schatten, glanz */
export function tafel(g, b, h, r, [f0, f1], o = {}) {
  if (o.li > .02) { g.save(); g.scale(1, Math.max(.6, h / b)); licht(g, 0, 0, b * .92, o.c || "90,255,240", o.li); g.restore(); }
  if (o.schatten !== 0) { g.fillStyle = "rgba(4,4,30,.34)"; g.beginPath(); g.roundRect(-b / 2, -h / 2 + (o.schatten || 4), b, h, r); g.fill(); }
  const v = g.createLinearGradient(-b * .4, -h / 2, b * .4, h / 2); v.addColorStop(0, f0); v.addColorStop(1, f1); g.fillStyle = v; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.fill();
  const gl = g.createLinearGradient(0, -h / 2, 0, 0); gl.addColorStop(0, `rgba(255,255,255,${o.glanz ?? .3})`); gl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gl; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.fill();
}
/** Farbton als "r,g,b" für licht() */
export const tonRgb = h => { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.62 - .38 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return `${f(0)},${f(8)},${f(4)}`; };
const SCHILD = { gut: ["#1cc9bb", "#0b8a96"], falsch: ["#ea6a82", "#a83653"], wahl: ["#f0b04a", "#b8702c"] };
/** 673 die Frage oben, in allen Spielen ohne Rand. o: { f: Verlauf passend zum Bild, text: Schriftfarbe, zustand: "gut" | "falsch" | "wahl", u: Einblenden 0..1, b: Breite, dx }. Ergebnis: Breite des Texts */
export function frageSchild(g, W, t, o = {}) {
  const u = o.u ?? 1, b = o.b || Math.min(W - 36, 360), f = SCHILD[o.zustand] || o.f || ["#f7f4ff", "#c9c2f2"], hell = !o.zustand && !o.f; g.save(); g.globalAlpha = u; g.translate(W / 2, KOPF_Y + 25 - (1 - u) * 10); tafel(g, b, 48, 14, f, { glanz: hell ? .5 : .16 });
  const br = textFeld(g, t, o.dx || 0, 1, b - (o.dx ? 62 : 34), 42, 25, o.zustand ? "#fff" : o.text || (hell ? "#1d1650" : "#fff"), 800); g.restore(); return br;
}

// ── Buchstabenspiele: andere Artikel und leicht verwechselbare Buchstaben der Sprache ──
export const ARTIKEL = { fr: [["le", "la", "l'", "les"], ["un", "une", "des"]], de: [["der", "die", "das"], ["ein", "eine"]], en: [["the", "a", "to", "an"]], es: [["el", "la", "los", "las"], ["un", "una"]],
  it: [["il", "la", "lo", "l'", "gli"], ["un", "una", "uno"]], nl: [["de", "het"]], pt: [["o", "a"], ["um", "uma"]] };
const NAH = { a: "oe", e: "ai", i: "ey", o: "au", u: "ov", y: "ij", c: "ks", s: "cz", z: "s", b: "dp", d: "bt", p: "bq", m: "n", n: "m", f: "v", v: "fw", w: "v", g: "j", j: "gi", t: "d", l: "r", r: "l", h: "n", x: "s", k: "c", q: "k" };
// Zeichen mit Akzent bzw. Umlaut gibt es nur in ihrer Sprache – ein „ê“ in einem deutschen Wort wäre sofort als falsch zu erkennen
const NAH_SPRACHE = {
  fr: { e: "éèê", é: "eèê", è: "eéê", ê: "eéè", ë: "eéè", a: "àâ", à: "aâ", â: "aà", o: "ô", ô: "o", u: "ùû", ù: "uû", û: "uù", i: "î", î: "i", ï: "iî", c: "ç", ç: "cs" },
  de: { a: "ä", ä: "ae", o: "ö", ö: "oü", u: "ü", ü: "uö", s: "ß", ß: "s" },
  es: { a: "á", á: "a", e: "é", é: "e", i: "í", í: "i", o: "ó", ó: "o", u: "ú", ú: "u", n: "ñ", ñ: "n" },
  it: { a: "à", à: "a", e: "èé", è: "eé", é: "eè", i: "ì", ì: "i", o: "ò", ò: "o", u: "ù", ù: "u" },
  pt: { a: "ãá", ã: "aá", á: "aã", â: "aã", e: "éê", é: "eê", ê: "eé", i: "í", í: "i", o: "óõ", ó: "oõ", õ: "oó", c: "ç", ç: "c" },
};
/** Verwechselbare Buchstaben zu z in dieser Sprache (klein), Akzent-Varianten zuerst; ohne Treffer null */
export function verwechselbar(z, sprache) { const k = String(z).toLowerCase(), v = (NAH_SPRACHE[sprache]?.[k] || "") + (NAH[k] || ""); return (z === k ? v : v.replace("ß", "")) || null; }   // ß gibt es nicht groß
