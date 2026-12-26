// 653 Entwurf „Schwarzer Kater“ (Idee des Nutzers, wie Schwarzer Peter): du und zwei Freunde der Weltraumkatze sitzen am Tisch der Raumstation. Reihum wird beim
// Nachbarn eine Karte gezogen; Wort und Übersetzung legt man zusammen ab. Nur der Schwarze Kater hat keinen Partner – wer ihn am Ende hat, verliert.
// Karte beim Nachbarn erst antippen (sie hebt sich, und die Katze macht ein Gesicht – meistens ein ehrliches), noch einmal antippen = nehmen.
import { FELLE, katzeMalen, kopfMalen } from "./weltraumkatze.js";
import { clamp, lerp, machSterne, mische, sterneMalen, textFeld } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { FARBE, UNTEN, kugel, licht, spielRahmen, tafel } from "./spielrahmen.js";

export const KT_PAARE = 9;
/** ein Paar in der Hand oder null; p −1 ist der Kater */
export function paarIn(hand) { for (const a of hand) if (a.p >= 0) { const b = hand.find(q => q !== a && q.p === a.p); if (b) return [a, b]; } return null; }
const paarZahl = hand => hand.filter((a, i) => a.p >= 0 && hand.findIndex(q => q.p === a.p) < i).length;
/** nächster Mitspieler nach i, der noch Karten hat, sonst −1 */
export const naechster = (H, i) => [1, 2].map(d => (i + d) % 3).find(j => H[j].length) ?? -1;
/** Karten für drei Hände: die Katzen haben am Anfang möglichst kein Paar, du genau eines */
export function verteileHaende(n, versuche = 400) {
  let bestes = null;
  for (let v = 0; v < versuche; v++) {
    const k = mische([...Array.from({ length: 2 * n }, (_, i) => ({ p: i >> 1, s: i % 2 })), { p: -1, s: 0 }]), a = Math.ceil(k.length / 3), b = a + Math.ceil((k.length - a) / 2), H = [k.slice(0, a), k.slice(a, b), k.slice(b)], z = H.map(paarZahl), w = (z[1] + z[2]) * 10 + Math.abs(z[0] - 1);
    if (!bestes || w < bestes.w) bestes = { w, H }; if (!w) break;
  }
  return bestes.H;
}

