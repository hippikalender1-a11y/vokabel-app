// Entwurf Spielstation Schiebepuzzle: ein Raster von Kacheln mit einer Lücke; die oberste Reihe (bei langen Wörtern die oberen zwei) muss die
// Lösung ergeben. Antippen oder wischen schiebt die Kachel – oder gleich die ganze Reihe – in die Lücke. Neben den Buchstaben des Worts gibt es
// zwei, drei verwechselbare und leere Platten; wo die liegen, ist egal, deshalb ist jede Stellung lösbar. Gemischt wird aus der Lösung heraus.
// Jedes gelöste Wort füllt ein Stück Treibstoff, am Ende hebt die Rakete ab. ★ = ohne Tipp gelöst. Zählt nicht im Lernstand.
import { FELLE, kopfMalen } from "./katze.js";
import { ARTIKEL, KOPF_H, KOPF_Y, SCHRIFT, clamp, endeBild, hoereZeiger, lerp, machSterne, mische, punkte, rnd, schild, starteLeinwand, sterneMalen, textFeld, verwechselbar } from "./spielbau.js";

/** Raster für n Zeichen: bis 8 in einer Reihe, sonst über zwei; darunter immer Platz zum Rangieren */
export function rasterFuer(n) { return n <= 8 ? { C: Math.max(4, n), R: 3, wort: 1 } : { C: Math.ceil(n / 2), R: 3, wort: 2 }; }
/**
 * Brett: feld[r][c] = Kachelnummer oder null (Lücke); kacheln[i] = { z: Zeichen oder "" (leere Platte) }.
 * ziel = Zeichen in Lesereihenfolge; zuege = Mischzüge als angetippte Felder (rückwärts gespielt = eine Lösung, für Tests)
 */
export function baueBrett(ziel, extra, zuf = Math.random) {
  const { C, R } = rasterFuer(ziel.length), kacheln = [...ziel, ...extra.slice(0, Math.max(0, C * R - 1 - ziel.length - 2))].map(z => ({ z }));
  while (kacheln.length < C * R - 1) kacheln.push({ z: "" });
  const rest = kacheln.map((_, i) => i).slice(ziel.length); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const ordnung = [...ziel.map((_, i) => i), ...rest, null];
  for (let v = 0; ; v++) {
    const feld = Array.from({ length: R }, (_, r) => ordnung.slice(r * C, r * C + C)); let l = [R - 1, C - 1], letzte = -1; const zuege = [], n = 8 + ziel.length + (v >> 3);
    for (let k = 0; k < n; k++) { const quer = letzte < 0 ? zuf() < .5 : letzte === 0, [r, c] = l; let p;   // abwechselnd Reihe und Spalte, sonst hebt ein Zug den vorigen auf
      if (quer) { do p = [r, Math.floor(zuf() * C)]; while (p[1] === c); } else { do p = [Math.floor(zuf() * R), c]; while (p[0] === r); }
      schiebe(feld, l, p); zuege.push(l); l = p; letzte = quer ? 1 : 0; }
    const falsch = ziel.filter((z, i) => { const k = feld[Math.floor(i / C)][i % C]; return k == null || kacheln[k].z !== z; }).length;
    if (falsch >= Math.ceil(ziel.length * .6) || v > 200) return { C, R, kacheln, feld, luecke: l, zuege };
  }
}
/** schiebt alles zwischen p und der Lücke um eins; false, wenn p nicht in ihrer Reihe oder Spalte liegt */
export function schiebe(feld, luecke, p) {
  const [lr, lc] = luecke, [r, c] = p; if ((lr !== r) === (lc !== c)) return false;
  const dr = Math.sign(r - lr), dc = Math.sign(c - lc); let y = lr, x = lc;
  while (y !== r || x !== c) { feld[y][x] = feld[y + dr][x + dc]; y += dr; x += dc; } feld[r][c] = null; return true;
}

