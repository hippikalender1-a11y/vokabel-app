// Spielstation „Rettet die Weltraumkatze“ (Wort raten): oben die Frage, die Katze hängt an einem Seil aus sechs Strängen vor der Station.
// Buchstaben auf der Tafel antippen: Richtige fliegen an alle ihre Stellen, jeder falsche löst einen Strang und die Katze treibt weiter weg.
// Die Katze behält immer ihre Größe; das Tor geht auf, bleibt offen, solange sie draußen ist, und schließt sich hinter ihr. Drei Stationen im
// Wechsel (je Spiel eine, nie zweimal dieselbe hintereinander): Andockrohr mit Klappe, Rundtor mit Irisblende, Bodenluke.
// Wort fertig = sie wird hereingezogen und schaut aus einem Fenster; Seil gerissen = Wort wird gezeigt und kommt am Ende noch einmal.
// Kein Zeitdruck. ★ = beim ersten Versuch gerettet. Zählt im Lernstand wie eine leichte Frage.
import { ARTIKEL, KOPF_H, KOPF_Y, SCHRIFT, clamp, endeBild, hoereZeiger, lerp, machSterne, mische, punkte, rnd, schild, starteLeinwand, sterneMalen, textFeld, verwechselbar } from "./spielbau.js";

export const STRAENGE = 6, BAUARTEN = ["roehre", "iris", "luke"];
let letzteBauart = null;
// Katzen: Fell, dunkler Ton, Bauch/Schnauze, Augen, Farbe am Anzug
export const FELLE = [
  { fell: "#2b2d42", dunkel: "#1b1c2e", hell: "#4a4d6b", auge: "#7dfbd0", akzent: "#7c6bff" },   // schwarz
  { fell: "#e8924a", dunkel: "#c26b28", hell: "#ffe3c2", auge: "#8be36b", akzent: "#00c9ba", streifen: true },   // rot getigert
  { fell: "#8f98b3", dunkel: "#636c8a", hell: "#e3e8f6", auge: "#ffd35c", akzent: "#ff6fa5", streifen: true },   // grau getigert
  { fell: "#f4f1ea", dunkel: "#d2cabb", hell: "#ffffff", auge: "#6cc4ff", akzent: "#ff9f43" },   // weiß
];
const ABC = "abcdefghijlmnopqrstuvz";

