// 591 Sternenhimmel (Canvas) – aus dem Prototyp m591/himmel.html übernommen.
// Himmelskugel rundum: Wischen dreht ohne Ende, hoch/runter neigt bis zum Zenit, zwei Finger/Mausrad zoomen;
// kurzer Wisch = Galerie (nächstes Bild, rastet ein), langsamer Zug = frei mit Schwung; Antippen holt ein Bild in die Mitte,
// langer Druck = cb.lang(i). Sternbilder in Ringen über dem Horizont (Abstand zur Landschaft), neuestes vorne (Index 0).
// Landschaft in drei Schichten, darunter Verlauf ins Dunkle; Milchstraße und Sternschnuppen schaltbar.
// Lücken: fehlende Linien und offene Sterne flackern ab und zu; zuenden(i, stern) lässt einen Stern hell aufgehen.
// Tagesende (daten.neu): nah am neuen Bild, es schwebt an seinen Platz, die Kamera zoomt heraus; Antippen überspringt.

const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, easeOut = t => 1 - Math.pow(1 - t, 3);
function zufall(saat) { let s = (Math.abs(Math.floor(saat)) % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const dir = (az, alt) => [Math.cos(alt) * Math.sin(az), Math.sin(alt), Math.cos(alt) * Math.cos(az)];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const winkelDiff = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

const FREI = 26 * RAD;                       // Unterkante der untersten Bilder (Berge bis ~10°)
// 622: Bilder füllen nur diesen Anteil ihres Platzes – so stoßen auch die Ecken nie an ein Nachbarbild (antippen geht im ganzen Platz)
export const ANTEIL = .6;
const naeher = fov => 2 * Math.atan(Math.tan(fov / 2) * ANTEIL);   // so weit heranzoomen, dass ein Bild wirkt wie mit vollem Platz bei fov
const BLICK = 6 * RAD, QUIZ_HOEHE = 9 * RAD * ANTEIL; // Blick knapp über dem Bild; beim Nachholen steht das Bild über der Mitte
const PITCH_MIN = -10 * RAD, PITCH_MAX = 88 * RAD, FOV_MIN = 11 * RAD, FOV_MAX = 115 * RAD;

// Ringe vom Horizont bis zum Zenit; je mehr Bilder, desto enger (und kleiner) – alle passen an den Himmel
function ringe(abst) {
  const r = []; let alt = FREI + abst * .37;
  while (alt < 90 * RAD - abst * .66) {   // 622: Abstand auch zum Bild im Zenit (vorher .5)
    r.push({ alt, n: Math.max(1, Math.floor(2 * Math.PI * Math.cos(alt) / abst)) }); alt += abst * .9; }
  r.push({ alt: 90 * RAD - .01, n: 1 });
  return r;
}
export function himmelPlaetze(anz) {
  let abst = 34 * RAD;
  while (abst > 3 * RAD && ringe(abst).reduce((s, x) => s + x.n, 0) < anz) abst -= .5 * RAD;
  const plaetze = [];
  for (const rg of ringe(abst)) for (let j = 0; j < rg.n && plaetze.length < anz; j++) plaetze.push({ az: j * 2 * Math.PI / rg.n, alt: rg.alt });
  while (plaetze.length < anz) plaetze.push({ ...plaetze[plaetze.length - 1] });   // mehr als möglich: übereinander (kommt praktisch nicht vor)
  return { plaetze, groesse: abst * .37 };
}

// Landschaft: drei Schichten, ringsum geschlossen (alle Formen periodisch in az), hinten heller (Dunst), vorn dunkler
const kamm = (az, a, b) => 1 - Math.abs(Math.sin(az * a + b));
const SCHICHTEN = [
  { farbe: ["#1a1e4c", "#0c0e2c"], hoehe: az => (4.2 + 2.2 * Math.sin(2 * az + .5) + 2.6 * kamm(az, 3, 1.1) * (.6 + .4 * Math.sin(az + 2)) + 1.1 * kamm(az, 8, .3) + .35 * Math.sin(23 * az)) * RAD, baeume: 0, licht: ["165,165,245", 1, 3.5] },
  { farbe: ["#0e1135", "#06071c"], hoehe: az => (2.1 + 1.1 * Math.sin(3 * az + 2) + .5 * Math.sin(8 * az + .7)) * RAD, baeume: 420, bh: [1, 2.1], bw: [.28, .48], wald: az => Math.sin(2 * az + 1) + .5 * Math.sin(5 * az) > -.2, licht: ["135,140,230", .7, 1.8] },
  { farbe: ["#0b0d2e", "#05061a"], hoehe: az => (.5 + .7 * Math.sin(2 * az + 4) + .3 * Math.sin(5 * az + 1)) * RAD, baeume: 34, bh: [3.5, 7], bw: [.9, 1.5], wald: az => Math.sin(az + .3) > .1, licht: ["115,120,210", .45, 1.2] },
];
SCHICHTEN.forEach((sch, k) => {
  const r = zufall(900 + k); sch.liste = [];
  for (let i = 0; i < sch.baeume; i++) { const az = r() * 2 * Math.PI; if (sch.wald && !sch.wald(az)) continue;
    sch.liste.push({ az, h: (sch.bh[0] + r() * (sch.bh[1] - sch.bh[0])) * RAD, w: (sch.bw[0] + r() * (sch.bw[1] - sch.bw[0])) * RAD }); }
});
// Hintergrundsterne und Milchstraße (fest)
const HINTER = [], MILCH = [], MILCH_GLANZ = [];
(() => {
  const r1 = zufall(4711);
  for (let i = 0; i < 650; i++) {
    const y = -0.12 + r1() * 1.12, a = r1() * 2 * Math.PI, rr = Math.sqrt(1 - y * y), hell = Math.pow(r1(), 2.4);
    HINTER.push({ p: [rr * Math.sin(a), y, rr * Math.cos(a)], r: .45 + hell * 1.5, a: .25 + hell * .6, ph: r1() * 6.28, sp: .6 + r1() * 2.2,
      f: r1() < .12 ? "#ffd9b0" : r1() < .25 ? "#b9ccff" : "#ffffff" });
  }
  const mn = norm([.35, .55, -.75]), mu = norm([mn[1], -mn[0], 0]), mv = [mn[1] * mu[2] - mn[2] * mu[1], mn[2] * mu[0] - mn[0] * mu[2], mn[0] * mu[1] - mn[1] * mu[0]];
  const ring = (a, s) => norm(add(add([mu[0] * Math.cos(a), mu[1] * Math.cos(a), mu[2] * Math.cos(a)], mv, Math.sin(a)), mn, s));
  for (let i = 0; i < 1400; i++) { const p = ring(r1() * 2 * Math.PI, (r1() + r1() + r1() - 1.5) * .16); if (p[1] > -.1) MILCH.push({ p, r: .3 + r1() * .55, a: .15 + r1() * .3 }); }
  for (let i = 0; i < 90; i++) MILCH_GLANZ.push(ring(i / 90 * 2 * Math.PI, (r1() - .5) * .08));
})();

/**
 * daten: { bilder: [{ S, L, G, z }] (neuestes zuerst), start: Index, neu: true = Tagesende für Bild 0, einst: { milch, schnuppe } }
 * cb: { fokus(i | null), lang(i), nochmal(i) = das Bild in der Mitte angetippt (700) }
 */
export function starteHimmel(cv, daten, cb = {}) {
  const g = cv.getContext("2d");
  let W = 390, H = 780, lauf = true;
  const groesse = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width || 390; H = r.height || 780;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  groesse(); addEventListener("resize", groesse); cv.addEventListener("contextrestored", groesse);

  const bilder = (daten.bilder || []).map((b, i) => ({ i, S: b.S || [], L: b.L || [], G: b.G || null, z: (b.z || "").split(""), zuend: {}, voll: null }));
  const { plaetze, groesse: GROESSE } = himmelPlaetze(bilder.length), BILD = GROESSE * ANTEIL;   // GROESSE = Platz, BILD = gezeichnet
  function legeBild(t, az, alt) {
    const c = dir(az, alt), e1 = [Math.cos(az), 0, -Math.sin(az)], e2 = dir(az, alt + 90 * RAD), k = Math.tan(BILD);
    t.c = c; t.az = az; t.alt = alt;
    t.P = t.S.map(([x, y]) => norm(add(add(c, e1, (x - 108) * .82 / 65 * k), e2, (105 - y) * .74 / 65 * k)));
  }
  bilder.forEach((t, i) => legeBild(t, plaetze[i].az, plaetze[i].alt));
  let einst = { milch: true, schnuppe: true, ...(daten.einst || {}) };

  // ── Kamera ──
  const cam = { yaw: 0, pitch: 30 * RAD, fov: 64 * RAD };
  let F = 1, fwd, rgt, up, tween = null, vel = { y: 0, p: 0 };
  const basis = () => { F = (Math.min(W, H * 1.2) / 2) / Math.tan(cam.fov / 2); fwd = dir(cam.yaw, cam.pitch); rgt = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)]; up = dir(cam.yaw, cam.pitch + 90 * RAD); };
  const proj = p => { const z = dot(p, fwd); if (z < .08) return null; return [W / 2 + dot(p, rgt) / z * F, H / 2 - dot(p, up) / z * F, z]; };
  const schwenke = (yaw, pitch, fov = null, dauer = .75) => { tween = { y0: cam.yaw, p0: cam.pitch, f0: cam.fov, dy: winkelDiff(cam.yaw, yaw), p1: pitch, f1: fov ?? cam.fov, t: 0, d: dauer }; vel = { y: 0, p: 0 }; };
  const blickHoehe = t => clamp(t.alt + BLICK, PITCH_MIN, PITCH_MAX);
  let quiz = null;   // { i, fov0 }
  function naechstesBild() {
    const ziel = dir(cam.yaw, cam.pitch - (quiz ? -QUIZ_HOEHE : BLICK));
    let best = null, bw = 1e9; for (const t of bilder) { const w = Math.acos(clamp(dot(t.c, ziel), -1, 1)); if (w < bw) { bw = w; best = t; } } return { t: best, w: bw };
  }
  const nachbarSeitlich = s => { const t = naechstesBild().t; if (!t) return -1; const ring = bilder.filter(x => Math.abs(x.alt - t.alt) < 1e-3).sort((a, b) => a.az - b.az); const j = ring.indexOf(t); return ring[(j + s + ring.length) % ring.length].i; };
  function nachbarRing(s) {
    const t = naechstesBild().t; if (!t) return -1;
    const alts = [...new Set(bilder.map(x => +x.alt.toFixed(4)))].sort((a, b) => a - b);
    const j = alts.indexOf(+t.alt.toFixed(4)), ziel = alts[clamp(j + s, 0, alts.length - 1)];
    let best = t, bw = 1e9; for (const x of bilder) if (Math.abs(x.alt - ziel) < 1e-3) { const w = Math.abs(winkelDiff(cam.yaw, x.az)); if (w < bw) { bw = w; best = x; } }
    return best.i;
  }
  function geheZu(i) { const t = bilder[i]; if (!t || quiz) return; schwenke(t.az, blickHoehe(t), clamp(cam.fov, 44 * RAD, 80 * RAD)); }
  function trefferBei(x, y) {
    let best = null, bd = 1e9;
    for (const t of bilder) { const p = proj(t.c); if (!p) continue; const rad = Math.tan(GROESSE) * F / p[2] * 1.1, d = Math.hypot(p[0] - x, p[1] - y); if (d < rad && d < bd) { bd = d; best = t; } }
    return best;
  }

  // ── Tagesende ──
  let ende = null;
  if (daten.neu && bilder[0]) { const t = bilder[0]; ende = { t: 0, az0: t.az - 38 * RAD, alt0: t.alt + 20 * RAD }; cam.yaw = ende.az0; cam.pitch = ende.alt0; cam.fov = naeher(22 * RAD); }
  else { const t = bilder[clamp(daten.start || 0, 0, Math.max(0, bilder.length - 1))]; if (t) { cam.yaw = t.az; cam.pitch = blickHoehe(t); } }
  const endeFertig = () => { if (!ende) return; const t = bilder[0]; legeBild(t, plaetze[0].az, plaetze[0].alt); ende = null; t.voll = zeit; cam.yaw = t.az; cam.pitch = blickHoehe(t); cam.fov = 64 * RAD; };

  // ── Bedienung ──
  const zeiger = new Map(); let zug = null, pinch = null, letzteBew = 0, langTimer = null;
  const kGrad = () => cam.fov / Math.min(W, H * 1.2);
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const ab = e => {
    cv.setPointerCapture?.(e.pointerId); const p = pos(e); zeiger.set(e.pointerId, p);
    if (ende) { endeFertig(); zug = null; return; }   // Tagesende überspringen
    if (zeiger.size === 1) { zug = { x0: p.x, y0: p.y, x: p.x, y: p.y, t0: performance.now(), weg: 0 }; tween = null; vel = { y: 0, p: 0 };
      clearTimeout(langTimer); langTimer = setTimeout(() => { if (zug && zug.weg < 10) { const t = trefferBei(zug.x, zug.y); if (t) cb.lang?.(t.i); zug = null; } }, 550); }
    else if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), f0: cam.fov }; zug = null; clearTimeout(langTimer); }
  };
  const bew = e => {
    if (!zeiger.has(e.pointerId)) return;
    const p = pos(e); zeiger.set(e.pointerId, p);
    if (pinch && zeiger.size >= 2) { const [a, b] = [...zeiger.values()]; cam.fov = clamp(pinch.f0 * pinch.d0 / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), FOV_MIN, FOV_MAX); return; }
    if (!zug || quiz) return;
    const dx = p.x - zug.x, dy = p.y - zug.y, now = performance.now(), dt = Math.max(1, now - letzteBew); letzteBew = now;
    zug.x = p.x; zug.y = p.y; zug.weg += Math.hypot(dx, dy);
    const k = kGrad(); cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k, PITCH_MIN, PITCH_MAX);
    vel = { y: -dx * k / dt * 16, p: dy * k / dt * 16 };
  };
  const los = e => {
    zeiger.delete(e.pointerId); clearTimeout(langTimer);
    if (zeiger.size < 2) pinch = null;
    if (!zug || zeiger.size) { zug = null; return; }
    const dt = performance.now() - zug.t0, dx = zug.x - zug.x0, dy = zug.y - zug.y0;
    if (!quiz) {
      if (zug.weg < 10 && dt < 400) { const t = trefferBei(zug.x, zug.y); if (t && t.i === fokusAlt && cb.nochmal) cb.nochmal(t.i); else if (t) geheZu(t.i); }
      else if (dt < 320 && Math.hypot(dx, dy) > 35) { const j = Math.abs(dx) >= Math.abs(dy) ? nachbarSeitlich(dx < 0 ? 1 : -1) : nachbarRing(dy > 0 ? 1 : -1); if (j >= 0) geheZu(j); }
    }
    zug = null;
  };
  const rad = e => { e.preventDefault(); cam.fov = clamp(cam.fov * Math.exp(e.deltaY * .0012), FOV_MIN, FOV_MAX); };
  cv.addEventListener("pointerdown", ab); cv.addEventListener("pointermove", bew); cv.addEventListener("pointerup", los); cv.addEventListener("pointercancel", los);
  cv.addEventListener("wheel", rad, { passive: false });

  // ── Sternschnuppen ──
  let schnuppen = [], naechsteSchnuppe = 3;
  const neueSchnuppe = () => { const az = cam.yaw + (Math.random() - .5) * cam.fov * 1.2, alt = clamp(cam.pitch + (Math.random() * .4 - .05) * cam.fov, 8 * RAD, 80 * RAD);
    schnuppen.push({ az, alt, daz: (Math.random() < .5 ? -1 : 1) * (10 + Math.random() * 14) * RAD, dalt: -(5 + Math.random() * 8) * RAD, t: 0, d: .7 + Math.random() * .5 }); };

  // ── Zeichnen ──
  let tAlt = performance.now(), zeit = 0, fokusAlt;
  // fehlende Linien flackern: ab und zu ein kurzes, unruhiges Aufzucken wie eine Leuchtröhre
  const flacker = ph => { const u = (zeit * .42 + ph) % 1; return u < .16 ? (Math.sin(zeit * 47 + ph * 9) > -.1 ? 1.9 : .25) : .8 + .2 * Math.sin(zeit * 3 + ph * 5); };
  function bild(now) {
    if (!lauf) return;
    const dt = Math.min(.05, (now - tAlt) / 1000); tAlt = now; zeit += dt;
    if (ende) {
      ende.t += dt; const t0 = bilder[0], u = ease(clamp(ende.t / 2.6));
      legeBild(t0, ende.az0 + winkelDiff(ende.az0, plaetze[0].az) * u, ende.alt0 + (plaetze[0].alt - ende.alt0) * u);
      cam.yaw = t0.az; cam.pitch = clamp(t0.alt + BLICK * u, PITCH_MIN, PITCH_MAX); cam.fov = naeher(22 * RAD) + (64 * RAD - naeher(22 * RAD)) * easeOut(clamp(ende.t / 3.2));
      if (ende.t > 3.4 && t0.voll == null) t0.voll = zeit;
      if (ende.t > 4.6) ende = null;
    } else if (tween) {
      tween.t += dt; const u = ease(clamp(tween.t / tween.d));
      cam.yaw = tween.y0 + tween.dy * u; cam.pitch = tween.p0 + (tween.p1 - tween.p0) * u; cam.fov = tween.f0 + (tween.f1 - tween.f0) * u;
      if (tween.t >= tween.d) tween = null;
    } else if (!zug && !pinch) { cam.yaw += vel.y; cam.pitch = clamp(cam.pitch + vel.p, PITCH_MIN, PITCH_MAX); vel.y *= .93; vel.p *= .9; }
    basis();

    const hy = (() => { const p = proj(dir(cam.yaw, 0)); return p ? p[1] : (cam.pitch > 0 ? H * 2 : -H); })();
    const bg = g.createLinearGradient(0, Math.min(hy - H * 1.2, 0), 0, Math.max(hy, 1));
    bg.addColorStop(0, "#04061a"); bg.addColorStop(.7, "#0b1040"); bg.addColorStop(1, "#1d1a5e");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    if (einst.milch) {
      g.globalCompositeOperation = "lighter";
      for (const p of MILCH_GLANZ) { const q = proj(p); if (!q) continue; const r = F * .2 / q[2];
        if (q[0] < -r || q[0] > W + r || q[1] < -r || q[1] > H + r) continue;
        const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, "rgba(120,110,210,.07)"); gr.addColorStop(1, "rgba(120,110,210,0)");
        g.fillStyle = gr; g.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); }
      g.fillStyle = "#cfd6ff";
      for (const s of MILCH) { const q = proj(s.p); if (!q || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) continue; g.globalAlpha = s.a; g.fillRect(q[0], q[1], s.r * 1.3, s.r * 1.3); }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }
    const zk = clamp(.85 * Math.tan(32 * RAD) / Math.tan(cam.fov / 2), .35, 1.5);   // 622: skaliert mit dem Zoom und bleibt hinter den Sternbildern zurück
    for (const s of HINTER) {
      const q = proj(s.p); if (!q || q[0] < -4 || q[0] > W + 4 || q[1] < -4 || q[1] > H + 4) continue;
      const fu = .55 + .45 * Math.sin(zeit * s.sp + s.ph);
      g.globalAlpha = s.a * fu; g.fillStyle = s.f; g.beginPath(); g.arc(q[0], q[1], s.r * zk, 0, 7); g.fill();
      if (s.r > 1.5) { g.globalAlpha = s.a * fu * .16; g.beginPath(); g.arc(q[0], q[1], s.r * zk * 3, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;

    // Sternbilder: hell = auf Anhieb, schwach = Spielstation (bis 688 auch nachgeholt), offen = Lücke (Ring, flackert)
    const mitte = naechstesBild(), nah = quiz ? bilder[quiz.i] : mitte.t && mitte.w < 14 * RAD ? mitte.t : null;
    for (const t of bilder) {
      const pc = proj(t.c); if (!pc) continue;
      const rad = Math.tan(BILD) * F / pc[2]; if (pc[0] < -rad * 1.5 || pc[0] > W + rad * 1.5 || pc[1] < -rad * 1.5 || pc[1] > H + rad * 1.5) continue;
      const P = t.P.map(proj); if (P.some(p => !p)) continue;
      const fokus = t === nah, neu = t.i === 0 && ende;
      const voll = t.voll != null && zeit > t.voll ? Math.sin(clamp((zeit - t.voll) / 1.4) * Math.PI) : 0;
      const glanz = Math.max(neu ? clamp((ende.t - 2.2) / 1.2) : 0, voll);
      const k = clamp(rad / 70, .1, 2.2);   // 622: Sterne und Linien im gleichen Verhältnis zum Bild, auch weit herausgezoomt
      const dimm = ende && t.i !== 0 ? .25 + .75 * clamp((ende.t - 2.2) / 1.2) : 1;
      const zuendAlter = j => t.zuend[j] != null ? zeit - t.zuend[j] : 1e9;
      g.globalAlpha = dimm; g.lineWidth = Math.max(.5, (fokus ? 1.4 : 1) * k); g.lineCap = "round";
      for (const [a, b] of t.L) {
        if (!P[a] || !P[b]) continue;
        const off = t.z[a] === "o" || t.z[b] === "o";
        const neuZu = Math.min(zuendAlter(a), zuendAlter(b)), auf = neuZu < 1 ? clamp(neuZu / .6) : 1;
        const fl = off ? flacker(t.i * .37 + a * .13 + b * .29) * (fokus ? 1 : .7) : 1;
        g.strokeStyle = `rgba(150,180,255,${((fokus ? .55 : .3) * (off ? .45 * fl : 1) + glanz * .4) * (off ? 1 : auf)})`;
        g.setLineDash(off ? [4 * k, 5 * k] : []);
        g.beginPath(); g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); g.stroke();
      }
      g.setLineDash([]);
      // 696: vollständiges Sternbild – leuchtendes Häkchen unten rechts am Bild, klein auch von weitem zu sehen
      if (t.z.length && !t.z.includes("o") && !(t.i === 0 && ende && ende.t < 2.4)) {
        const xs = P.map(p => p[0]), ys = P.map(p => p[1]), hr = clamp(11 * k, 5, 15) * (fokus ? 1.12 : 1), hx = Math.max(...xs) + hr * 1.1, hy2 = Math.max(...ys) + hr * .6, la = t.voll != null ? clamp((zeit - t.voll) / .5) : 1;
        const gl = g.createRadialGradient(hx, hy2, 0, hx, hy2, hr * 2.8); gl.addColorStop(0, `rgba(90,240,220,${.42 * la})`); gl.addColorStop(1, "rgba(90,240,220,0)"); g.globalAlpha = dimm; g.fillStyle = gl; g.fillRect(hx - hr * 2.8, hy2 - hr * 2.8, hr * 5.6, hr * 5.6);
        g.globalAlpha = dimm * la * (fokus ? 1 : .82); g.fillStyle = "#35dccb"; g.beginPath(); g.arc(hx, hy2, hr * (.6 + .4 * la), 0, 7); g.fill(); g.strokeStyle = "#04303a"; g.lineWidth = hr * .27; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(hx - hr * .44, hy2 + hr * .04); g.lineTo(hx - hr * .1, hy2 + hr * .38); g.lineTo(hx + hr * .48, hy2 - hr * .34); g.stroke(); g.globalAlpha = dimm;
      }
      t.S.forEach((_, j) => {
        const [x, y] = P[j], z = t.z[j], gr = t.G?.[j] || 1, fu = .85 + .15 * Math.sin(zeit * 2.3 + j * 1.7 + t.i);
        if (z === "o") { g.strokeStyle = `rgba(255,178,122,${clamp(.5 * flacker(t.i * .37 + j * .21))})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, Math.max(1, 2.6 * k * gr), 0, 7); g.stroke(); return; }
        const za = zuendAlter(j);
        if (za < 1.4) {   // Zünden: Lichtring läuft nach außen, Stern blitzt
          const u = za / 1.4, rr = (3 + 22 * easeOut(u)) * k;
          g.globalAlpha = (1 - u) * dimm; g.strokeStyle = "#ffe9c8"; g.lineWidth = 2 * (1 - u) + .5; g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke();
          const bl = g.createRadialGradient(x, y, 0, x, y, 14 * k); bl.addColorStop(0, `rgba(255,240,210,${.9 * (1 - u)})`); bl.addColorStop(1, "rgba(255,240,210,0)");
          g.fillStyle = bl; g.fillRect(x - 14 * k, y - 14 * k, 28 * k, 28 * k); g.globalAlpha = dimm;
        }
        const hell = z !== "s", r = Math.max(.6, (hell ? 2.6 : 1.8) * k * gr), a = (hell ? 1 : .5) * fu;
        const hal = g.createRadialGradient(x, y, 0, x, y, r * 4.5); hal.addColorStop(0, `rgba(190,210,255,${(.45 + glanz * .5) * a})`); hal.addColorStop(1, "rgba(190,210,255,0)");
        g.fillStyle = hal; g.fillRect(x - r * 4.5, y - r * 4.5, r * 9, r * 9);
        g.globalAlpha = a * dimm; g.fillStyle = hell ? "#ffffff" : "#c8d2ff"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = dimm;
      });
    }
    g.globalAlpha = 1;

    if (einst.schnuppe && !ende) { naechsteSchnuppe -= dt; if (naechsteSchnuppe <= 0) { neueSchnuppe(); naechsteSchnuppe = 5 + Math.random() * 9; } }
    schnuppen = schnuppen.filter(s => (s.t += dt) < s.d);
    for (const s of schnuppen) {
      const u = s.t / s.d, kopf = proj(dir(s.az + s.daz * u, s.alt + s.dalt * u)), schw = proj(dir(s.az + s.daz * Math.max(0, u - .22), s.alt + s.dalt * Math.max(0, u - .22)));
      if (!kopf || !schw) continue;
      const a = Math.sin(u * Math.PI), lg = g.createLinearGradient(schw[0], schw[1], kopf[0], kopf[1]);
      lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(1, `rgba(255,255,255,${.9 * a})`);
      g.strokeStyle = lg; g.lineWidth = 1.8; g.beginPath(); g.moveTo(schw[0], schw[1]); g.lineTo(kopf[0], kopf[1]); g.stroke();
    }

    // Horizont: Schimmer über der Kante, Landschaft in Schichten, vom Horizont bis zum Rand Verlauf ins Dunkle
    if (hy < H + 60) {
      const glow = F * Math.tan(9 * RAD), gl = g.createLinearGradient(0, hy - glow, 0, hy + 4);
      gl.addColorStop(0, "rgba(80,75,170,0)"); gl.addColorStop(.75, "rgba(80,75,170,.16)"); gl.addColorStop(1, "rgba(110,100,200,.3)");
      g.fillStyle = gl; g.fillRect(0, hy - glow, W, glow + 4);
      const von = cam.yaw - cam.fov * .85, bis = cam.yaw + cam.fov * .85, schritte = 160;
      for (const sch of SCHICHTEN) {
        g.beginPath(); let erst = true; const kammPkt = [];
        for (let i = 0; i <= schritte; i++) { const az = von + (bis - von) * i / schritte, q = proj(dir(az, sch.hoehe(az))); if (!q) continue; kammPkt.push(q);
          if (erst) { g.moveTo(-60, q[1]); g.lineTo(q[0], q[1]); erst = false; } else g.lineTo(q[0], q[1]); }
        if (erst) continue;
        g.lineTo(W + 60, H + 60); g.lineTo(-60, H + 60); g.closePath();
        const fd = g.createLinearGradient(0, hy - F * Math.tan(4 * RAD), 0, Math.max(hy + 10, H));
        fd.addColorStop(0, sch.farbe[0]); fd.addColorStop(1, sch.farbe[1]);
        g.fillStyle = fd; g.fill();
        // 594: dezenter heller Verlauf von der Kammlinie nach unten (keine Kantenlinie) – weiche Striche entlang des Kamms, auf die Bergfläche beschnitten
        if (sch.licht && kammPkt.length > 1) {
          const u = F * Math.tan(RAD), kp = new Path2D(); kp.moveTo(kammPkt[0][0], kammPkt[0][1]); for (const q of kammPkt) kp.lineTo(q[0], q[1]);
          g.save(); g.clip(); g.lineJoin = g.lineCap = "round";
          for (let k = 0; k < 20; k++) { g.lineWidth = sch.licht[2] * 2 * u * (1 - k / 20); g.strokeStyle = `rgba(${sch.licht[0]},${.012 * sch.licht[1]})`; g.stroke(kp); }   // 20 Lagen: oben am hellsten, nach unten gleichmäßig auslaufend
          g.restore();
        }
        g.beginPath();
        for (const b of sch.liste) {
          if (Math.abs(winkelDiff(cam.yaw, b.az)) > cam.fov * .85) continue;
          const fussH = sch.hoehe(b.az) - .15 * RAD, fuss = proj(dir(b.az, fussH)), spitze = proj(dir(b.az, fussH + b.h)); if (!fuss || !spitze) continue;
          const hp = fuss[1] - spitze[1], wp = Math.tan(b.w) * F / fuss[2];
          for (let e = 0; e < 3; e++) { const y0 = fuss[1] - hp * (.18 + e * .27), y1 = fuss[1] - hp * (e === 2 ? 1 : .5 + e * .27), ww = wp * (1 - e * .28);
            g.moveTo(fuss[0] - ww, y0); g.lineTo(fuss[0], y1); g.lineTo(fuss[0] + ww, y0); g.closePath(); }
          g.rect(fuss[0] - wp * .08, fuss[1] - hp * .2, wp * .16, hp * .2 + 2);
        }
        g.fillStyle = sch.farbe[0]; g.fill();
      }
      const unten = Math.max(H, hy + F * Math.tan(12 * RAD)), dunkel = g.createLinearGradient(0, hy, 0, unten);
      dunkel.addColorStop(0, "rgba(1,2,8,0)"); dunkel.addColorStop(.35, "rgba(1,2,8,.45)"); dunkel.addColorStop(.75, "rgba(1,2,8,.88)"); dunkel.addColorStop(1, "rgba(1,2,8,1)");
      g.fillStyle = dunkel; g.fillRect(0, hy, W, Math.max(0, H - hy));
    }

    const f = ende && ende.t < 3.2 ? null : nah ? nah.i : null;
    if (f !== fokusAlt) { fokusAlt = f; cb.fokus?.(f); }
    requestAnimationFrame(bild);
  }
  requestAnimationFrame(bild);

  return {
    stop() { lauf = false; clearTimeout(langTimer); removeEventListener("resize", groesse); cv.removeEventListener("contextrestored", groesse);
      cv.removeEventListener("pointerdown", ab); cv.removeEventListener("pointermove", bew); cv.removeEventListener("pointerup", los); cv.removeEventListener("pointercancel", los); cv.removeEventListener("wheel", rad); },
    geheZu,
    /** Nachholen: Bild über die Mitte holen und heranzoomen (i) bzw. zurück (null) */
    quiz(i) {
      if (i != null) { const t = bilder[i]; if (!t) return; endeFertig(); quiz = { i, fov0: cam.fov }; tween = null; schwenke(t.az, clamp(t.alt - QUIZ_HOEHE, PITCH_MIN, PITCH_MAX), naeher(40 * RAD), .6); }
      else if (quiz) { const t = bilder[quiz.i], fov0 = quiz.fov0; quiz = null; schwenke(t.az, blickHoehe(t), fov0, .9); }
    },
    /** Stern geht hell auf (Lücke geschlossen); alle = das Bild ist jetzt vollständig */
    zuenden(i, stern, alle = false) { const t = bilder[i]; if (!t) return; t.z[stern] = "h"; t.zuend[stern] = zeit; if (alle) t.voll = zeit + .3; },
    setzeEinst(e) { einst = { ...einst, ...e }; },
    ueberspringen: endeFertig,
    bildPos: i => { basis(); const p = bilder[i] && proj(bilder[i].c); return p ? [p[0], p[1]] : null; },   // für Tests
    zustand: () => ({ ende: !!ende, quiz: quiz?.i ?? null, fokus: fokusAlt, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov, z: bilder.map(t => t.z.join("")) }),
  };
}