/**
 * inhalt: { woerter: [{ frage, art, wort, sprache }] } – wie bei den Luftballons
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteSchiebe(cv, { woerter }, cb = {}) {
  const g = cv.getContext("2d"), HSTERNE = machSterne(140), RUNDEN = woerter.length, fell = FELLE[rnd(FELLE.length)];
  let W = 390, H = 800, UHR = 0, nr = 0, sterne = 0, S = null, ende = null, start = null, voll = 0, beendet = false, leuchtet = true;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne, fehler: 0 }); };
  const voller = w => w.art ? (/['’]$/.test(w.art) ? w.art : w.art + "\u00a0") + w.wort : w.wort;

  function neuesWort() {
    const w = woerter[nr], ziel = [...(w.art ? [w.art] : []), ...w.wort], extra = [];
    if (w.art) { const a = ((ARTIKEL[w.sprache] || []).find(l => l.includes(w.art.toLowerCase())) || []).filter(x => x !== w.art.toLowerCase()); if (a.length) extra.push(a[rnd(Math.min(2, a.length))]); }
    for (let k = 0; k < 40 && extra.length < (w.art ? 3 : 2); k++) { const b = w.wort[rnd(w.wort.length)], v = verwechselbar(b, w.sprache), z = v && v[rnd(Math.min(3, v.length))]; if (z && !ziel.includes(z) && !extra.includes(z)) extra.push(b === b.toLowerCase() ? z : z.toUpperCase()); }
    const b = baueBrett(ziel, mische(extra)); b.kacheln.forEach((k, i) => { k.i = i; k.dreh = rnd(4); });
    S = { ...b, w, ziel, geloest: null, tipp: -9, hilfe: false, stups: null, beginn: UHR, zuege0: b.zuege };
    for (let r = 0; r < b.R; r++) for (let c = 0; c < b.C; c++) { const k = b.feld[r][c]; if (k != null) Object.assign(b.kacheln[k], { x: c, y: r }); }
  }
  const stimmt = (r, c) => { const i = r * S.C + c, k = S.feld[r][c]; return i < S.ziel.length && k != null && S.kacheln[k].z === S.ziel[i]; };
  function zug(p) {
    if (!S || S.geloest || start || UHR - S.beginn < .3) return false;
    if (!schiebe(S.feld, S.luecke, p)) { const k = S.feld[p[0]]?.[p[1]]; if (k != null) S.stups = { k, t: UHR }; return false; }
    S.luecke = p; if (S.ziel.every((_, i) => stimmt(Math.floor(i / S.C), i % S.C))) { S.geloest = UHR + .16; if (!S.hilfe) sterne++; } return true;
  }
  const FERTIG = 2.6, FLUG = 3.6;
  function schritt(dt) {
    if (!S || ende) return;
    for (let r = 0; r < S.R; r++) for (let c = 0; c < S.C; c++) { const k = S.kacheln[S.feld[r][c]]; if (!k) continue; const v = 14 * dt; k.x += clamp(c - k.x, -v, v); k.y += clamp(r - k.y, -v, v); }
    voll += clamp((S.geloest && UHR > S.geloest + .9 ? nr + 1 : nr) - voll, 0, dt * 1.2);
    if (S.geloest && UHR - S.geloest > FERTIG && !start) { if (nr + 1 < RUNDEN) { nr++; neuesWort(); } else start = { t: UHR }; }
    if (start && UHR - start.t > FLUG) ende = { t: UHR };
  }

  // ---------- Maße ----------
  function masse() {
    const kg = Math.min((W - 30) / S.C, W > 600 ? 78 : 62, (H * .36) / S.R), b = kg * S.C, h = kg * S.R, y0 = H - 74 - h - Math.max(0, (H * .3 - h) * .35), x0 = (W - b) / 2;
    return { kg, b, h, x0, y0, oben: KOPF_Y + KOPF_H + 24, boden: y0 - 34, tipp: [W / 2, H - 34] };
  }

  // ---------- Zeichnen ----------
  const zeichen = (z, fs, farbe) => { g.font = `800 ${fs}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(z, 0, 0); g.textBaseline = "alphabetic"; };
  function hintergrund(m) {
    const bg = g.createLinearGradient(0, 0, 0, m.boden); bg.addColorStop(0, "#080b2a"); bg.addColorStop(.7, "#1f1d5c"); bg.addColorStop(1, "#46348a"); g.fillStyle = bg; g.fillRect(0, 0, W, H); sterneMalen(g, W, m.boden, HSTERNE, UHR, y => clamp(1.2 - y));
    const f = (x, k) => m.boden - [30, 12][k] - 13 * Math.sin(x / W * (4 + k * 2) + k * 2) - 6 * Math.sin(x / W * 11 + k); for (const k of [0, 1]) { const v = g.createLinearGradient(0, m.boden - 60, 0, m.boden + 20); v.addColorStop(0, ["#3a3480", "#2a2766"][k]); v.addColorStop(1, ["#262560", "#191a4c"][k]); g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, f(x, k)); g.lineTo(W, H); g.fill(); }
    const bo = g.createLinearGradient(0, m.boden, 0, H); bo.addColorStop(0, "#20225a"); bo.addColorStop(1, "#0d0f36"); g.fillStyle = bo; g.fillRect(0, m.boden, W, H - m.boden); g.fillStyle = "rgba(190,200,255,.25)"; g.fillRect(0, m.boden, W, 1.5);
  }
  function rakete(m) {
    const hoehe = Math.min(m.boden - m.oben - 8, W > 600 ? 340 : 250), s = hoehe / 10, x = W / 2, t = start ? UHR - start.t : -1, zittern = t > 0 && t < 1.2 ? Math.sin(UHR * 60) * 1.6 * clamp(t) : 0, weg = t > 1 ? (t - 1) ** 2.4 * 170 : 0, y = m.boden - s * .7 - weg;
    // Startturm mit Leitung
    g.strokeStyle = "#5d66a0"; g.lineWidth = 3; const tx = x - s * 3.2, ty = m.boden - s * 7.4; for (const q of [0, s * 1]) { g.beginPath(); g.moveTo(tx - q, m.boden); g.lineTo(tx - q, ty); g.stroke(); } g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const a = m.boden - i * s * 1.23, b = a - s * 1.23; g.beginPath(); g.moveTo(tx, a); g.lineTo(tx - s, b); g.moveTo(tx - s, a); g.lineTo(tx, b); g.stroke(); }
    g.fillStyle = Math.sin(UHR * 4) > 0 ? "#ff7b8f" : "#5d3550"; g.beginPath(); g.arc(tx - s / 2, ty - 6, 3.5, 0, 7); g.fill();
    if (t < .5) { g.strokeStyle = "#7c86c4"; g.lineWidth = 4; g.lineCap = "round"; const fluss = S.geloest && UHR > S.geloest + .7 && voll < nr + 1; for (const [f, b, d] of fluss ? [["#7c86c4", 5, 0], ["#7dfbd0", 2.6, 1]] : [["#7c86c4", 5, 0]]) { g.strokeStyle = f; g.lineWidth = b; if (d) { g.setLineDash([7, 8]); g.lineDashOffset = -UHR * 60; } g.beginPath(); g.moveTo(tx, m.boden - s * 3.6); g.quadraticCurveTo(x - s * 2.2, m.boden - s * 2.5, x - s * 1.25, m.boden - s * 3.2); g.stroke(); g.setLineDash([]); } }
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
    const fr = s * .98, fy = -s * 4.75; g.fillStyle = "#6a75ad"; g.beginPath(); g.arc(0, fy, fr * 1.2, 0, 7); g.fill(); g.fillStyle = "#1d2660"; g.beginPath(); g.arc(0, fy, fr, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(0, fy, fr, 0, 7); g.clip(); g.translate(0, fy + fr * .22 + Math.sin(UHR * 1.6) * fr * .04); const froh = !!S.geloest || !!start; kopfMalen(g, fr * .84, fell, { freut: froh, blinzelt: UHR % 3.6 < .12, blick: [0, .9] }); g.restore();
    g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = s * .1; g.lineCap = "round"; g.beginPath(); g.arc(0, fy, fr * .82, Math.PI * 1.1, Math.PI * 1.35); g.stroke(); g.restore();
  }
  function brett(m) {
    const { kg, x0, y0, b, h } = m, ein = clamp((UHR - S.beginn) / .45), e = 1 - (1 - ein) ** 3, gel = S.geloest && UHR > S.geloest ? UHR - S.geloest : -1, aus = start ? clamp((UHR - start.t) / .6) : 0;
    g.save(); g.globalAlpha = e * (1 - aus); g.translate(0, (1 - e) * 26 + aus * 40);
    const ra = g.createLinearGradient(0, y0 - 10, 0, y0 + h + 10); ra.addColorStop(0, "#8c97c6"); ra.addColorStop(1, "#3b4480"); g.fillStyle = ra; g.beginPath(); g.roundRect(x0 - 9, y0 - 9, b + 18, h + 18, 15); g.fill(); g.fillStyle = "#0c1034"; g.beginPath(); g.roundRect(x0 - 3, y0 - 3, b + 6, h + 6, 10); g.fill();
    // Zielfelder: hier entsteht das Wort
    S.ziel.forEach((_, i) => { const x = x0 + (i % S.C) * kg, y = y0 + Math.floor(i / S.C) * kg; g.fillStyle = "rgba(255,215,106,.10)"; g.strokeStyle = "rgba(255,215,106,.55)"; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.roundRect(x + 3, y + 3, kg - 6, kg - 6, 8); g.fill(); g.stroke(); g.setLineDash([]); });
    for (let r = 0; r < S.R; r++) for (let c = 0; c < S.C; c++) {
      const k = S.kacheln[S.feld[r][c]]; if (!k) continue; const i = r * S.C + c, da = Math.abs(k.x - c) + Math.abs(k.y - r) < .05, gut = da && stimmt(r, c) && (leuchtet || gel >= 0), licht = gel >= 0 && i < S.ziel.length ? clamp((gel - i * .07) / .25) : 0;
      const st = S.stups?.k === k.i && UHR - S.stups.t < .25 ? Math.sin((UHR - S.stups.t) / .25 * Math.PI * 3) * 3 : 0, q = kg - 5, hupf = licht > 0 ? -7 * Math.sin(clamp((gel - i * .07) / .35) * Math.PI) : 0;
      g.save(); g.translate(x0 + (k.x + .5) * kg + st, y0 + (k.y + .5) * kg + hupf); g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.roundRect(-q / 2, -q / 2 + 3, q, q, 9); g.fill();
      const v = g.createLinearGradient(0, -q / 2, 0, q / 2); if (k.z) { v.addColorStop(0, gut ? "#ffe9a8" : "#7a6eea"); v.addColorStop(1, gut ? "#ffc65c" : "#4a3fb0"); } else { v.addColorStop(0, "#4a5590"); v.addColorStop(1, "#303970"); }
      if (gut) { g.shadowColor = "rgba(255,205,100,.65)"; g.shadowBlur = 8 + licht * 12; } g.fillStyle = v; g.beginPath(); g.roundRect(-q / 2, -q / 2, q, q, 9); g.fill(); g.shadowBlur = 0; g.strokeStyle = gut ? "rgba(255,248,214,.95)" : k.z ? "#b6acff" : "rgba(160,172,225,.45)"; g.lineWidth = 1.4; g.stroke();
      if (k.z) { g.translate(0, 1); zeichen(k.z, k.z.length > 1 ? Math.min(kg * .4, 24) : Math.min(kg * .54, 32), gut ? "#3a2404" : "#fff"); }
      else { g.fillStyle = "rgba(12,16,52,.55)"; for (const a of [-1, 1]) for (const d of [-1, 1]) { g.beginPath(); g.arc(a * q * .34, d * q * .34, q * .045, 0, 7); g.fill(); } g.rotate(k.dreh * Math.PI / 2); g.strokeStyle = "rgba(12,16,52,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-q * .2, 0); g.lineTo(q * .2, 0); g.stroke(); }
      g.restore();
    }
    g.restore();
  }
  function kopf(m) {
    const b = Math.min(W - 130, 300), gel = S.geloest && UHR > S.geloest, tipp = UHR - S.tipp < 2.2;
    schild(g, W / 2 - b / 2, KOPF_Y, b, KOPF_H, 25, "rgba(14,22,62,.96)", gel ? "#00e5d4" : tipp ? "#ffd76a" : "#a99bff"); textFeld(g, gel ? `${S.w.frage} – ${voller(S.w)}` : tipp ? voller(S.w) : S.w.frage, W / 2, KOPF_Y + KOPF_H / 2 + 1, b - 30, KOPF_H - 8, 23, tipp && !gel ? "#ffe39a" : "#fff", 900);
    punkte(g, W, RUNDEN, i => i < nr || (i === nr && gel) ? "#00e5d4" : i === nr ? "#c9bfff" : "rgba(201,191,255,.35)");
    g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#ffd76a"; g.font = `700 15px ${SCHRIFT}`; g.fillText("★ " + sterne, W - 14, KOPF_Y + KOPF_H / 2 + 1); g.textBaseline = "alphabetic";
    if (!gel && !start) { const [x, y] = m.tipp; schild(g, x - 44, y - 17, 88, 34, 17, "rgba(30,36,96,.9)", "rgba(255,215,106,.7)", 1.5); textFeld(g, "Tipp", x, y + 1, 80, 30, 15, "#ffe39a", 700); }
  }

  let griff = null;
  const feldBei = (x, y, m = masse()) => { const c = Math.floor((x - m.x0) / m.kg), r = Math.floor((y - m.y0) / m.kg); return r >= 0 && r < S.R && c >= 0 && c < S.C ? [r, c] : null; };
  const ab = hoereZeiger(cv, {
    ab(x, y) {
      if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (start || S.geloest) return;
      const t = masse().tipp; if (Math.abs(x - t[0]) < 50 && Math.abs(y - t[1]) < 21) { S.tipp = UHR; S.hilfe = true; return; }
      const p = feldBei(x, y); if (p) griff = { p, x, y };
    },
    bew(x, y) {   // wischen: Kachel in Richtung Lücke
      if (!griff) return; const dx = x - griff.x, dy = y - griff.y; if (Math.hypot(dx, dy) < 14) return; const [r, c] = griff.p, [lr, lc] = S.luecke, quer = Math.abs(dx) > Math.abs(dy);
      if (quer ? lr === r && Math.sign(lc - c) === Math.sign(dx) : lc === c && Math.sign(lr - r) === Math.sign(dy)) zug(griff.p); else S.stups = { k: S.feld[r][c], t: UHR }; griff = null;
    },
    los(ok) { if (griff && ok) zug(griff.p); griff = null; },
  });
  if (RUNDEN) neuesWort(); else setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
    if (!S) return; UHR += dt; schritt(dt); const m = masse(); hintergrund(m); rakete(m); brett(m); kopf(m);
    if (ende) ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t) / .5), "★".repeat(sterne) + "☆".repeat(RUNDEN - sterne));
  } });
  lw.los();
  return {
    stop() { lw.stop(); ab(); }, weiter: beenden, leuchten(x) { leuchtet = x; },
    // für Tests
    zustand: () => { const m = masse(); return { spiel: "schiebe", nr, runden: RUNDEN, sterne, frage: S.w.frage, wort: voller(S.w), ziel: S.ziel, C: S.C, R: S.R, luecke: S.luecke, feld: S.feld.map(z => z.map(k => k == null ? null : S.kacheln[k].z)), zuege: S.zuege0, geloest: !!S.geloest, start: !!start, ende: !!ende, knopf: ende?.knopf, tipp: m.tipp, mitte: S.feld.map((z, r) => z.map((_, c) => [m.x0 + (c + .5) * m.kg, m.y0 + (r + .5) * m.kg])), kg: m.kg }; },
  };
}
