// Spielstation Luftballons: oben die Frage, unten die Lösungszeile. Ballons mit Buchstaben steigen hinter dem Hügel auf; den nächsten
// passenden antippen – er platzt, der Buchstabe fällt in sein Feld. Falsche steigen lassen, Verpasstes kommt wieder. Der Artikel ist ein ganzer Ballon.
// Gestaltung (Ballons, Blasen, Laternen) je Spiel zufällig, nie zweimal dieselbe hintereinander. Die Markierung rückt erst weiter, wenn der
// Buchstabe in seinem Feld angekommen ist (der nächste zählt trotzdem schon im Flug). ★ = Wort ohne Fehlgriff.
// Erster Fehlgriff je Wort ist frei, der zweite zählt als falsch (673); Tipp: der nächste Buchstabe leuchtet. Zählt im Lernstand wie eine leichte Frage.
import { ARTIKEL, KOPF_H, KOPF_Y, SCHRIFT, clamp, frageSchild, hoereZeiger, hsl, lerp, licht, machSterne, mische, rnd, starteLeinwand, sterneMalen, verwechselbar } from "./spielbau.js";
import { UNTEN, katzenPlatz, leiste, tippGetroffen } from "./paarbuehne.js";
import { tippStufen } from "./tipp.js";
import { gueteVon, wertungOk } from "./paarspiel.js";
import { schlussBild } from "./schlussbild.js";

let letzteGestaltung = null;
const ABC = "abcdefghijlmnoprstuvz";
const FARBEN = [352, 24, 145, 190, 214, 262, 318];   // Farbton der Ballons – hat nichts mit richtig/falsch zu tun
const HIMMEL = { ballon: ["#0b1446", "#2a2f86", "#5a4aa8"], blase: ["#0a0b2c", "#231a5e", "#46307f"], laterne: ["#080a24", "#1f1a4c", "#6b3a55"] };
const BERG = { ballon: ["#262a74", "#171b54", "#0d1038"], blase: ["#2a2160", "#191343", "#0d0a2a"], laterne: ["#33214a", "#1f1534", "#100b20"] };
const FRAGE = { ballon: ["#5b62cf", "#33389a"], blase: ["#5a49b4", "#33266e"], laterne: ["#8a5076", "#4c2c58"] };   // Frageschild in den Farben des Himmels

/**
 * inhalt: { woerter: [{ frage, art: Artikel oder "", wort, sprache: "fr" }] }
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteBallons(cv, { woerter }, cb = {}) {
const g = cv.getContext("2d"), RUNDEN = woerter.length, HSTERNE = machSterne(130).map(s => ({ ...s, y: s.y ** 1.3 }));
let stil = letzteGestaltung = mische(["ballon", "blase", "laterne"].filter(x => x !== letzteGestaltung))[0];
let W = 390, H = 800, UHR = 0, runde = 0, fehlerGes = 0, S = null, ende = null, beendet = false, satz = { t: "Fang die Buchstaben der Reihe nach!", ab: .5, bis: 5 }; const ergebnis = [], stand = woerter.map(() => "offen"), sterne = () => stand.filter(x => x === true).length, sag = (t, d = 2.4) => { satz = { t, ab: UHR, bis: UHR + d }; };
const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler: fehlerGes, ergebnis }); };

function neuesWort() {
  const { frage, art, wort, sprache } = woerter[runde];
  S = { frage, sprache, artikel: ((ARTIKEL[sprache] || []).find(l => l.includes(art.toLowerCase())) || []), felder: [...(art ? [art] : []), ...wort].map((z, i) => ({ z, artikel: !!art && !i, reserviert: false, da: null })), ballons: [], fallend: [], teile: [], fehler: 0, naechster: .1, gestartet: 0, fertig: null, ruck: null, beginn: UHR, zuletztFalsch: 0, tipp: null, geholfen: false };
}
/** Tipp: der nächste Buchstabe steht blass im Feld, sein Ballon leuchtet; ist keiner in der Luft, steigt gleich einer auf */
const druecke = tippStufen(), fehlerJe = [];
function tipp() {
  const f = offen()[0]; if (S.fertig || !f) return; S.geholfen = true; const i = S.felder.indexOf(f), erster = S.felder[0].artikel ? 1 : 0;
  druecke(`${runde}|${i}`, f.artikel ? `Zuerst kommt der Artikel „${f.z}“.` : i === erster ? `Es beginnt mit „${f.z}“.` : `Als Nächstes kommt ein „${f.z}“.`, sag, () => { S.tipp = UHR; sag("Der leuchtende ist dran!", 3); if (!S.ballons.some(q => !q.weg && gesucht(q.z))) S.naechster = 0; });
}
const hinweis = () => S.tipp == null ? 0 : clamp((5 - (UHR - S.tipp)) / .5) * (.65 + .35 * Math.sin((UHR - S.tipp) * 6));
const offen = () => S.felder.filter(f => !f.reserviert);
const gesucht = z => offen()[0]?.z === z;