export function starteKater(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), KT_PAARE), n = paare.length, wertung = machWertung(paare.map(p => p.key)), stand = paare.map(() => "offen"), unsauber = new Set(), HST = machSterne(60), [k1, k2] = mische([1, 2]), FREUND = [null, FELLE[k1], FELLE[k2]];
    let H = n >= 3 ? verteileHaende(n) : [[], [], []], zug = { wer: 0, ph: "zieh", t: 0 }, wahl = null, hebt = null, falsch = null, tipp = null, meine = 0, verloren = false; const ablage = [], miene = [null, { t: -9 }, { t: -9 }];
    const text = k => k.p < 0 ? "Kater" : k.s ? paare[k.p].antwort : paare[k.p].frage, sauber = () => stand.filter(x => x === true).length;
    R.sag("Leg Paare ab und zieh drüben eine Karte!", 4.6, .4);

    // ── Regeln ──
    function pruefeEnde() {
      if (R.fertig) return true; const rest = H.flat().some(k => k.p >= 0); if (H[0].length && rest) return false;
      verloren = H[0].some(k => k.p < 0); if (!verloren) R.froh = R.UHR + .2; R.schluss(verloren ? "Der Kater bleibt bei dir – er mag dich!" : "Du bist den Kater los!", 3.4, verloren ? "Knapp vorbei!" : "Geschafft!"); return true;
    }
    function legeAb(i, a, b) { H[i] = H[i].filter(k => k !== a && k !== b); ablage.push({ a: a.s ? b : a, b: a.s ? a : b, t: R.UHR, wer: i }); R.sag(`${paare[a.p].frage} – ${paare[a.p].antwort}`, 2.2); if (i) { stand[a.p] = false; miene[i] = { t: R.UHR, froh: true }; } }
    function nimm(i, j, k) {
      H[j] = H[j].filter(q => q !== k); H[i] = i ? mische([...H[i], k]) : [...H[i], k]; k.neu = R.UHR; hebt = null; if (wahl && !H[0].includes(wahl)) wahl = null; if (k.p >= 0) return;
      if (i) miene[i] = { t: R.UHR, uff: true }; else { R.uff = R.UHR; R.sag("Oh nein, der Schwarze Kater!", 2.6); } if (j) miene[j] = { t: R.UHR, froh: true };
    }
    function wechsel() { if (pruefeEnde()) return; let w = zug.wer; do w = (w + 1) % 3; while (!H[w].length); zug = { wer: w, ph: w || naechster(H, 0) >= 0 ? "zieh" : "lege", t: R.UHR }; hebt = null; }
    function katzenzug() {
      const i = zug.wer, u = R.UHR - zug.t; if (!i || R.fertig) return;
      if (zug.ph === "zieh") { const j = naechster(H, i); if (j < 0) { zug.ph = "zeig"; return; } if (!hebt && u > .5) hebt = { k: H[j][Math.random() * H[j].length | 0], t: R.UHR }; if (hebt && !H[j].includes(hebt.k)) hebt = null; if (hebt && u > 1.5) { nimm(i, j, hebt.k); zug = { wer: i, ph: "zeig", t: R.UHR }; pruefeEnde(); } }
      else if (zug.ph === "zeig" && u > .7) { const q = paarIn(H[i]); if (q) { legeAb(i, ...q); zug = { wer: i, ph: "pause", t: R.UHR }; } else wechsel(); }
      else if (zug.ph === "pause" && u > 1.5) wechsel();
    }
    function tippeHand(k) {
      if (k.p < 0) { R.sag("Der hat keinen Partner. Gib ihn weiter!", 2.2); return; }
      if (!wahl || wahl.s === k.s) { wahl = wahl === k ? null : k; return; }
      const a = wahl; wahl = null; if (a.p !== k.p) { for (const q of [a, k]) { wertung.falsch(paare[q.p].key); unsauber.add(q.p); } falsch = { a, b: k, t: R.UHR }; R.uff = R.UHR; return; }
      wertung.richtig(paare[k.p].key); stand[k.p] = !unsauber.has(k.p); meine++; R.froh = R.UHR; tipp = null; legeAb(0, a, k); if (pruefeEnde()) return; if (zug.wer === 0 && zug.ph === "lege" && !paarIn(H[0])) zug = { wer: 0, ph: "aus", t: R.UHR };
    }
    const weiterDa = () => zug.wer === 0 && zug.ph === "lege" && !R.fertig;

    // ── Maße ──
    function M() { const { W, H: hh } = R, bb = Math.min(W, 620), cw = Math.min((bb - 14) / 4, 132), unten = hh - UNTEN - 10, reihen = Math.max(2, Math.ceil(H[0].length / 4)), ch = Math.min(108, cw * .98, (hh * .3) / reihen), hy = unten - ch * reihen, r = clamp(Math.min(hh * .05, bb * .105), 20, 54), ky = 72 + r; return { bb, cw, ch, hy, reihen, r, ky, kk: r / 30, faecher: ky + r * 2.6, tisch: (ky + r * 3.5 + hy) / 2 + 6, x: [0, W / 2 - bb * .245, W / 2 + bb * .25], weiter: [W / 2 + bb * .5 - 62, hy - 27] }; }
    function ziele(m) {   // wohin jede Karte gehört: { x, y, w Drehung, b, h, auf }
      const Z = new Map(); H[0].forEach((k, i) => { const z = Math.floor(i / 4), inR = Math.min(4, H[0].length - z * 4); Z.set(k, { x: R.W / 2 + (i % 4 - (inR - 1) / 2) * m.cw, y: m.hy + (z + .5) * m.ch - (hebt?.k === k ? 16 : wahl === k ? 7 : 0), w: 0, b: m.cw - 7, h: m.ch - 8, auf: 1 }); });
      for (const i of [1, 2]) { const l = H[i], d = Math.min(30 * m.kk, (m.bb / 2 - 16 - 42 * m.kk) / Math.max(1, l.length - 1)); l.forEach((k, j) => { const q = j - (l.length - 1) / 2, hoch = hebt?.k === k ? 20 : 0; Z.set(k, { x: m.x[i] + q * d + q * hoch * .04, y: m.faecher + q * q * 1.7 - hoch, w: q * .055, b: 42 * m.kk, h: 58 * m.kk, auf: 0 }); }); }
      return Z;
    }

    // ── Bild ──
    function raum(m) {
      const { W, H: hh, UHR } = R, b = g.createLinearGradient(0, 0, W * .3, hh); b.addColorStop(0, "#2a1c55"); b.addColorStop(.5, "#1d1648"); b.addColorStop(1, "#0e0d30"); g.fillStyle = b; g.fillRect(0, 0, W, hh);
      const fx = W / 2 + m.bb * .09, fy = m.ky - 4, fr = m.r * 2.1; g.save(); g.beginPath(); g.ellipse(fx, fy, fr * 1.5, fr, 0, 0, 7); g.fillStyle = "#6a5bb0"; g.fill(); g.beginPath(); g.ellipse(fx, fy, fr * 1.5 - 7, fr - 7, 0, 0, 7); g.clip(); g.fillStyle = "#0b1038"; g.fillRect(fx - fr * 2, fy - fr, fr * 4, fr * 2); g.translate(fx - fr * 1.5, fy - fr); sterneMalen(g, fr * 3, fr * 2, HST, UHR); kugel(g, fr * .72, fr * 1.75, fr * .7, 18, 70, 52); g.restore();
      for (const [x, y, r, c, a] of [[W / 2 - m.bb * .42, 40, m.bb * .6, "255,205,130", .3], [W * .9, hh * .5, m.bb * .7, "120,90,255", .2]]) licht(g, x, y, r, c, a);
    }
    function tisch(m) { const { W, H: hh } = R, y = m.faecher + 26, v = g.createLinearGradient(0, y, 0, hh); v.addColorStop(0, "#6b4aa6"); v.addColorStop(.35, "#4a3489"); v.addColorStop(1, "#221a56"); g.fillStyle = v; g.beginPath(); g.moveTo(-20, y + 34); g.quadraticCurveTo(W * .46, y - 26, W + 20, y + 20); g.lineTo(W + 20, hh); g.lineTo(-20, hh); g.fill(); licht(g, W / 2 - m.bb * .12, m.tisch, m.bb * .45, "255,200,150", .3); }
    function karte(k, x, y, w, b, h, auf, o = {}) {
      const vorn = auf > .5, eng = Math.max(.04, Math.abs(auf * 2 - 1)), f = falsch && (falsch.a === k || falsch.b === k) ? (R.UHR - falsch.t) / .6 : 9, an = wahl === k, hin = tipp && k.p === tipp.p && R.UHR - tipp.t < 3 ? .5 + .5 * Math.sin((R.UHR - tipp.t) * 6) : 0, kat = k.p < 0, r = Math.min(14, h * .18);
      g.save(); g.translate(x + (f < 1 ? Math.sin(f * 25) * 6 * (1 - f) : 0), y); g.rotate(w); g.scale(eng * (o.gr || 1), o.gr || 1); g.globalAlpha = o.al ?? 1;
      if (!vorn) { tafel(g, b, h, r, ["#8f78ea", "#4a37a4"], { li: o.li, c: "255,222,140", glanz: .22 }); g.fillStyle = "#ffe3a0"; for (const [a, c, q] of [[0, 2.4, 5], [-5.4, -2.6, 2.1], [-1.9, -5.6, 2.1], [1.9, -5.6, 2.1], [5.4, -2.6, 2.1]]) { g.beginPath(); g.ellipse(a * b / 42, c * b / 42, q * b / 42, q * .82 * b / 42, 0, 0, 7); g.fill(); } }
      else {
        tafel(g, b, h, r, f < 1 ? FARBE.falsch : kat ? ["#54407f", "#1c1238"] : an ? FARBE.wahl : k.s ? FARBE.antwort : FARBE.frage, { li: Math.max(an ? .8 : 0, hin, o.li || 0), c: an ? "90,255,240" : "255,222,140", glanz: kat ? .12 : .45 });
        if (kat) { licht(g, 0, 0, h * .5, "190,120,255", .4 + .15 * Math.sin(R.UHR * 3)); kopfMalen(g, h * .36, FELLE[3], { t: R.UHR, blinzelt: R.UHR % 3.1 < .12, blick: [Math.sin(R.UHR * .8) * .7, 0] }); } else steinText(g, k, text(k), b - 10, h - 8, f < 1 ? "#fff" : an ? "#04343a" : "#1d1650", 21);
      }
      g.restore();
    }
    function zeichne(dt) {
      const m = M(), { UHR, W } = R, q = 1 - Math.exp(-dt * 9); if (UHR > 1.6) katzenzug(); if (zug.wer === 0 && zug.ph === "aus" && UHR - zug.t > 1.3) wechsel(); raum(m);
      for (const i of [1, 2]) { const mi = miene[i], jung = UHR - mi.t < 1.7, ge = hebt && zug.wer === 0 && H[i].includes(hebt.k) ? hebt.gern : null, dran = zug.wer === i; g.save(); g.translate(m.x[i], m.ky + (jung && mi.froh ? -Math.abs(Math.sin(UHR * 6)) * 5 : 0)); katzeMalen(g, m.r, FREUND[i], { t: UHR + i * 2, freut: ge === true || (jung && mi.froh) || (R.fertig && verloren), sorge: ge === false ? .5 : jung && mi.uff ? .8 : R.fertig && H[i].some(k => k.p < 0) ? .7 : 0, winkt: R.fertig && !H[i].length, blinzelt: (UHR + i) % 3.9 < .13, blick: [dran ? (i === 1 ? .9 : 0) : zug.wer === 0 ? .1 : (i === 1 ? .7 : -.7), .6], schweif: i === 1 ? -1 : 1 }); g.restore(); }
      tisch(m); const Z = ziele(m), nach = zug.wer === 0 && zug.ph === "zieh" ? naechster(H, 0) : -1;
      if (nach > 0 && !R.fertig) licht(g, m.x[nach], m.faecher, 110, "255,222,140", .4 + .25 * Math.sin(UHR * 4));
      for (const i of [1, 2, 0]) for (const k of H[i]) { const z = Z.get(k); if (R.fertig && k.p < 0) z.auf = 1; if (!k.o) k.o = { x: W / 2, y: m.tisch, w: 0, b: 42, h: 58, auf: 0 }; if (UHR < .25 + i * .15) continue; for (const e in z) k.o[e] = lerp(k.o[e], z[e], q); karte(k, k.o.x, k.o.y, k.o.w, k.o.b, k.o.h, k.o.auf, { li: hebt?.k === k ? .8 : k.neu && !i && UHR - k.neu < 1.6 ? .7 * (1 - (UHR - k.neu) / 1.6) : 0 }); }
      for (let i = ablage.length - 1; i >= 0; i--) {   // abgelegtes Paar: groß in der Mitte, dann wird es zu Licht
        const a = ablage[i], u = UHR - a.t; if (u > 2.1) { ablage.splice(i, 1); continue; } const e = weich(clamp(u / .45)), aus = clamp((u - 1.65) / .4); if (u > 1.7 && !a.f) { a.f = true; R.funken.streue(W / 2, m.tisch, a.wer ? 200 : 45, 26, 1.4); }
        for (const [k, d] of [[a.a, -1], [a.b, 1]]) { const o = k.o || { x: W / 2, y: m.tisch, w: 0, b: 60, h: 50, auf: 1 }, b = Math.min(116, m.bb * .29); karte(k, lerp(o.x, W / 2 + d * (b / 2 + 3), e), lerp(o.y, m.tisch - 4 * d, e), lerp(o.w, d * .05, e), lerp(o.b, b, e), lerp(o.h, 62, e), Math.max(o.auf, clamp(u / .3)), { li: .75 * e, al: 1 - aus, gr: 1 - .4 * aus }); }
      }
      if (weiterDa()) { const [x, y] = m.weiter; g.save(); g.translate(x, y); tafel(g, 104, 38, 19, ["#9a8bff", "#6a57ea"], { schatten: 3 }); g.restore(); textFeld(g, "Weiter", x, y + 1, 90, 30, 17, "#fff", 800); }
      if (R.fertig && !verloren && Math.random() < dt * 8) R.funken.streue(Math.random() * W, m.tisch - 60 + Math.random() * 90, Math.random() * 360, 14, 1.2);
    }
    const kartenBei = (i, x, y) => { const m = M(), Z = ziele(m); let nah = null; for (const k of H[i]) { const z = Z.get(k), dx = Math.abs(x - z.x), dy = Math.abs(y - z.y); if (i ? dx < 32 * m.kk && dy < 58 * m.kk : dx < z.b / 2 + 4 && dy < z.h / 2 + 5) if (!nah || dx < nah.dx) nah = { k, dx }; } return nah?.k; };
    return {
      spielbar: n >= 3, sterne: sauber, n: () => meine, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      groesse() { H.flat().forEach(k => { k.o = null; }); },
      ab(x, y) {
        const m = M(); if (weiterDa() && Math.abs(x - m.weiter[0]) < 58 && Math.abs(y - m.weiter[1]) < 25) { if (naechster(H, 0) < 0) R.sag("Da liegt noch ein Paar!", 2); else wechsel(); return; }
        const eig = kartenBei(0, x, y); if (eig) { tippeHand(eig); return; }
        const j = zug.wer === 0 && zug.ph === "zieh" ? naechster(H, 0) : -1; if (j < 0) return; const k = kartenBei(j, x, y); if (!k) return;
        if (hebt?.k !== k) { hebt = { k, t: R.UHR, gern: (k.p < 0) === (Math.random() < .75) }; return; } if (R.UHR - hebt.t < .18) return;
        nimm(0, j, k); zug = { wer: 0, ph: "lege", t: R.UHR }; pruefeEnde();
      },
      tipp() { const q = paarIn(H[0]); if (!q) { R.sag(zug.wer === 0 && zug.ph === "zieh" ? "Kein Paar da. Zieh eine Karte!" : "Du hast gerade kein Paar.", 2.4); return; } tipp = { p: q[0].p, t: R.UHR }; unsauber.add(q[0].p); wertung.tipp(paare[q[0].p].key); wahl = null; },
      zustand() {
        const m = M(), Z = ziele(m), o = k => { const z = Z.get(k); return [z.x, z.y]; }, q = paarIn(H[0]), j = naechster(H, 0), a = H[0].find(k => k.p >= 0 && !k.s), b = a && H[0].find(k => k.s && k.p !== a.p); let taps = null;
        if (q) taps = q.map(o); else if (weiterDa()) taps = [m.weiter]; else if (zug.wer === 0 && zug.ph === "zieh" && j > 0) taps = [o(H[j][0])];
        return { spiel: "kater", rest: H.flat().filter(k => k.p >= 0).length, haende: H.map(h => h.length), zug: zug.wer, ph: zug.ph, kater: H.findIndex(h => h.some(k => k.p < 0)), verloren, taps, falsche: b ? [o(a), o(b)] : null };
      },
    };
  });
}
