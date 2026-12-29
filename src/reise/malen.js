// 587 Reise: Bild zu Tagesbeginn malen (Canvas). Strich ziehen = Linie, kurz antippen = Stern, Stern nochmal antippen = größer
// (688: 3 Stufen), Stern ziehen = verschieben; zwei Finger bzw. Mausrad = Zoom (1–5-fach).
// 592: Stern in einer Linie: 1. Antippen wählt ihn aus (dann auch ziehen), 2. Antippen nimmt ihn heraus (Linie läuft weiter);
// Linie antippen = dort einen Stern einfügen; freistehender Stern: jedes Antippen eine Stufe größer, nach der 3. ist er weg.
// Sobald ein Stern bearbeitet wird, wird das Bild zum festen Netz (art "netz"). ↶ nimmt den letzten Schritt zurück (Verlauf).
// 687: auf der leeren Fläche steht „Zeichne ein Sternbild“, bis der erste Strich beginnt; die Fläche (674) ist weich hinterlegt statt gestrichelt umrandet.
// Die Vorschau zeigt laufend, welche Sterne aus dem Bild werden. wandeln(): Striche verblassen, die Sterne steigen an ihren Platz am Himmel.
import { MAL_STUFEN, STUFE_K, himmelPos, ohneStern, sternInLinie, vereinfache } from "./sterne.js";