// ---------- Maße ----------
function masse() {
  const unten = UNTEN - 14, zeileH = 46, yZeile = H - unten - 22 - zeileH;
  const n = S.felder.reduce((s, f) => s + (f.artikel ? 1.45 : 1), 0), luecke = 5, artikelLuecke = 8;
  const b = Math.min(W > 600 ? 54 : 42, (W - 28 - luecke * (S.felder.length - 1) - artikelLuecke) / n);
  let x = (W - (n * b + luecke * (S.felder.length - 1) + (S.felder[0].artikel ? artikelLuecke : 0))) / 2;
  const f = S.felder.map(q => { const bw = b * (q.artikel ? 1.45 : 1), r = { x, y: yZeile, b: bw, h: zeileH }; x += bw + luecke + (q.artikel ? artikelLuecke : 0); return r; });
  return { yZeile, zeileH, felder: f, fs: Math.min(34, b * .68), radius: clamp(W * .083, 29, W > 600 ? 50 : 40) };
}

// ---------- Ballons ----------
function waehleZeichen() {
  const inLuft = z => S.ballons.filter(q => !q.weg && q.z === z).length, fehlt = z => offen().filter(f => f.z === z).length;
  // nie mehr gleiche Buchstaben in der Luft als noch fehlen – sonst wäre ein eben noch richtiger Ballon plötzlich falsch
  const frei = offen().filter(f => inLuft(f.z) < fehlt(f.z)), naechst = offen()[0];
  const brauchtRichtig = naechst && !inLuft(naechst.z);
  if (frei.length && (brauchtRichtig || Math.random() < .42)) return (brauchtRichtig ? naechst : frei[rnd(frei.length)]).z;
  // falsche: verwechselbare Buchstaben des Wortes, sonst irgendeiner; bei Artikeln ein anderer Artikel
  const verboten = z => offen().some(f => f.z === z) || inLuft(z) > 0;
  for (let k = 0; k < 30; k++) {
    const f = S.felder[rnd(S.felder.length)], gross = f.z !== f.z.toLowerCase();
    if (f.artikel && (f.reserviert || S.artikel.length < 2)) continue;   // Artikel steht schon: keine Artikel-Ballons mehr
    const v = verwechselbar(f.z, S.sprache); let z = f.artikel ? S.artikel[rnd(S.artikel.length)] : Math.random() < .6 && v ? v[rnd(v.length)] : ABC[rnd(ABC.length)];
    if (gross) z = f.artikel ? z[0].toUpperCase() + z.slice(1) : z.toUpperCase();
    if (!verboten(z)) return z;
  }
  return frei.length ? frei[0].z : null;
}
function neuerBallon() {
  const { radius, yZeile } = masse(), z = waehleZeichen(); if (!z) return;
  const r = radius * (z.length > 1 ? 1.12 : 1) * (.95 + Math.random() * .12);
  let x = 0, best = -1;   // Platz mit dem größten Abstand zu den zuletzt gestarteten
  for (let k = 0; k < 9; k++) { const q = r + 8 + Math.random() * (W - 2 * r - 16), d = Math.min(999, ...S.ballons.filter(o => o.y > yZeile - r * 5).map(o => Math.abs(o.x - q))); if (d > best) { best = d; x = q; } }
  S.ballons.push({ z, x, y: yZeile + r * 2.2, r, v: 1 + (Math.random() - .5) * .16, ph: Math.random() * 6.3, h: FARBEN[rnd(FARBEN.length)], weg: false, wackel: 0 });
}
function alleWeg(ausser) { S.ballons.filter(q => q !== ausser && !q.weg).forEach(q => { q.weg = true; funken(q, true); S.fallend.push({ z: q.z, x0: q.x, y0: q.y, i: -1, aus: true, dreh: 0, t: UHR, r: q.r }); }); }
function platze(q) {
  if (q.weg || S.fertig) return;
  const richtig = gesucht(q.z); q.weg = true;
  funken(q, richtig);
  if (richtig) {
    const i = S.felder.findIndex(f => !f.reserviert && f.z === q.z); S.felder[i].reserviert = true;
    if (!offen().length) alleWeg(q);   // 603: Wort fertig – alle übrigen platzen, ihre Buchstaben blenden aus
    S.fallend.push({ z: q.z, x0: q.x, y0: q.y, i, t: UHR, d: .55 + clamp((H - q.y) / H) * .35, dreh: (Math.random() - .5) * 1.6, r: q.r });
  } else {
    S.fehler++; fehlerGes++; S.zuletztFalsch = UHR; S.fallend.push({ z: q.z, x0: q.x, y0: q.y, i: -1, t: UHR, vx: (Math.random() - .5) * 90, dreh: (Math.random() - .5) * 9, r: q.r });
  }
}
function funken(q, richtig) {
  const n = stil === "laterne" ? 22 : 16;
  for (let k = 0; k < n; k++) { const w = Math.random() * 6.283, v = 60 + Math.random() * 170;
    S.teile.push({ x: q.x + Math.cos(w) * q.r * .5, y: q.y + Math.sin(w) * q.r * .5, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 20, t: UHR, h: q.h, gr: 2 + Math.random() * 5, dreh: Math.random() * 6, art: stil }); }
  S.teile.push({ ring: true, x: q.x, y: q.y, r: q.r, t: UHR, richtig });
}