/** Katzenkopf (Mitte 0/0, Radius r); sorge 0 fröhlich … 1 ängstlich, freut = Augen zu vor Freude */
export function kopfMalen(g, r, f, { sorge = 0, freut = false, blinzelt = false, blick = [0, 0] } = {}) {
  const oval = (x, y, a, b, w = 0) => { g.beginPath(); g.ellipse(x, y, a, b, w, 0, 7); g.fill(); };
  for (const m of [-1, 1]) {   // Ohren: bei Angst zur Seite gelegt
    g.save(); g.translate(m * r * .56, -r * .52); g.rotate(m * (.16 + sorge * .55)); g.lineJoin = "round";
    g.fillStyle = f.fell; g.strokeStyle = f.fell; g.lineWidth = r * .1; g.beginPath(); g.moveTo(-r * .3, r * .2); g.lineTo(0, -r * .48); g.lineTo(r * .3, r * .2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#f3a6b5"; g.beginPath(); g.moveTo(-r * .14, r * .1); g.lineTo(0, -r * .28); g.lineTo(r * .14, r * .1); g.closePath(); g.fill(); g.restore();
  }
  const v = g.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.05); v.addColorStop(0, f.hell); v.addColorStop(.35, f.fell); v.addColorStop(1, f.dunkel); g.fillStyle = v; oval(0, 0, r * .92, r * .8);
  if (f.streifen) { g.strokeStyle = f.dunkel; g.lineWidth = r * .09; g.lineCap = "round"; for (const [x, l] of [[-.2, .2], [0, .28], [.2, .2]]) { g.beginPath(); g.moveTo(x * r, -r * .72); g.lineTo(x * r * .8, -r * (.72 - l)); g.stroke(); }
    for (const m of [-1, 1]) for (const y of [.02, .2]) { g.beginPath(); g.moveTo(m * r * .86, y * r); g.lineTo(m * r * .66, (y + .03) * r); g.stroke(); } }
  g.fillStyle = f.hell; for (const m of [-1, 1]) oval(m * r * .17, r * .36, r * .25, r * .19);   // Schnauze
  for (const m of [-1, 1]) {   // Augen
    const x = m * r * .38, y = -r * .06;
    if (freut || blinzelt) { g.strokeStyle = f === FELLE[0] ? f.auge : "#2a2036"; g.lineWidth = r * .08; g.lineCap = "round"; g.beginPath(); if (freut) g.arc(x, y + r * .08, r * .18, Math.PI * 1.12, Math.PI * 1.88); else { g.moveTo(x - r * .17, y); g.lineTo(x + r * .17, y); } g.stroke(); continue; }
    g.fillStyle = "#fff"; oval(x, y, r * .25, r * (.25 + sorge * .04)); g.fillStyle = f.auge; oval(x + blick[0] * r * .05, y + blick[1] * r * .05, r * .21, r * .22);
    g.fillStyle = "#14101f"; oval(x + blick[0] * r * .08, y + blick[1] * r * .08, r * lerp(.1, .17, sorge), r * .18); g.fillStyle = "#fff"; oval(x - r * .06, y - r * .09, r * .06, r * .06);
    if (sorge > .3) { g.strokeStyle = f.dunkel; g.lineWidth = r * .07; g.lineCap = "round"; g.beginPath(); g.moveTo(x - m * r * .17, y - r * (.3 + sorge * .12)); g.lineTo(x + m * r * .2, y - r * .3); g.stroke(); }
  }
  g.fillStyle = "#f0839a"; g.beginPath(); g.moveTo(-r * .09, r * .2); g.lineTo(r * .09, r * .2); g.quadraticCurveTo(0, r * .34, -r * .09, r * .2); g.fill();
  g.strokeStyle = "#3a2836"; g.lineWidth = r * .05; g.lineCap = "round"; g.beginPath();
  if (sorge > .75) { g.fillStyle = "#6b2c3e"; g.ellipse(0, r * .46, r * .11, r * .13, 0, 0, 7); g.fill(); }
  else if (sorge > .4) { g.moveTo(-r * .16, r * .47); g.quadraticCurveTo(-r * .08, r * .38, 0, r * .45); g.quadraticCurveTo(r * .08, r * .52, r * .16, r * .43); g.stroke(); }
  else { g.moveTo(0, r * .28); g.lineTo(0, r * .36); g.moveTo(-r * .2, r * .34); g.quadraticCurveTo(-r * .1, r * .5, 0, r * .36); g.quadraticCurveTo(r * .1, r * .5, r * .2, r * .34); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.65)"; g.lineWidth = r * .028; for (const m of [-1, 1]) for (const w of [-.12, .06, .24]) { g.beginPath(); g.moveTo(m * r * .42, r * (.32 + w * .3)); g.lineTo(m * r * .86, r * (.3 + w)); g.stroke(); }
}
/** Katze im Raumanzug; r = Helmradius, Mitte des Helms bei 0/0 */
export function katzeMalen(g, r, f, o) {
  const t = o.t, weiss = (x, y, h) => { const v = g.createLinearGradient(x - r * .5, y, x + r * .7, y + h); v.addColorStop(0, "#ffffff"); v.addColorStop(1, "#a9b3d6"); return v; };
  const glied = (x0, y0, x1, y1, x2, y2, b, ende) => { g.lineCap = g.lineJoin = "round"; for (const [farbe, br] of [["#7d88b3", b + r * .07], ["#e9edfb", b]]) { g.strokeStyle = farbe; g.lineWidth = br; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); } g.fillStyle = ende; g.beginPath(); g.arc(x2, y2, b * .6, 0, 7); g.fill(); };
  const zap = o.sorge * Math.sin(t * 9) * .2;
  // Schwanz (im Anzug, Spitze aus Fell), Rucksack, Beine
  const sw = Math.sin(t * 2.1) * .35; glied(r * .3, r * 1.95, r * 1.5, r * 2.3, r * (1.55 + sw * .3), r * (1.2 + sw), r * .2, f.fell);
  g.fillStyle = "#6a75a3"; g.beginPath(); g.roundRect(-r * .92, r * .85, r * 1.84, r * 1.05, r * .3); g.fill();
  glied(-r * .32, r * 2, -r * .45, r * 2.35, -r * (.4 + zap), r * (2.68 + Math.sin(t * 1.7) * .06), r * .38, f.akzent); glied(r * .32, r * 2, r * .42, r * 2.35, r * (.42 - zap), r * (2.6 + Math.cos(t * 1.7) * .06), r * .38, f.akzent);
  g.fillStyle = weiss(0, r * .8, r * 1.4); g.beginPath(); g.ellipse(0, r * 1.45, r * .78, r * .82, 0, 0, 7); g.fill(); g.strokeStyle = "#7d88b3"; g.lineWidth = r * .04; g.stroke();
  g.strokeStyle = f.akzent; g.lineWidth = r * .13; g.beginPath(); g.ellipse(0, r * 1.5, r * .76, r * .36, 0, .25, Math.PI - .25); g.stroke();
  g.fillStyle = "#3a4374"; g.beginPath(); g.roundRect(-r * .27, r * 1.1, r * .54, r * .36, r * .08); g.fill(); [["#ff7b8f", -.14], ["#ffd76a", 0], ["#00e5d4", .14]].forEach(([c, x], i) => { g.globalAlpha = Math.sin(t * 3 + i * 2) > -.2 ? 1 : .35; g.fillStyle = c; g.beginPath(); g.arc(x * r, r * 1.28, r * .05, 0, 7); g.fill(); }); g.globalAlpha = 1;
  // Arme: links am Seil, rechts winkt
  if (o.haelt === "oben") glied(-r * .62, r * 1.2, -r * 1.55, r * .75, -r * 1.22, -r * .5, r * .3, f.akzent); else if (o.haelt) glied(-r * .62, r * 1.2, -r * 1.05, r * 1.35, -r * 1.12, r * 1.02, r * .3, f.akzent); else glied(-r * .62, r * 1.2, -r * 1.15, r * 1.2, -r * 1.2, r * (.72 + Math.sin(t * 8) * .12), r * .3, f.akzent);
  const wi = o.winkt ? Math.sin(t * 9) * .22 : Math.sin(t * 1.4) * .06; glied(r * .62, r * 1.2, r * 1.1, r * 1.25, r * (1.16 + wi), r * (o.winkt ? .72 : 1.5 - o.sorge * .75), r * .3, f.akzent);
  // Helm mit Kopf
  g.fillStyle = weiss(0, -r, r * 2); g.beginPath(); g.arc(0, 0, r * 1.12, 0, 7); g.fill(); g.strokeStyle = "#7d88b3"; g.lineWidth = r * .04; g.stroke();
  const gl = g.createRadialGradient(0, r * .2, r * .2, 0, 0, r); gl.addColorStop(0, "#2d3b86"); gl.addColorStop(1, "#131a4a"); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.translate(0, r * .17); kopfMalen(g, r * .84, f, o); g.restore();
  const gz = g.createLinearGradient(-r, -r, r, r); gz.addColorStop(0, "rgba(190,220,255,.34)"); gz.addColorStop(.45, "rgba(190,220,255,.02)"); gz.addColorStop(1, "rgba(120,200,255,.16)"); g.fillStyle = gz; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = r * .075; g.lineCap = "round"; g.beginPath(); g.arc(0, 0, r * .84, Math.PI * 1.1, Math.PI * 1.32); g.stroke(); g.beginPath(); g.arc(0, 0, r * .84, Math.PI * 1.38, Math.PI * 1.41); g.stroke();
}

