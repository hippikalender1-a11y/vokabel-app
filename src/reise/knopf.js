// 696 Einheitliche Knöpfe und Sprechblase auf den Zeichenflächen (Regel des Nutzers): was die App steuert, ist rund (Kreis nur mit Symbol, „Weiter“
// mit runden Enden) – was zum Spiel gehört, hat abgerundete Ecken. Runde Knöpfe und normale Knöpfe sind gleich hoch (HOCH).
import { SCHRIFT, clamp, textFeld } from "./spielbau.js";

export const HOCH = 46, ECKE = 14;
const verlauf = (g, y0, y1, a, b) => { const v = g.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, a); v.addColorStop(1, b); return v; };
/** Knopf um (x, y). o: { haupt: türkis, bringt weiter | sonst ruhig violett, rund: runde Enden (App-Steuerung), aus: blass, licht: 0..1 zusätzliches Leuchten, fs } */
export function knopf(g, t, x, y, b, h = HOCH, o = {}) {
  const x0 = x - b / 2, y0 = y - h / 2, r = o.rund ? h / 2 : ECKE; g.save(); if (o.aus) g.globalAlpha *= .42;
  if (o.rund) { g.fillStyle = o.haupt ? "rgba(64,222,212,.3)" : "rgba(190,200,255,.17)"; g.beginPath(); g.roundRect(x0, y0, b, h, r); g.fill(); textFeld(g, t, x, y + 1, b - 20, h - 8, o.fs || 18, "#fff", 800); g.restore(); return; }   // 719: wie .app-weiter – flache, durchscheinende Fläche
  g.shadowColor = o.licht ? `rgba(255,215,106,${o.licht})` : o.haupt ? "rgba(60,230,220,.5)" : "rgba(5,4,40,.4)"; g.shadowBlur = o.licht ? 30 : o.haupt ? 24 : 14; g.shadowOffsetY = o.haupt || o.licht ? 0 : 5;
  g.fillStyle = o.haupt ? verlauf(g, y0, y0 + h, "#7ff5e6", "#22bfc4") : verlauf(g, y0, y0 + h, "#625eb0", "#3f3b8a"); g.beginPath(); g.roundRect(x0, y0, b, h, r); g.fill(); g.shadowColor = "transparent"; g.shadowBlur = g.shadowOffsetY = 0;
  g.save(); g.clip(); g.strokeStyle = o.haupt ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.3)"; g.lineWidth = 2; g.beginPath(); g.roundRect(x0 - 1, y0, b + 2, h + 8, r); g.stroke(); g.restore();   // heller Saum nur oben, kein Umriss
  textFeld(g, t, x, y + 1, b - 20, h - 8, o.fs || 18, o.haupt ? "#04303a" : "#fff", 800); g.restore();
}
/** weißer Kreis mit „?“ */
export function hilfeKnopf(g, x, y, d = HOCH) {
  g.save(); g.shadowColor = "rgba(200,215,255,.6)"; g.shadowBlur = 14; g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, d / 2, 0, 7); g.fill(); g.restore();
  g.save(); g.fillStyle = "#2a2270"; g.font = `900 ${d * .55}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", x, y + 1.5); g.restore();
}
/** Sprechblase mit leicht abgerundeten Ecken; (zx, zy) = Mund, zu dem der Zipfel zeigt. a = Deckkraft */
export function sprechblase(g, t, x, y, b, h, a, zx, zy, fs = 17) {
  t = String(t).replace(/„[^“]{1,18}“/g, q => q.replace(/ /g, "\u00a0"));   // was in Anführungszeichen steht, bleibt zusammen
  if (a <= .01) return; g.save(); g.globalAlpha *= a; g.fillStyle = "#eef1ff"; g.beginPath(); g.roundRect(x, y, b, h, 12); g.fill(); g.beginPath();
  if (zy < y || zy > y + h) { const m = clamp(zx, x + 22, x + b - 22), rand = zy < y ? y + 1 : y + h - 1, s = zy < y ? -11 : 11; g.moveTo(m - 10, rand); g.quadraticCurveTo(m - 1, rand + s * .4, m + (zx > m ? 5 : zx < m ? -5 : 3), rand + s); g.quadraticCurveTo(m + 6, rand + s * .35, m + 11, rand); }
  else { const m = clamp(zy, y + 15, y + h - 13), rand = zx < x ? x + 1 : x + b - 1, s = zx < x ? -10 : 10; g.moveTo(rand, m - 9); g.quadraticCurveTo(rand + s * .4, m, rand + s, m + 5); g.quadraticCurveTo(rand + s * .4, m + 8, rand, m + 9); }
  g.fill(); textFeld(g, t, x + b / 2, y + h / 2 + 1, b - 24, h - 8, fs, "#15123f", 800); g.restore();
}
