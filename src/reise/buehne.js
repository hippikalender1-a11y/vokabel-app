// 587 Reise: Flugansicht (Canvas) – aus dem Prototyp m587/prototyp8 übernommen und auf beliebig viele Abschnitte verallgemeinert.
// Die Rakete fliegt auf einem geschwungenen Pfad in die Tiefe zu den Planeten (je Abschnitt einer, Farbe nach Antwortart).
// Ablauf je Aufruf: "anflug" (von -> nach, danach warten, bis der Planet angetippt wird; dann leichter Zoom + Überblenden in seine Farbe
// -> cb.planet(i)) oder "rueck" (aus der Abfrage zurück: Farbfläche löst sich, Planet hüpft, Rakete fliegt weiter).
// Nach dem letzten Abschnitt fliegt sie zum Tagesziel -> cb.ziel().

const VW = 390;   // virtuelle Breite; die Höhe folgt dem Bildschirm
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const glattU = a => a * a * (3 - 2 * a);
const rad = d => d * Math.PI / 180;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// Farbton je Antwortart (Planetenfarbe)
export const ART_FARBE = { karte: 220, mc: 190, hoeren: 160, tippen: 255, puzzle: 45, luecke: 28, artikel: 120, satzfinden: 295, lueckensatz: 12, satzbauen: 340, akzent: 75, zuordnung: 275, memory: 325 };

const ABSTAND = 4.4, Z0 = 2, HINTEN = 1.25, KLEIN = .55, GROSS = 1.15, HINWEIS = 3, WPAUSE = 7;
export const stationZ = i => Z0 + ABSTAND * i;

function zufall(saat) { let s = saat % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// Rakete: kleines 3D-Modell, von hinten leicht von oben
const PROFIL = [[-1.0, .30], [-.82, .35], [-.7, .36], [.25, .36], [.7, .28], [1.0, .16], [1.2, .05], [1.28, 0]], NR = 22;
const MODELL = (() => { const t = [], ring = (z, r) => Array.from({ length: NR }, (_, i) => { const a = i / NR * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a), z]; });
  for (let k = 0; k < PROFIL.length - 1; k++) { const A = ring(...PROFIL[k]), B = ring(...PROFIL[k + 1]); for (let i = 0; i < NR; i++) { const j = (i + 1) % NR; t.push({ p: [A[i], A[j], B[j], B[i]], f: k === 1 || k >= 5 ? [255, 107, 129] : [232, 236, 255] }); } }
  const D0 = ring(-1.0, .2), D1 = ring(-1.16, .23); for (let i = 0; i < NR; i++) { const j = (i + 1) % NR; t.push({ p: [D0[i], D0[j], D1[j], D1[i]], f: [110, 120, 160] }); }
  t.push({ p: ring(-1.16, .23), f: [255, 190, 90], glut: true });
  for (const w of [45, 135, 225, 315]) { const c = Math.cos(rad(w)), s = Math.sin(rad(w)), pt = (r, z) => [r * c, r * s, z]; t.push({ p: [pt(.34, -.25), pt(.36, -.95), pt(.82, -1.12), pt(.78, -.72)], f: [255, 107, 129] }); }
  t.push({ p: Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * Math.PI, x = .13 * Math.cos(a); return [x, Math.sqrt(.1296 - x * x) + .005, .45 + .13 * Math.sin(a)]; }), f: [79, 139, 255] });
  return t; })();
const LICHT = (() => { const l = [-.4, .8, -.45], n = Math.hypot(...l); return l.map(v => v / n); })();

