// 617: Ringe der Planeten in der Reise. Jeder Ring wird in zwei Hälften gezeichnet: vorn = 0 hinter dem Planeten (zuerst), vorn = 1 davor.
//   schlicht  ein einfacher Reif (wie vor 617)
//   fein      viele durchscheinende Bänder mit Lücken, Schatten von Ring und Planet
//   eis       Staub und Brocken, die um den Planeten ziehen
//   licht     schmaler Lichtreif, ein Lichtpunkt läuft um
//   mond      schmaler Ring und ein kleiner Mond
//   gemischt  je Planet eine andere Art und Neigung, einzelne ohne Ring
import { zufall } from "./sterne.js";

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** g: Zeichenfläche, schein(x, y, r, "r,g,b", alpha): weicher Lichtfleck -> ring(x, y, r, Farbton, satt, Nummer, vorn, alpha, art, uhr) */
export function baueRinge(g, schein) {
  const halb = (x, y, a, b, k, w, vorn) => { const s = vorn ? 0 : Math.PI, e = s + Math.PI; g.beginPath(); g.ellipse(x, y, b, b * k, w, s, e); g.ellipse(x, y, a, a * k, w, e, s, true); g.closePath(); };
  const BAND = [[1.24, 1.30, .22, 50], [1.32, 1.43, .5, 62], [1.44, 1.47, .28, 48], [1.48, 1.62, .78, 74], [1.625, 1.645, .4, 56], [1.65, 1.74, .7, 68], [1.80, 1.90, .52, 64], [1.905, 1.93, .3, 80], [1.98, 2.0, .22, 70]];
  const EIS = (() => { const zz = zufall(57); return Array.from({ length: 130 }, () => { const q = zz(); return [1.28 + .72 * Math.pow(zz(), .8), zz() * 6.283, .3 + Math.pow(zz(), 3) * 1.15, q, zz()]; }); })();
  // Licht von links oben: links hell, rechts hinten liegt der Schatten des Planeten auf dem Ring
  const lichtL = (x, y, r, h, s, l, a, vorn) => { const gr = g.createLinearGradient(x - r * 2, y, x + r * 2, y); gr.addColorStop(0, hsl(h, s, Math.min(96, l + 14), a)); gr.addColorStop(.3, hsl(h, s, l, a)); if (vorn) { gr.addColorStop(.62, hsl(h, s, l - 8, a * .9)); gr.addColorStop(1, hsl(h, s, l - 16, a * .7)); } else { gr.addColorStop(.56, hsl(h, s, l - 10, a * .8)); gr.addColorStop(.68, hsl(h, s, 10, a * .75)); gr.addColorStop(.84, hsl(h, s, 14, a * .6)); gr.addColorStop(.95, hsl(h, s, l - 14, a * .7)); gr.addColorStop(1, hsl(h, s, l - 14, a * .7)); } return gr; };
  function schattenAuf(x, y, r, k, w, a) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); for (const [d, q] of [[.10, .16], [.14, .16], [.18, .12]]) { halb(x + r * .05, y - r * d, r * 1.3, r * 1.86, k * .9, w, 1); g.fillStyle = "rgba(5,6,24," + q * a + ")"; g.fill(); } g.restore(); }
  function mond(x, y, r, h, satt, i, vorn, basis, UHR) { const w = UHR * .5 + i * 2, c = Math.cos(w), s = Math.sin(w); if ((s > 0) !== !!vorn) return; const mx = x + c * r * 2.25, my = y + s * r * .5 + c * r * -.28, mr = r * (.16 + .03 * s); g.globalAlpha = basis;
    const gr = g.createRadialGradient(mx - mr * .4, my - mr * .4, mr * .1, mx, my, mr); gr.addColorStop(0, satt ? hsl(h + 30, 40, 90) : hsl(h, 12, 66)); gr.addColorStop(.6, satt ? hsl(h + 30, 28, 58) : hsl(h, 12, 42)); gr.addColorStop(1, hsl(h + 30, 30, 20)); g.fillStyle = gr; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); }
  return function ring(x, y, r, h, satt, i, vorn, alpha, artWahl, UHR) { if (alpha <= 0) return; const basis = g.globalAlpha * alpha, s = satt ? 72 : 14, dl = satt ? 0 : -16; let art = artWahl; g.save(); g.globalAlpha = basis;
    let k = .24, w = -.14; if (art === "gemischt") { art = ["fein", "eis", "licht", "mond", "keiner"][[0, 2, 1, 1, 0, 3, 4, 2, 0, 1][i % 10]]; k = [.24, .15, .3, .2, .26][i % 5]; w = [-.14, .22, -.34, .1, -.24][i % 5]; }
    if (art === "schlicht") { const hf = satt ? hsl(h, 90, 62) : hsl(h, 15, 52); g.strokeStyle = hf; g.lineWidth = Math.max(1, r * .122); g.beginPath(); g.ellipse(x, y, r * 1.75, r * .42, -.12, vorn ? 0 : Math.PI, vorn ? Math.PI : 2 * Math.PI); g.stroke(); }
    else if (r < 13 && art !== "keiner") { g.strokeStyle = satt ? hsl(h, 70, 70) : hsl(h, 16, 56); g.lineWidth = Math.max(.6, r * (art === "fein" ? .3 : .1)); g.globalAlpha = basis * (art === "fein" ? .6 : .85); g.beginPath(); g.ellipse(x, y, r * 1.65, r * 1.65 * k, w, vorn ? 0 : Math.PI, vorn ? Math.PI : 2 * Math.PI); g.stroke(); }
    else if (art === "fein" || art === "mond") {   // viele feine Bänder mit Lücke, durchscheinend
      const B = art === "mond" ? [[1.42, 1.45, .7, 74], [1.47, 1.58, .72, 72], [1.6, 1.63, .9, 86]] : BAND;
      if (vorn) schattenAuf(x, y, r, k, w, art === "mond" ? .6 : 1);
      for (const [a, b, al, l] of B) { halb(x, y, r * a, r * b, k, w, vorn); g.fillStyle = lichtL(x, y, r, h + (l - 62) * .7, s * .8, l + dl, al * (vorn ? .95 : .85), vorn); g.fill(); }
      if (art === "mond") mond(x, y, r, h, satt, i, vorn, basis, UHR); }
    else if (art === "eis") {   // Staub und Eisbrocken, die um den Planeten ziehen
      halb(x, y, r * 1.3, r * 1.98, k, w, vorn); g.fillStyle = lichtL(x, y, r, h, s * .7, 66 + dl, .26, vorn); g.fill(); halb(x, y, r * 1.5, r * 1.72, k, w, vorn); g.fill();
      const cw = Math.cos(w), sw = Math.sin(w), n = r < 24 ? 50 : EIS.length; for (let j = 0; j < n; j++) { const [a, p0, gr, q, v] = EIS[j], p = p0 + UHR * .34 / Math.pow(a, 1.5), c = Math.cos(p), si = Math.sin(p); if ((si > 0) !== !!vorn) continue; const u = c * a * r, z = si * a * r * k, X = x + u * cw - z * sw, Y = y + u * sw + z * cw, dunkel = !vorn && c > .25 && c < .72 ? .25 : 1, f = .55 + .45 * Math.abs(Math.sin(UHR * (1 + 2 * v) + j)), R = Math.max(.35, r * .024 * gr * (1 + .25 * si));
        g.globalAlpha = basis * dunkel * (q > .82 ? f : .55 + .45 * q); g.fillStyle = q > .82 ? (satt ? "#fff" : "#c3c9e6") : hsl(h + (v - .5) * 50, s * .8, 68 + 22 * v + dl); g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); } }
    else if (art === "licht") {   // schmaler Lichtreif mit Schein, ein Lichtpunkt läuft um
      const bogen = (a, b, al, f) => { g.globalAlpha = basis * al; g.lineWidth = b; g.strokeStyle = f; g.beginPath(); g.ellipse(x, y, r * a, r * a * k, w, vorn ? 0 : Math.PI, vorn ? Math.PI : 2 * Math.PI); g.stroke(); }; const f = satt ? hsl(h, 95, 66) : hsl(h, 20, 56);
      for (const [b, al] of [[.34, .05], [.22, .08], [.12, .14]]) bogen(1.7, r * b, al, f); bogen(1.7, Math.max(.7, r * .032), .95, satt ? hsl(h, 95, 84) : hsl(h, 20, 70)); bogen(1.52, Math.max(.4, r * .012), .45, f); bogen(1.84, Math.max(.4, r * .012), .35, f);
      if (satt) for (let j = 0; j < 14; j++) { const p = UHR * .9 + i - j * .055, c = Math.cos(p), si = Math.sin(p); if ((si > 0) !== !!vorn) continue; const u = c * r * 1.7, z = si * r * 1.7 * k, X = x + u * Math.cos(w) - z * Math.sin(w), Y = y + u * Math.sin(w) + z * Math.cos(w); g.globalAlpha = basis * (1 - j / 14) * .9; g.fillStyle = "#fff"; g.beginPath(); g.arc(X, Y, r * .05 * (1 - j / 18), 0, 7); g.fill(); if (!j) { g.globalAlpha = basis; schein(X, Y, r * .26, "255,255,255", .55); } } }
    g.restore(); }
}