// ---------- Ablauf ----------
function schritt(dt) {
  if (ende) return;
  const tempo = (62 + runde * 9) * (H / 800);
  if (offen().length) { S.naechster -= dt; if (S.naechster <= 0) { neuerBallon(); S.naechster = (S.gestartet++ < 3 ? .5 : 1.0 - runde * .07) * (.85 + Math.random() * .3); } }
  for (const q of S.ballons) { q.y -= tempo * q.v * dt ; q.x += Math.sin(UHR * 1.1 + q.ph) * 7 * dt; q.x = clamp(q.x, q.r + 4, W - q.r - 4); }
  for (const a of S.ballons) for (const b of S.ballons) if (a !== b && !a.weg && !b.weg) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, soll = (a.r + b.r) * 1.08; if (d < soll) { const s = (soll - d) * dt * 2.2 * (Math.sign(dx) || 1); a.x -= s; b.x += s; } }
  S.ballons = S.ballons.filter(q => !q.weg && q.y > -q.r * 2.5);
  for (const f of S.fallend) if (f.i >= 0 && UHR - f.t >= f.d && !S.felder[f.i].da) S.felder[f.i].da = UHR;
  S.fallend = S.fallend.filter(f => f.i >= 0 ? UHR - f.t < f.d : UHR - f.t < (f.aus ? .45 : 2.2));
  S.teile = S.teile.filter(t => UHR - t.t < .7);
  if (!S.fertig && S.felder.every(f => f.da)) { S.fertig = UHR; stand[runde] = !S.fehler && !S.geholfen; fehlerJe.push(S.fehler + (S.geholfen ? 1 : 0)); ergebnis.push({ key: woerter[runde].key, ok: wertungOk(S.fehler, S.geholfen) }); const w = woerter[runde]; sag(`${w.frage} – ${w.art ? w.art + (/['’]$/.test(w.art) ? "" : " ") : ""}${w.wort}`, 1.9); }
  if (S.fertig && UHR - S.fertig > 1.5) { runde++; if (runde >= RUNDEN) ende = { t: UHR }; else neuesWort(); }
}

