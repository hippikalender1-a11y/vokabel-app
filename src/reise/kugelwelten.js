// 683 Glaskugeln für „Planeten“ (Wahl des Nutzers aus sechs Entwürfen: Schneekugel). In jeder Kugel steckt eine kleine Welt, sechs Sorten kommen gemischt vor; bei jedem
// Verschmelzen kommt etwas dazu (Stufe 1 bis 3), zuletzt wird eine goldene Katzenkugel daraus. Fragewörter = Tag (heller), Antwortwörter = Nacht (dunkler).
// Welt und Glas werden je Größe einmal vorgemalt, darüber schwebt nur, was sich bewegt: Schnee, Blasen, Funken, Blütenblätter, Sandkörner, Glühwürmchen.
import { blatt, hsl, licht, tonRgb } from "./spielbau.js";
import { funkel, nach, weg, zufall } from "./strombild.js";
import { FELLE, kopfMalen } from "./weltraumkatze.js";

/** Höhe des Worts in der Kugel (Anteil des Halbmessers): darunter bleibt Platz für die Landschaft */
export const WORT_Y = -.17;
const PI = Math.PI, kreis = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, oval = (g, x, y, a, b, w = 0) => { g.beginPath(); g.ellipse(x, y, a, b, w, 0, 7); g.fill(); }, eck = (g, ...P) => { weg(g, P); g.fill(); };
/** Bodenwelle von links nach rechts: Höhe y, Hub a */
const welle = (g, y, a, f = 3, p = 0) => { g.beginPath(); g.moveTo(-1, 1); for (let x = -1; x <= 1.01; x += .08) g.lineTo(x, y + Math.sin(x * f + p) * a); g.lineTo(1, 1); g.fill(); };
const zacken = (g, y, a, k, n = 8) => { g.beginPath(); g.moveTo(-1, 1); for (let i = 0; i <= n; i++) g.lineTo(-1 + 2 * i / n, y - (i % 2 ? a * (.6 + .8 * zufall(i + k)) : 0)); g.lineTo(1, 1); g.fill(); };
const tanne = (g, x, y, s, f) => { g.fillStyle = f; for (const q of [0, 1, 2]) eck(g, [x, y - (.42 - q * .11) * s], [x + (.07 + q * .025) * s, y - (.22 - q * .11) * s], [x - (.07 + q * .025) * s, y - (.22 - q * .11) * s]); };

