// Spielstation „Tauschen“ (ersetzt das Schiebepuzzle, das dem Nutzer zu schwer war): drei Wörter in drei Zeilen, die Buchstaben sind vertauscht.
// Zwei Kacheln nacheinander antippen (oder eine auf die andere ziehen) tauscht sie. Richtig liegende Buchstaben leuchten und rasten ein, jede
// fertige Zeile füllt ein Drittel des Tanks, dann hebt die Rakete ab. Neue Wörter sind nur innerhalb ihrer Zeile gemischt, bekanntere über alle Zeilen.
// Der Artikel ist eine eigene blaue Kachel. ★ = Zeile ohne Tipp. Ein falscher Tausch zählt nie als Fehler.
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { KOPF_Y, SCHRIFT, clamp, hoereZeiger, lerp, machSterne, starteLeinwand, sterneMalen, textFeld } from "./spielbau.js";
import { leiste, tippGetroffen, tippOrt } from "./paarbuehne.js";
import { gueteVon } from "./paarspiel.js";
import { rede, tippStufen, zahlwort } from "./tipp.js";
import { schlussBild } from "./schlussbild.js";

export const T_WOERTER = 3, T_MAX = 11;
const fest = z => !/^\p{L}+['’]?$/u.test(z);   // Leerzeichen, Bindestrich: liegen von Anfang an richtig
/** Zeichen einer Zeile: Artikel als eine Kachel, dann die Buchstaben */
export const zeile = ({ art, wort }) => [...(art ? [art] : []), ...wort];
/**
 * Mischt die Zeilen. ueberall = über alle Zeilen, sonst nur in der Zeile. Ergebnis: { feld: [[Zeichen]], ziel: [[Zeichen]] } –
 * dieselben Zeichen, höchstens ein kleiner Teil liegt schon richtig, keine Zeile ist schon fertig.
 */
export function mischeZeilen(woerter, ueberall, zuf = Math.random) {
  const ziel = woerter.map(zeile), orte = ziel.flatMap((z, r) => z.map((_, c) => [r, c])).filter(([r, c]) => !fest(ziel[r][c])); let bestes = null;
  for (let v = 0; v < 160; v++) {
    const feld = ziel.map(z => [...z]), gruppen = ueberall ? [orte] : ziel.map((_, r) => orte.filter(o => o[0] === r));
    for (const o of gruppen) { const l = o.map(([r, c]) => ziel[r][c]); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } o.forEach(([r, c], i) => { feld[r][c] = l[i]; }); }
    const richtig = orte.filter(([r, c]) => feld[r][c] === ziel[r][c]).length, fertig = feld.filter((z, r) => z.every((x, c) => x === ziel[r][c])).length, p = richtig + fertig * 50; if (!bestes || p < bestes.p) bestes = { p, feld }; if (p <= orte.length * .12) break;
  }
  return { feld: bestes.feld, ziel };
}

