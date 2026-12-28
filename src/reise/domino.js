// 663 Domino (Entwurf aus 653, neu nach den Rückmeldungen 659–662) auf einer freien, verschiebbaren Fläche. Bis zu 17 Steine, 16 Paare. An beiden Enden wird angelegt, geradeaus oder abgewinkelt.
// Oben eine feste, abgetrennte Leiste: links immer das eine, rechts immer das andere Ende. Sie bewegt sich nie; Antippen fährt das Spielfeld zu diesem Ende.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { clamp, hsl, lerp, machSterne, mische } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { UNTEN, kugel, licht, spielRahmen } from "./spielrahmen.js";
import { key, plan, plaetze } from "./dominolegen.js";

export const DO_STEINE = 17, DO_HAND = 4;
const FLUG = .95, KOPF = 58, TOENE = [352, 26, 48, 82, 140, 172, 196, 218, 262, 288, 318];
// eine Steinhälfte ist schmal: Paare mit Wörtern über acht Buchstaben kommen nur dran, wenn es zu wenige kurze gibt
const kleineZuerst = l => { const lang = p => Math.max(...`${p.frage} ${p.antwort}`.split(/\s+/).map(w => w.length)) > 8; return [...l].sort((a, b) => lang(a) - lang(b)); };
/** Hand auffüllen: rest = noch nicht gelegte Module (Nummern), passend = Nummern, die jetzt passen; eines davon ist danach sicher in der Hand */
export function fuelleHand(hand, rest, passend, zuf = Math.random) {
  const h = [...hand], frei = rest.filter(t => !h.includes(t));
  for (let i = 0; i < DO_HAND; i++) if (h[i] == null && frei.length) { const muss = h.some(t => t != null && passend.includes(t)) ? [] : frei.filter(t => passend.includes(t)), w = muss.length ? muss : frei, t = w[zuf() * w.length | 0]; frei.splice(frei.indexOf(t), 1); h[i] = t; }
  return h;
}
const naeher = d => Math.atan2(Math.sin(d), Math.cos(d));

