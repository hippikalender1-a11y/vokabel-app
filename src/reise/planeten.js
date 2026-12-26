// 653 Entwurf „Planeten verschmelzen“ (Idee des Nutzers): kleine Planeten mit Wörtern fallen in ein Glas. Berühren sich Wort und Übersetzung, verschmelzen sie
// zu einem höherwertigen Planeten (Schein, Ring, Monde), der gleich das nächste Wort trägt (679) – im Glas liegt also nie etwas ohne Wort. Nach vier Stufen oder wenn keine
// neuen Wörter mehr da sind, steigt er als Sonne auf und macht Platz. Der Partner eines Worts fällt spätestens nach wenigen Würfen (naechsteKugel); Partner, die nah
// beieinander liegen, ziehen sich an. Wird es zu voll, saugt die Katze ein paar Planeten ab (sie kommen einmal wieder). Danebenwerfen ist kein Fehler.
// Ist alles gefallen, tippt man den Rest paarweise an. Drei Glasböden wechseln sich ab.
import { clamp, hsl, lerp, machSterne, mische, sterneMalen } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { OBEN, UNTEN, kugel, licht, spielRahmen, tonRgb } from "./spielrahmen.js";

export const PL_PAARE = 14, PL_VOR = 4, PL_ABSTAND = 3, PL_HALB = 4, BODEN = ["schale", "huegel", "schraeg"], STUFE = [1, 1.06, 1.12, 1.18, 1.3];
/** Glasboden: Höhe über x (−1 … 1 quer durchs Glas), 0 = ganz unten */
export const bodenHoehe = (art, q) => art === "schale" ? q * q * 78 : art === "huegel" ? (1 - q * q) * 58 : (q + 1) * 34;
/**
 * Was fällt als Nächstes? offen = noch nicht gefundene Paare, da[p] = welche Hälften schon im Glas oder unterwegs sind (Bit 1 = Seite 0, Bit 2 = Seite 1), alter[p] = Würfe, seit
 * die erste Hälfte allein ist. Wartet eine Hälfte schon PL_ABSTAND Würfe, kommt ihr Partner sofort; sonst meist ein Partner, ab und zu ein neues Wort (höchstens PL_HALB zugleich offen)
 */
export function naechsteKugel(offen, da, alter) {
  const partner = p => ({ p, s: da[p] === 1 ? 1 : 0 }), halb = offen.filter(p => da[p] === 1 || da[p] === 2).sort((a, b) => (alter[b] || 0) - (alter[a] || 0)), frei = offen.filter(p => !da[p]);
  if (halb.length && (alter[halb[0]] || 0) >= PL_ABSTAND - 1) return partner(halb[0]);
  if (frei.length && (halb.length < 3 || (halb.length < PL_HALB && Math.random() < .25))) return { p: frei[0], s: Math.random() * 2 | 0 };
  return halb.length ? partner(halb[Math.floor(Math.random() ** 1.5 * halb.length)]) : null;
}
/** ein fester Zeitschritt: Kugeln { x, y, vx, vy, r } im Glas { l, r, unten, art }; Ergebnis: Berührungen [[a, b], …] */
export function bewege(K, dt, glas) {
  const mitte = (glas.l + glas.r) / 2, halb = (glas.r - glas.l) / 2, f = x => glas.unten - bodenHoehe(glas.art, clamp((x - mitte) / halb, -1, 1)), nah = [];
  for (const k of K) { k.vy += 1500 * dt; k.ax = k.x; k.ay = k.y; k.x += k.vx * dt; k.y += k.vy * dt; }
  for (let i = 0; i < 7; i++) {
    for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) { const A = K[a], B = K[b], R = A.r + B.r; let dx = B.x - A.x, dy = B.y - A.y; if (Math.abs(dx) > R + 2 || Math.abs(dy) > R + 2) continue; let d = Math.hypot(dx, dy); if (!d) { dx = .01; dy = 1; d = 1; } if (i === 6 && d < R + 1.5) nah.push([A, B]); if (d >= R) continue; const ma = A.r * A.r, mb = B.r * B.r, z = (R - d) / d / (ma + mb); A.x -= dx * z * mb; A.y -= dy * z * mb; B.x += dx * z * ma; B.y += dy * z * ma; }
    for (const k of K) { const st = (f(k.x + 1) - f(k.x - 1)) / 2, l = Math.hypot(st, 1), tief = k.r - (f(k.x) - k.y) / l; if (tief > 0) { k.x += st / l * tief; k.y -= tief / l; } if (k.x < glas.l + k.r) k.x = glas.l + k.r; if (k.x > glas.r - k.r) k.x = glas.r - k.r; }
  }
  for (const k of K) { k.vx = clamp((k.x - k.ax) / dt, -1400, 1400) * .992; k.vy = clamp((k.y - k.ay) / dt, -900, 1600) * .996; if (Math.abs(k.vx) + Math.abs(k.vy) < 9) { k.vx *= .8; k.vy *= .8; } }
  return nah;
}
let letzterBoden = "";

