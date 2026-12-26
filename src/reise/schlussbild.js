// 673 Gemeinsames Schlussbild aller Minispiele: das fertige Bild bleibt stehen, die Weltraumkatze fliegt herein und sagt einen passenden Satz,
// darunter Titel, Sterne (gold = Wort ohne Fehler und ohne Tipp) und „Weiter“. Keine Zeit, kein „Noch einmal“ (Wunsch des Nutzers).
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { clamp, lerp, licht, textFeld } from "./spielbau.js";
import { nach, neonF, weg } from "./strombild.js";

const weich = u => u * u * (3 - 2 * u);
const ZEHEN = [[-.3, .02, .115, 2.35, 5.35], [-.125, -.13, .125, 2.95, 5.75], [.125, -.13, .125, 3.67, 6.47], [.3, .02, .115, 4.08, 7.08]];
function stern(g, x, y, r, f) { g.fillStyle = f; g.beginPath(); for (let k = 0; k < 10; k++) { const w = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .5 : r; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.closePath(); g.lineJoin = "round"; g.lineWidth = r * .22; g.strokeStyle = f; g.stroke(); g.fill(); }

/**
 * t = Sekunden seit dem Schluss. o: { satz (sagt die Katze), titel, k Sterne von n (n = 0: keine Zeile), von: [x, y, r] = Platz der Katze im Spiel, von dem sie losfliegt
 * (dort dann nicht mehr malen; ohne Angabe kommt sie von links), fell, dunkel = wie stark das Bild zurücktritt }.
 * Ergebnis: Höhe des Knopfs „Weiter“, solange er noch nicht da ist undefined
 */
export function schlussBild(g, W, H, UHR, t, { satz = "", titel = "Geschafft!", k = 0, n = 0, von = null, fell = FELLE[0], dunkel = .28 }) {
  const cx = W / 2, e = Math.min(W, 620), ku = Math.min(1, H / 780), cy = H * .29, r = e * .1 * ku, da = weich(clamp(t / .7)), karte = weich(clamp((t - .85) / .4)), blase = weich(clamp((t - 1.05) / .3));
  g.save(); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.fillStyle = `rgba(6,5,34,${dunkel * da})`; g.fillRect(0, 0, W, H); licht(g, cx, cy, e * .62, "110,90,255", .34 * da); licht(g, cx, H * .56, e * .8, "6,5,34", Math.min(.62, dunkel * 1.5) * da);
  // Pfote aus Licht: vier Zehenbögen, die sich nacheinander zeichnen
  const zug = clamp((t - .15) / 1.1); ZEHEN.forEach(([x, y, q, a, b], i) => { const u = clamp(zug * 4 - i); if (!u) return; g.beginPath(); g.arc(cx + x * e, cy + (y - .06) * e * ku, q * e * ku, a, lerp(a, b, u)); neonF(g, al => nach(g, cx - e * .4, 0, cx + e * .4, 0, [0, `rgba(255,150,230,${al})`], [.5, `rgba(255,226,190,${al})`], [1, `rgba(255,150,220,${al})`]), 1.35); });
  // Katze: fliegt von ihrem Platz im Spiel (oder von links) in einem Bogen in die Mitte
  const f = weich(clamp(t / 1.05)), [vx, vy, vr] = von || [-W * .25, H * .53, r], kr = lerp(vr, r, f), kx = lerp(vx, cx, f) + Math.sin(UHR * 1.1) * 4 * f, ky = lerp(vy, cy, f) + Math.sin(UHR * 1.7) * 5 * f - Math.sin(f * Math.PI) * 40, ring = clamp(f * 1.6 - .6);
  const bahn = v => { if (ring <= 0) return; g.save(); g.globalAlpha = ring; g.translate(kx, ky + kr * 1.25); g.rotate(-.13); g.beginPath(); if (v) g.ellipse(0, 0, e * .36, e * .062, 0, -.1, Math.PI + .3); else g.ellipse(0, 0, e * .36, e * .062, 0, Math.PI + .3, 6.18); neonF(g, al => nach(g, -e * .36, 0, e * .36, 0, [0, `rgba(150,110,255,${al * .1})`], [.35, `rgba(255,190,110,${al})`], [.75, `rgba(255,226,170,${al})`], [1, `rgba(120,220,255,${al * .2})`]), 1.3); g.restore(); };
  bahn(0); g.save(); g.translate(kx, ky); g.rotate(Math.sin(f * Math.PI) * .45 - .1 * f + Math.sin(UHR * 1.3) * .04 * f); katzeMalen(g, kr, fell, { t: UHR, freut: true, frei: true, blinzelt: false, blick: [0, -.2], schweif: -1 }); g.restore(); bahn(1);
  if (karte <= 0) { g.restore(); return undefined; }
  // Sprechblase unter der Katze, der Zipfel zeigt zu ihr
  if (satz && blase > 0) { const h = 36, y = lerp(cy + r * 3.05, H * .565 - 27, .5) + 1, b = Math.min(W - 40, 330); g.save(); g.globalAlpha = blase; g.translate(cx, y + (1 - blase) * 8); g.fillStyle = "#eef1ff"; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, h / 2); g.fill(); g.beginPath(); g.moveTo(-10, -h / 2 + 1); g.quadraticCurveTo(-1, -h / 2 - 5, 3, -h / 2 - 11); g.quadraticCurveTo(6, -h / 2 - 4, 12, -h / 2 + 1); g.fill(); textFeld(g, satz, 0, 1, b - 30, h - 4, 17, "#15123f", 800); g.restore(); }
  // Titel mit Lorbeer
  const y = H * .565 + (1 - karte) * 18, b = Math.min(W - 84, 330); g.globalAlpha = karte;
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const w = i / 5, X = cx + d * (b / 2 + 14 + Math.sin(w * 2.6) * 11), Y = y + 26 - w * 60; for (const q of [-1, 1]) { g.save(); g.translate(X, Y); g.rotate(d * (.5 - w * .75) + q * .75); g.fillStyle = q > 0 ? "#ffd98a" : "#f0ae4e"; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4.4, -7, 0, -14); g.quadraticCurveTo(4.4, -7, 0, 0); g.fill(); g.restore(); } }
  const P = [[cx - b / 2 + 16, y - 25], [cx + b / 2 - 16, y - 25], [cx + b / 2, y], [cx + b / 2 - 16, y + 25], [cx - b / 2 + 16, y + 25], [cx - b / 2, y]]; weg(g, P); g.fillStyle = nach(g, 0, y - 25, 0, y + 25, [0, "#33248a"], [1, "#191150"]); g.fill(); weg(g, P); neonF(g, al => nach(g, cx - b / 2, 0, cx + b / 2, 0, [0, `rgba(160,120,255,${al})`], [1, `rgba(100,235,255,${al})`]), .8); g.save(); g.translate(cx, y); g.transform(1, 0, -.12, 1, 0, 0); textFeld(g, titel, 0, 1, b - 40, 44, 29, "#fff", 900); g.restore();
  // Sterne: einer je Wort, die goldenen springen nacheinander auf
  let yk = y + 62;
  if (n > 0) { const y2 = y + 58, bb = Math.min(W - 44, 340), d = Math.min(34, (bb - 26) / n), rs = Math.min(12.5, d * .44); g.fillStyle = "rgba(34,26,104,.86)"; g.beginPath(); g.roundRect(cx - bb / 2, y2 - 22, bb, 44, 22); g.fill();
    for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * d, u = clamp((t - 1.25 - i * .07) / .3), an = i < k && u > 0; stern(g, x, y2 + 1, rs, "rgba(150,145,225,.34)"); if (an) { if (n < 9) licht(g, x, y2, rs * 2, "255,205,100", .4 * u); stern(g, x, y2 + 1, rs * (u < 1 ? u * (1 + .5 * Math.sin(u * Math.PI)) : 1), "#ffd76a"); } } yk = y2 + 60; }
  licht(g, cx, yk, 150, "60,200,255", .3 * karte); g.fillStyle = nach(g, 0, yk - 24, 0, yk + 24, [0, "#35c9ec"], [1, "#1573c4"]); g.beginPath(); g.roundRect(cx - 110, yk - 23, 220, 46, 23); g.fill(); g.fillStyle = nach(g, 0, yk - 22, 0, yk, [0, "rgba(255,255,255,.3)"], [1, "rgba(255,255,255,0)"]); g.beginPath(); g.roundRect(cx - 107, yk - 21, 214, 21, 18); g.fill(); textFeld(g, "Weiter", cx, yk + 1, 190, 40, 21, "#fff", 800);
  g.restore(); return karte > .9 ? yk : undefined;
}