const VW = 390, ZOOM_MAX = 5;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function starteMalen(cv, cb = {}) {
  const g = cv.getContext("2d");
  let W = VW, H = 780, S = 1, lauf = true, UHR = 0;
  const groesse = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); S = r.width / VW || 1; H = r.height / S || 780;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); };
  groesse(); addEventListener("resize", groesse); cv.addEventListener("contextrestored", groesse);
  const rahmen = () => { const p = cb.platz?.() || { oben: 90, unten: 100 }; return { x0: 14 / S, y0: p.oben / S, x1: W - 14 / S, y1: H - p.unten / S }; };
  let s0 = 77; const zuf = () => (s0 = s0 * 16807 % 2147483647) / 2147483647;
  const HIMMEL = Array.from({ length: 70 }, () => [zuf() * VW, 50 + zuf() * 700, zuf()]);
  let ansicht = { k: 1, x: 0, y: 0 }, teile = [], leer = 1, strich = null, griff = null, vorschau = null, wandel = null, verlauf = [], wahl = -1, tippStern = -1;
  const kopie = l => JSON.parse(JSON.stringify(l));
  const grad = i => (vorschau?.lin || []).filter(l => l.includes(i)).length;   // 0 = freistehender Stern
  const merke = (vorher = teile) => { verlauf.push(kopie(vorher)); if (verlauf.length > 80) verlauf.shift(); };
  // 592: Bild als festes Netz – so wie die Vorschau es zeigt; danach lassen sich alle Sterne einzeln bearbeiten
  const netz = () => { if (!vorschau) return null; if (!(teile.length === 1 && teile[0].art === "netz"))
    teile = [{ art: "netz", pkt: vorschau.pkt.map(p => [...p]), lin: vorschau.lin.map(l => [...l]), stufe: [...vorschau.stufe], k: 1 }]; return teile[0]; };
  const welt = ([x, y]) => [(x - ansicht.x) / ansicht.k, (y - ansicht.y) / ansicht.k], schirm = ([x, y]) => [x * ansicht.k + ansicht.x, y * ansicht.k + ansicht.y];
  const melde = () => cb.aenderung?.({ n: vorschau ? vorschau.pkt.length : 0, teile: teile.length, schritte: verlauf.length, zoom: ansicht.k, wahl });
  const neuVorschau = () => { vorschau = teile.length ? vereinfache(teile) : null; melde(); };

  const kreis = (x, y, r, farbe, a = 1) => { g.globalAlpha = a; g.fillStyle = farbe; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 7); g.fill(); g.globalAlpha = 1; };
  const schein = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const hellStern = (x, y, k = 1, a = 1) => { schein(x, y, 8 * k, "200,215,255", .85 * a); kreis(x, y, 2.6 * k, "#fff", a); };
  function himmel() {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0d1033"); bg.addColorStop(.5, "#1b1858"); bg.addColorStop(1, "#0b1a44");
    g.fillStyle = bg; g.fillRect(0, 0, W, H); schein(110, 40, 260, "60,40,150", .45);
    for (const [x, y, r] of HIMMEL) if (y < H) kreis(x, y, r < .15 ? 1.1 : .7, "#fff", .18 + .2 * Math.abs(Math.sin(UHR * (.5 + r) + r * 9)));
  }
  function striche(a) {
    g.lineCap = g.lineJoin = "round"; const z = ansicht.k; g.save(); g.translate(ansicht.x, ansicht.y); g.scale(z, z);
    for (const st of [...teile.filter(t => t.art === "strich").map(t => t.pts), ...(strich ? [strich] : [])])
      for (const [b, al] of [[9, .12], [3.5, .55]]) { g.globalAlpha = al * a; g.strokeStyle = "#aabfff"; g.lineWidth = b / z; g.beginPath(); st.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    // Ring um freistehende Sterne (Größe) und – kräftig, pulsierend – um den ausgewählten
    const ring = (x, y, st, hell) => { g.globalAlpha = (hell ? .6 + .3 * Math.sin(UHR * 6) : .35) * a; g.strokeStyle = hell ? "#fff" : "#aabfff"; g.lineWidth = (hell ? 2.2 : 1.5) / z;
      g.beginPath(); g.arc(x, y, (10 + 5 * (STUFE_K[st - 1] || 1)) / z, 0, 7); g.stroke(); };
    if (vorschau && !strich) vorschau.pkt.forEach(([x, y], i) => { if (i === wahl || !grad(i)) ring(x, y, vorschau.stufe[i], i === wahl); });
    g.globalAlpha = 1; g.restore();
  }
  function sterne(pos, lin, linA, sternA, gr) {
    g.strokeStyle = "#00e5d4"; g.lineWidth = 1.3; g.globalAlpha = linA;
    for (const [a, b] of lin) { g.beginPath(); g.moveTo(...pos[a]); g.lineTo(...pos[b]); g.stroke(); }
    g.globalAlpha = 1; pos.forEach(([x, y], i) => { const a = sternA(i); if (a > 0) hellStern(x, y, .85 * gr[i], a); });
  }
  /** 687 Aufforderung auf der leeren Fläche (statt eines Beispielbilds, das die Überraschung verriet); zwei kleine Sterne funkeln daneben */
  function aufforderung(R, a) {
    const [x, y] = schirm([(R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2]), z = ansicht.k, t = "Zeichne ein Sternbild"; g.save(); g.translate(x, y); g.scale(z, z); g.font = "800 27px system-ui,-apple-system,'Segoe UI',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.globalAlpha = a * (.72 + .12 * Math.sin(UHR * 1.6)); g.fillStyle = "#cdd6ff"; g.fillText(t, 0, 0);
    const b = g.measureText(t).width / 2; g.globalAlpha = 1; hellStern(-b - 4, -25, 1, a * (.55 + .4 * Math.sin(UHR * 2.1))); hellStern(b - 6, 27, .8, a * (.55 + .4 * Math.sin(UHR * 2.7 + 2))); g.restore();
  }
  function bild(dt) {
    UHR += dt; himmel();
    if (!wandel) {
      const R = rahmen(), [ax, ay] = schirm([R.x0, R.y0]), z = ansicht.k;
      const fl = g.createLinearGradient(0, ay, 0, ay + (R.y1 - R.y0) * z); fl.addColorStop(0, "rgba(140,140,255,.14)"); fl.addColorStop(1, "rgba(140,140,255,.05)"); g.fillStyle = fl; g.beginPath(); g.roundRect(ax, ay, (R.x1 - R.x0) * z, (R.y1 - R.y0) * z, 30 / S * z); g.fill();
      leer += ((teile.length || strich ? 0 : 1) - leer) * Math.min(1, dt * 7); if (leer > .02) aufforderung(R, leer);
      striche(1);
      if (vorschau && !strich) sterne(vorschau.pkt.map(schirm), vorschau.lin, .45, () => 1, vorschau.stufe.map(k => STUFE_K[k - 1]));
      return;
    }
    // Verwandeln: Striche verblassen, Sterne steigen an ihren Platz am Himmel, Linien verschwinden (sie zeigen sich erst am Tagesziel)
    wandel.t += dt; const t = wandel.t, m = ease(clamp((t - .45) / 1.1)), v = wandel.v, b = wandel.bild;
    const pos = v.pkt.map(schirm).map((p, i) => { const h = wandel.ziel ? [wandel.ziel[i][0] / S, wandel.ziel[i][1] / S] : himmelPos(b.S[i], 1, 0, W / 2); return [lerp(p[0], h[0], m), lerp(p[1], h[1], m)]; });
    striche(1 - clamp((t - .15) / .6));
    sterne(pos, v.lin, .45 * (1 - clamp((t - 1.4) / .5)), () => 1 - .8 * clamp((t - 1.8) / .5), b.GR.map(k => k / .85 * lerp(.85, wandel.ziel ? .42 : 1, m)));
    if (t >= 2.45 && !wandel.fertig) { wandel.fertig = true; wandel.cb?.(); }
  }
  let vorher = performance.now(), id = 0;
  const schleife = jetzt => { if (!lauf) return; const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt; bild(dt); id = requestAnimationFrame(schleife); };
  id = requestAnimationFrame(schleife);

  // ── Eingabe ──
  const imBild = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / S, (e.clientY - r.top) / S]; };
  // 592: Stern der Vorschau (Index) bzw. Linie (Index in vorschau.lin + Lage t) in der Nähe
  const sternBei = (x, y) => { let k = -1, bd = 24 / ansicht.k; (vorschau?.pkt || []).forEach(([px, py], i) => { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; k = i; } }); return k; };
  const linieBei = (x, y) => { let best = null, bd = 16 / ansicht.k; const P = vorschau?.pkt || [];
    (vorschau?.lin || []).forEach(([a, b], j) => { const [ax, ay] = P[a], [bx, by] = P[b], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2), d = Math.hypot(ax + t * dx - x, ay + t * dy - y); if (d < bd && t > .08 && t < .92) { bd = d; best = { j, x: ax + t * dx, y: ay + t * dy }; } });
    return best; };
  const finger = new Map(); let zwei = null, sperre = false;
  const ansichtSetzen = (k, x, y) => { k = clamp(k, 1, ZOOM_MAX); ansicht = { k, x: clamp(x, W - W * k, 0), y: clamp(y, H - H * k, 0) }; melde(); };
  const runter = e => {
    if (wandel) return; const ps = imBild(e); finger.set(e.pointerId, ps); try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
    if (finger.size === 2) { if (griff?.vorher) { teile = griff.vorher; neuVorschau(); }   // gefasster Stern: zurück wie vorher
      strich = null; griff = null; sperre = true; const [a, b] = [...finger.values()];
      zwei = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), k0: ansicht.k, w: welt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) }; return; }
    if (finger.size > 2 || sperre) return;
    const p = welt(ps), k = sternBei(...p); tippStern = -1;
    // freistehender oder ausgewählter Stern: fassen (ziehen = verschieben, antippen = größer bzw. heraus); sonst beginnt hier ein Strich
    if (k >= 0 && (k === wahl || !grad(k))) { const vorher = kopie(teile), n = netz(), [sx, sy] = n.pkt[k];
      griff = { i: k, frei: !grad(k), vorher, x: ps[0], y: ps[1], dx: sx - p[0], dy: sy - p[1], bewegt: false }; }
    else { strich = [p]; tippStern = k; }
  };
  const bewegt = e => {
    if (wandel) return; const ps = imBild(e); if (finger.has(e.pointerId)) finger.set(e.pointerId, ps);
    if (zwei && finger.size >= 2) { const [a, b] = [...finger.values()], k = clamp(zwei.k0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, zwei.d0), 1, ZOOM_MAX), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      ansichtSetzen(k, mx - zwei.w[0] * k, my - zwei.w[1] * k); return; }
    const p = welt(ps);
    if (griff) { if (!griff.bewegt && Math.hypot(ps[0] - griff.x, ps[1] - griff.y) > 6) griff.bewegt = true;
      if (griff.bewegt) { teile[0].pkt[griff.i] = [p[0] + griff.dx, p[1] + griff.dy]; neuVorschau(); } return; }
    if (!strich) return; const l = strich[strich.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) * ansicht.k > 1.5) strich.push(p);
  };
  const hoch = e => {
    if (wandel) return; finger.delete(e.pointerId); if (finger.size < 2) zwei = null;
    if (!finger.size) { const war = sperre; sperre = false; if (war) return; }
    if (griff) {
      const n = teile[0], i = griff.i;
      if (!griff.bewegt) {
        if (griff.frei && n.stufe[i] < MAL_STUFEN) n.stufe[i]++;   // freistehend: eine Stufe größer …
        else { const r = ohneStern(n, i); teile = r.pkt.length ? [r] : []; wahl = -1; }   // … nach der 3. weg; ausgewählter Linien-Stern: heraus
      }
      merke(griff.vorher); griff = null; neuVorschau(); return;
    }
    if (!strich) return; let lang = 0; for (let i = 1; i < strich.length; i++) lang += Math.hypot(strich[i][0] - strich[i - 1][0], strich[i][1] - strich[i - 1][1]);
    const tipp = lang * ansicht.k < 8, li = tipp && tippStern < 0 ? linieBei(...strich[0]) : null, st = strich, p0 = st[0]; strich = null;
    if (tipp && tippStern >= 0) { wahl = tippStern; neuVorschau(); return; }   // Stern in einer Linie: auswählen
    if (li) {   // Linie antippen – dort einen Stern einfügen (Sterne behalten im Netz ihre Nummer)
      const vorher = kopie(teile), [a, b] = vorschau.lin[li.j]; teile = [sternInLinie(netz(), a, b, [li.x, li.y])]; merke(vorher);
    } else if (tipp && wahl >= 0) { wahl = -1; neuVorschau(); return; }       // daneben tippen hebt die Auswahl nur auf
    else { merke(); teile.push(tipp ? { art: "punkt", x: p0[0], y: p0[1], stufe: 1, k: ansicht.k } : { art: "strich", pts: st, k: ansicht.k }); }
    wahl = -1; neuVorschau();
  };
  const rad = e => { if (wandel) return; e.preventDefault(); const [mx, my] = imBild(e), [wx, wy] = welt([mx, my]), k = clamp(ansicht.k * Math.exp(-e.deltaY * .0015), 1, ZOOM_MAX); ansichtSetzen(k, mx - wx * k, my - wy * k); };
  cv.addEventListener("pointerdown", runter); cv.addEventListener("pointermove", bewegt); cv.addEventListener("pointerup", hoch); cv.addEventListener("pointercancel", hoch);
  cv.addEventListener("wheel", rad, { passive: false });
  melde();
  return {
    stop() { lauf = false; cancelAnimationFrame(id); removeEventListener("resize", groesse); cv.removeEventListener("contextrestored", groesse);
      cv.removeEventListener("pointerdown", runter); cv.removeEventListener("pointermove", bewegt); cv.removeEventListener("pointerup", hoch); cv.removeEventListener("pointercancel", hoch); cv.removeEventListener("wheel", rad); },
    rueckgaengig() { if (verlauf.length) teile = verlauf.pop(); else teile.pop(); wahl = -1; neuVorschau(); },
    leeren() { if (teile.length) merke(); teile = []; wahl = -1; neuVorschau(); },
    einsZuEins() { ansichtSetzen(1, 0, 0); },
    teile: () => teile.map(t => ({ ...t })),
    setzeTeile(neu) { teile = kopie(neu); verlauf = []; wahl = -1; neuVorschau(); },   // 700: weiterzeichnen; für Tests
    wandelt: () => wandel && { t: wandel.t, ziel: wandel.ziel },   // für Tests
    vorschau: () => vorschau && kopie(vorschau),   // für Tests
    zustand: () => ({ leer, wahl, schritte: verlauf.length }),   // für Tests
    /** für Tests: Weltpunkt -> Bildschirm (CSS-Pixel relativ zur Malfläche) */
    aufSchirm: p => schirm(p).map(v => v * S),
    /** bild = bildAus(teile): Sterne fliegen an ihren Platz (ziel = Orte auf der Seite in CSS-Pixeln, sonst an den Himmel der Reise); danach fertig() */
    wandeln(bild, fertig, ziel = null) { const v = vereinfache(teile); if (!v) { fertig?.(); return; } wandel = { t: 0, v, bild, cb: fertig, ziel }; },
  };
}