// malen(g, stufe, nacht): Landschaft im Einheitskreis, y nach unten; h = Farbton, himmel(nacht) = Verlauf oben/Mitte/unten, teil = was darin schwebt
export const WELTEN = {
  winter: { h: 216, teil: "schnee", himmel: n => n ? ["#0b1a55", "#2447a4", "#9cc4ff"] : ["#2f62c8", "#6ba4ee", "#dff0ff"], malen(g, st, n) {
    if (st > 2) { licht(g, .5, -.6, .5, "255,240,200", .8); g.fillStyle = "#fff6d8"; kreis(g, .5, -.6, .15); g.save(); g.globalAlpha = .5; for (const [i, c] of ["120,255,210", "150,170,255"].entries()) { g.fillStyle = nach(g, 0, -.95, 0, -.3, [0, `rgba(${c},0)`], [.7, `rgba(${c},.8)`], [1, `rgba(${c},0)`]); g.beginPath(); g.moveTo(-1, -.7 + i * .16); g.bezierCurveTo(-.5, -1.1 + i * .16, -.1, -.4 + i * .1, .3, -.85); g.lineTo(.3, -.6); g.bezierCurveTo(-.1, -.15 + i * .1, -.5, -.8 + i * .16, -1, -.4 + i * .16); g.fill(); } g.restore(); }
    for (const [x, y, b] of [[-.95, .26, .5], [.92, .24, .52], [-.42, .14, .56], [.42, .1, .6], [.02, .27, .42]]) { g.fillStyle = n ? "#4a6fca" : "#8fb8f2"; eck(g, [x, y], [x - b, .75], [x + b, .75]); g.fillStyle = n ? "#6f93e4" : "#b7d3fa"; eck(g, [x, y], [x - b, .75], [x - b * .1, .75]); const s = b * .26, q = s * (.75 - y) / b; g.fillStyle = "#ffffff"; eck(g, [x, y], [x + s, y + q], [x + s * .4, y + q * .75], [x, y + q * 1.2], [x - s * .45, y + q * .75], [x - s, y + q]); }
    g.fillStyle = nach(g, 0, .4, 0, 1, [0, n ? "#c9dcff" : "#ffffff"], [1, n ? "#4f74c9" : "#9cc3f5"]); welle(g, .56, .05, 3, 1); if (st > 0) for (const [x, y, s] of [[-.52, .64, 1], [-.32, .68, .8], [.55, .64, .95]]) { tanne(g, x, y, s, n ? "#16655f" : "#1f8a74"); g.fillStyle = "rgba(255,255,255,.75)"; eck(g, [x, y - .42 * s], [x + .045 * s, y - .29 * s], [x - .045 * s, y - .29 * s]); }
    if (st > 1) { licht(g, .1, .66, .42, "255,190,90", .7); g.fillStyle = "#ffe6bd"; g.fillRect(-.06, .52, .32, .22); g.fillStyle = "#e4607c"; eck(g, [-.13, .54], [.1, .33], [.33, .54]); g.fillStyle = "#fff"; eck(g, [-.13, .54], [.1, .33], [.33, .54], [.1, .41]); g.fillStyle = "#ffab2e"; g.fillRect(.06, .6, .09, .1); } } },
  meer: { h: 184, teil: "blasen", himmel: n => n ? ["#0a7f96", "#075a80", "#053057"] : ["#7df3e6", "#22b5c6", "#0f7ba6"], malen(g, st, n) {
    for (const [x, b] of [[-.55, .2], [-.05, .28], [.45, .18]]) { g.fillStyle = nach(g, 0, -1, 0, .5, [0, "rgba(220,255,250,.34)"], [1, "rgba(220,255,250,0)"]); eck(g, [x, -1], [x + b, -1], [x + b * 1.6 + .2, .5], [x - .1 + .2, .5]); }
    g.fillStyle = n ? "#0b4a72" : "#1590ac"; zacken(g, .5, .2, 9, 6);
    if (st > 2) { licht(g, .06, .4, .55, "255,225,150", .75); g.fillStyle = n ? "#8fd9e6" : "#d8fbf4"; for (const [x, y, b] of [[-.2, .36, .13], [.05, .2, .15], [.3, .38, .13]]) { g.fillRect(x - b / 2, y, b, .45); eck(g, [x - b * .72, y], [x, y - .2], [x + b * .72, y]); } g.fillStyle = "#ffb43c"; for (const [x, y] of [[-.2, .46], [.05, .32], [.3, .48]]) { g.beginPath(); g.roundRect(x - .025, y, .05, .09, .025); g.fill(); } }
    g.fillStyle = nach(g, 0, .5, 0, 1, [0, n ? "#d9b981" : "#ffe9b8"], [1, n ? "#7d6a58" : "#d9a868"]); welle(g, .64, .04, 3.4, 2);
    if (st > 0) { g.lineCap = "round"; for (const [x, f, s] of [[-.62, "#ff7f9e", 1], [.6, "#ffa65c", .9], [-.38, "#c98bff", .7]]) { g.strokeStyle = f; g.lineWidth = .06 * s; for (const d of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x, .74); g.quadraticCurveTo(x + d * .05, .6, x + d * .3 * s, .74 - (.38 - Math.abs(d) * .2) * s); g.stroke(); } } g.strokeStyle = "#2fd48a"; g.lineWidth = .045; for (const x of [-.78, .76]) { g.beginPath(); g.moveTo(x, .7); g.bezierCurveTo(x - .1, .5, x + .1, .42, x, .2); g.stroke(); } }
    if (st > 1) for (const [x, y, s, f] of [[-.3, .42, 1, "#ffc24a"], [.42, .26, .85, "#ff8f6b"], [-.5, -.62, .7, "#ffc24a"], [.36, -.66, .8, "#ffe27a"]]) { g.fillStyle = f; oval(g, x, y, .1 * s, .058 * s); eck(g, [x - .08 * s, y], [x - .17 * s, y - .06 * s], [x - .17 * s, y + .06 * s]); g.fillStyle = "#15304a"; kreis(g, x + .055 * s, y - .012, .013); } } },
  mond: { h: 276, teil: "sterne", himmel: n => n ? ["#12082f", "#3b1c7c", "#a04ad0"] : ["#4a2aa0", "#8a4fe0", "#f3a9ea"], malen(g, st, n) {
    licht(g, -.5, -.3, .8, "255,120,220", .4); licht(g, .6, .1, .7, "90,150,255", .4);
    if (st > 0) { g.save(); g.translate(.5, -.62); g.rotate(-.35); g.fillStyle = nach(g, -.15, -.15, .15, .15, [0, "#ffe3a6"], [1, "#e8788e"]); kreis(g, 0, 0, .145); g.strokeStyle = "#ffeccd"; g.lineWidth = .035; g.beginPath(); g.ellipse(0, 0, .26, .07, 0, -.35, PI + .35); g.stroke(); g.restore(); }
    if (st > 2) { g.save(); g.translate(-.22, -.55); g.rotate(-.75); g.fillStyle = nach(g, 0, 0, .55, 0, [0, "#ffffff"], [.2, "rgba(190,240,255,.8)"], [1, "rgba(190,240,255,0)"]); g.beginPath(); g.moveTo(0, -.045); g.lineTo(.55, 0); g.lineTo(0, .045); g.arc(0, 0, .045, PI / 2, PI * 1.5); g.fill(); g.restore(); }
    g.fillStyle = n ? "#6d56b8" : "#b9a2ee"; welle(g, .48, .07, 2.6, .5); g.fillStyle = nach(g, 0, .5, 0, 1, [0, n ? "#c9b8f5" : "#fbf4ff"], [1, n ? "#5d45a5" : "#a98be0"]); welle(g, .62, .04, 2.2, 2.4); g.fillStyle = n ? "rgba(70,48,140,.5)" : "rgba(135,105,205,.45)"; for (const [x, y, s] of [[-.55, .74, .11], [.62, .72, .09], [-.1, .84, .13], [.3, .7, .05]]) oval(g, x, y, s, s * .36);
    if (st > 2) { licht(g, -.42, .56, .4, "120,255,240", .6); g.fillStyle = nach(g, 0, .36, 0, .66, [0, "#d5fffb"], [1, "#3fc9d8"]); g.beginPath(); g.arc(-.42, .66, .23, PI, 0); g.fill(); g.fillStyle = "rgba(255,255,255,.6)"; oval(g, -.5, .53, .045, .025, -.7); g.fillStyle = "#4a3a94"; g.beginPath(); g.roundRect(-.67, .64, .5, .06, .03); g.fill(); g.fillStyle = "#ffce5c"; for (const x of [-.54, -.42, -.3]) kreis(g, x, .6, .02); }
    if (st > 1) { g.save(); g.translate(.2, .7); g.fillStyle = "#35d6cb"; eck(g, [-.17, .02], [0, -.22], [.17, .02]); g.fillStyle = nach(g, -.1, 0, .1, 0, [0, "#ffffff"], [1, "#b9bfe8"]); g.beginPath(); g.moveTo(0, -.52); g.bezierCurveTo(.15, -.36, .13, -.12, .08, 0); g.lineTo(-.08, 0); g.bezierCurveTo(-.13, -.12, -.15, -.36, 0, -.52); g.fill(); g.fillStyle = "#ff6f91"; g.beginPath(); g.moveTo(0, -.52); g.quadraticCurveTo(.08, -.44, .1, -.36); g.lineTo(-.1, -.36); g.quadraticCurveTo(-.08, -.44, 0, -.52); g.fill(); g.fillStyle = "#3d57c4"; kreis(g, 0, -.25, .045); g.restore(); } } },
  blumen: { h: 334, teil: "blueten", himmel: n => n ? ["#4a1560", "#b03a86", "#ff9f8a"] : ["#f0609c", "#ff93a6", "#ffe3b0"], malen(g, st, n) {
    if (st > 2) { g.lineWidth = .05; for (const [i, c] of ["#ff6b81", "#ffb84d", "#ffe96b", "#5fe0a0", "#58b7ff"].entries()) { g.strokeStyle = c; g.globalAlpha = .75; g.beginPath(); g.arc(0, .55, .98 - i * .05, PI, 0); g.stroke(); } g.globalAlpha = 1; }
    g.fillStyle = "rgba(255,255,255,.55)"; for (const [x, y, s] of [[-.5, -.66, 1], [.42, -.58, .8]]) { oval(g, x, y, .17 * s, .05 * s); oval(g, x + .04, y - .05 * s, .09 * s, .06 * s); }
    g.fillStyle = n ? "#7a4aa0" : "#f7a5b8"; welle(g, .4, .1, 3, 4); g.fillStyle = n ? "#2f8a72" : "#7fd68a"; welle(g, .54, .08, 2.6, 1);
    if (st > 1) { g.fillStyle = n ? "#ffe0cf" : "#fff8ee"; eck(g, [.27, .68], [.33, .3], [.45, .3], [.51, .68]); g.fillStyle = "#c2456e"; eck(g, [.3, .31], [.39, .18], [.48, .31]); g.save(); g.translate(.39, .31); g.rotate(.4); for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.fillStyle = "#ffffff"; eck(g, [0, 0], [.035, -.1], [.075, -.3], [-.01, -.3]); } g.restore(); g.fillStyle = "#c2456e"; kreis(g, .39, .31, .03); g.fillStyle = "#ffb43c"; g.fillRect(.355, .5, .07, .1); }
    g.fillStyle = nach(g, 0, .6, 0, 1, [0, n ? "#23775f" : "#4cc07a"], [1, n ? "#114a4c" : "#23896a"]); welle(g, .7, .04, 3, 2.5);
    if (st > 0) for (const [x, y, s, f] of [[-.6, .62, 1, "#ffd84d"], [-.4, .7, 1.15, "#ff5f7d"], [-.18, .66, .9, "#ffffff"], [.06, .74, 1.1, "#ffb03c"], [.62, .7, 1, "#ff79c0"]]) { g.strokeStyle = n ? "#0f5a4a" : "#1f8a58"; g.lineWidth = .025; g.beginPath(); g.moveTo(x, y + .16); g.lineTo(x, y); g.stroke(); g.fillStyle = f; for (let i = 0; i < 5; i++) kreis(g, x + Math.cos(i * 1.257) * .045 * s, y + Math.sin(i * 1.257) * .045 * s, .035 * s); g.fillStyle = f === "#ffd84d" ? "#e5722f" : "#ffe27a"; kreis(g, x, y, .026 * s); } } },
  wueste: { h: 26, teil: "sand", himmel: n => n ? ["#3b1454", "#a83a4a", "#ffb055"] : ["#f2803c", "#ffb45e", "#fff0bd"], malen(g, st, n) {
    if (st > 2) { licht(g, -.42, .1, .75, "255,245,190", .9); g.fillStyle = "#fffbe0"; kreis(g, -.42, .2, .23); g.fillStyle = "#ff6f6a"; g.beginPath(); g.arc(.5, -.63, .13, PI * .9, PI * .1); g.lineTo(.53, -.44); g.lineTo(.47, -.44); g.fill(); g.fillStyle = "#fff1c9"; g.beginPath(); g.ellipse(.5, -.63, .045, .13, 0, PI, 0); g.fill(); g.fillStyle = "#8a4a2a"; g.fillRect(.465, -.42, .07, .05); }
    if (st > 1) for (const [x, y, s] of [[.34, .16, 1], [-.02, .32, .66]]) { g.fillStyle = n ? "#ffc27a" : "#fff0c4"; eck(g, [x, y], [x - .36 * s, y + .46 * s], [x + .1 * s, y + .46 * s]); g.fillStyle = n ? "#a8504a" : "#e09a55"; eck(g, [x, y], [x + .1 * s, y + .46 * s], [x + .36 * s, y + .46 * s]); }
    g.fillStyle = n ? "#c25a48" : "#f5ad5c"; welle(g, .5, .08, 2.8, 5); g.fillStyle = nach(g, 0, .5, 0, 1, [0, n ? "#ff9d5c" : "#ffd98a"], [1, n ? "#7d2f4a" : "#d87a3a"]); welle(g, .66, .07, 2.4, 1.6);
    if (st > 0) for (const [x, y, s] of [[-.56, .78, 1], [.6, .76, .85], [-.26, .82, .6]]) { g.strokeStyle = n ? "#1c6b58" : "#2f9c68"; g.lineCap = g.lineJoin = "round"; g.lineWidth = .1 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - .42 * s); g.stroke(); g.lineWidth = .06 * s; g.beginPath(); g.moveTo(x, y - .13 * s); g.lineTo(x - .13 * s, y - .13 * s); g.lineTo(x - .13 * s, y - .27 * s); g.moveTo(x, y - .2 * s); g.lineTo(x + .13 * s, y - .2 * s); g.lineTo(x + .13 * s, y - .34 * s); g.stroke(); g.fillStyle = "#ff7fa8"; kreis(g, x, y - .48 * s, .04 * s); } } },
  wald: { h: 146, teil: "leuchten", himmel: n => n ? ["#04342f", "#0c7060", "#62d9a0"] : ["#128f6c", "#4cc98a", "#e9ffb8"], malen(g, st, n) {
    if (st > 2) { licht(g, .46, -.5, .7, "250,255,200", .75); g.fillStyle = "#fdffdc"; kreis(g, .46, -.6, .17); g.fillStyle = "rgba(190,215,150,.5)"; kreis(g, .42, -.64, .035); kreis(g, .51, -.55, .05); }
    for (let i = 0; i < 9; i++) tanne(g, -.95 + i * .24, .62, 1.15 + .4 * zufall(i + 4), n ? "#0d5b52" : "#4bb888"); for (let i = 0; i < 6; i++) tanne(g, -.85 + i * .36, .74, 1 + .4 * zufall(i + 11), n ? "#083f40" : "#1f8767");
    g.fillStyle = nach(g, 0, .55, 0, 1, [0, n ? "#1d8a5c" : "#7fdc78"], [1, n ? "#06363a" : "#1f8a5c"]); welle(g, .68, .04, 2.5, .8);
    if (st > 1) { licht(g, .24, .68, .5, "255,170,70", .85); g.fillStyle = "#ffd08a"; eck(g, [-.02, .78], [.2, .4], [.42, .78]); g.fillStyle = "#f0744f"; eck(g, [-.02, .78], [.2, .4], [.14, .78]); eck(g, [.42, .78], [.2, .4], [.27, .78]); g.fillStyle = "#7a2f35"; eck(g, [.14, .78], [.2, .52], [.27, .78]); }
    if (st > 0) for (const [x, y, s, f] of [[-.56, .8, 1.15, "#ff5a6e"], [-.3, .84, .8, "#ff9d4a"], [.62, .8, 1, "#ff5a6e"]]) { g.fillStyle = "#fff2dc"; g.beginPath(); g.roundRect(x - .04 * s, y - .16 * s, .08 * s, .2 * s, .03 * s); g.fill(); g.fillStyle = f; g.beginPath(); g.ellipse(x, y - .14 * s, .14 * s, .13 * s, 0, PI, 0); g.fill(); g.fillStyle = "#fff"; kreis(g, x - .05 * s, y - .19 * s, .02 * s); kreis(g, x + .04 * s, y - .22 * s, .018 * s); } } },
};
export const SORTEN = Object.keys(WELTEN), GOLD = 46;