/** inhalt: { woerter: [{ key, frage, art, wort }], ueberall }; cb.fertig({ sterne, fehler, ergebnis }) */
export function starteTausch(cv, inhalt, cb = {}) {
  const woerter = inhalt.woerter.filter(w => zeile(w).length >= 2 && zeile(w).length <= T_MAX).slice(0, T_WOERTER), g = cv.getContext("2d"), HSTERNE = machSterne(140), RUNDEN = woerter.length, fell = FELLE[0];
  let W = 390, H = 800, UHR = 0, wahl = null, griff = null, voll = 0, start = null, ende = null, beendet = false, freude = -9, zuege = 0; const { feld, ziel } = mischeZeilen(woerter, inhalt.ueberall !== false);
  const K = feld.map((z, r) => z.map((x, c) => ({ z: x, art: !!woerter[r].art && x === woerter[r].art && zeile(woerter[r])[0] === x, r, c, x: null, y: null, licht: -9, hoch: 0 })));   // Kacheln; r/c = Platz
  const Z = woerter.map(w => ({ w, fertig: null, hilfe: false, hilfen: 0 })), sprich = rede(() => UHR), druecke = tippStufen(), stimmt = (r, c) => K[r][c].z === ziel[r][c], fertigN = () => Z.filter(q => q.fertig != null && UHR > q.fertig + .5).length;
  const voller = w => w.art ? (/['’]$/.test(w.art) ? w.art : w.art + "\u00a0") + w.wort : w.wort, sterne = () => Z.filter(q => q.fertig != null && !q.hilfe).length;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler: 0, ergebnis: Z.filter(q => q.fertig != null).map(q => ({ key: q.w.key, ok: q.hilfe ? null : true })) }); };
  function pruefe() { Z.forEach((q, r) => { if (q.fertig == null && K[r].every((_, c) => stimmt(r, c))) { q.fertig = UHR + .3; freude = UHR; } }); if (Z.every(q => q.fertig != null) && !start) start = { t: Math.max(...Z.map(q => q.fertig)) + 2.1 }; }
  function tausche(a, b) {
    if (a === b || stimmt(a.r, a.c) || stimmt(b.r, b.c)) return false; const { r, c } = a; [K[a.r][a.c], K[b.r][b.c]] = [b, a]; a.r = b.r; a.c = b.c; b.r = r; b.c = c; zuege++;
    for (const k of [a, b]) { k.flug = UHR; if (stimmt(k.r, k.c)) k.licht = UHR + .22; } pruefe(); return true;
  }
  function tipp() {   // legt einen Buchstaben richtig (in der ersten offenen Zeile)
    const r = Z.findIndex(q => q.fertig == null); if (r < 0) return; const c = K[r].findIndex((_, i) => !stimmt(r, i)), her = K.flat().find(k => k.z === ziel[r][c] && !stimmt(k.r, k.c)); if (!her) return; Z[r].hilfe = true; const art = Z[r].w.art ? 1 : 0, wo = RUNDEN > 1 ? `Zeile ${r + 1}: ` : "";
    druecke(`${r}|${c}`, c < art ? `${wo}Vorn steht „${ziel[r][c]}“.` : c === art ? `${wo}Es beginnt mit „${ziel[r][c]}“.` : `${wo}Der ${zahlwort(c - art).slice(0, -1)} Buchstabe ist „${ziel[r][c]}“.`, sprich.sag, () => { sprich.still(); Z[r].hilfen++; wahl = null; tausche(her, K[r][c]); });
  }
  const FLUG = 3.6;
  function schritt(dt) {
    const m = masse(); for (const z of K) for (const k of z) { const [x, y] = ort(m, k.r, k.c), gez = griff?.k === k && griff.zieht; if (k.x == null) { k.x = x; k.y = y; } const q = 1 - Math.exp(-dt * (gez ? 40 : 13)); k.x = lerp(k.x, gez ? griff.x : x, q); k.y = lerp(k.y, gez ? griff.y - 22 : y, q); k.hoch = lerp(k.hoch, wahl === k || gez ? 1 : 0, 1 - Math.exp(-dt * 18)); }
    voll += clamp(fertigN() - voll, -dt * .9, dt * .9); if (start && UHR - start.t > FLUG && !ende) ende = { t: UHR };
  }

  // ---------- Maße ----------
  function masse() {
    const lang = Math.max(...ziel.map(z => z.length)), kg = Math.min((W - 24) / lang, W > 600 ? 74 : 50, (H * .45) / RUNDEN - 28), zh = kg + 31 + clamp((H - 700) / 26, 0, 8), y0 = H - 66 - zh * RUNDEN;
    return { kg, zh, y0, oben: KOPF_Y, boden: y0 - 26, tipp: tippOrt(W, H, true) };
  }
  const ort = (m, r, c) => [W / 2 + (c - (ziel[r].length - 1) / 2) * m.kg, m.y0 + r * m.zh + (m.zh - 31 - m.kg) / 2 + 25 + m.kg / 2];

  // ---------- Zeichnen ----------
  const zeichen = (z, fs, farbe) => { g.font = `800 ${fs}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(z, 0, 0); g.textBaseline = "alphabetic"; };
  function hintergrund(m) {
    const bg = g.createLinearGradient(0, 0, 0, m.boden); bg.addColorStop(0, "#080b2a"); bg.addColorStop(.7, "#1f1d5c"); bg.addColorStop(1, "#46348a"); g.fillStyle = bg; g.fillRect(0, 0, W, H); sterneMalen(g, W, m.boden, HSTERNE, UHR, y => clamp(1.2 - y));
    const f = (x, k) => m.boden - [30, 12][k] - 13 * Math.sin(x / W * (4 + k * 2) + k * 2) - 6 * Math.sin(x / W * 11 + k); for (const k of [0, 1]) { const v = g.createLinearGradient(0, m.boden - 60, 0, m.boden + 20); v.addColorStop(0, ["#3a3480", "#2a2766"][k]); v.addColorStop(1, ["#262560", "#191a4c"][k]); g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, f(x, k)); g.lineTo(W, H); g.fill(); }
    const bo = g.createLinearGradient(0, m.boden, 0, H); bo.addColorStop(0, "#20225a"); bo.addColorStop(1, "#0d0f36"); g.fillStyle = bo; g.fillRect(0, m.boden, W, H - m.boden); g.fillStyle = "rgba(190,200,255,.25)"; g.fillRect(0, m.boden, W, 1.5);
  }
  function rakete(m) {
    const hoehe = Math.min(m.boden - m.oben - 8, W > 600 ? 420 : 330), s = hoehe / 10, x = W / 2, t = start ? UHR - start.t : -1, zittern = t > 0 && t < 1.2 ? Math.sin(UHR * 60) * 1.6 * clamp(t) : 0, weg = t > 1 ? (t - 1) ** 2.4 * 170 : 0, y = m.boden - s * .7 - weg;
    // Startturm mit Leitung
    g.strokeStyle = "#5d66a0"; g.lineWidth = 3; const tx = x - s * 3.2, ty = m.boden - s * 7.4; for (const q of [0, s * 1]) { g.beginPath(); g.moveTo(tx - q, m.boden); g.lineTo(tx - q, ty); g.stroke(); } g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const a = m.boden - i * s * 1.23, b = a - s * 1.23; g.beginPath(); g.moveTo(tx, a); g.lineTo(tx - s, b); g.moveTo(tx - s, a); g.lineTo(tx, b); g.stroke(); }
    g.fillStyle = Math.sin(UHR * 4) > 0 ? "#ff7b8f" : "#5d3550"; g.beginPath(); g.arc(tx - s / 2, ty - 6, 3.5, 0, 7); g.fill();
    if (t < .5) { g.strokeStyle = "#7c86c4"; g.lineWidth = 4; g.lineCap = "round"; const fluss = voll < fertigN() - .02; for (const [f, b, d] of fluss ? [["#7c86c4", 5, 0], ["#7dfbd0", 2.6, 1]] : [["#7c86c4", 5, 0]]) { g.strokeStyle = f; g.lineWidth = b; if (d) { g.setLineDash([7, 8]); g.lineDashOffset = -UHR * 60; } g.beginPath(); g.moveTo(tx, m.boden - s * 3.6); g.quadraticCurveTo(x - s * 2.2, m.boden - s * 2.5, x - s * 1.25, m.boden - s * 3.2); g.stroke(); g.setLineDash([]); } }
    // Startplatte, Rauch
    g.fillStyle = "#39427a"; g.beginPath(); g.roundRect(x - s * 2.6, m.boden - s * .5, s * 5.2, s * .5, 4); g.fill(); g.fillStyle = "#ffd76a"; for (let i = -2; i <= 2; i++) g.fillRect(x + i * s - s * .22, m.boden - s * .5, s * .44, 3);
    if (t > 0) for (let i = 0; i < 26; i++) { const u = (t * .7 + i * .137) % 1, a = (i % 2 ? 1 : -1) * (.2 + (i * .37) % 1), al = clamp(t * 1.5) * (1 - u) * .5 * clamp(4 - t); g.fillStyle = `rgba(225,225,255,${al})`; g.beginPath(); g.arc(x + a * u * s * 6, m.boden - s * .3 - u * s * .8, s * (.4 + u * 1.2), 0, 7); g.fill(); }
    g.save(); g.translate(x + zittern, y);   // Ursprung: Unterkante der Düsen
    if (t > .3) { const l = s * (2.2 + Math.sin(UHR * 50) * .3) * clamp((t - .3) * 2) * (1 + clamp(t - 1) * .6); for (const [f, b, k] of [["rgba(255,130,60,.75)", .95, 1], ["#ffd76a", .62, .72], ["#fff6d8", .32, .45]]) { g.fillStyle = f; g.beginPath(); g.moveTo(-s * b, 0); g.quadraticCurveTo(-s * b * .6, l * k * .7, 0, l * k); g.quadraticCurveTo(s * b * .6, l * k * .7, s * b, 0); g.fill(); } }
    for (const q of [-1, 1]) { const v = g.createLinearGradient(q * s * 1.1, 0, q * s * 2.3, 0); v.addColorStop(0, "#8f80ff"); v.addColorStop(1, "#4b3fb8"); g.fillStyle = v; g.beginPath(); g.moveTo(q * s * 1.1, -s * 3.4); g.quadraticCurveTo(q * s * 2.3, -s * 2.3, q * s * 2.1, s * .1); g.lineTo(q * s * 1.05, -s * .5); g.closePath(); g.fill(); }
    g.fillStyle = "#59639a"; g.beginPath(); g.moveTo(-s * .75, -s * .55); g.lineTo(s * .75, -s * .55); g.lineTo(s * .95, 0); g.lineTo(-s * .95, 0); g.closePath(); g.fill();
    const k = new Path2D(); k.moveTo(-s * 1.05, -s * .5); k.bezierCurveTo(-s * 1.65, -s * 3.4, -s * 1.5, -s * 6.4, 0, -s * 8.6); k.bezierCurveTo(s * 1.5, -s * 6.4, s * 1.65, -s * 3.4, s * 1.05, -s * .5); k.closePath();
    const v = g.createLinearGradient(-s * 1.5, 0, s * 1.5, 0); v.addColorStop(0, "#aab4dc"); v.addColorStop(.35, "#ffffff"); v.addColorStop(1, "#8b96c6"); g.fillStyle = v; g.fill(k);
    g.save(); g.clip(k); g.fillStyle = "#7c6bff"; g.fillRect(-s * 2, -s * 9, s * 4, s * 2.3); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-s * .8, -s * 9, s * .35, s * 2.3); g.restore();
    // Tank: ein Stück je Wort
    const th = s * 2.2, tu = -s * .85; g.fillStyle = "#141a4a"; g.beginPath(); g.roundRect(-s * .55, tu - th, s * 1.1, th, s * .3); g.fill(); g.save(); g.clip(); const fh = th * voll / RUNDEN; if (fh > 0) { const w = g.createLinearGradient(0, tu - fh, 0, tu); w.addColorStop(0, "#7dfbd0"); w.addColorStop(1, "#00a99d"); g.fillStyle = w; g.beginPath(); g.moveTo(-s, tu + 2); g.lineTo(-s, tu - fh); for (let i = -s; i <= s; i += s / 5) g.lineTo(i, tu - fh + (voll < RUNDEN ? Math.sin(i / s * 5 + UHR * 4) * s * .06 : 0)); g.lineTo(s, tu + 2); g.fill(); } g.restore();
    g.strokeStyle = "rgba(170,180,235,.6)"; g.lineWidth = 1.2; for (let i = 1; i < RUNDEN; i++) { g.beginPath(); g.moveTo(-s * .55, tu - th * i / RUNDEN); g.lineTo(s * .55, tu - th * i / RUNDEN); g.stroke(); } g.strokeStyle = "#7c86b8"; g.lineWidth = 2; g.beginPath(); g.roundRect(-s * .55, tu - th, s * 1.1, th, s * .3); g.stroke();
    // Fenster mit Katze
    const fr = s * .98, fy = -s * 4.75; g.fillStyle = "#6a75ad"; g.beginPath(); g.arc(0, fy, fr * 1.2, 0, 7); g.fill(); g.fillStyle = "#1d2660"; g.beginPath(); g.arc(0, fy, fr, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(0, fy, fr, 0, 7); g.clip(); g.translate(0, fy + fr * .22 + Math.sin(UHR * 1.6) * fr * .04); const froh = UHR - freude < 1.5 || !!start; kopfMalen(g, fr * .84, fell, { freut: froh, blinzelt: UHR % 3.6 < .12, blick: [0, .9] }); g.restore();
    g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = s * .1; g.lineCap = "round"; g.beginPath(); g.arc(0, fy, fr * .82, Math.PI * 1.1, Math.PI * 1.35); g.stroke(); g.restore();
  }
  function bretter(m) {
    const aus = start && UHR > start.t ? clamp((UHR - start.t) / .6) : 0; g.save(); g.globalAlpha = 1 - aus; g.translate(0, aus * 40);
    Z.forEach((q, r) => { const n = ziel[r].length, b = n * m.kg + 12, y = m.y0 + r * m.zh, gel = q.fertig != null && UHR > q.fertig, bb = Math.max(b, 150);
      g.fillStyle = "rgba(8,11,44,.72)"; g.beginPath(); g.roundRect(W / 2 - bb / 2, y - 1, bb, m.zh - 4, 14); g.fill(); g.strokeStyle = gel ? "#00e5d4" : "rgba(140,152,220,.4)"; g.lineWidth = gel ? 2 : 1.2; g.stroke();
      textFeld(g, gel ? `${q.w.frage} – ${voller(q.w)}` : q.w.frage, W / 2, y + 12, W - 40, 20, 16, gel ? "#8ffbe9" : "#e8ebff", 800);
      for (let c = 0; c < n; c++) { const [x, yy] = ort(m, r, c); g.fillStyle = "rgba(120,132,210,.16)"; g.beginPath(); g.roundRect(x - m.kg / 2 + 2.5, yy - m.kg / 2 + 2.5, m.kg - 5, m.kg - 5, 9); g.fill(); } });
    const alle = K.flat().sort((a, b) => a.hoch - b.hoch || (UHR - (b.flug ?? -9) < .4) - (UHR - (a.flug ?? -9) < .4)); for (const k of alle) kachel(m, k); g.restore();
  }
  function kachel(m, k) {
    const da = stimmt(k.r, k.c) && UHR > k.licht, f = fest(k.z), q = m.kg - 5, z = Z[k.r], gel = z.fertig != null && UHR > z.fertig ? UHR - z.fertig : -1, welle = gel >= 0 ? Math.sin(clamp((gel - k.c * .06) / .35) * Math.PI) : 0, blitz = da ? clamp(1 - (UHR - k.licht) / .5) : 0, gut = da && !f, s = 1 + k.hoch * .12 + blitz * .1; if (f && k.z === " ") return;
    g.save(); g.translate(k.x, k.y - k.hoch * 7 - welle * 8); g.scale(s, s); g.fillStyle = `rgba(0,0,0,${.4 + k.hoch * .1})`; g.beginPath(); g.roundRect(-q / 2, -q / 2 + 3 + k.hoch * 6, q, q, 9); g.fill();
    const v = g.createLinearGradient(0, -q / 2, 0, q / 2); v.addColorStop(0, gut ? "#ffe9a8" : k.art ? "#4f8ee0" : f ? "#39427a" : "#7a6eea"); v.addColorStop(1, gut ? "#ffc65c" : k.art ? "#2c5aa8" : f ? "#2a3162" : "#4a3fb0"); if (gut || k.hoch > .1) { g.shadowColor = gut ? "rgba(255,205,100,.6)" : "rgba(150,240,255,.9)"; g.shadowBlur = gut ? 7 + blitz * 18 + welle * 12 : 16 * k.hoch; }
    g.fillStyle = v; g.beginPath(); g.roundRect(-q / 2, -q / 2, q, q, 9); g.fill(); g.shadowBlur = 0; g.strokeStyle = wahl === k ? "#c9fbff" : gut ? "rgba(255,248,214,.95)" : k.art ? "#a9cbff" : "#b6acff"; g.lineWidth = wahl === k ? 2.6 : 1.4; g.stroke(); g.translate(0, 1); zeichen(k.z, k.z.length > 1 ? Math.min(q * .42, 30) : Math.min(q * .6, 40), gut ? "#3a2404" : "#fff"); g.restore();
  }

  const bei = (x, y) => { const m = masse(); return K.flat().find(k => { const [a, b] = ort(m, k.r, k.c); return Math.abs(x - a) <= m.kg / 2 && Math.abs(y - b) <= m.kg / 2 + 3; }) || null; }, frei = k => k && !stimmt(k.r, k.c);
  const ab = hoereZeiger(cv, {
    ab(x, y) {
      if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (start) return;
      if (tippGetroffen(W, H, x, y, true)) { tipp(); return; }
      const k = bei(x, y); if (!frei(k)) { wahl = null; return; } if (wahl && wahl !== k) { tausche(wahl, k); wahl = null; return; } griff = { k, x, y, x0: x, y0: y, zieht: false, war: wahl === k }; wahl = k;
    },
    bew(x, y) { if (!griff) return; griff.x = x; griff.y = y; if (Math.hypot(x - griff.x0, y - griff.y0) > 14) griff.zieht = true; },
    los(ok, x, y) { if (!griff) return; const { k, zieht, war } = griff; griff = null; if (zieht) { const z = ok ? bei(x, y) : null; if (frei(z) && z !== k) tausche(k, z); wahl = null; } else if (war) wahl = null; },
  });
  if (!RUNDEN) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
    if (!RUNDEN) return; UHR += dt; schritt(dt); const m = masse(); hintergrund(m); rakete(m); bretter(m);
    leiste(g, W, H, UHR, { katze: false, text: start ? "" : sprich.text, seit: sprich.seit, tipp: !start, punkte: Z.map(q => q.fertig != null && UHR > q.fertig ? !q.hilfe : "offen"), ende: !!ende });
    if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: "Vollgetankt – und schon zurück!", k: sterne(), n: RUNDEN, guete: gueteVon(Z.map(q => q.hilfe ? 1 + q.hilfen * .5 : 0)), ausMitte: true });
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden,
    zustand: () => { const m = masse(); return { spiel: "tausch", runden: RUNDEN, zuege, sterne: sterne(), fertig: Z.map(q => q.fertig != null), start: !!start, ende: !!ende, knopf: ende?.knopf, tipp: m.tipp, ziel, feld: K.map(z => z.map(k => k.z)), mitte: K.map((z, r) => z.map((_, c) => ort(m, r, c))) }; } };
}