const rrect = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function hintergrund() {
  const [a, b, c] = HIMMEL[stil], bg = g.createLinearGradient(0, 0, 0, H * .92); bg.addColorStop(0, a); bg.addColorStop(.6, b); bg.addColorStop(1, c); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  sterneMalen(g, W, H * .8, HSTERNE, UHR, y => clamp(1.15 - y));
  if (stil === "blase") for (const [fx, fy, h, rr] of [[.15, .3, 285, .6], [.9, .5, 205, .55]]) { const n = g.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, W * rr); n.addColorStop(0, hsl(h, 70, 60, .2)); n.addColorStop(1, hsl(h, 70, 60, 0)); g.fillStyle = n; g.fillRect(0, 0, W, H); }
  berg(0); berg(1);
}
// Bergketten, oben etwas heller; die vorderste (2) liegt vor den Ballons – sie steigen dahinter auf
const kamm = (k, x) => masse().yZeile - [84, 52, 26][k] - 20 * Math.sin(x / W * (3.1 + k) + k * 2.1) * (k === 2 ? .45 : 1) - 11 * Math.sin(x / W * (8 + k * 3) + k) * (k === 2 ? .5 : 1);
function berg(k) {
  const y0 = kamm(k, W / 2), v = g.createLinearGradient(0, y0 - 30, 0, y0 + 90); v.addColorStop(0, BERG[stil][k]); v.addColorStop(1, k === 2 ? BERG[stil][2] : BERG[stil][k + 1]);
  g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, kamm(k, x)); g.lineTo(W, H); g.closePath(); g.fill();
}
function zeichen(z, x, y, fs, farbe, schatten) { g.font = `800 ${fs}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; if (schatten) { g.fillStyle = schatten; g.fillText(z, x + 1, y + 2); } g.fillStyle = farbe; g.fillText(z, x, y); }
function ballon(q) {
  const { x, y, r, h } = q, neig = Math.sin(UHR * 1.1 + q.ph) * .07, fs = r * (q.z.length > 1 ? .8 : .98);
  if (S.tipp != null && gesucht(q.z)) licht(g, x, y, r * 2.4, "255,240,170", hinweis());
  g.save(); g.translate(x, y); g.rotate(neig);
  if (stil === "ballon") {
    g.strokeStyle = "rgba(230,235,255,.5)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, r * 1.22); for (let k = 1; k <= 10; k++) g.lineTo(Math.sin(k * .75 + UHR * 2 + q.ph) * k * .42, r * 1.22 + k * r * .12); g.stroke();
    const v = g.createRadialGradient(-r * .35, -r * .45, r * .08, 0, 0, r * 1.25); v.addColorStop(0, hsl(h, 88, 72)); v.addColorStop(.42, hsl(h, 72, 50)); v.addColorStop(1, hsl(h, 72, 28));
    const p = new Path2D(); p.moveTo(0, r * 1.14); p.bezierCurveTo(-r * .5, r * .92, -r, r * .42, -r, -r * .1); p.bezierCurveTo(-r, -r * .72, -r * .55, -r * 1.06, 0, -r * 1.06); p.bezierCurveTo(r * .55, -r * 1.06, r, -r * .72, r, -r * .1); p.bezierCurveTo(r, r * .42, r * .5, r * .92, 0, r * 1.14);
    g.fillStyle = v; g.fill(p);
    g.fillStyle = hsl(h, 72, 34); g.beginPath(); g.moveTo(0, r * 1.08); g.lineTo(-r * .13, r * 1.27); g.lineTo(r * .13, r * 1.27); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.ellipse(-r * .43, -r * .55, r * .13, r * .24, .6, 0, 7); g.fill();
    zeichen(q.z, 0, -r * .02, fs, "#fff", "rgba(0,0,0,.35)");
  } else if (stil === "blase") {
    const v = g.createRadialGradient(0, 0, r * .3, 0, 0, r); v.addColorStop(0, "rgba(190,215,255,.05)"); v.addColorStop(.72, hsl(h, 80, 75, .12)); v.addColorStop(.93, hsl(h, 90, 78, .42)); v.addColorStop(1, hsl(h + 60, 90, 82, .75));
    g.fillStyle = v; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.lineCap = "round"; g.lineWidth = r * .07; g.strokeStyle = hsl(h + 120, 90, 82, .55); g.beginPath(); g.arc(0, 0, r * .86, .35, 1.25); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = r * .09; g.beginPath(); g.arc(0, 0, r * .78, 3.65, 4.35); g.stroke(); g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(-r * .22, -r * .77, r * .05, 0, 7); g.fill();
    zeichen(q.z, 0, r * .03, fs, "#fff", "rgba(10,8,45,.55)");
  } else {
    const fl = .86 + .14 * Math.sin(UHR * 7 + q.ph * 3), lh = 18 + (h % 26);
    const sch = g.createRadialGradient(0, r * .2, r * .3, 0, r * .2, r * 2.1); sch.addColorStop(0, hsl(lh + 10, 100, 62, .42 * fl)); sch.addColorStop(1, hsl(lh + 10, 100, 60, 0)); g.fillStyle = sch; g.beginPath(); g.arc(0, r * .2, r * 2.1, 0, 7); g.fill();
    const p = new Path2D(); p.moveTo(-r * .62, r * 1.02); p.bezierCurveTo(-r * .86, r * .3, -r * 1.02, -r * .5, -r * .7, -r * .86); p.quadraticCurveTo(0, -r * 1.24, r * .7, -r * .86); p.bezierCurveTo(r * 1.02, -r * .5, r * .86, r * .3, r * .62, r * 1.02); p.closePath();
    const v = g.createLinearGradient(0, r * 1.02, 0, -r * 1.1); v.addColorStop(0, hsl(46, 100, 78)); v.addColorStop(.4, hsl(lh + 16, 98, 65)); v.addColorStop(1, hsl(lh, 78, 45)); g.fillStyle = v; g.fill(p);
    g.save(); g.clip(p); g.strokeStyle = "rgba(120,45,10,.2)"; g.lineWidth = 1.2; for (const m of [-.42, .42]) { g.beginPath(); g.moveTo(m * r * .75, r * 1.05); g.quadraticCurveTo(m * r * 1.5, -r * .1, m * r * .7, -r * 1.2); g.stroke(); } g.restore();
    g.strokeStyle = "rgba(90,35,12,.85)"; g.lineWidth = r * .07; g.beginPath(); g.moveTo(-r * .62, r * 1.02); g.lineTo(r * .62, r * 1.02); g.stroke();
    g.fillStyle = hsl(50, 100, 88, fl); g.beginPath(); g.ellipse(0, r * .95, r * .13, r * .2 * fl, 0, 0, 7); g.fill();
    zeichen(q.z, 0, -r * .02, fs, "#4a1c06");
  }
  g.restore();
}
function zeile() {
  const m = masse(), fert = S.fertig ? clamp((UHR - S.fertig) / .35) : 0, ruck = UHR - S.zuletztFalsch < .35 && S.zuletztFalsch ? Math.sin((UHR - S.zuletztFalsch) * 50) * 4 * (1 - (UHR - S.zuletztFalsch) / .35) : 0;
  const erstes = S.felder.findIndex(f => !f.da);
  S.felder.forEach((f, i) => {
    const q = m.felder[i], seit = f.da ? UHR - f.da : 9, x = q.x + ruck, hupf = S.fertig ? -9 * Math.sin(clamp((UHR - S.fertig - i * .06) / .4) * Math.PI) : 0;
    g.fillStyle = S.fertig ? `rgba(0,229,212,${.18 + .2 * fert})` : f.da ? "rgba(70,62,150,.95)" : "rgba(14,20,58,.88)";
    g.strokeStyle = S.fertig ? "#00e5d4" : i === erstes ? "#ffd76a" : f.da ? "#a99bff" : "rgba(169,155,255,.5)"; g.lineWidth = i === erstes && !S.fertig ? 2.6 : 1.8;
    rrect(x, q.y + hupf, q.b, q.h, 10); g.fill(); g.stroke();
    if (!f.da && i === erstes && S.tipp != null) { g.globalAlpha = .55 * hinweis(); zeichen(f.z, x + q.b / 2, q.y + q.h / 2 + 1, m.fs, "#ffe9a8"); g.globalAlpha = 1; }
    if (f.da) { const pr = seit < .3 ? 1 + .35 * Math.sin(seit / .3 * Math.PI) : 1; g.save(); g.translate(x + q.b / 2, q.y + q.h / 2 + 1 + hupf); g.scale(pr, 2 - pr); zeichen(f.z, 0, 0, m.fs, "#fff"); g.restore();
      if (seit < .5) { g.globalAlpha = 1 - seit / .5; g.strokeStyle = "#ffe9a8"; g.lineWidth = 2; const s = seit * 26; rrect(x - s / 2, q.y - s / 2, q.b + s, q.h + s, 12); g.stroke(); g.globalAlpha = 1; } }
  });
}
function fallende() {
  const m = masse();
  for (const f of S.fallend) { const t = UHR - f.t;
    if (f.i >= 0) { const u = clamp(t / f.d), q = m.felder[f.i], auf = Math.sin(clamp(u / .3) * Math.PI) * 14, x = lerp(f.x0, q.x + q.b / 2, u * (2 - u)), y = lerp(f.y0, q.y + q.h / 2, u * u) - auf;
      for (let k = 3; k >= 1; k--) { const u2 = clamp(u - k * .045), x2 = lerp(f.x0, q.x + q.b / 2, u2 * (2 - u2)), y2 = lerp(f.y0, q.y + q.h / 2, u2 * u2); g.globalAlpha = .13 * (4 - k) * u; zeichen(f.z, x2, y2, lerp(f.r, m.fs, u), "#ffe9a8"); } g.globalAlpha = 1;
      g.save(); g.translate(x, y); g.rotate(f.dreh * Math.sin(u * Math.PI)); zeichen(f.z, 0, 0, lerp(f.r, m.fs, u), "#fff", "rgba(0,0,0,.4)"); g.restore();
    } else if (f.aus) { const u = t / .45; g.globalAlpha = clamp(1 - u); zeichen(f.z, f.x0, f.y0, f.r * (1 + u * .35), "#fff"); g.globalAlpha = 1; }
    else { const y = f.y0 - 70 * t + 420 * t * t; g.save(); g.globalAlpha = clamp(1.4 - t); g.translate(f.x0 + f.vx * t, y); g.rotate(f.dreh * t); zeichen(f.z, 0, 0, f.r * .95, "#ff8fa0", "rgba(0,0,0,.4)"); g.restore(); g.globalAlpha = 1; } }
}
function teile() {
  for (const p of S.teile) { const u = (UHR - p.t) / .7, t = UHR - p.t;
    if (p.ring) { if (u > .5) continue; g.globalAlpha = (1 - u * 2) * .8; g.strokeStyle = p.richtig ? "#bffcf6" : "#ff8fa0"; g.lineWidth = 3 * (1 - u * 2) + .5; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + u * 1.5), 0, 7); g.stroke(); continue; }
    g.globalAlpha = 1 - u; const x = p.x + p.vx * t, y = p.y + p.vy * t + (p.art === "laterne" ? -40 : 190) * t * t;
    if (p.art === "ballon") { g.save(); g.translate(x, y); g.rotate(p.dreh + t * 7); g.fillStyle = hsl(p.h, 75, 55); g.beginPath(); g.ellipse(0, 0, p.gr * 1.3, p.gr * .6, 0, 0, 7); g.fill(); g.restore(); }
    else { g.fillStyle = p.art === "blase" ? hsl(p.h, 90, 85) : hsl(38, 100, 68); g.beginPath(); g.arc(x, y, p.gr * (p.art === "blase" ? .42 : .38) * (1 - u * .5), 0, 7); g.fill(); } }
  g.globalAlpha = 1;
}
const ab = hoereZeiger(cv, { ab(x, y) {
  if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; }
  if (tippGetroffen(W, H, x, y)) { tipp(); return; }
  if (y < KOPF_Y + KOPF_H + 4 || y > kamm(2, x)) return;   // unter der Frage bzw. hinter dem Hügel liegende Ballons nicht treffen
  let best = null, bd = 1e9; for (const q of S.ballons) { const d = Math.hypot(x - q.x, y - q.y); if (d < q.r * 1.25 && d < bd) { bd = d; best = q; } }
  if (best) platze(best);
} });
if (RUNDEN) neuesWort(); else setTimeout(beenden, 0);
const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
  if (!S) return; UHR += dt; schritt(dt);
  hintergrund(); for (const q of S.ballons) ballon(q); berg(2); teile(); if (!ende) zeile(); fallende(); if (!ende) frageSchild(g, W, S.frage, { f: FRAGE[stil], zustand: S.fertig ? "gut" : "" });
  leiste(g, W, H, UHR, { text: UHR > satz.ab && UHR < satz.bis ? satz.t : "", seit: UHR - satz.ab, froh: !!S.fertig, uff: S.zuletztFalsch && UHR - S.zuletztFalsch < 1.1, tipp: !S.fertig, punkte: stand.map((q, i) => i === runde && q === "offen" ? "jetzt" : q), ende: !!ende });
  if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: { ballon: "Alle Buchstaben gefangen!", blase: "Alle Blasen geplatzt!", laterne: "So viele schöne Laternen!" }[stil], k: sterne(), n: RUNDEN, guete: gueteVon(fehlerJe), von: katzenPlatz(W, H) });
} });
lw.los();
return {
  stop() { lw.stop(); ab(); }, weiter: beenden,
  // für Tests
  stil: x => { if (x) stil = x; return stil; },
  zustand: () => ({ spiel: "ballons", runde, runden: RUNDEN, sterne: sterne(), ergebnis, ende: !!ende, knopf: ende?.knopf, frage: S.frage, fehler: fehlerGes, fertig: !!S.fertig, markiert: S.fertig ? -1 : S.felder.findIndex(f => !f.da),
    felder: S.felder.map(f => ({ z: f.z, da: !!f.da, res: f.reserviert })), ballons: S.ballons.map(q => ({ z: q.z, x: q.x, y: q.y, r: q.r, richtig: gesucht(q.z), frei: q.y > KOPF_Y + KOPF_H + 4 && q.y < kamm(2, q.x) })) }),
};
}