const lager = new Map();
function bild(key, r, male) {
  let c = lager.get(key); if (c) return c; if (lager.size > 90) { for (const x of lager.values()) x.width = 0; lager.clear(); }
  c = blatt(); const d = Math.min(2, globalThis.devicePixelRatio || 1), n = Math.ceil(r * 1.04 * d) * 2; c.width = c.height = n; c.mass = n / d; const g = c.getContext("2d"); g.translate(n / 2, n / 2); g.scale(r * d, r * d); male(g); lager.set(key, c); return c;
}
/** vorgemalte Bilder freigeben (Spielende, neue Größe) */
export function leereKugeln() { for (const x of lager.values()) x.width = 0; lager.clear(); }
const welt = (g, sorte, st, nacht) => {
  const w = WELTEN[sorte], [a, b, c] = w.himmel(nacht); g.save(); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip(); g.fillStyle = nach(g, 0, -1, 0, .7, [0, a], [.5, b], [1, c]); g.fillRect(-1, -1, 2, 2); w.malen(g, st, nacht);
  g.save(); g.translate(0, WORT_Y); g.scale(1, .46); licht(g, 0, 0, 1.15, "12,6,48", nacht ? .4 : .52); g.restore(); g.restore();   // das Wort steht vor einem weichen Schatten
};
/** das Glas: dunkler Rand für die Rundung, heller Saum, großer Glanz oben links, Widerschein unten rechts */
const glas = (g, h) => {
  g.save(); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip(); let v = g.createRadialGradient(-.16, -.2, .5, 0, 0, 1); v.addColorStop(0, "rgba(10,6,50,0)"); v.addColorStop(.78, hsl(h, 80, 20, .1)); v.addColorStop(1, hsl(h, 80, 12, .62)); g.fillStyle = v; g.fillRect(-1, -1, 2, 2);
  v = g.createRadialGradient(0, 0, .86, 0, 0, 1); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(.72, hsl(h + 10, 100, 84, .22)); v.addColorStop(.93, hsl(h + 10, 100, 92, .85)); v.addColorStop(1, hsl(h, 100, 80, .5)); g.fillStyle = v; g.fillRect(-1, -1, 2, 2);
  g.fillStyle = nach(g, 0, -.98, 0, -.2, [0, "rgba(255,255,255,.42)"], [.6, "rgba(255,255,255,.07)"], [1, "rgba(255,255,255,0)"]); g.beginPath(); g.ellipse(0, -.52, .76, .43, 0, 0, 7); g.fill();
  g.save(); g.rotate(-.72); g.fillStyle = nach(g, -.3, 0, .3, 0, [0, "rgba(255,255,255,.35)"], [.5, "rgba(255,255,255,.98)"], [1, "rgba(255,255,255,.45)"]); oval(g, 0, -.79, .27, .075); g.fillStyle = "rgba(255,255,255,.9)"; kreis(g, .4, -.7, .045); g.restore();
  g.lineCap = "round"; for (const [b, a] of [[.13, .16], [.07, .3], [.03, .75]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = b; g.beginPath(); g.arc(0, 0, .86, .42, 1.12); g.stroke(); } g.restore();
};
const gold = g => {
  g.save(); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip(); const v = g.createRadialGradient(0, .1, .1, 0, 0, 1); v.addColorStop(0, "#fffbd8"); v.addColorStop(.5, "#ffd25e"); v.addColorStop(1, "#f08a2c"); g.fillStyle = v; g.fillRect(-1, -1, 2, 2); g.fillStyle = "rgba(255,255,255,.28)"; for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * PI / 5); eck(g, [0, 0], [-.12, -1.1], [.12, -1.1]); g.restore(); }
  g.translate(0, .1); g.scale(.02, .02); kopfMalen(g, 27, FELLE[0], { freut: true, blinzelt: false, blick: [0, 0] }); g.restore();
};