export function starteBuehne(cv, daten, cb = {}) {
  const g = cv.getContext("2d");
  const { stationen, start } = daten, N = stationen.length, ZIEL = stationZ(N), WEG_ENDE = ZIEL + .6;
  const zuf = zufall(daten.saat || 20261219);
  const WELLEN = [0, 1, 2].map(i => ({ a: .18 + zuf() * .32 / (i + 1) * 1.6, f: .32 + zuf() * .9 + i * .25, p: zuf() * 6.28 }));
  const pfadX = z => WELLEN.reduce((s, w) => s + w.a * Math.sin(w.f * z + w.p), 0) * clamp(z / 1.5);   // beginnt gerade am Start
  const pfadD = z => (pfadX(z + .01) - pfadX(z - .01)) / .02;
  const HIMMEL = Array.from({ length: 70 }, () => [zuf() * VW, 50 + zuf() * 280, zuf()]);
  const STAUB = Array.from({ length: 260 }, () => [(zuf() - .5) * 9, zuf() * 40]);
  let W = VW, H = 780, S = 1, F = 300, CX = 195, HOR = 330, camZ = 0, camX = 0, UHR = 0, lauf = true;
  const groesse = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); S = r.width / VW; W = VW; H = r.height / S;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); CX = W / 2; HOR = Math.min(330, H * .42); };
  groesse(); addEventListener("resize", groesse);
  const proj = (X, Z, h = 0) => [CX + (X - camX) * F / Z, HOR + (1 - h) * F / Z];
  const kreis = (x, y, r, farbe, a = 1) => { g.globalAlpha = a; g.fillStyle = farbe; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 7); g.fill(); g.globalAlpha = 1; };
  const schein = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  function rakete(sx, sy, laenge, gier, neigGrad) {
    if (laenge < 1) return;
    const neig = rad(neigGrad), rollen = -gier * .7, abst = 4.2, f = laenge / 2.5 * abst;
    const dreh = ([x, y, z]) => { const cr = Math.cos(rollen), sr = Math.sin(rollen); [x, y] = [x * cr - y * sr, x * sr + y * cr]; const cg = Math.cos(gier), sg = Math.sin(gier); return [x * cg + z * sg, y, -x * sg + z * cg]; };
    const kam = ([x, y, z]) => { const cy = abst * Math.sin(neig), cz = -abst * Math.cos(neig), dy = y - cy, dz = z - cz; return [x, dy * Math.cos(neig) + dz * Math.sin(neig), dy * -Math.sin(neig) + dz * Math.cos(neig)]; };
    const fl = MODELL.map(t => { const w = t.p.map(dreh), k = w.map(kam);
      const u = [w[1][0] - w[0][0], w[1][1] - w[0][1], w[1][2] - w[0][2]], v = [w[2][0] - w[0][0], w[2][1] - w[0][1], w[2][2] - w[0][2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], ln = Math.hypot(...n) || 1;
      const hell = t.glut ? 1 : .42 + .58 * Math.abs((n[0] * LICHT[0] + n[1] * LICHT[1] + n[2] * LICHT[2]) / ln);
      return { s: k.map(([x, y, z]) => [sx + x * f / z, sy - y * f / z]), m: k.reduce((a, q) => a + q[2], 0) / k.length, c: t.f.map(x => Math.round(x * hell)) };
    }).sort((a, b) => b.m - a.m);
    g.save(); g.lineJoin = "round"; g.lineWidth = .6;
    for (const q of fl) { g.beginPath(); q.s.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = g.strokeStyle = `rgb(${q.c})`; g.fill(); g.stroke(); }
    const d = kam(dreh([0, 0, -1.25])), dx = sx + d[0] * f / d[2], dy = sy - d[1] * f / d[2];
    const gr = g.createRadialGradient(dx, dy, 0, dx, dy, laenge * .28); gr.addColorStop(0, "rgba(255,240,190,.95)"); gr.addColorStop(1, "rgba(245,194,66,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(dx, dy, laenge * .28, 0, 7); g.fill(); g.restore();
  }
  function kulisse() {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0d1033"); bg.addColorStop(HOR / H, "#1b1858"); bg.addColorStop(HOR / H + .01, "#141c55"); bg.addColorStop(1, "#0b1a44");
    g.fillStyle = bg; g.fillRect(0, 0, W, H); schein(110, 40, 260, "60,40,150", .45);
    for (const [x, y, r] of HIMMEL) if (y < HOR) kreis(x, y, r < .15 ? 1.1 : .7, "#fff", .18 + .2 * Math.abs(Math.sin(UHR * (.5 + r) + r * 9)));
    g.fillStyle = "#121c52"; g.fillRect(0, HOR, W, H - HOR);
    const hg = g.createLinearGradient(0, HOR - 30, 0, HOR + 30); hg.addColorStop(0, "rgba(124,107,255,0)"); hg.addColorStop(.5, "rgba(124,107,255,.38)"); hg.addColorStop(1, "rgba(124,107,255,0)");
    g.fillStyle = hg; g.fillRect(0, HOR - 30, W, 60);
    for (const [X, z0] of STAUB) { const z = ((z0 - camZ) % 40 + 40) % 40; if (z < .5) continue; const [x, y] = proj(X + camX, z); if (y > H || x < -5 || x > W + 5) continue; kreis(x, y, Math.max(.35, 1.5 / z), "#b9c6ff", Math.min(.55, .9 / Math.sqrt(z))); }
  }
  function weg(rz) {
    const li = [], re = [];
    for (let z = camZ + .45; z <= Math.min(rz, WEG_ENDE); z += .04) { const Zr = z - camZ; li.push(proj(pfadX(z) - .03, Zr)); re.push(proj(pfadX(z) + .03, Zr)); }
    if (li.length > 1) { const gr = g.createLinearGradient(0, H, 0, li[li.length - 1][1]); gr.addColorStop(0, "rgba(0,229,212,0)"); gr.addColorStop(.35, "rgba(0,229,212,.5)"); gr.addColorStop(1, "rgba(0,229,212,.6)");
      g.beginPath(); [...li, ...re.reverse()].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = gr; g.fill(); }
    for (let z = Math.ceil(Math.max(rz, camZ + .5) / .16) * .16; z <= WEG_ENDE; z += .16) { const Zr = z - camZ, [x, y] = proj(pfadX(z), Zr);
      g.globalAlpha = Math.min(.85, 1.6 / Zr) * clamp((WEG_ENDE - z) / 1.5); g.fillStyle = "#8fa2ff"; g.beginPath(); g.ellipse(x, y, 8 / Zr, 3.2 / Zr, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  const planetGeo = (z, skal, ziel = false) => { const Zr = z - camZ, [x, y0] = proj(pfadX(z), Zr, .08), r = (ziel ? 52 : 40) / Zr * skal; return { Zr, x, y0, r, y: y0 - r * .55 }; };
  // art: "" unerreicht (klein, blass) · "aktiv" (wartet, leuchtet) · "fertig"
  function planet(i, art, skal, wackel) {
    const ziel = i === N, z = stationZ(i), { Zr, x, y0, r, y } = planetGeo(z, skal, ziel); if (Zr < .1) return;
    const h = ziel ? 45 : stationen[i].h, satt = !!art || ziel;
    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(x, y0 + 2, r * 1.5, r * .32, 0, 0, 7); g.fill();
    g.save();
    if (wackel) { const [dy, rot, sk] = wackel(r); g.translate(x, y + dy); g.rotate(rot); g.scale(sk, sk); g.translate(-x, -y); }
    if (art === "aktiv" || ziel) { const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.3); gr.addColorStop(0, hsl(h, 90, 60, .38 + .12 * Math.sin(UHR * 2.6))); gr.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * (2.1 + .25 * Math.sin(UHR * 2.6)), 0, 7); g.fill(); }
    const farben = satt ? [hsl(h, 85, 72), hsl(h, 60, 42), hsl(h, 60, 18)] : [hsl(h, 18, 58), hsl(h, 18, 34), hsl(h, 22, 16)];
    g.strokeStyle = satt ? hsl(h, 90, 62) : hsl(h, 15, 52); g.lineWidth = Math.max(1, 4.5 / Zr * skal);
    if (!ziel) { g.beginPath(); g.ellipse(x, y, r * 1.75, r * .42, -.12, Math.PI, 2 * Math.PI); g.stroke(); }
    const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); farben.forEach((c, k) => gr.addColorStop(k / 2, c));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (!ziel) { g.beginPath(); g.ellipse(x, y, r * 1.75, r * .42, -.12, 0, Math.PI); g.stroke(); }
    g.restore();
    if (Zr < 7) { g.fillStyle = satt ? hsl(h, 80, 80) : "#9aa8d6"; g.font = `${satt ? 700 : 400} ${Math.max(9, Math.min(13, 28 / Zr))}px "Segoe UI",system-ui,sans-serif`; g.textAlign = "center";
      g.fillText(ziel ? (daten.zielName || "Tagesziel") : stationen[i].name, x, y0 + Math.max(12, r * .45 + 11)); }
  }
  function farbFlaeche(h) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, hsl(h, 45, 13)); bg.addColorStop(1, hsl(h, 55, 24)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    [[.2, .18, -16, 320], [.85, .42, 12, 280], [.35, .82, 5, 340], [.95, .02, 24, 220], [.05, .6, -6, 240]].forEach(([fx, fy, dh, rr], i) => {
      const x = W * fx + 40 * Math.sin(UHR * .35 + i * 2), y = H * fy + 50 * Math.cos(UHR * .28 + i * 1.3), gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, hsl(h + dh, 75, i % 2 ? 50 : 38, .5)); gr.addColorStop(1, hsl(h + dh, 75, 40, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  }
  const federZu = (tau, von, nach, zeta, omega) => { if (tau <= 0) return von; const wd = omega * Math.sqrt(1 - zeta * zeta);
    return nach + (von - nach) * Math.exp(-zeta * omega * tau) * (Math.cos(wd * tau) + zeta * omega / wd * Math.sin(wd * tau)); };
  const aufblasen = tau => tau <= 0 ? KLEIN : tau < .06 ? KLEIN * (1 - .1 * Math.sin(Math.PI * tau / .12) ** 2) : federZu(tau - .06, KLEIN * .9, GROSS, .5, 22);
  const anfahren = u => { const A = .25; return u < A ? u * u / (2 * A) / (1 - A / 2) : (u - A / 2) / (1 - A / 2); };
  const huepf = (ph, r) => { const ab = 1 - clamp(ph / 1.0); return [-r * .45 * Math.abs(Math.sin(ph * Math.PI / .5)) * ab, .24 * Math.sin(ph * 13) * ab, 1 + .07 * Math.sin(ph * Math.PI / .5) * ab]; };

  // ── Ablauf ──
  const von = start.von, nach = start.nach;   // von: -1 = Startplatz; nach: N = Tagesziel
  const za = von < 0 ? 0 : stationZ(von), zb = stationZ(nach), FLUG = 1.5 + .35 * (zb - za) / ABSTAND;
  let phase = start.modus === "rueck" ? "rueck" : start.modus === "warten" ? "warten" : "flug", t = 0, seit = 0;   // warten: Rakete steht schon im Planeten
  const RUECK = 1.1, ZOOM = 1.3, HUEPF = .5;
  const rz = () => phase === "flug" || phase === "abflug" ? lerp(za, zb, anfahren(clamp(t / FLUG))) : phase === "rueck" ? za : zb;
  const camBei = () => phase === "flug" || phase === "abflug" ? lerp(za, zb, glattU(clamp(t / (FLUG + .35)))) - HINTEN : (phase === "rueck" ? za : zb) - HINTEN;
  const fliegt = () => phase === "flug" || phase === "abflug";
  const skalVon = i => i < nach ? GROSS : i > nach || phase === "rueck" ? KLEIN : fliegt() ? (t < FLUG ? KLEIN : aufblasen(t - FLUG)) : GROSS;
  const artVon = i => i < nach ? "fertig" : i > nach || phase === "rueck" || (fliegt() && t < FLUG) ? "" : "aktiv";

  function bild(dt) {
    UHR += dt; t += dt;
    if (phase === "rueck" && t >= RUECK) { phase = "abflug"; t = 0; }
    if ((phase === "flug" || phase === "abflug") && t >= FLUG + .45) { phase = nach >= N ? "ziel" : "warten"; t = 0; seit = UHR; if (nach >= N) cb.ziel?.(); }
    if (phase === "zoom" && t >= ZOOM) { phase = "fertigZoom"; cb.planet?.(nach); }
    const z = rz(); camZ = camBei(); camX = pfadX(camZ + HINTEN) * .85;
    let zk = 1, ueber = 0;
    if (phase === "zoom") { const u = clamp(t / ZOOM); zk = lerp(1, 1.7, glattU(u)); ueber = glattU(clamp((u - .12) / .8)); }
    if (phase === "fertigZoom") { zk = 1.7; ueber = 1; }
    if (phase === "rueck") ueber = 1 - glattU(clamp((t - .3) / (RUECK - .3)));
    g.save();
    if (zk !== 1) { const p = planetGeo(zb, GROSS); g.translate(p.x, p.y); g.scale(zk, zk); g.translate(-p.x, -p.y); }
    kulisse(); weg(z);
    const dinge = [];
    for (let i = 0; i <= N; i++) { const Zr = stationZ(i) - camZ; if (Zr < .1 || Zr > 40) continue;
      let wackel = null;
      if (i === nach && phase === "warten") { const d = UHR - seit - HINWEIS; if (d > 0) { const zyk = 2.4 + WPAUSE, c = d % zyk, ph = c < 2.4 ? c : c - 2.4;
        wackel = r => { const ab = 1 - clamp(ph / 1.0); return [-r * .45 * Math.abs(Math.sin(ph * Math.PI / .5)) * ab, .24 * Math.sin(ph * 13) * ab, 1 + .07 * Math.sin(ph * Math.PI / .5) * ab]; }; } }
      if (i === von && phase === "abflug" && t < HUEPF) wackel = r => huepf(t, r);
      dinge.push({ Zr, mal: () => planet(i, artVon(i), skalVon(i), wackel) }); }
    if (phase === "flug" || phase === "abflug") dinge.push({ Zr: z - camZ + 1e-4, mal: () => {
      const Zr = z - camZ, [x, y] = proj(pfadX(z), Zr, .14), sk = clamp((FLUG - t) / .04), gier = clamp(Math.atan(pfadD(z) * .8), -.6, .6);
      g.save();
      if (von >= 0 && z - za < 1.6) { const p = planetGeo(za, GROSS); if (p.Zr > .3) { g.beginPath(); g.rect(-W, -H, 3 * W, H + p.y - p.r); g.clip(); } }   // taucht hinter der Oberkante auf
      rakete(x, y, 58 * sk * HINTEN / Zr, gier, 40); g.restore(); } });
    dinge.sort((a, b) => b.Zr - a.Zr).forEach(d => d.mal());
    g.restore();
    if (ueber > 0) { g.globalAlpha = ueber; farbFlaeche(nach < N && phase !== "rueck" ? stationen[nach].h : von >= 0 ? stationen[von].h : 220); g.globalAlpha = 1; }
  }
  let vorher = performance.now(), id = 0;
  const schleife = jetzt => { if (!lauf) return; const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt; bild(dt); id = requestAnimationFrame(schleife); };
  id = requestAnimationFrame(schleife);
  // Antippen: wartender Planet -> Zoom
  const tipp = e => { if (phase !== "warten") return; const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / S, py = (e.clientY - r.top) / S;
    const p = planetGeo(zb, GROSS); if (Math.hypot(px - p.x, py - p.y) < p.r * 1.9) { phase = "zoom"; t = 0; } };
  cv.addEventListener("pointerup", tipp);
  return {
    stop() { lauf = false; cancelAnimationFrame(id); removeEventListener("resize", groesse); cv.removeEventListener("pointerup", tipp); },
    antippen() { if (phase === "warten") { phase = "zoom"; t = 0; } },
    zustand: () => ({ phase, t, nach, von }),
  };
}