export function starteDomino(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kleineZuerst(kurzeZuerst(inhalt.paare)), DO_STEINE - 1), P = paare.length, n = P + 1, wertung = machWertung(paare.map(p => p.key)), stand = Array(P).fill("offen"), unsauber = new Set(), HST = machSterne(150), hue = mische(TOENE), start = clamp((n >> 1) - 1 + (Math.random() * 3 | 0), 1, n - 2), freund = 1 + (Math.random() * 3 | 0);
    // Paar p verbindet Stein p und p + 1; welche Seite deutsch ist, wechselt zufällig. Anfang und Ende der Schlange sind leere Hälften mit Planet
    const wer = paare.map(() => Math.random() < .5), T = Array.from({ length: n }, (_, t) => ({ t, ein: t > 0 ? { p: t - 1, s: wer[t - 1] } : null, aus: t < P ? { p: t, s: !wer[t] } : null, handA: Math.random() < .5 ? 0 : Math.PI })), text = q => q.s ? paare[q.p].antwort : paare[q.p].frage, farbe = Array(P).fill(0), farbeT = Array(P).fill(0);
    let lo = start, hi = start, hand = [null, null, null, null], wahl = null, griff = null, falsch = null, tipp = null, ziehen = null, stellen = [], vorschlag = [], alterPlan = null; const belegt = new Set(["0,0", "1,0"]), kam = { x: .5, y: 0, s: 1, vx: 0, vy: 0, fahrt: null }, zahl = () => hi - lo + 1, passend = () => [hi + 1, lo - 1].filter(t => t >= 0 && t < n), rest = () => T.map(x => x.t).filter(t => t < lo || t > hi);
    T[start].c0 = [0, 0]; T[start].c1 = [1, 0];
    /** Ende i: 0 = hinten (hi), 1 = vorn (lo). E = offene Zelle, d = Richtung hinaus, t = Stein, der dort passt, p = Paar der Berührung */
    const ende = i => { const x = T[i ? lo : hi], [E, I] = i ? [x.c0, x.c1] : [x.c1, x.c0]; return { i, E, d: [E[0] - I[0], E[1] - I[1]], len: i ? lo : n - 1 - hi, t: i ? lo - 1 : hi + 1, p: i ? lo - 1 : hi }; }, enden = () => [ende(0), ende(1)];
    function rechne() { const e = enden(); alterPlan ||= plan(belegt, e); stellen = plaetze(belegt, e, alterPlan); vorschlag = e.map((q, i) => {   // Vorschlag je Ende: ein paar Steine geradeaus, dann um die Ecke
      const l = stellen.filter(x => x.ende === i); let gerade = 0; for (let t = i ? lo : hi; t >= lo && t <= hi; t += i ? 1 : -1) { const [a, b] = i ? [T[t].c1, T[t].c0] : [T[t].c0, T[t].c1]; if (b[0] - a[0] !== q.d[0] || b[1] - a[1] !== q.d[1]) break; gerade++; } const ecke = gerade >= (q.d[0] ? 3 : 1), ist = x => x.v[0] === q.d[0] && x.v[1] === q.d[1]; return l.find(x => ist(x) !== ecke) || l[0]; }); }
    if (P >= 4) { hand = fuelleHand(hand, rest(), passend()); rechne(); } R.sag("Leg an, was zusammengehört!", 4.2, .4);

    function M() { const { W, H } = R, bb = Math.min(W, 560), cw = clamp((bb - 14) / 4.05, 86, 132), ch = clamp((H - UNTEN - KOPF) * .092, 50, 72), hw = (bb - 18) / 4, y1 = H - UNTEN - 4 - 2 * (ch + 10) - 12, lh = ch + 22, y0 = KOPF + lh + 6; return { W, H, bb, cw, ch, hw, y1, lh, y0, mx: W / 2, my: (y0 + y1) / 2 }; }
    const aufs = (m, x, y) => [m.mx + (x - kam.x) * m.cw * kam.s, m.my + (y - kam.y) * m.ch * kam.s], mitte = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const winkelVon = (c0, c1) => Math.atan2(c1[1] - c0[1], c1[0] - c0[0]);
    /** Lage eines gelegten Steins oder einer Stelle auf dem Bildschirm */
    const lage = (m, c0, c1) => { const [x, y] = aufs(m, ...mitte(c0, c1)); return { x, y, a: winkelVon(c0, c1), s: kam.s }; }, zellen = q => q.ende ? [q.b, q.a] : [q.a, q.b], handOrt = (m, i) => ({ x: m.W / 2 + (i % 2 ? 1 : -1) * (m.bb / 4 - 1), y: m.y1 + 14 + (m.ch + 10) * (.5 + (i >> 1)), a: T[hand[i]]?.handA || 0, s: (2 * m.hw) / (2 * m.cw) });
    /** Mitte zwischen offener Hälfte und erstem freien Platz */
    const blick = e => [e.E[0] + e.d[0] * .5, e.E[1] + e.d[1] * .5], fahre = (e, weit = .55) => { const z = [e.E[0] + e.d[0] * weit, e.E[1] + e.d[1] * weit], w = Math.hypot(z[0] - kam.x, (z[1] - kam.y) * .6); kam.vx = kam.vy = 0; kam.fahrt = { von: [kam.x, kam.y], zu: z, t0: R.UHR, d: clamp(.45 + w * .09, .5, 1.3) }; };   // sanft anfahren und bremsen
    /** ist ein Ende samt allen freien Plätzen gut zu sehen? Dann bleibt das Bild beim Anlegen stehen */
    const bequem = e => { const m = M(); return stellen.filter(q => q.ende === e.i).every(q => [q.a, q.b].every(c => { const [x, y] = aufs(m, ...c); return x > m.cw * .3 && x < m.W - m.cw * .3 && y > m.y0 + m.ch * .45 && y < m.y1 - m.ch * .45; })); };

    function lege(t, q, von) {
      const e = ende(q.ende), x = T[t]; wahl = null; griff = null;
      if (t !== e.t) { for (const p of new Set([e.p, q.ende ? x.aus?.p : x.ein?.p])) if (p != null) { wertung.falsch(paare[p].key); unsauber.add(p); } falsch = { t, q, t0: R.UHR, von }; R.uff = R.UHR + .4; return; }
      [x.c0, x.c1] = zellen(q); belegt.add(key(...q.a)); belegt.add(key(...q.b)); alterPlan = q.plan; if (q.ende) lo--; else hi++; x.flug = { t0: R.UHR, von }; x.fuge = e.p; wertung.richtig(paare[e.p].key); stand[e.p] = !unsauber.has(e.p); if (tipp?.t === t) tipp = null; hand[hand.indexOf(t)] = null;
      R.froh = R.UHR + FLUG; R.sag(`${paare[e.p].frage} – ${paare[e.p].antwort}`, 2, FLUG - .1); 
      if (zahl() === n) { stellen = []; kam.fahrt = null; R.schluss("Die Schlange ist fertig!", 5.2); } else { hand = fuelleHand(hand, rest(), passend()); rechne(); const neu = ende(q.ende); if (!neu.len) fahre(ende(1 - q.ende), .2); else if (!bequem(neu)) fahre(neu, -.1); }
    }
    /** Kamera: gleitet zum Ziel, rollt nach dem Schieben aus, zeigt am Ende die ganze Schlange */
    function kamera(m, dt) {
      const X = [], Y = []; for (let t = lo; t <= hi; t++) for (const c of [T[t].c0, T[t].c1]) { X.push(c[0]); Y.push(c[1]); } const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
      if (R.fertig) {   // Schluss: ganze Schlange zeigen; ist sie zu lang dafür, fährt das Bild an ihr entlang
        const z = R.UHR - R.fertig - FLUG; if (z < 0) return; const s = Math.min(1, (m.W - 24) / ((x1 - x0 + 1) * m.cw), (m.y1 - m.y0 - 24) / ((y1 - y0 + 1) * m.ch)), r = 1 - Math.exp(-dt * 3.6), klein = s < .4, u = weich(clamp((z - .5) / 3.4)) * (n - 1), t = Math.min(n - 2, u | 0), a = mitte(T[t].c0, T[t].c1), b = mitte(T[t + 1].c0, T[t + 1].c1);
        kam.s = lerp(kam.s, klein ? .5 : s, r); kam.x = lerp(kam.x, klein ? lerp(a[0], b[0], u - t) : (x0 + x1) / 2, r); kam.y = lerp(kam.y, klein ? lerp(a[1], b[1], u - t) : (y0 + y1) / 2, r); return;
      }
      if (kam.fahrt) { const f = kam.fahrt, u = weich(clamp((R.UHR - f.t0) / f.d)); kam.x = lerp(f.von[0], f.zu[0], u); kam.y = lerp(f.von[1], f.zu[1], u); if (u >= 1) kam.fahrt = null; } else if (!ziehen) { kam.x += kam.vx * dt; kam.y += kam.vy * dt; const b = Math.exp(-dt * 4); kam.vx *= b; kam.vy *= b; }
      kam.x = clamp(kam.x, x0 - 1.2, x1 + 1.2); kam.y = clamp(kam.y, y0 - 2, y1 + 2);
    }

    // ── Bild ──
    function himmel(m) {
      const { W, H, UHR } = R, b = g.createLinearGradient(W * .2, 0, W * .8, H); b.addColorStop(0, "#10144e"); b.addColorStop(.5, "#1e1760"); b.addColorStop(1, "#0c0b34"); g.fillStyle = b; g.fillRect(0, 0, W, H); const mod = (v, n) => ((v % n) + n) % n, px = kam.x * m.cw, py = kam.y * m.ch;
      for (const [x, y, c, a] of [[.1, .2, "70,130,255", .3], [.95, .5, "200,80,200", .26], [.4, .95, "60,190,220", .16]]) licht(g, mod(W * x - px * .12 + W * .4, W * 1.8) - W * .4, mod(H * y - py * .12 + H * .3, H * 1.6) - H * .3, m.bb * .85, c, a);
      for (const s of HST) { const t = .1 + .45 * (s.r / 2), x = mod(s.x * W - px * t, W), y = mod(s.y * m.y1 - py * t, m.y1); g.globalAlpha = s.a * (.7 + .3 * Math.sin(UHR * 1.6 + s.ph)); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, s.r, 0, 7); g.fill(); } g.globalAlpha = 1;   // Sterne gehen beim Schieben je nach Größe unterschiedlich weit mit
    }
    /** ein Stein: X, Y Mitte, a Winkel, s Größe. o: { li, c, hub 0 … 1 } */
    function stein(m, x, X, Y, a, s, o = {}) {
      const q = Math.sin(a) ** 2, L = lerp(2 * m.cw, 2 * m.ch, q) - 5, D = lerp(m.ch, m.cw, q) - 5, r = 13, hub = o.hub || 0, form = () => { g.beginPath(); g.roundRect(-L / 2, -D / 2, L, D, r); }, dreh = (dx, dy, f) => { g.save(); g.translate(dx, dy); g.rotate(a); f(); g.restore(); };
      g.save(); g.translate(X, Y - hub * 16); const z = s * (1 + hub * .1); g.scale(z, z); if (o.li > .02) { g.save(); g.rotate(a); g.scale(1, D / L * 1.25); licht(g, 0, 0, L * .78, o.c || "90,255,240", o.li); g.restore(); }
      dreh(3 + hub * 8, 9 + hub * 24, () => { g.fillStyle = `rgba(4,3,30,${.42 - hub * .16})`; form(); g.fill(); }); dreh(0, 6, () => { const v = g.createLinearGradient(-L / 2, 0, L / 2, 0); v.addColorStop(0, "#8d86bd"); v.addColorStop(.5, "#a9a2d2"); v.addColorStop(1, "#7a73ac"); g.fillStyle = v; form(); g.fill(); }); dreh(0, 3, () => { g.fillStyle = "#c3bce2"; form(); g.fill(); });
      const H2 = [[x.ein, -1], [x.aus, 1]]; dreh(0, 0, () => {
        g.save(); form(); g.clip(); const ux = Math.sin(a), uy = Math.cos(a), v = g.createLinearGradient(-ux * D * .6 - L * .1, -uy * D * .6, ux * D * .6 + L * .1, uy * D * .6); v.addColorStop(0, "#fffefa"); v.addColorStop(1, "#e4def2"); g.fillStyle = v; g.fillRect(-L / 2, -D / 2, L, D);
        for (const [h, d] of H2) if (h && farbe[h.p] > .01) { const f = hue[h.p % hue.length], w = g.createLinearGradient(d < 0 ? -L / 2 : 0, -D / 2, d < 0 ? 0 : L / 2, D / 2); w.addColorStop(0, hsl(f, 96, 86, farbe[h.p])); w.addColorStop(1, hsl(f, 88, 73, farbe[h.p])); g.fillStyle = w; g.fillRect(d < 0 ? -L / 2 : 0, -D / 2, L / 2, D); } g.restore();
        for (const [dx, c] of [[1.4, "rgba(255,255,255,.85)"], [0, "rgba(74,62,130,.62)"]]) { g.fillStyle = c; g.beginPath(); g.roundRect(-1.3 + dx, -D / 2 + 7, 2.6, D - 14, 1.3); g.fill(); }
        const w = g.createRadialGradient(-1.6, -1.8, .4, 0, 0, 5.6); w.addColorStop(0, "#fff6cf"); w.addColorStop(.45, "#f0bd58"); w.addColorStop(1, "#9c6523"); g.fillStyle = "rgba(60,40,100,.35)"; g.beginPath(); g.arc(.6, 1.2, 5.9, 0, 7); g.fill(); g.fillStyle = w; g.beginPath(); g.arc(0, 0, 5.2, 0, 7); g.fill();
      });
      for (const [h, d] of H2) { if (o.nur && o.nur !== d) continue; g.save(); g.translate(Math.cos(a) * d * L / 4, Math.sin(a) * d * L / 4); if (h) steinText(g, h, text(h), m.cw - 19, m.ch - 13, "#1c1548", 21); else { licht(g, 0, 0, 22, "255,190,120", .5); kugel(g, 0, 0, 10, 24, 88, 62); g.strokeStyle = "rgba(200,120,80,.75)"; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 0, 17, 5, -.35, .25, Math.PI - .25); g.stroke(); } g.restore(); }
      g.restore();
    }
    /** Berührung der Steine t und t + 1 bzw. offene Fuge an einem Ende */
    function fuge(m, p) { const a = T[p].c1, b = T[p + 1].c0, [x, y] = aufs(m, ...mitte(a, b)); return { x, y, quer: a[1] === b[1] }; }
    const fugeEnde = (m, e) => { const [x, y] = aufs(m, ...blick(e)); return { x, y }; };
    /** freie Plätze: vorn eine gemeinsame Zelle, dahinter geradeaus und abgewinkelt */
    function schatten(m, e, stark, nur) {
      const h = .5 + .5 * Math.sin(R.UHR * 3.4 + e.i), st = stellen.filter(q => q.ende === e.i); if (!st.length) return; const zelle = (c, a) => { const [x, y] = aufs(m, ...c), b = m.cw * kam.s - 9, z = m.ch * kam.s - 9; g.fillStyle = `rgba(190,205,255,${a})`; g.beginPath(); g.roundRect(x - b / 2, y - z / 2, b, z, 12); g.fill(); };
      zelle(st[0].a, (.13 + .08 * h) * (1 + stark)); for (const q of st) zelle(q.b, nur === q ? .42 : (vorschlag[e.i] === q ? .12 : .045) * (1 + stark * 1.3) + .03 * h); const f = fugeEnde(m, e); licht(g, f.x, f.y, 42 * kam.s, "255,220,130", (.45 + .3 * h) * (.45 + .55 * stark) + .1);
    }
    function schlange(m, von = lo, bis = hi, an = -1) {
      for (let t = von; t <= bis; t++) { const x = T[t]; if (x.flug) continue; const o = lage(m, x.c0, x.c1), u = an - (t - lo) * .1, w = an > 0 && u > 0 && u < .5 ? Math.sin(u / .5 * Math.PI) : 0; stein(m, x, o.x, o.y, o.a, o.s, { hub: w * .8, li: w * .8, c: "255,225,150" }); }
      for (let p = von; p < bis; p++) { if (farbe[p] <= 0) continue; const f = fuge(m, p), k = kam.s, l = 17 * k, b = 4.6 * k; licht(g, f.x, f.y, (15 + 40 * clamp(1 - (R.UHR - farbeT[p]) / .9)) * k, "255,240,190", .95); g.fillStyle = "#fffbe8"; g.beginPath(); if (f.quer) g.roundRect(f.x - l / 2, f.y - b / 2, l, b, b / 2); else g.roundRect(f.x - b / 2, f.y - l / 2, b, l, b / 2); g.fill(); }
    }
    const sichtbar = (m, e) => { const [x, y] = aufs(m, ...blick(e)), a = e.d[0] ? m.cw * .62 : m.cw * .34, b = e.d[1] ? m.ch * .7 : m.ch * .36; return x > a && x < m.W - a && y > m.y0 + b && y < m.y1 - b; };
    /** feste Leiste oben: Fach i = 1 links (vorderes Ende), i = 0 rechts (hinteres Ende). Lage auf dem Schirm */
    const fach = (m, i) => { const b = (m.bb - 42) / 2; return { x: m.W / 2 + (i ? -1 : 1) * (b / 2 + 14), y: KOPF + m.lh / 2 + 1, b, h: m.lh - 4 }; };
    function leisteOben(m, E, stark) {
      const { W } = m; g.fillStyle = "rgba(4,3,28,.42)"; g.beginPath(); g.roundRect(-4, KOPF, W + 8, m.lh + 10, 22); g.fill(); const v = g.createLinearGradient(0, 0, 0, m.y0); v.addColorStop(0, "#14144c"); v.addColorStop(1, "#2c2c80"); g.fillStyle = v; g.beginPath(); g.roundRect(-4, -30, W + 8, m.y0 + 28, 22); g.fill();
      E.forEach((e, i) => {
        const f = fach(m, i), da = sichtbar(m, e), offen = e.len > 0, x = T[i ? lo : hi], z = Math.min(.9, (f.b - 14) / (2.06 * m.cw)), r = i ? 1 : -1, an = ruhe[i] = lerp(ruhe[i], offen && !da ? 1 : .34, .14); g.save(); g.translate(f.x, f.y); g.beginPath(); g.roundRect(-f.b / 2, -f.h / 2, f.b, f.h, 16); const w = g.createLinearGradient(0, -f.h / 2, 0, f.h / 2); w.addColorStop(0, "#0e0d38"); w.addColorStop(1, "#1a1857"); g.fillStyle = w; g.fill(); g.clip(); if (stark === i) licht(g, 0, 0, f.b * .7, "90,255,240", .5); g.globalAlpha = an;
        if (offen) { const h = .5 + .5 * Math.sin(R.UHR * 3.4 + i), b = m.cw * z - 9, q = m.ch * z - 8; g.fillStyle = `rgba(190,205,255,${.2 + .1 * h})`; g.beginPath(); g.roundRect(-r * m.cw * z * .5 - b / 2, -q / 2, b, q, 11); g.fill(); licht(g, 0, 0, 34, "255,220,130", .4 + .25 * h); }
        stein(m, x, r * m.cw * z * .97, -3, 0, z, { nur: i ? -1 : 1 }); g.restore();   // die offene Hälfte steht in der Mitte des Fachs, die andere läuft am Rand hinaus
      });
    }
    const ruhe = [.34, .34];
    function zeichne(dt) {
      const m = M(), { UHR, W, H } = R, an = R.fertig ? UHR - R.fertig - FLUG - .9 : -1; kamera(m, dt); himmel(m); const aktiv = wahl ?? (griff?.weit ? griff.t : null), E = enden(), ueber = griff?.weit ? stelleBei(griff.x, griff.y - 30, 1) : null; g.save(); g.beginPath(); g.rect(0, m.y0 - 24, W, m.y1 - m.y0 + 30); g.clip();
      if (!R.fertig) for (const e of E) if (e.len) schatten(m, e, aktiv != null ? 1 : tipp?.t === e.t ? .8 : .35, ueber); schlange(m, lo, hi, an); g.restore(); leisteOben(m, E, griff?.weit ? feldBei(griff.x, griff.y - 30) : -1);
      const v = g.createLinearGradient(0, m.y1, 0, H); v.addColorStop(0, "#2c2c80"); v.addColorStop(1, "#14123f"); g.fillStyle = "rgba(4,3,28,.4)"; g.beginPath(); g.roundRect(-4, m.y1 + 1, W + 8, 60, 24); g.fill(); g.fillStyle = v; g.beginPath(); g.roundRect(-4, m.y1 + 5, W + 8, H, 24); g.fill();   // Ablage, trennt Hand und Spielfläche
      for (const x of T) if (x.flug) {   // Flug an den Platz: abheben, drehen, aufsetzen
        const u = (UHR - x.flug.t0) / FLUG, q = x.flug.von, o = lage(m, x.c0, x.c1); if (u >= 1) { x.flug = null; farbeT[x.fuge] = UHR; const f = fuge(m, x.fuge); R.funken.streue(f.x, f.y, hue[x.fuge % hue.length], 26, 1.1); stein(m, x, o.x, o.y, o.a, o.s); continue; } const e = weich(clamp(u / .82)); stein(m, x, lerp(q.x, o.x, e), lerp(q.y, o.y, e), q.a + naeher(o.a - q.a) * weich(clamp((u - .08) / .72)), lerp(q.s, o.s, e), { hub: Math.sin(clamp(u) * Math.PI) ** .7 });
      }
      for (let p = 0; p < P; p++) if (farbeT[p]) farbe[p] = Math.min(1, farbe[p] + dt * 2.6);
      const q = 1 - Math.exp(-dt * 12); hand.forEach((t, i) => {
        if (t == null) return; const x = T[t], z = handOrt(m, i), zieht = griff?.t === t && griff.weit; if (falsch?.t === t || zieht) return; x.h ||= { ...z, y: z.y + 170 }; for (const e of ["x", "y", "a", "s"]) x.h[e] = lerp(x.h[e], z[e] - (e === "y" && wahl === t ? 5 : 0), q);
        stein(m, x, x.h.x, x.h.y, x.h.a, x.h.s, { hub: wahl === t ? .3 : 0, li: wahl === t ? .9 : tipp?.t === t ? .5 + .5 * Math.sin((UHR - tipp.t0) * 6) : 0, c: wahl === t ? "90,255,240" : "255,222,140" });
      });
      if (falsch) {   // passt nicht: hinfliegen, anstoßen, zurück
        const u = (UHR - falsch.t0) / 1.25, x = T[falsch.t], i = hand.indexOf(falsch.t), w = u < .5 ? falsch.von : handOrt(m, i), o = lage(m, ...zellen(falsch.q)), e = weich(clamp(u < .5 ? u / .42 : (1 - u) / .42)) * .9, ruck = u > .4 && u < .62 ? Math.sin((u - .4) * 90) * 4 : 0; if (u >= 1) { falsch = null; x.h = { ...w }; } else { const f = fugeEnde(m, ende(falsch.q.ende)); licht(g, f.x, f.y, 70, "255,70,110", clamp(1 - Math.abs(u - .5) / .22)); }
        stein(m, x, lerp(w.x, o.x, e) + ruck, lerp(w.y, o.y, e), w.a + naeher(o.a - w.a) * e / .9, lerp(w.s, o.s, e), { hub: .5 * e, li: clamp(1 - Math.abs(u - .55) / .3) * .8, c: "255,80,110" });
      }
      if (griff?.weit) { const x = T[griff.t], i = feldBei(griff.x, griff.y - 30), st = ueber || (i >= 0 ? vorschlag[i] : null), z = st ? winkelVon(...zellen(st)) : x.handA; x.h.x = griff.x; x.h.y = griff.y - 30; x.h.a += naeher(z - x.h.a) * (1 - Math.exp(-dt * 9)); x.h.s = lerp(x.h.s, i >= 0 ? .9 : 1, q); stein(m, x, x.h.x, x.h.y, x.h.a, x.h.s, { hub: .5, li: st ? .8 : .45 }); }   // beim Ziehen dreht er sich schon passend
      if (an > .5) for (const [i, d] of [[freund, -1], [freund % 3 + 1, 1]]) { const kr = m.ch * .5, e = weich(clamp((an - .5 - (d > 0 ? .2 : 0)) / .5)); g.save(); g.translate(W / 2 + d * m.bb * .2, m.y1 + 44 + kr + (1 - e) * 220 - Math.abs(Math.sin(UHR * 5 + d)) * 9 * e); katzeMalen(g, kr, FELLE[i], { t: UHR + d, freut: true, winkt: true, blick: [-d * .4, -.7], schweif: d }); g.restore(); }
      if (an > 0 && an < 3 && Math.random() < dt * 12) { const x = T[Math.random() * n | 0], o = lage(m, x.c0, x.c1); R.funken.streue(o.x, o.y, Math.random() * 360, 12, 1.1); }
    }
    /** Stelle unter dem Finger. Beim Antippen zählt die Zelle (vorderste = die erste, meist geradeaus), beim Ziehen die nächste Lage */
    function stelleBei(x, y, zieht) {
      const m = M(); if (y > m.y1 || y < m.y0) return null; const l = stellen.filter(q => sichtbar(m, ende(q.ende))); if (zieht) return l.map(q => { const o = lage(m, ...zellen(q)); return { q, d: Math.hypot((x - o.x) / m.cw, (y - o.y) / m.ch / 1.25) }; }).filter(q => q.d < 1.15).sort((a, b) => a.d - b.d)[0]?.q || null;
      const in_ = c => { const [a, b] = aufs(m, ...c); return Math.abs(x - a) < m.cw / 2 + 3 && Math.abs(y - b) < m.ch / 2 + 4; }; return l.find(q => in_(q.b)) || (l.some(q => in_(q.a)) ? vorschlag.find(v => v && in_(v.a)) : null) || null;
    }
    const feldBei = (x, y) => { const m = M(); return [0, 1].findIndex(i => { const f = fach(m, i); return ende(i).len > 0 && Math.abs(x - f.x) < f.b / 2 + 4 && Math.abs(y - f.y) < f.h / 2 + 5; }); };
    return { spielbar: P >= 4, sterne: () => stand.filter(x => x === true).length, n: () => P, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne, groesse() { T.forEach(x => { x.h = null; if (x.ein) x.ein.satz = null; if (x.aus) x.aus.satz = null; }); },
      ab(x, y) {
        if (falsch) return; const m = M(), i = hand.findIndex((t, j) => { const o = handOrt(m, j); return t != null && Math.abs(x - o.x) < m.bb / 4 && Math.abs(y - o.y) < m.ch / 2 + 5; }); if (i >= 0) { griff = { t: hand[i], x0: x, y0: y, x, y, weit: false }; return; }
        const f = feldBei(x, y); if (f >= 0) { fahre(ende(f)); return; } if (y > m.y1 || y < m.y0) { wahl = null; return; } const q = wahl != null && stelleBei(x, y); if (q) { lege(wahl, q, { ...T[wahl].h }); return; } ziehen = { x0: x, y0: y, x, y, t: R.UHR, weit: false }; kam.vx = kam.vy = 0;
      },
      bew(x, y) {
        if (griff) { griff.x = x; griff.y = y; if (!griff.weit && Math.hypot(x - griff.x0, y - griff.y0) > 9 && T[griff.t].h) { griff.weit = true; wahl = null; } return; } if (!ziehen) return; const m = M(), dx = (x - ziehen.x) / m.cw, dy = (y - ziehen.y) / m.ch, dt = Math.max(.008, R.UHR - ziehen.t); if (Math.hypot(x - ziehen.x0, y - ziehen.y0) > 7) ziehen.weit = true;
        if (ziehen.weit) { kam.fahrt = null; kam.x -= dx; kam.y -= dy; kam.vx = lerp(kam.vx, -dx / dt, .4); kam.vy = lerp(kam.vy, -dy / dt, .4); } ziehen.x = x; ziehen.y = y; ziehen.t = R.UHR;
      },
      los(gut, x, y) {
        if (ziehen) { if (!ziehen.weit) wahl = null; if (R.UHR - ziehen.t > .12) kam.vx = kam.vy = 0; kam.vx = clamp(kam.vx, -14, 14); kam.vy = clamp(kam.vy, -20, 20); ziehen = null; return; } if (!griff) return; const q = griff; griff = null; if (!q.weit) { wahl = wahl === q.t ? null : q.t; return; }
        if (!gut) return; const f = feldBei(x, y - 30), st = f >= 0 ? vorschlag[f] : stelleBei(x, y - 30, 1); if (st) { lege(q.t, st, { ...T[q.t].h }); }
      },
      tipp() { const t = hand.find(h => h != null && passend().includes(h)); if (t == null) return null; const e = ende(t > hi ? 0 : 1), an = T[e.i ? lo : hi], q = e.i ? an.ein : an.aus; unsauber.add(e.p); wertung.tipp(paare[e.p].key); return { worum: `${t}|${e.i}`, satz: q ? `Welcher Stein passt zu „${text(q)}“?` : "", hilf: () => { tipp = { t, t0: R.UHR }; wahl = null; if (!sichtbar(M(), e)) fahre(e); } }; },
      zustand() {
        const m = M(), gut = passend(), i = hand.findIndex(t => t != null && gut.includes(t)), j = hand.findIndex(t => t != null && !gut.includes(t)), h = k => { const o = handOrt(m, k); return [o.x, o.y]; }, ruhig = !falsch && !kam.fahrt && !T.some(x => x.flug) && !R.fertig, ziel = k => aufs(m, ...vorschlag[k].a); let taps = null, falsche = null, seite = null;
        if (ruhig && i >= 0) { const k = hand[i] > hi ? 0 : 1; seite = sichtbar(m, ende(k)); taps = seite ? [h(i), ziel(k)] : [[fach(m, k).x, fach(m, k).y]]; } if (ruhig && j >= 0) { const k = [0, 1].find(k => ende(k).len && sichtbar(m, ende(k))); if (k != null) falsche = [h(j), ziel(k)]; }
        return { spiel: "domino", rest: n - zahl(), fliegt: !ruhig, hand: hand.map(t => t != null && [T[t].ein && text(T[t].ein), T[t].aus && text(T[t].aus)]), taps, falsche, kam: { ...kam }, stellen: stellen.length };
      } };
  });
}