/** was in der Kugel schwebt; saat macht jede Kugel anders */
function schweben(g, art, r, t, saat) {
  for (let i = 0; i < 9; i++) {
    const a = zufall(saat + i), b = zufall(saat + i + 40), s = .6 + .8 * zufall(saat + i + 80), q = (b + t * (.05 + .05 * a)) % 1; let x = (a - .5) * 1.6, y = art === "blasen" ? .75 - q * 1.6 : art === "sterne" || art === "leuchten" ? b * 1.5 - .8 : -.85 + q * 1.6; x += Math.sin(t * (.6 + a) + i * 2) * (art === "leuchten" ? .12 : .05); if (art === "leuchten") y += Math.cos(t * .7 + i) * .08; if (art === "sand") x = (((a + t * (.05 + .05 * b)) % 1) - .5) * 1.8, y = b * 1.2 - .4;
    const rand = 1 - (x * x + y * y) / .85; if (rand <= 0) continue; const al = Math.min(1, rand * 4) * (art === "sterne" || art === "leuchten" ? .25 + .75 * Math.sin(t * 2 + i * 1.7) ** 2 : .85); x *= r; y *= r;
    if (art === "leuchten") { g.fillStyle = `rgba(230,255,120,${al * .3})`; kreis(g, x, y, r * .06); g.fillStyle = `rgba(250,255,200,${al})`; kreis(g, x, y, r * .022); }
    else if (art === "blueten") { g.fillStyle = `rgba(255,225,240,${al})`; oval(g, x, y, r * .042 * s, r * .022 * s, t + i); }
    else if (art === "blasen") { g.fillStyle = `rgba(225,255,255,${al * .4})`; kreis(g, x, y, r * .045 * s); g.fillStyle = `rgba(255,255,255,${al})`; kreis(g, x - r * .012, y - r * .012, r * .014 * s); }
    else { g.fillStyle = art === "sand" ? `rgba(255,240,190,${al})` : `rgba(255,255,255,${al})`; kreis(g, x, y, r * (art === "schnee" ? .028 : .02) * s); }
  }
}
/** Nr. i der Grundkugeln (und ihr Glas) vormalen – je Bild eine, damit später nichts stockt */
export function waerme(i, r) { const R = Math.round(r), s = SORTEN[i >> 1]; if (!s) return; bild(`${s}/0/${i % 2}/${R}`, R, q => welt(q, s, 0, !!(i % 2))); bild(`glas/${WELTEN[s].h}/${R}`, R, q => glas(q, WELTEN[s].h)); }
/** Schein hinter der Kugel, kräftiger je Stufe – liegt unter allen Kugeln */
export function kugelSchein(g, x, y, r, sorte, stufe) { if (stufe === 4) licht(g, x, y, r * 2.5, "255,205,100", .95); else if (stufe) licht(g, x, y, r * (1.32 + .12 * stufe), tonRgb(WELTEN[sorte].h), .34 + .14 * stufe); }
/** eine Glaskugel um 0/0. o: { sorte, stufe 0..4, nacht, t, saat, ziel = Halbmesser in Ruhe (dafür wird vorgemalt) } */
export function glaskugel(g, r, o) {
  const R = Math.round(o.ziel || r), st = o.stufe, au = st === 4, h = au ? 40 : WELTEN[o.sorte].h, B = bild(au ? `gold/${R}` : `${o.sorte}/${st}/${o.nacht ? 1 : 0}/${R}`, R, q => au ? gold(q) : welt(q, o.sorte, st, o.nacht)), G = bild(`glas/${h}/${R}`, R, q => glas(q, h)), m = B.mass * r / R;
  g.drawImage(B, -m / 2, -m / 2, m, m); if (!au) schweben(g, WELTEN[o.sorte].teil, r, o.t, Math.floor(o.saat * 100)); g.drawImage(G, -m / 2, -m / 2, m, m);
  if (st > 1) for (let i = 0; i < st - 1; i++) { const u = (o.t * .45 + o.saat + i * .47) % 1, w = -2.2 + i * 2.1 + Math.floor(o.t * .45 + o.saat + i * .47) * 1.3; funkel(g, Math.cos(w) * r * .9, Math.sin(w) * r * .9, r * .34 * Math.sin(u * PI), Math.sin(u * PI)); }   // hochwertige Kugeln blitzen am Rand
}