export function startePlaneten(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), PL_PAARE), n = paare.length, art = inhalt.boden || (letzterBoden = mische(BODEN.filter(b => b !== letzterBoden))[0]), wertung = machWertung(paare.map(p => p.key)), stand = Array(n).fill("offen"), unsauber = new Set(), schon = new Set(), HST = machSterne(120), folge = mische(Array.from({ length: n }, (_, i) => i)), alter = {};
    let K = [], jetzt = null, dann = null, zx = null, hand = -9, ueber = 0, saugN = 0, wahl = null, falsch = null, tipp = null, restlos = 0, stehtT = 0; const raus = [], blitze = [];
    const mach = (q, x, y, stufe = 0) => ({ ...q, stufe, x, y, vx: 0, vy: 0, r: 4, h: stufe === 4 ? 46 : [208, 334, 28, 168, 262, 8, 132, 300][Math.random() * 8 | 0], w: (Math.random() - .5) * .24, seit: R.UHR, saat: Math.random() * 9 }), text = k => k.s ? paare[k.p].antwort : paare[k.p].frage, offenN = () => stand.filter(x => x === "offen").length;
    R.sag("Lass Wort und Übersetzung zusammenstoßen!", 4.4, .4);
    function M() { const { W, H } = R, b = Math.min(W - 16, 520), r = clamp(Math.min(b * .111, H * .062), 32, 56), unten = H - UNTEN - 12, linie = Math.max(OBEN + 2 * r + 24, unten - r * 8.2); return { r, b, l: W / 2 - b / 2, re: W / 2 + b / 2, linie, unten, oben: OBEN + r + 4 }; }
    const glas = m => ({ l: m.l + 7, r: m.re - 7, unten: m.unten - 7, art });
    if (n >= 4) { const m = M(); folge.slice(0, PL_VOR).forEach((p, i) => K.push(mach({ p, s: i % 2 }, m.l + m.r + 8 + (i % 3 + .5) * (m.b - 2 * m.r - 16) / 3, m.unten - m.r * 2 - 90 - (i / 3 | 0) * m.r * 2.4))); naechster(); }
    /** welche Hälften liegen im Glas oder sind unterwegs */
    function vorhanden() { const da = {}; for (const k of [...K, jetzt, dann]) if (k && !k.auf) da[k.p] = (da[k.p] || 0) | 1 << k.s; return da; }
    function waehle() { return naechsteKugel(folge.filter(p => stand[p] === "offen"), vorhanden(), alter); }
    function naechster() { jetzt = null; const q = dann || waehle(); dann = null; jetzt = q ? mach(q, 0, 0) : null; dann = jetzt ? waehle() : null; }

    function verschmelze(a, b) {
      K = K.filter(k => k !== a && k !== b); const neu = folge.find(p => stand[p] === "offen" && p !== a.p && !vorhanden()[p]), st = neu == null ? 4 : Math.min(4, Math.max(a.stufe, b.stufe) + 1), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = mach(st === 4 ? { p: -1, s: 0 } : { p: neu, s: Math.random() * 2 | 0 }, x, y, st); if (st < 4) k.h = a.stufe >= b.stufe ? a.h : b.h; k.r = Math.min(a.r, b.r) * .7; K.push(k); blitze.push({ x, y, t: R.UHR, r: M().r * (1.5 + st * .5), h: k.h }); R.funken.streue(x, y, k.h, 18 + st * 10, 1.1 + st * .3); if (wahl === a || wahl === b) wahl = null;
      wertung.richtig(paare[a.p].key); stand[a.p] = !unsauber.has(a.p); R.froh = R.UHR; if (tipp?.p === a.p) tipp = null; R.sag(`${paare[a.p].frage} – ${paare[a.p].antwort}`, 1.8); if (st === 4) k.auf = R.UHR + .7;
    }
    function wurf() { const m = M(); if (!jetzt || R.UHR - hand < .5) return; const k = jetzt; k.x = clamp(zx ?? R.W / 2, m.l + m.r + 8, m.re - m.r - 8); k.y = m.oben; k.r = m.r; k.vy = 260; k.seit = R.UHR; K.push(k); hand = R.UHR; if (tipp) tipp = null; const da = vorhanden(); for (const p of folge) alter[p] = da[p] === 1 || da[p] === 2 ? (alter[p] || 0) + 1 : 0; naechster(); }
    /** zu voll: die obersten drei Planeten hinaus. Beim ersten Mal kommen sie später wieder, beim zweiten Mal geht das Paar ganz mit (zählt dann nicht) – so endet das Spiel immer */
    function saugeAb() {
      saugN++; const hinaus = k => { K = K.filter(q => q !== k); raus.push({ k, t: R.UHR }); }; let ganz = false;
      for (const k of K.filter(k => !k.auf && !k.zu).sort((a, b) => a.y - b.y).slice(0, 3)) {
        if (!K.includes(k)) continue; hinaus(k); if (!schon.has(k.p)) { schon.add(k.p); continue; }
        ganz = true; const im = K.find(q => q.p === k.p); if (im) hinaus(im); if (dann?.p === k.p) dann = null; if (jetzt?.p === k.p) jetzt = null; stand[k.p] = false; wertung.tipp(paare[k.p].key); wertung.richtig(paare[k.p].key);
      }
      if (!jetzt) naechster(); wahl = null; R.uff = R.UHR; R.sag(ganz ? "Zu voll! Diese hier nehme ich ganz mit." : "Zu voll! Ich nehme ein paar heraus.", 2.6);
    }
    function tippeAn(k) {
      if (!wahl || wahl.s === k.s) { wahl = wahl === k ? null : k; return; } const a = wahl; wahl = null;
      if (a.p === k.p) { a.zu = k; k.zu = a; } else { for (const q of [a, k]) { wertung.falsch(paare[q.p].key); unsauber.add(q.p); } falsch = { a, b: k, t: R.UHR }; R.uff = R.UHR; }
    }
    function physik(dt) {
      const m = M(), G = glas(m), N = Math.max(1, Math.round(dt * 120)); for (const k of K) { const z = m.r * STUFE[k.stufe]; k.r += (z - k.r) * (1 - Math.exp(-dt * 11)); }
      for (let i = 0; i < N; i++) {
        for (const k of K) if (k.zu) { const d = Math.hypot(k.zu.x - k.x, k.zu.y - k.y) || 1; k.vx = (k.zu.x - k.x) / d * 420; k.vy = (k.zu.y - k.y) / d * 420; }
        for (const a of K) if (!a.s && !a.zu && !a.auf) { const b = K.find(q => q.p === a.p && q.s && !q.zu && !q.auf), dx = b ? b.x - a.x : 0, dy = b ? b.y - a.y : 0, d = Math.hypot(dx, dy) || 1; if (b && d < (a.r + b.r) * 1.9) { const f = 1700 / 120 / d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } }   // Partner in der Nähe ziehen sich an
        const zieht = K.filter(k => k.zu), rest = K.filter(k => !k.zu && !k.auf); for (const k of zieht) { k.x += k.vx / 120; k.y += k.vy / 120; if (k.zu && Math.hypot(k.zu.x - k.x, k.zu.y - k.y) < k.r * 1.3) { const z = k.zu; k.zu = z.zu = null; verschmelze(k, z); break; } }
        for (const [a, b] of bewege(rest, 1 / 120, G)) if (K.includes(a) && K.includes(b) && a.p === b.p && a.s !== b.s) { verschmelze(a, b); break; }
      }
      for (const k of K) if (k.auf && R.UHR > k.auf) { k.y -= dt * (120 + (R.UHR - k.auf) * 420); k.x += dt * 30; } K = K.filter(k => k.y > -150);
      const hoch = jetzt && K.some(k => !k.auf && R.UHR - k.seit > 1.3 && k.y - k.r < m.linie); ueber = hoch ? ueber + dt : Math.max(0, ueber - dt * 2); if (ueber > 1.5) { ueber = 0; saugeAb(); }
      if (!jetzt && offenN() && !K.some(k => k.zu)) naechster(); if (jetzt && !dann) dann = (q => q && { ...q })(waehle());   // nach dem Absaugen oder Antippen fehlt wieder ein Partner
      if (!jetzt && offenN() && !restlos) { stehtT += dt; if (stehtT > 1.6) { restlos = R.UHR; R.sag("Alles gefallen. Tippe den Rest paarweise an!", 3.4); } } if (jetzt) { stehtT = restlos = 0; }
      if (!offenN() && !R.fertig) { R.froh = R.UHR; R.schluss("Lauter neue Himmelskörper!", 3); }
    }

    // ── Bild ──
    function himmel(m) {
      const { W, H, UHR } = R, b = g.createLinearGradient(0, 0, W * .4, H); b.addColorStop(0, "#10194f"); b.addColorStop(.55, "#251a60"); b.addColorStop(1, "#0d0c33"); g.fillStyle = b; g.fillRect(0, 0, W, H); licht(g, W * .9, H * .24, m.b * .7, "255,120,170", .24); licht(g, W * .08, H * .55, m.b * .75, "60,150,255", .26); sterneMalen(g, W, H, HST, UHR);
      const F = glas(m), mitte = (F.l + F.r) / 2, halb = (F.r - F.l) / 2; g.beginPath(); g.moveTo(m.l, m.linie); g.lineTo(m.l, m.unten + 6); g.lineTo(m.re, m.unten + 6); g.lineTo(m.re, m.linie); g.lineTo(F.r, m.linie); for (let i = 0; i <= 40; i++) { const q = 1 - i / 20; g.lineTo(mitte + q * halb, F.unten - bodenHoehe(art, q)); } g.lineTo(F.l, m.linie); g.closePath(); const w = g.createLinearGradient(m.l, 0, m.re, 0); w.addColorStop(0, "rgba(190,215,255,.62)"); w.addColorStop(.5, "rgba(120,130,235,.5)"); w.addColorStop(1, "rgba(170,190,255,.42)"); g.fillStyle = w; g.fill();
      const v = g.createLinearGradient(F.l, 0, F.r, 0); v.addColorStop(0, "rgba(190,215,255,.15)"); v.addColorStop(.18, "rgba(190,215,255,.03)"); v.addColorStop(1, "rgba(190,215,255,.08)"); g.fillStyle = v; g.fillRect(F.l, m.linie, F.r - F.l, F.unten - m.linie);
      const rot = clamp(ueber / 1.5), li = g.createLinearGradient(0, m.linie - 26, 0, m.linie + 26); if (rot > .05) { li.addColorStop(0, "rgba(255,90,120,0)"); li.addColorStop(.5, `rgba(255,90,120,${.55 * rot})`); li.addColorStop(1, "rgba(255,90,120,0)"); g.fillStyle = li; g.fillRect(F.l, m.linie - 26, F.r - F.l, 52); }
    }
    /** hinter allen Planeten: verschmolzene tragen einen warmen Schein und einen Ring, je Stufe kräftiger */
    function schmuck(k) {
      if (!k.stufe || k.stufe > 3) return; const { x, y, r } = k, q = k.stufe / 3; licht(g, x, y, r * (1.5 + .25 * q), "255,205,120", .5 + .3 * q); g.save(); g.translate(x, y); g.rotate(-.32);
      for (const [f, b, al] of [[1.4, .14, .95], [1.22, .06, .6]]) { const v = g.createLinearGradient(-r * f, 0, r * f, 0); v.addColorStop(0, `rgba(255,236,190,${al})`); v.addColorStop(.5, `rgba(255,190,110,${al})`); v.addColorStop(1, `rgba(255,150,190,${al})`); g.strokeStyle = v; g.lineWidth = r * b * (.7 + .5 * q); g.beginPath(); g.ellipse(0, 0, r * f, r * f * .3, 0, 0, 7); g.stroke(); } g.restore();
    }
    function planet(k, x, y, r, o = {}) {
      const an = wahl === k, f = falsch && (falsch.a === k || falsch.b === k) ? (R.UHR - falsch.t) / .6 : 9, hin = tipp && k.p === tipp.p && !k.auf ? .5 + .5 * Math.sin((R.UHR - tipp.t) * 6) : 0; if (f < 1) x += Math.sin(f * 25) * 5 * (1 - f); g.save(); g.globalAlpha = o.al ?? 1;
      if (an || hin) licht(g, x, y, r * 1.9, an ? "90,255,240" : "255,222,140", an ? .9 : hin); if (k.stufe === 4) licht(g, x, y, r * 2.3, "255,200,90", .9); 
      if (k.stufe === 4) kugel(g, x, y, r, k.h, 95, 62);
      else { kugel(g, x, y, r, k.h, k.s ? 62 : 70, f < 1 ? 58 : k.s ? 36 : 76); if (!k.s) licht(g, x - r * .2, y - r * .25, r * .9, "255,255,255", .3); g.translate(x, y); g.rotate(k.w); steinText(g, k, text(k), r * 1.72, r * 1.05, k.s ? "#fff" : "#1d1650", 19); }
      if (k.stufe > 1 && k.stufe < 4) for (let i = 1; i < k.stufe; i++) { const w = R.UHR * .7 + k.saat + i * 3.14; g.rotate(-k.w); kugel(g, Math.cos(w) * r * 1.12, -Math.abs(Math.sin(w)) * r * 1.06, r * .13, 46, 90, 66); g.rotate(k.w); }   // je Stufe ein kleiner Mond, er zieht über den oberen Rand
      g.restore();
    }
    function zeichne(dt) {
      if (R.UHR > .5) physik(dt); const m = M(), { UHR, W } = R; himmel(m); if (zx == null) zx = W / 2;
      if (jetzt && !R.fertig) {
        const x = clamp(zx, m.l + m.r + 8, m.re - m.r - 8), e = weich(clamp((UHR - hand) / .4)), v = g.createLinearGradient(0, m.oben, 0, m.unten); v.addColorStop(0, "rgba(255,245,200,.24)"); v.addColorStop(1, "rgba(255,245,200,0)"); g.fillStyle = v; g.beginPath(); g.moveTo(x - m.r * .5, m.oben); g.lineTo(x + m.r * .5, m.oben); g.lineTo(x + m.r * .9, m.unten - 40); g.lineTo(x - m.r * .9, m.unten - 40); g.fill();
        if (dann) { const q = dann; q.nx = lerp(q.nx ?? (x > W / 2 ? m.l + 30 : m.re - 30), x > W / 2 ? m.l + 30 : m.re - 30, 1 - Math.exp(-dt * 8)); q.h ??= [208, 334, 28, 168, 262][Math.random() * 5 | 0]; planet({ ...q, stufe: 0, w: 0 }, q.nx, m.oben - 6, m.r * .58, { al: .62 }); }
        planet(jetzt, x, lerp(m.oben - 30, m.oben, e), m.r * (.6 + .4 * e), { al: e });
      }
      for (const k of K) schmuck(k); for (const k of K) planet(k, k.x, k.y, k.r); for (let i = raus.length - 1; i >= 0; i--) { const q = raus[i], u = (UHR - q.t) / .9; if (u > 1) { raus.splice(i, 1); continue; } licht(g, q.k.x, q.k.y - u * 200, 70, "160,255,240", .6 * (1 - u)); planet(q.k, q.k.x, q.k.y - weich(u) * 260, q.k.r * (1 - .5 * u), { al: 1 - u }); }
      for (let i = blitze.length - 1; i >= 0; i--) { const b = blitze[i], u = (UHR - b.t) / .5; if (u > 1) { blitze.splice(i, 1); continue; } licht(g, b.x, b.y, b.r * (1 + u), "255,255,255", .9 * (1 - u)); }
      if (R.fertig && Math.random() < dt * 8) R.funken.streue(m.l + Math.random() * m.b, m.linie + Math.random() * 200, Math.random() * 360, 14, 1.2);
    }
    const bei = (x, y) => K.filter(k => !k.auf && !k.zu).map(k => ({ k, d: Math.hypot(k.x - x, k.y - y) - k.r })).filter(q => q.d < 8).sort((a, b) => a.d - b.d)[0]?.k; let zieht = false;
    return { spielbar: n >= 4, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      groesse() { zx = null; }, ab(x, y) { if (jetzt) { zieht = true; zx = x; } else { const k = bei(x, y); if (k) tippeAn(k); else wahl = null; } }, bew(x) { if (zieht) zx = x; }, los(gut, x) { if (!zieht) return; zieht = false; if (gut) { zx = x; wurf(); } },
      tipp() { const k = jetzt ? K.find(q => q.p === jetzt.p) : K.find(q => !q.auf); if (!k) { R.sag("Sein Partner kommt gleich.", 2.2); return; } tipp = { p: k.p, t: R.UHR }; unsauber.add(k.p); wertung.tipp(paare[k.p].key); wahl = null; },
      zustand() {
        const m = M(), partner = jetzt && K.find(q => q.p === jetzt.p), a = !jetzt && K.find(q => !q.auf && !q.zu && !q.s && K.some(z => z !== q && z.p === q.p)), b = a && K.find(q => q !== a && q.p === a.p), c = a && K.find(q => !q.auf && q.s && q.p !== a.p);
        return { spiel: "planeten", boden: art, rest: offenN(), faellt: (jetzt ? 1 : 0) + (dann ? 1 : 0), jetzt: jetzt && { p: jetzt.p, s: jetzt.s }, gesaugt: saugN, taps: R.fertig ? null : jetzt ? R.UHR - hand > .6 ? [[partner ? partner.x : m.l + 40 + Math.random() * (m.b - 80), m.oben + 20]] : null : a && !K.some(k => k.zu) ? [[a.x, a.y], [b.x, b.y]] : null, falsche: c ? [[a.x, a.y], [c.x, c.y]] : null, kugeln: K.map(k => ({ p: k.p, s: k.s, stufe: k.stufe, x: k.x, y: k.y, r: k.r, text: k.p < 0 ? "" : text(k) })), glas: glas(m) };
      } };
  });
}
