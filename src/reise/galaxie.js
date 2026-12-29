// 698 Galaxie: steht für einen Schulordner (Planeten stehen seitdem für Tage). Fünf Formen, Farbton je Ordner. Die Scheibe wird einmal von oben gemalt und dann
// schräg gestellt und langsam in ihrer Ebene gedreht.
import { zufall } from "./sterne.js";
const PI = Math.PI, N = 320, lager = new Map(), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glatt = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const rgb = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }, mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
// arme, Windung, Balken (halbe Länge), Reif
export const FORMEN = [{ arme: 2, w: 3.1, name: "Spirale" }, { arme: 2, w: 2.4, balken: .3, name: "Balkenspirale" }, { arme: 4, w: 2.7, name: "Vierarmig" }, { arme: 2, w: 1.6, reif: .68, name: "Ringgalaxie" }, { arme: 3, w: 4, name: "Wirbel" }];
function scheibe(h, form) {
  const key = h + "/" + form; if (lager.has(key)) return lager.get(key); const F = FORMEN[form], c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), B = g.createImageData(N, N), D = B.data, z = zufall(form * 31 + 7), P = Array.from({ length: 7 }, () => [z() * 6.28, 2 + z() * 7, 1 + Math.floor(z() * 4)]);
  const KERN = [255, 246, 222], WARM = mix(rgb(h, .9, .72), [255, 214, 170], .35), ARM = rgb(h, .88, .66), RAND = rgb(h + 28, .85, .62), KNOTEN = rgb(h - 40, .95, .74);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1, r = Math.hypot(x, y); if (r > 1) continue; const w = Math.atan2(y, x), q = Math.log(r + .09) * F.w, innen = F.balken ? glatt(F.balken * .7, F.balken * 1.3, r) : glatt(.03, .2, r);
    let stoer = 0; for (const [ph, f, m] of P) stoer += Math.sin(q * f * .8 + w * m + ph) / 7; const welle = Math.cos(F.arme * (w - q) + stoer * 1.1), arm = Math.pow(clamp(.5 + .5 * welle), 2.6), staub = Math.pow(clamp(.5 + .5 * Math.cos(F.arme * (w - q) + .95 + stoer)), 7);
    let a = (arm * .95 + .16 + stoer * .16) * innen * Math.exp(-r * 1.5) * glatt(1, .62, r) * 1.7; if (F.reif) a = a * glatt(F.reif + .1, F.reif - .25, r) * .8 + Math.exp(-(((r - F.reif) / .085) ** 2)) * (.72 + stoer * .7);
    if (F.balken) a += Math.exp(-((y / .07) ** 2)) * glatt(F.balken * 1.25, F.balken * .8, Math.abs(x)) * .75; const kern = Math.exp(-((r / .13) ** 2)) + .5 * Math.exp(-((r / .27) ** 2)); a *= 1 - staub * .55 * innen;
    const f = mix(mix(mix(WARM, ARM, glatt(.12, .45, r)), RAND, glatt(.45, .95, r)), KERN, clamp(kern)), k = (j * N + i) * 4, al = clamp(a + kern); D[k] = f[0]; D[k + 1] = f[1]; D[k + 2] = f[2]; D[k + 3] = al * 255;
  }
  g.putImageData(B, 0, 0); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 420; i++) { const r = .1 + .86 * Math.sqrt(z()), k = Math.floor(z() * F.arme) / F.arme * 2 * PI, w = F.reif && z() < .7 ? z() * 6.28 : Math.log(r + .09) * F.w + k + (z() - .5) * .8, R = F.reif && z() < .7 ? F.reif + (z() - .5) * .16 : r, x = N / 2 * (1 + Math.cos(w) * R), y = N / 2 * (1 + Math.sin(w) * R), hell = z(), s = (.5 + 1.7 * hell ** 5) * N / 320, C = z() < .16 ? KNOTEN : [255, 255, 255]; if (hell > .93) { const v = g.createRadialGradient(x, y, 0, x, y, s * 5); v.addColorStop(0, `rgba(${C.map(Math.round)},.7)`); v.addColorStop(1, `rgba(${C.map(Math.round)},0)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, s * 5, 0, 7); g.fill(); } g.globalAlpha = (.3 + .7 * hell) * glatt(1, .7, R); g.fillStyle = `rgb(${C.map(Math.round)})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.globalAlpha = 1; }
  if (lager.size > 24) lager.clear(); lager.set(key, c); return c;
}
/** Mitte x/y, r = halbe Breite; nr bestimmt Form und Neigung */
export function galaxieMalen(g, x, y, r, h, nr, t = 0) {
  const form = (nr - 1) % FORMEN.length, neig = [-.38, .3, -.2, .42, -.5][form], k = [.5, .46, .6, .5, .56][form], B = scheibe(h, form); g.save(); g.translate(x, y); g.rotate(neig);
  g.save(); g.scale(1, k * 1.25); const c = rgb(h, .9, .62).map(Math.round), v = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.45); v.addColorStop(0, `rgba(${c},.42)`); v.addColorStop(.55, `rgba(${c},.13)`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.beginPath(); g.arc(0, 0, r * 1.45, 0, 7); g.fill(); g.restore();
  g.save(); g.scale(1, k); g.rotate(t * .06); g.imageSmoothingQuality = "high"; g.drawImage(B, -r, -r, 2 * r, 2 * r); g.restore();
  g.save(); g.scale(1, .82); const q = g.createRadialGradient(0, 0, 0, 0, 0, r * .3); q.addColorStop(0, "rgba(255,252,238,.95)"); q.addColorStop(.35, "rgba(255,238,205,.55)"); q.addColorStop(1, "rgba(255,225,190,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * .3, 0, 7); g.fill(); g.restore(); g.restore();
}