/**
 * inhalt: { woerter: [{ frage, art, wort, sprache }] } – wie bei den Luftballons
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteKatze(cv, { woerter }, cb = {}) {
  let bauart = letzteBauart = mische(BAUARTEN.filter(x => x !== letzteBauart))[0];
  const g = cv.getContext("2d"), HSTERNE = machSterne(150), folge = woerter.map((w, i) => ({ ...w, fell: i % FELLE.length, nochmal: false })), gerettet = [], ergebnis = [];
  let W = 390, H = 800, UHR = 0, nr = 0, sterne = 0, fehlerGes = 0, S = null, ende = null, beendet = false;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne, fehler: fehlerGes, ergebnis }); };

  function neuesWort() {
    const { art, wort, sprache } = folge[nr], felder = [...(art ? [art] : []), ...wort].map((z, i) => ({ z, artikel: !!art && !i, da: null, res: false }));
    // Tafel: Artikel zuerst, dann Buchstaben nach dem Alphabet – die des Worts, verwechselbare und einige andere
    const richtig = [...new Set([...wort])], gross = z => z !== z.toLowerCase(), extra = [];
    const soll = Math.min(18, Math.max(12, richtig.length + 6));
    for (let k = 0; k < 200 && richtig.length + extra.length < soll; k++) { const b = richtig[rnd(richtig.length)], v = verwechselbar(b, sprache); let z = extra.length < 5 && v && k < 60 ? v[rnd(v.length)] : ABC[rnd(ABC.length)]; if (gross(b)) z = z.toUpperCase(); if (!richtig.includes(z) && !extra.includes(z)) extra.push(z); }
    const artikel = art ? [...new Set([art, ...((ARTIKEL[sprache] || []).find(l => l.includes(art.toLowerCase())) || []).filter(a => a !== art.toLowerCase()).slice(0, 3)])].sort() : [];
    S = { ...folge[nr], felder, tafel: [...artikel.map(z => ({ z, artikel: true })), ...[...richtig, ...extra].sort((a, b) => a.localeCompare(b, "fr")).map(z => ({ z }))].map(q => ({ ...q, zustand: "" })),
      fehler: 0, weit: 0, risse: [], fluege: [], funken: [], ausgang: null, beginn: UHR, zuletztGut: -9, zuletztFalsch: -9 };
  }
  const gerissen = () => S.fehler >= STRAENGE;
  function tippe(i) {
    const q = S.tafel[i]; if (!q || q.zustand || S.ausgang) return;
    const treffer = S.felder.map((f, j) => !f.res && f.z === q.z && f.artikel === !!q.artikel ? j : -1).filter(j => j >= 0), p = tafelPlaetze()[i];
    if (treffer.length) { q.zustand = "gut"; S.zuletztGut = UHR; treffer.forEach((j, k) => { S.felder[j].res = true; S.fluege.push({ z: q.z, x0: p.x, y0: p.y, j, t: UHR + k * .08, d: .42 }); });
      if (S.felder.every(f => f.res)) S.ausgang = { gut: true, t: UHR + .42 + treffer.length * .08 }; }
    else { q.zustand = "falsch"; S.risse.push({ k: STRAENGE - 1 - S.fehler, t: UHR }); S.fehler++; fehlerGes++; S.zuletztFalsch = UHR; if (gerissen()) S.ausgang = { gut: false, t: UHR + .25 }; }
  }
  const AUS_GUT = 3.3, AUS_WEG = 3.9, REIN = 1.25;   // REIN: Dauer des Hereinziehens
  function schritt(dt) {
    if (ende || !S) return;
    S.weit += (S.fehler / STRAENGE - S.weit) * clamp(dt * 2.5);
    for (const f of S.fluege) if (UHR - f.t >= f.d && !S.felder[f.j].da) S.felder[f.j].da = UHR;
    S.fluege = S.fluege.filter(f => UHR - f.t < f.d); S.funken = S.funken.filter(f => UHR - f.t < 1);
    const a = S.ausgang; if (!a || UHR < a.t) return; const u = UHR - a.t;
    if (a.gut && u > .3 + REIN + .35 && !a.drin) { a.drin = UHR; gerettet.push(S.fell); if (!S.nochmal) { sterne++; ergebnis.push({ key: S.key, ok: S.fehler < 3 ? true : null }); } const s = szene(); for (let k = 0; k < 26; k++) { const w = Math.random() * 6.28, v = 40 + Math.random() * 130; S.funken.push({ x: s.anker[0], y: s.anker[1], vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: UHR, h: k % 3 }); } }
    if (u > (a.gut ? AUS_GUT : AUS_WEG)) { if (!a.gut && !S.nochmal) ergebnis.push({ key: S.key, ok: false }), folge.push({ ...folge[nr], nochmal: true }); nr++; if (nr >= folge.length) ende = { t: UHR }; else neuesWort(); }
  }

  // ---------- Maße ----------
  function masse() {
    const n = S.tafel.length, l = 7, je = W > 600 ? 9 : 6, br = q => q.artikel ? 1.25 : 1, reihen = []; let akt = [], b = 0;
    S.tafel.forEach((q, i) => { if (akt.length && (b + br(q) > je + .3 || (!q.artikel && S.tafel[i - 1]?.artikel))) { reihen.push(akt); akt = []; b = 0; } akt.push(i); b += br(q); }); if (akt.length) reihen.push(akt);
    const gr = Math.min(W > 600 ? 56 : 47, (W - 24 - l * (je - 1)) / je, (H * .3) / reihen.length - l), tafelH = Math.max(3, reihen.length) * (gr + l), tafelY = H - 22 - tafelH, leer = Math.max(0, 3 - reihen.length) * (gr + l) / 2, zeileH = 44, zeileY = tafelY - 18 - zeileH;
    return { n, l, reihen, br, gr, leer, tafelY, zeileH, zeileY, oben: KOPF_Y + KOPF_H + 22 };
  }
  function tafelPlaetze(m = masse()) { const p = []; m.reihen.forEach((re, z) => { const b = re.reduce((s, i) => s + m.gr * m.br(S.tafel[i]), 0) + m.l * (re.length - 1); let x = W / 2 - b / 2; for (const i of re) { const w = m.gr * m.br(S.tafel[i]); p[i] = { x: x + w / 2, y: m.tafelY + m.leer + z * (m.gr + m.l) + m.gr / 2, b: w, h: m.gr }; x += w + m.l; } }); return p; }
  function feldPlaetze(m = masse()) { const l = 5, n = S.felder.reduce((s, f) => s + (f.artikel ? 1.45 : 1), 0), al = S.felder[0].artikel ? 8 : 0, b = Math.min(W > 600 ? 50 : 40, (W - 26 - l * (S.felder.length - 1) - al) / n); let x = (W - (n * b + l * (S.felder.length - 1) + al)) / 2;
    return S.felder.map(f => { const bw = b * (f.artikel ? 1.45 : 1), r = { x: x + bw / 2, y: m.zeileY + m.zeileH / 2, b: bw, h: m.zeileH }; x += bw + l + (f.artikel ? 8 : 0); return r; }); }
  // Bühne zwischen Kopf und Lösungszeile. Die Katze hat immer dieselbe Größe, das Tor ist größer als sie (Katze: 4,05 r hoch, 3,3 r breit).
  // drin = Platz in der Station (verdeckt bzw. hinter dem geschlossenen Tor), nah/fern = am heilen bzw. fast gerissenen Seil, anker = Seil an der Station
  function szene(m = masse()) {
    const y0 = m.oben, h = m.zeileY - 14 - y0, my = y0 + h * .5;
    if (bauart === "luke") {   // Station oben über die ganze Breite, Klappen am Boden: die Katze wird heruntergelassen
      const r = clamp(Math.min(h / 11.4, W / 9.5), 18, 54), ub = y0 + h * .29, cx = W / 2;
      return { r, y0, h, ub, cx, halb: r * 2.5, anker: [cx - r * .32, ub - r * .3], drin: [cx + r * .9, ub - r * 3.3], nah: [cx + r * .9, ub + r * 2], fern: [cx + r * .9, y0 + h - r * 2.95], fr: Math.min(r * .82, W * .072), fenster: [.115, .29, .71, .885].map(q => [W * q, y0 + h * .125]) };
    }
    const r = clamp(Math.min(h / 9.6, W / 10.8), 18, 54);
    if (bauart === "iris") {   // großes rundes Tor in der Wand, öffnet sich wie eine Blende
      const ri = r * 2.4, cx = ri + r * .35, bx = cx + ri + r * .42, fr = Math.min(r * .82, (h - 2 * ri) * .19), fy = (h - 2 * ri) / 4;
      return { r, y0, h, my, ri, cx, bx, anker: [cx - r * .2, my + r * .7], drin: [cx - r * .15, my - r * .85], nah: [bx + r * 1.15, my - r * 1.5], fern: [W - r * 2.05, my - r * .6], fr, fenster: [[cx - ri * .48, y0 + fy], [cx + ri * .48, y0 + fy], [cx - ri * .48, y0 + h - fy], [cx + ri * .48, y0 + h - fy]] };
    }
    const bx = W * .22, tx = bx + r * 1.15, th = r * 2.45, o = my - th - r * .16, fr = Math.min(r * .78, bx * .33, (o - y0) * .19);   // Röhre: Andockrohr nach rechts, man schaut schräg in die Öffnung
    return { r, y0, h, my, bx, tx, th, tb: r * .62, anker: [tx - r * .1, my + r * .35], drin: [tx - r * 2.75, my - r * .85], nah: [tx + r * 2.15, my - r * 1.1], fern: [W - r * 2.05, my - r * .35], fr, fenster: [[bx * .46, y0 + (o - y0) * .28], [bx * .46, y0 + (o - y0) * .76], [bx * .46, 2 * my - y0 - (o - y0) * .76], [bx * .46, 2 * my - y0 - (o - y0) * .28]] };
  }
  const weich = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  /** Tor offen 0..1 und wie weit die Katze draußen ist 0..1 */
  function lage() {
    const t = UHR - S.beginn, a = S.ausgang, u = a ? UHR - a.t : -1;
    let auf = weich(t / .55), raus = weich((t - .4) / 1.15);
    if (a?.gut && u > 0) { raus = 1 - weich((u - .3) / REIN); auf = 1 - weich((u - .25 - REIN) / .4); }
    if (a && !a.gut && u > .9) auf = 1 - weich((u - .9) / .7);
    return { auf, raus, weg: !!a?.drin };
  }

  // ---------- Zeichnen ----------
  function hintergrund() {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#070a26"); bg.addColorStop(.6, "#17164c"); bg.addColorStop(1, "#0e0f36"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (const [x, y, f, r] of [[.85, .22, "124,90,255", .8], [.2, .55, "0,170,200", .6]]) { const n = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r); n.addColorStop(0, `rgba(${f},.17)`); n.addColorStop(1, `rgba(${f},0)`); g.fillStyle = n; g.fillRect(0, 0, W, H); }
    sterneMalen(g, W, H, HSTERNE, UHR);
  }
  const rumpf = (y0, y1, x0 = 0, x1 = 0) => { const v = g.createLinearGradient(x0, y0, x1, y1); v.addColorStop(0, "#c9d2ef"); v.addColorStop(.14, "#919cc8"); v.addColorStop(.58, "#59639a"); v.addColorStop(1, "#2c3361"); return v; };
  const naht = (...l) => { g.strokeStyle = "rgba(20,26,66,.38)"; g.lineWidth = 1.4; for (const [x0, y0, x1, y1] of l) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
  function lampen(p) { const an = STRAENGE - S.fehler; p.forEach(([x, y], i) => { const hell = i < an; g.fillStyle = "#262d5c"; g.beginPath(); g.arc(x, y, 5.4, 0, 7); g.fill(); g.fillStyle = hell ? (an <= 2 ? "#ff8f6b" : "#7dfbd0") : "#39427a"; if (hell) { g.shadowColor = g.fillStyle; g.shadowBlur = 7; } g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.shadowBlur = 0; }); }
  function fenster(s) {   // gerettete Katzen schauen heraus
    const fr = s.fr; s.fenster.forEach(([x, y], i) => { const da = gerettet[i] != null; g.fillStyle = "#39427a"; g.beginPath(); g.arc(x, y, fr * 1.2, 0, 7); g.fill();
      const w = g.createRadialGradient(x, y - fr * .3, 0, x, y, fr); w.addColorStop(0, da ? "#fff1c0" : "#1c2459"); w.addColorStop(1, da ? "#ffbf58" : "#0d1238"); g.fillStyle = w; if (da) { g.shadowColor = "rgba(255,205,100,.7)"; g.shadowBlur = 12; } g.beginPath(); g.arc(x, y, fr, 0, 7); g.fill(); g.shadowBlur = 0;
      if (da) { g.save(); g.beginPath(); g.arc(x, y, fr, 0, 7); g.clip(); g.translate(x, y + fr * .28 + Math.sin(UHR * 1.5 + i) * fr * .05); kopfMalen(g, fr * .84, FELLE[gerettet[i]], { blinzelt: (UHR + i * 1.3) % 4 < .13, blick: bauart === "luke" ? [i < 2 ? .5 : -.5, .8] : [.7, i < 2 ? .4 : -.4] }); g.restore(); }
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, fr * .8, Math.PI * 1.1, Math.PI * 1.4); g.stroke(); });
  }
  // Inneres der Schleuse: dunkler Gang aus Ringen, weit hinten ein schwacher warmer Schein; (dx, dy) = wohin der Gang flieht, je Ring
  function tunnel(x, y, a, b, dx, dy) {
    g.save(); g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.clip(); g.fillStyle = "#1d2450"; g.fillRect(x - a, y - b, a * 2, b * 2);
    ["#181e46", "#13183b", "#0f1330", "#0b0e26"].forEach((f, i) => { const k = 1 - (i + 1) * .19; g.fillStyle = f; g.strokeStyle = "rgba(150,165,225,.16)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x + dx * (i + 1), y + dy * (i + 1), a * k, b * k, 0, 0, 7); g.fill(); g.stroke(); });
    const mx = x + dx * 4, my = y + dy * 4, gl = g.createRadialGradient(0, 0, 0, 0, 0, b * .8), puls = .9 + .1 * Math.sin(UHR * 1.3); gl.addColorStop(0, `rgba(255,190,110,${.34 * puls})`); gl.addColorStop(.45, `rgba(255,170,90,${.12 * puls})`); gl.addColorStop(1, "rgba(255,170,90,0)");
    g.translate(mx, my); g.scale(a / b, 1); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, b * .8, 0, 7); g.fill(); g.restore();
  }
  // runder Deckel mit Scharnier oben am Rohr: zu = liegt auf der Öffnung, offen = nach vorn oben aufgeklappt; man sieht dann seine Innenseite
  function klappe(s, auf) {
    const { tx, my, th, tb, r } = s, w = auf * 2.25, sx = tx + r * .06, sy = my - th - r * .1, rx = Math.sin(w), ry = Math.cos(w), L = th + r * .1, mx = sx + rx * L, m = sy + ry * L, b = (tb + r * .1) * lerp(1, .5, auf), a = Math.atan2(ry, rx) - Math.PI / 2;
    if (auf > .05) { g.strokeStyle = "#7c86ad"; g.lineWidth = r * .11; g.lineCap = "round"; g.beginPath(); g.moveTo(tx - r * .75, sy + r * .1); g.lineTo(sx + rx * L * .62, sy + ry * L * .62); g.stroke(); }   // Hebel
    g.save(); g.translate(mx, m); g.rotate(a); const d = r * .2;
    g.fillStyle = "#39427a"; g.beginPath(); g.ellipse(d * (auf < .5 ? -.4 : .9), 0, b, L, 0, 0, 7); g.fill();
    const v = g.createLinearGradient(0, -L, 0, L); v.addColorStop(0, "#b9c3e6"); v.addColorStop(1, "#6b75ab"); g.fillStyle = v; g.beginPath(); g.ellipse(0, 0, b, L, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(232,238,255,.8)"; g.lineWidth = 1.8; g.stroke();
    g.strokeStyle = "rgba(20,26,66,.4)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, b * .72, L * .76, 0, 0, 7); g.stroke(); g.fillStyle = "#ffd76a"; g.beginPath(); g.roundRect(-b * .5, -r * .1, b, r * .2, 3); g.fill();   // Griff
    g.restore(); g.fillStyle = "#4c568c"; g.beginPath(); g.arc(sx, sy, r * .17, 0, 7); g.fill(); g.strokeStyle = "rgba(232,238,255,.6)"; g.lineWidth = 1.3; g.stroke();
  }
  const STATION = {
    // Andockrohr: Öffnung schräg von vorn; die Katze schwebt aus dem Rohr, das Rohr verdeckt sie bis zum Rand
    roehre: {
      hinten(s, l) { const { tx, my, th, tb, r } = s;
        g.fillStyle = "#3a437b"; g.beginPath(); g.ellipse(tx, my, tb + r * .16, th + r * .16, 0, 0, 7); g.fill();
        tunnel(tx, my, tb, th, -r * .2, 0); g.strokeStyle = `rgba(255,205,130,${.35 * l.auf})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(tx, my, tb, th, 0, 0, 7); g.stroke(); },
      clip(s) { g.beginPath(); g.ellipse(s.tx, s.my, s.tb, s.th, 0, Math.PI / 2, Math.PI * 1.5); g.lineTo(W + 80, -200); g.lineTo(W + 80, H + 200); g.lineTo(s.tx, H + 200); g.closePath(); g.clip(); },
      vorn(s, l) { const { tx, my, th, tb, r, bx, y0, h } = s, o = my - th - r * .16, u = my + th + r * .16;
        // Rohrmantel links der Öffnung, dahinter der Rumpf
        g.fillStyle = rumpf(o, u); g.beginPath(); g.moveTo(bx - 14, o + r * .2); g.lineTo(tx, o); g.ellipse(tx, my, tb + r * .16, th + r * .16, 0, Math.PI * 1.5, Math.PI / 2, true); g.lineTo(bx - 14, u - r * .2); g.closePath(); g.fill();
        g.strokeStyle = "rgba(232,238,255,.75)"; g.lineWidth = 2; g.beginPath(); g.ellipse(tx, my, tb + r * .16, th + r * .16, 0, Math.PI * .5, Math.PI * 1.5); g.stroke();
        g.strokeStyle = "rgba(20,26,66,.3)"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(tx - r * .42, my, tb + r * .1, th + r * .1, 0, Math.PI * .52, Math.PI * 1.48); g.stroke();
        g.fillStyle = rumpf(y0, y0 + h); g.beginPath(); g.roundRect(-30, y0, bx + 30, h, 22); g.fill(); g.strokeStyle = "rgba(225,232,255,.5)"; g.lineWidth = 1.5; g.stroke(); naht([0, o + 2, bx, o + 2], [0, u - 2, bx, u - 2]);
        klappe(s, l.auf); lampen(Array.from({ length: STRAENGE }, (_, i) => [bx - 13, my + (i - 2.5) * r * .5])); fenster(s); },
    },
    // Irisblende in der Wand: die Katze wartet dahinter, die Lamellen gehen auf, sie schwebt vor die Wand
    iris: {
      hinten(s, l) { const { cx, my, ri, r, bx, y0, h } = s;
        g.fillStyle = rumpf(y0, y0 + h); g.beginPath(); g.roundRect(-30, y0, bx + 30, h, 30); g.fill(); g.strokeStyle = "rgba(225,232,255,.5)"; g.lineWidth = 1.5; g.stroke(); naht([0, my - ri - r * .5, bx, my - ri - r * .5], [0, my + ri + r * .5, bx, my + ri + r * .5]);
        g.fillStyle = "#39427a"; g.beginPath(); g.arc(cx, my, ri + r * .26, 0, 7); g.fill(); g.strokeStyle = "rgba(232,238,255,.6)"; g.lineWidth = 1.6; g.stroke();
        tunnel(cx, my, ri, ri, 0, -r * .12); g.strokeStyle = `rgba(255,205,130,${.35 * l.auf})`; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, my, ri, 0, 7); g.stroke();
        lampen(Array.from({ length: STRAENGE }, (_, i) => { const w = Math.PI * (.5 + (i - 2.5) * .07); return [cx + Math.cos(w) * (ri + r * .13), my + Math.sin(w) * (ri + r * .13)]; })); fenster(s); },
      clip(s, l) { if (l.raus < .02) { g.beginPath(); g.arc(s.cx, s.my, s.ri, 0, 7); g.clip(); } },
      vorn(s, l) { if (l.auf >= 1) return; const { cx, my, ri } = s, n = 8, a = ri * 1.09 * l.auf, dreh = l.auf * 1.1, eck = k => { const w = k / n * 2 * Math.PI + dreh; return [cx + Math.cos(w) * a, my + Math.sin(w) * a]; };
        g.save(); g.beginPath(); g.arc(cx, my, ri, 0, 7); g.clip();
        for (let k = 0; k < n; k++) { const [x0, y0] = eck(k), [x1, y1] = eck(k + 1), w0 = k / n * 2 * Math.PI + dreh + .95, w1 = w0 + 2 * Math.PI / n, R = ri * 1.5; g.fillStyle = k % 2 ? "#7d88b8" : "#98a3cf"; g.strokeStyle = "rgba(20,26,66,.55)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(cx + Math.cos(w0) * R, my + Math.sin(w0) * R); g.lineTo(cx + Math.cos(w1) * R, my + Math.sin(w1) * R); g.lineTo(x1, y1); g.closePath(); g.fill(); g.stroke(); }
        g.restore(); },
      schatten: true,
    },
    // Bodenluke: die Klappen schwingen auf, die Katze wird am Seil aus dem Rumpf heruntergelassen
    luke: {
      hinten(s, l) { const { cx, ub, halb, r } = s, t = ub + r * 5.6, v = g.createLinearGradient(0, ub, 0, t); v.addColorStop(0, `rgba(255,214,150,${.13 * l.auf})`); v.addColorStop(1, "rgba(255,214,130,0)"); g.fillStyle = v; g.beginPath(); g.moveTo(cx - halb, ub); g.lineTo(cx + halb, ub); g.lineTo(cx + halb * 1.75, t); g.lineTo(cx - halb * 1.75, t); g.closePath(); g.fill();
        for (const q of [-1, 1]) { const w = l.auf * 1.8, x = cx + q * halb, dx = -q * Math.cos(w) * halb, dy = Math.sin(w) * halb * .7, d = r * .24; g.fillStyle = q < 0 ? "#8b96c4" : "#7681b4"; g.strokeStyle = "rgba(232,238,255,.55)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, ub - 2); g.lineTo(x + dx, ub + dy); g.lineTo(x + dx + q * d * Math.sin(w), ub + dy + d * Math.cos(w)); g.lineTo(x + q * d * Math.sin(w), ub + d); g.closePath(); g.fill(); g.stroke(); } },
      clip(s) { g.beginPath(); g.rect(-100, s.ub - 3, W + 200, H); g.clip(); },
      vorn(s, l) { const { cx, ub, halb, r, y0, h } = s;
        g.fillStyle = rumpf(y0 - 6, ub); g.beginPath(); g.moveTo(-10, y0 + h * .02); g.quadraticCurveTo(W / 2, y0 - h * .05, W + 10, y0 + h * .02); g.lineTo(W + 10, ub - h * .05); g.quadraticCurveTo(W * .88, ub, W * .76, ub); g.lineTo(W * .24, ub); g.quadraticCurveTo(W * .12, ub, -10, ub - h * .05); g.closePath(); g.fill(); g.strokeStyle = "rgba(225,232,255,.5)"; g.lineWidth = 1.5; g.stroke();
        naht([W * .4, y0, W * .4, ub], [W * .6, y0, W * .6, ub]); g.fillStyle = "#0b0e26"; g.fillRect(cx - halb, ub - 5, halb * 2, 5); g.fillStyle = `rgba(255,196,120,${.4 * l.auf})`; g.fillRect(cx - halb, ub - 1.5, halb * 2, 1.5);
        // Seilwinde über der Luke
        g.fillStyle = "#39427a"; g.beginPath(); g.roundRect(cx - r * .95, y0 + h * .055, r * 1.9, r * 1.25, 8); g.fill(); g.fillStyle = "#e9b45c"; g.beginPath(); g.roundRect(cx - r * .6, y0 + h * .055 + r * .22, r * 1.2, r * .8, 5); g.fill(); g.strokeStyle = "rgba(120,70,20,.55)"; g.lineWidth = 1.3; for (let i = 0; i < 6; i++) { const x = cx - r * .5 + ((i * .2 + UHR * (l.raus > 0 && l.raus < 1 ? .5 : 0)) % 1.05) * r; g.beginPath(); g.moveTo(x, y0 + h * .055 + r * .22); g.lineTo(x - 3, y0 + h * .055 + r * 1.02); g.stroke(); }
        lampen(Array.from({ length: STRAENGE }, (_, i) => [cx + (i - 2.5) * r * .5, ub - r * .62])); fenster(s); },
      oben: true,
    },
  };
  function katzenOrt(s, l) {
    const oben = bauart === "luke", schw = Math.sin(UHR * 1.15) * s.r * .16 * l.raus, x = lerp(s.nah[0], s.fern[0], S.weit), y = lerp(s.nah[1], s.fern[1], S.weit) + (oben ? 0 : schw), dreh = oben ? 0 : (Math.sin(UHR * .8) * .07 + S.weit * .16) * l.raus;
    const a = S.ausgang, e = l.raus, o = { x: lerp(s.drin[0], x, e), y: lerp(s.drin[1], y, e) - (bauart === "iris" ? Math.sin(e * Math.PI) * s.r * .3 : 0), k: 1, dreh };
    if (oben) { const L = Math.max(20, o.y - s.anker[1]), w = Math.sin(UHR * 1.25) * .055 * e * (1 + S.weit); o.x += Math.sin(w) * L; o.dreh = -w * 1.4; }   // pendelt am Seil
    if (!a || a.gut || UHR < a.t) return o;
    const u = UHR - a.t; return { x: o.x + (oben ? 34 : 26) * u + 10 * u * u, y: o.y + (oben ? 4 : -16) * u - (oben ? 6 : 13) * u * u, k: Math.max(.3, 1 - u * .13), dreh: o.dreh + u * .95, frei: true };   // treibt in die Ferne
  }
  function seil(s, k) {
    const [x0, y0] = s.anker, r = s.r * k.k, c = Math.cos(k.dreh), n = Math.sin(k.dreh), oben = bauart === "luke", hx = -r * (oben ? 1.22 : 1.12), hy = r * (oben ? -.5 : 1.02), x1 = k.x + hx * c - hy * n, y1 = k.y + hx * n + hy * c, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, haeng = oben ? 0 : clamp(1.15 - S.weit * 1.1) * 26 * clamp(L / 90);
    const pkt = (u, i, amp) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + haeng, a = (1 - u) ** 2, b = 2 * u * (1 - u), d = u * u, w = Math.sin(u * Math.PI * Math.max(3, L / 17) + i * Math.PI / 3 + (S.weit > .5 ? Math.sin(UHR * 30) * .15 : 0)) * amp * Math.sin(Math.min(u, 1 - u) * Math.PI + .25); return [a * x0 + b * mx + d * x1 + nx * w, a * y0 + b * my + d * y1 + ny * w]; };
    const an = k.frei ? 0 : STRAENGE - S.fehler, knapp = an <= 2; g.lineCap = "round";
    for (let i = 0; i < an; i++) { g.strokeStyle = knapp ? ["#ffb08a", "#ff8f6b"][i % 2] : ["#ffe2a0", "#e9b45c", "#c98f3a"][i % 3]; g.lineWidth = Math.max(1.6, s.r * .075); g.beginPath(); for (let u = 0; u <= 1.001; u += .04) { const [x, y] = pkt(u, i, 1.4 + an * .55); u ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    for (const q of S.risse) { const t = UHR - q.t, d = .75; if (t > d) continue; const v = t / d; g.globalAlpha = 1 - v; g.strokeStyle = "#ffd9a0"; g.lineWidth = 2;   // gerissener Strang schnellt zu beiden Enden zurück
      for (const seite of [0, 1]) { g.beginPath(); for (let i = 0; i <= 12; i++) { const w = i / 12 * .5 * (1 - v), u = seite ? 1 - w : w, [x, y] = pkt(u, q.k, 3), kr = v * 16 * Math.sin(i * .9 + v * 7) * (i / 12); i ? g.lineTo(x + nx * kr, y + ny * kr) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
    if (S.fehler && !k.frei && !S.ausgang) for (let i = 0; i < S.fehler; i++) { const [x, y] = pkt(.2 + i * .12, i, 3), q = i % 2 ? 1 : -1; g.strokeStyle = "rgba(233,180,92,.75)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + nx * q * (6 + i) + 3, y + ny * q * (6 + i) - 2); g.stroke(); }   // ausgefranste Enden
  }
  function buehne(s) {
    const l = lage(), B = STATION[bauart]; B.hinten(s, l);
    if (!l.weg) {
      const k = katzenOrt(s, l), a = S.ausgang, froh = !!a?.gut && UHR >= a.t - .2, gut = UHR - S.zuletztGut < .7, schreck = UHR - S.zuletztFalsch < .55;
      g.save(); B.clip(s, l);
      if (B.schatten && l.raus > .02 && !k.frei) { g.save(); g.beginPath(); g.roundRect(-30, s.y0, s.bx + 30, s.h, 30); g.clip(); g.fillStyle = `rgba(12,14,48,${.3 * clamp(l.raus * 5)})`; g.beginPath(); g.ellipse(k.x + s.r * .5, k.y + s.r * 1.3, s.r * 1.25, s.r * 2, 0, 0, 7); g.fill(); g.restore(); }   // Schatten auf der Wand
      seil(s, k); g.translate(k.x, k.y + (gut && bauart !== "luke" ? -Math.abs(Math.sin((UHR - S.zuletztGut) / .7 * Math.PI)) * 7 : 0)); g.rotate(k.dreh + (schreck ? Math.sin((UHR - S.zuletztFalsch) * 38) * .06 : 0)); g.scale(k.k, k.k);
      katzeMalen(g, s.r, FELLE[S.fell], { t: UHR, sorge: froh || gut ? 0 : schreck ? 1 : clamp(S.fehler / STRAENGE * 1.05), freut: froh || gut, blinzelt: UHR % 3.7 < .12, blick: bauart === "luke" ? [-.4, -.7] : [-.7, .1], haelt: k.frei ? false : B.oben ? "oben" : true, winkt: froh || !!k.frei || UHR - S.beginn < 1.7 });
      g.restore();
    }
    B.vorn(s, l);
  }
  function zeile(m) {
    const pl = feldPlaetze(m), a = S.ausgang, gut = a?.gut && UHR > a.t, weg = a && !a.gut && UHR > a.t;
    S.felder.forEach((f, i) => { const p = pl[i], hupf = gut ? -8 * Math.sin(clamp((UHR - a.t - i * .06) / .4) * Math.PI) : 0, seit = f.da ? UHR - f.da : 9;
      schild(g, p.x - p.b / 2, p.y - p.h / 2 + hupf, p.b, p.h, 10, gut ? "rgba(0,229,212,.32)" : weg && !f.da ? "rgba(255,143,107,.22)" : f.da ? "rgba(70,62,150,.95)" : "rgba(14,20,58,.9)", gut ? "#00e5d4" : weg && !f.da ? "#ff9f7d" : f.da ? "#a99bff" : "rgba(169,155,255,.5)", 1.8);
      if (f.da || weg) { const pr = seit < .28 ? 1 + .35 * Math.sin(seit / .28 * Math.PI) : 1; g.save(); g.translate(p.x, p.y + 1 + hupf); g.scale(pr, pr); if (weg && !f.da) g.globalAlpha = clamp((UHR - a.t - .5 - i * .08) / .3); zeichen(f.z, Math.min(27, p.b * .66)); g.restore(); g.globalAlpha = 1; } });
  }
  function fluege(m) {   // über Tafel und Zeile
    const pl = feldPlaetze(m);
    for (const f of S.fluege) { const u = clamp((UHR - f.t) / f.d), e = u * u * (3 - 2 * u), p = pl[f.j]; if (UHR < f.t) continue; g.save(); g.translate(lerp(f.x0, p.x, e), lerp(f.y0, p.y, e) - Math.sin(u * Math.PI) * 26); g.scale(1 + Math.sin(u * Math.PI) * .3, 1 + Math.sin(u * Math.PI) * .3); zeichen(f.z, 25, "#bffcf6"); g.restore(); }
  }
  function zeichen(z, fs, farbe = "#fff") { g.font = `800 ${fs}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(z, 0, 0); g.textBaseline = "alphabetic"; }
  function tafel(m) {
    const ruht = !!S.ausgang; tafelPlaetze(m).forEach((p, i) => { const q = S.tafel[i], falsch = q.zustand === "falsch", gut = q.zustand === "gut"; g.globalAlpha = q.zustand ? .5 : ruht ? .45 : 1;
      if (!q.zustand) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(p.x - p.b / 2, p.y - p.h / 2 + 3, p.b, p.h, 11); g.fill(); }
      const v = g.createLinearGradient(0, p.y - p.h / 2, 0, p.y + p.h / 2); v.addColorStop(0, q.artikel ? "#4a86d8" : "#6f63e0"); v.addColorStop(1, q.artikel ? "#2f5fae" : "#4b40b0");
      schild(g, p.x - p.b / 2, p.y - p.h / 2, p.b, p.h, 11, gut ? "rgba(0,229,212,.25)" : falsch ? "rgba(255,107,129,.16)" : v, gut ? "#00e5d4" : falsch ? "#ff6b81" : q.artikel ? "#a9cbff" : "#b6acff", 1.5);
      g.save(); g.translate(p.x, p.y + 1); zeichen(q.z, q.artikel ? 19 : 23); g.restore(); g.globalAlpha = 1; });
  }
  function kopf() {
    const b = Math.min(W - 130, 300), a = S.ausgang, gelb = a && !a.gut && UHR > a.t, gruen = a?.gut && UHR > a.t;
    schild(g, W / 2 - b / 2, KOPF_Y, b, KOPF_H, 25, "rgba(14,22,62,.96)", gruen ? "#00e5d4" : gelb ? "#ff9f7d" : "#a99bff"); textFeld(g, S.frage, W / 2, KOPF_Y + KOPF_H / 2 + 1, b - 30, KOPF_H - 8, 23, "#fff", 900);
    punkte(g, W, folge.length, i => i < nr ? "#00e5d4" : i === nr ? "#c9bfff" : "rgba(201,191,255,.35)");
    g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#ffd76a"; g.font = `700 15px ${SCHRIFT}`; g.fillText("★ " + sterne, W - 14, KOPF_Y + KOPF_H / 2 + 1); g.textBaseline = "alphabetic";
  }

  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; }
    const i = tafelPlaetze().findIndex(p => Math.abs(x - p.x) < p.b / 2 + 3 && Math.abs(y - p.y) < p.h / 2 + 3); if (i >= 0) tippe(i);
  } });
  if (folge.length) neuesWort(); else setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
    if (!S) return; UHR += dt; schritt(dt); const m = masse(), s = szene(m);
    hintergrund(); buehne(s);
    for (const f of S.funken) { const t = UHR - f.t; g.globalAlpha = 1 - t; g.fillStyle = ["#ffd76a", "#7dfbd0", "#ff9ab0"][f.h]; g.beginPath(); g.arc(f.x + f.vx * t, f.y + f.vy * t, 3 * (1 - t) + .5, 0, 7); g.fill(); } g.globalAlpha = 1;
    zeile(m); tafel(m); fluege(m); kopf();
    if (ende) ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t) / .5), "★".repeat(sterne) + "☆".repeat(woerter.length - sterne));
  } });
  lw.los();
  return {
    stop() { lw.stop(); ab(); }, weiter: beenden, 
    // für Tests
    bauart(x) { if (x) { bauart = x; if (!S.ausgang) S.beginn = UHR; } return bauart; },
    zustand: () => ({ spiel: "katze", nr, runden: folge.length, sterne, fehler: fehlerGes, straenge: STRAENGE - S.fehler, gerettet: [...gerettet], ausgang: S.ausgang && (S.ausgang.gut ? "gut" : "weg"), ende: !!ende, knopf: ende?.knopf, frage: S.frage,
      felder: S.felder.map(f => ({ z: f.z, da: !!f.da, res: f.res })), tafel: tafelPlaetze().map((p, i) => ({ ...S.tafel[i], x: p.x, y: p.y, richtig: S.felder.some(f => f.z === S.tafel[i].z && f.artikel === !!S.tafel[i].artikel) })) }),
  };
}
