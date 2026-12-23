// 587 Reise: Flugansicht (Canvas) – aus dem Prototyp m587/prototyp8 übernommen und verallgemeinert.
// Die Rakete fliegt auf einem geschwungenen Pfad in die Tiefe zu den Planeten (je Abschnitt einer, Farbe nach Antwortart).
// Ablauf je Aufruf (start.modus):
//   "anflug"  von -> nach, danach wartet der Planet, bis er angetippt wird; Zoom + Überblenden in seine Farbe -> cb.planet(i)
//   "warten"  die Rakete steht schon im Planeten
//   "rueck"   aus der Abfrage zurück: Farbfläche löst sich, Planet hüpft, Rakete fliegt weiter (zum nächsten Planeten oder ins Ende)
//   "ende"    alle Abschnitte geschafft: Minispiel (falls Wiederholungen da sind), dann Finale
//   "himmel"  Tagesziel schon erreicht: das fertige Sternbild
// Ende: Minispiel (drei Bahnen, Wiederholungen; cb.mini(key, ok)), dann Bogen zum Sternbild, Linien bauen sich auf -> cb.ziel().
// Sterne: Wörter, die im letzten Abschnitt entschieden wurden (daten.sterne.unterwegs), liegen auf der Strecke und steigen auf,
// wenn die Rakete vorbeifliegt; offene flackern orange. Im Minispiel steigt der Stern direkt am Tor auf.
import { himmelPos, linienTiefe } from "./sterne.js";

const VW = 390;   // virtuelle Breite; die Höhe folgt dem Bildschirm
const SCHRIFT = '"Nunito","Segoe UI",system-ui,sans-serif';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const glattU = a => a * a * (3 - 2 * a);
const glatt = (a, b, z) => glattU(clamp((z - a) / (b - a)));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const rad = d => d * Math.PI / 180;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// Farbton je Antwortart (Planetenfarbe)
// 589: gemischte Planeten (art "mix") bekommen reihum eigene Farbtöne
export const MIX_FARBEN = [190, 45, 295, 120, 340, 220, 75, 160];
export const reiseFarbe = (art, i) => ART_FARBE[art] ?? (art === "mix" ? MIX_FARBEN[i % MIX_FARBEN.length] : 220);
export const ART_FARBE = { karte: 220, mc: 190, hoeren: 160, tippen: 255, puzzle: 45, luecke: 28, artikel: 120, satzfinden: 295, lueckensatz: 12, satzbauen: 340, akzent: 75, zuordnung: 275, memory: 325 };

const ABSTAND = 4.4, Z0 = 2, HINTEN = 1.25, KLEIN = .55, GROSS = 1.15, HINWEIS = 3, WPAUSE = 7, FLUGZEIT = 1.3;
export const stationZ = i => Z0 + ABSTAND * i;
// Minispiel (am Handy eingestellt, 20.12.)
export const MINI_EIN = { tempo: 1.65, t: [1.6, 2.1, 2.7], abstand: 7, vorlauf: 8, fov: 380, sicht: 14, ferne: .55, spalte: 118, schrift: .19 };
const SPALT_ABST = 8, KONV = .3, SCHUB = 5;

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
  const { stationen, start } = daten, N = stationen.length;
  const zuf = zufall(daten.saat || 20261219);
  const WELLEN = [0, 1, 2].map(i => ({ a: .18 + zuf() * .32 / (i + 1) * 1.6, f: .32 + zuf() * .9 + i * .25, p: zuf() * 6.28 }));
  const HIMMEL = Array.from({ length: 70 }, () => [zuf() * VW, 50 + zuf() * 280, zuf()]);
  const STAUB = Array.from({ length: 260 }, () => [(zuf() - .5) * 9, zuf() * 40]);
  const STREIFEN = Array.from({ length: 34 }, () => [(zuf() < .5 ? -1 : 1) * (.55 + zuf() * 3.2), zuf(), .7 + zuf() * .6]);
  const EIN = { ...MINI_EIN, zeigen: true, vorlesen: false, ...(daten.einst || {}) };

  // ── Sternbild ──
  const BILD = daten.bild || { S: [], L: [], GR: [], name: "" };
  const { mitte: MITTE, tiefe: TIEFE } = linienTiefe(BILD.S, BILD.L);
  const SD = daten.sterne || {};
  const wortZ = { ...(SD.woerter || {}) };   // key -> "hell" | "schwach" | "offen" | null
  const sternKeys = SD.keys || BILD.S.map(() => []);
  const sternZ = i => { const ks = sternKeys[i] || []; if (!ks.length) return null; const z = ks.map(k => wortZ[k] ?? null); if (z.includes(null)) return null; return z.includes("offen") ? "offen" : z.includes("schwach") ? "schwach" : "hell"; };
  const oben = new Set(SD.oben || []);   // schon am Himmel (hell/schwach) bzw. als offen vermerkt
  const steigt = [];                     // { i, x0, y0, t0 } – Stern auf dem Weg zum Himmel

  // ── Strecke ──
  const MINI = daten.mini || [], MZ = N ? stationZ(N - 1) : 0, MIT_MINI = MINI.length > 0;
  const pfadRoh = z => WELLEN.reduce((s, w) => s + w.a * Math.sin(w.f * z + w.p), 0) * clamp(z / 1.5);   // beginnt gerade am Start
  const gerade = z => MIT_MINI ? (N ? glatt(MZ - 3.4, MZ - .6, z) : 1) : 0;   // vor dem Minispiel richtet sich die Strecke gerade aus
  const X_GERADE = MIT_MINI ? pfadRoh(MZ) : 0;
  const pfadX = z => lerp(pfadRoh(z), X_GERADE, gerade(z));
  const pfadD = z => (pfadX(z + .01) - pfadX(z - .01)) / .02;
  const kamX = zc => pfadX(zc) * lerp(.85, 1, gerade(zc));

  let W = VW, H = 780, S = 1, F = 300, CX = 195, HOR = 330, camZ = 0, camX = 0, UHR = 0, lauf = true;
  const groesse = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); S = r.width / VW || 1; W = VW; H = r.height / S || 780;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); CX = W / 2; HOR = Math.min(330, H * .42); };
  groesse(); addEventListener("resize", groesse);
  const proj = (X, Z, h = 0) => [CX + (X - camX) * F / Z, HOR + (1 - h) * F / Z];
  const kreis = (x, y, r, farbe, a = 1) => { g.globalAlpha = a; g.fillStyle = farbe; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 7); g.fill(); g.globalAlpha = 1; };
  const schein = (x, y, r, rgb, a) => { if (r <= 0) return; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const funkel = (x, y, r, farbe, a = 1) => { g.globalAlpha = a; g.fillStyle = farbe; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * .18, y - r * .18, x + r, y); g.quadraticCurveTo(x + r * .18, y + r * .18, x, y + r); g.quadraticCurveTo(x - r * .18, y + r * .18, x - r, y); g.quadraticCurveTo(x - r * .18, y - r * .18, x, y - r); g.fill(); g.globalAlpha = 1; };
  const hellStern = (x, y, k = 1, a = 1) => { schein(x, y, 8 * k, "200,215,255", .85 * a); kreis(x, y, 2.6 * k, "#fff", a); };
  const schwachStern = (x, y, a = 1) => { schein(x, y, 5, "201,211,255", .35 * a); kreis(x, y, 1.9, "#c9d3ff", .75 * a); };
  const flacker = t => .55 + .45 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 4.3 + 1));
  const blitz = (x, y, u) => { if (u < 0 || u > 1) return; const a = u < .15 ? u / .15 : 1 - (u - .15) / .85, r = 14 + 26 * easeOut(u);
    schein(x, y, r * 1.6, "255,255,255", .9 * a); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.8; g.lineCap = "round";
    for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, r2 = r * (i % 2 ? .7 : 1); g.beginPath(); g.moveTo(x + 8 * Math.cos(w), y + 8 * Math.sin(w)); g.lineTo(x + r2 * Math.cos(w), y + r2 * Math.sin(w)); g.stroke(); }
    g.lineCap = "butt"; };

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
  function kulisse(boden) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0d1033"); bg.addColorStop(HOR / H, "#1b1858"); bg.addColorStop(HOR / H + .01, "#141c55"); bg.addColorStop(1, "#0b1a44");
    g.fillStyle = bg; g.fillRect(0, 0, W, H); schein(110, 40, 260, "60,40,150", .45);
    for (const [x, y, r] of HIMMEL) if (y < HOR || boden < 1) kreis(x, y, r < .15 ? 1.1 : .7, "#fff", (.18 + .2 * Math.abs(Math.sin(UHR * (.5 + r) + r * 9))) * (y < HOR ? 1 : 1 - boden));
    if (boden <= 0) return;
    g.globalAlpha = boden; g.fillStyle = "#121c52"; g.fillRect(0, HOR, W, H - HOR);
    const hg = g.createLinearGradient(0, HOR - 30, 0, HOR + 30); hg.addColorStop(0, "rgba(124,107,255,0)"); hg.addColorStop(.5, "rgba(124,107,255,.38)"); hg.addColorStop(1, "rgba(124,107,255,0)");
    g.fillStyle = hg; g.fillRect(0, HOR - 30, W, 60);
    for (const [X, z0] of STAUB) { const z = ((z0 - camZ) % 40 + 40) % 40; if (z < .5) continue; const [x, y] = proj(X + camX, z); if (y > H || x < -5 || x > W + 5) continue; kreis(x, y, Math.max(.35, 1.5 / z), "#b9c6ff", Math.min(.55, .9 / Math.sqrt(z)) * boden); }
    g.globalAlpha = 1;
  }

  // ── Minispiel: Tore, Bahnen, Tempo ──
  const bahnPx = Zr => (EIN.spalte + SPALT_ABST) * Math.pow(HINTEN / Zr, KONV) * F / EIN.fov;
  const bw = (EIN.spalte + SPALT_ABST) * HINTEN / EIN.fov, BAHN = [-bw, 0, bw];
  const TORE = [];
  { const laenge = d => Math.max(...d.w.map(w => String(w).split(" ").length), String(d.frage).split(" ").length);
    let z = MZ + EIN.vorlauf - EIN.abstand;
    for (const d of MINI) { z += EIN.abstand * (1 + .35 * (Math.min(4, laenge(d)) - 1)); TORE.push({ ...d, z }); } }
  const MINI_ZE = TORE.length ? TORE[TORE.length - 1].z + 1.2 : MZ, WEG_ENDE = MIT_MINI ? MINI_ZE + 1.4 : N ? stationZ(N - 1) + 1.2 : 1.2;
  const tempoTor = i => EIN.tempo * EIN.t[clamp((TORE[i]?.stufe || 1) - 1, 0, 2)];
  const tempoBei = z => { let v = tempoTor(0); for (let i = 1; i < TORE.length; i++) { const m = (TORE[i - 1].z + TORE[i].z) / 2; v = lerp(v, tempoTor(i), glatt(m - .25, m + .25, z)); } return v * (.45 + .55 * glatt(MZ, MZ + .8, z)); };
  const MINI_TAB = [[MZ, 0]];
  if (MIT_MINI) { let t = 0; for (let z = MZ; z < MINI_ZE; z += .01) { t += .01 / tempoBei(z + .005); MINI_TAB.push([z + .01, t]); } }
  const MINI_DAUER = MINI_TAB[MINI_TAB.length - 1][1];
  const miniZ = s => { if (s <= 0) return MZ; if (s >= MINI_DAUER) return MINI_ZE; let lo = 0, hi = MINI_TAB.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; MINI_TAB[m][1] < s ? lo = m : hi = m; } const [z0, t0] = MINI_TAB[lo], [z1, t1] = MINI_TAB[hi]; return lerp(z0, z1, (s - t0) / (t1 - t0)); };
  const miniZeitBei = z => { const i = clamp(Math.round((z - MZ) / .01), 0, MINI_TAB.length - 1); return MINI_TAB[i][1]; };
  const ergebnis = {};   // Tor-Index -> { ok, wahl, t (UHR) }
  for (const [i, tor] of TORE.entries()) if (tor.erledigt != null) ergebnis[i] = { ok: tor.erledigt, wahl: tor.ok, t: -99 };
  let raketeX = 0, raketeBahn = 1, schub = { aktiv: false, ziel: -1, faktor: 1 };
  const gesprochen = new Set();

  // ── Ablauf ──
  const von = start.von ?? -1, nach = start.nach ?? 0;   // von: -1 = Startplatz; nach: N = Ende
  const za = von < 0 ? 0 : stationZ(von), zb = nach < N ? stationZ(nach) : za;
  const FLUG = 1.5 + .35 * Math.max(0, zb - za) / ABSTAND;
  let phase = { anflug: nach < N ? "flug" : "ende", warten: "warten", rueck: "rueck", ende: "ende", himmel: "himmel" }[start.modus] || "flug", t = 0, seit = 0;
  const RUECK = 1.1, ZOOM = 1.3, HUEPF = .5;
  let miniS = 0, fin = null;   // fin: Finale { t, x0, y0 }
  const einblenden = daten.einblenden ? { t: 0 } : null;
  const ersterMini = () => { const s = TORE.findIndex((_, i) => !ergebnis[i]); return s < 0 ? MINI_DAUER : Math.max(0, miniZeitBei(TORE[s].z - EIN.vorlauf * .8)); };
  if (phase === "ende") { if (MIT_MINI && TORE.some((_, i) => !ergebnis[i])) { phase = "mini"; miniS = ersterMini(); } else phase = "vorFinale"; }
  const nachLetztem = () => nach >= N;   // dieser Flug führt nicht mehr zu einem Planeten
  // Sterne auf dem Weg dieses Fluges: gleichmäßig zwischen den Planeten bzw. am Anfang des Minispiels
  const WEG = (SD.unterwegs || []).map((i, k, a) => {
    const n = a.length, [z0, z1] = !nachLetztem() ? [za + .9, zb - 1.1] : MIT_MINI ? [MZ + .9, MZ + EIN.vorlauf * .55] : [za + .3, za + .6];
    return { i, z: z0 + (z1 - z0) * (k + .5) / n, zustand: sternZ(i) || "offen", fertig: false };
  });
  const sternSteigt = (i, x0, y0) => { if (oben.has(i)) return; oben.add(i); steigt.push({ i, x0, y0, t0: UHR }); };

  const rz = () => {
    if (phase === "flug" || phase === "abflug") return lerp(za, zb, anfahrenU(clamp(t / FLUG)));
    if (phase === "mini") return miniZ(miniS);
    if (phase === "finale" || phase === "vorFinale" || phase === "ziel" || phase === "himmel") return fin?.rz ?? (MIT_MINI ? MINI_ZE : za);
    return phase === "rueck" ? za : zb;
  };
  const camBei = z => {
    if (phase === "flug" || phase === "abflug") return lerp(za, zb, glattU(clamp(t / (FLUG + .35)))) - HINTEN;
    if (phase === "mini") return z - HINTEN;
    if (fin) return fin.camZ;
    return (phase === "rueck" || nachLetztem() ? za : zb) - HINTEN;
  };
  const fliegt = () => phase === "flug" || phase === "abflug";
  const skalVon = i => i < nach ? GROSS : i > nach || phase === "rueck" ? KLEIN : fliegt() ? (t < FLUG ? KLEIN : aufblasen(t - FLUG)) : GROSS;
  const artVon = i => i < nach ? "fertig" : i > nach || phase === "rueck" || (fliegt() && t < FLUG) ? "" : "aktiv";

  const federZu = (tau, a, b, zeta, omega) => { if (tau <= 0) return a; const wd = omega * Math.sqrt(1 - zeta * zeta);
    return b + (a - b) * Math.exp(-zeta * omega * tau) * (Math.cos(wd * tau) + zeta * omega / wd * Math.sin(wd * tau)); };
  const aufblasen = tau => tau <= 0 ? KLEIN : tau < .06 ? KLEIN * (1 - .1 * Math.sin(Math.PI * tau / .12) ** 2) : federZu(tau - .06, KLEIN * .9, GROSS, .5, 22);
  function anfahrenU(u) { const A = .25; return u < A ? u * u / (2 * A) / (1 - A / 2) : (u - A / 2) / (1 - A / 2); }
  const huepf = (ph, r) => { const ab = 1 - clamp(ph / 1.0); return [-r * .45 * Math.abs(Math.sin(ph * Math.PI / .5)) * ab, .24 * Math.sin(ph * 13) * ab, 1 + .07 * Math.sin(ph * Math.PI / .5) * ab]; };

  function weg(z, boden) {
    g.globalAlpha = boden;
    const li = [], re = [];
    for (let q = camZ + .45; q <= Math.min(z, WEG_ENDE); q += .04) { const Zr = q - camZ; li.push(proj(pfadX(q) - .03, Zr)); re.push(proj(pfadX(q) + .03, Zr)); }
    if (li.length > 1) { const gr = g.createLinearGradient(0, H, 0, li[li.length - 1][1]); gr.addColorStop(0, "rgba(0,229,212,0)"); gr.addColorStop(.35, "rgba(0,229,212,.5)"); gr.addColorStop(1, "rgba(0,229,212,.6)");
      g.beginPath(); [...li, ...re.reverse()].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = gr; g.fill(); }
    for (let q = Math.ceil(Math.max(z, camZ + .5) / .16) * .16; q <= WEG_ENDE; q += .16) { const Zr = q - camZ, [x, y] = proj(pfadX(q), Zr);
      g.globalAlpha = boden * Math.min(.85, 1.6 / Zr) * clamp((WEG_ENDE - q) / 1.5); g.fillStyle = "#8fa2ff"; g.beginPath(); g.ellipse(x, y, 8 / Zr, 3.2 / Zr, 0, 0, 7); g.fill(); }
    if (MIT_MINI && TORE.length) {   // Bahnen des Minispiels: zarte Linien links und rechts
      const sicht = phase === "mini" ? clamp(miniS / .6 + .3) : phase === "flug" || phase === "abflug" || phase === "rueck" ? 0 : 1;
      if (sicht > 0) for (const b of [BAHN[0], BAHN[2]]) for (let q = Math.ceil(Math.max(TORE[0].z - 1.8, camZ + .5) / .16) * .16; q <= MINI_ZE; q += .16) { const Zr = q - camZ, [xm, y] = proj(pfadX(q), Zr), x = xm + Math.sign(b) * bahnPx(Zr);
        g.globalAlpha = boden * sicht * Math.min(.5, 1 / Zr) * glatt(TORE[0].z - 1.8, TORE[0].z - 1.0, q) * clamp((MINI_ZE - q) / 1); g.fillStyle = "#7c6bff"; g.beginPath(); g.ellipse(x, y, 5 / Zr, 2 / Zr, 0, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  const planetGeo = (z, skal) => { const Zr = z - camZ, [x, y0] = proj(pfadX(z), Zr, .08), r = 40 / Zr * skal; return { Zr, x, y0, r, y: y0 - r * .55 }; };
  // 594: Spielstation – unregelmäßiger Felsbrocken mit Kratern, dreht sich langsam; Randlicht wie bei den Planeten
  function asteroid(x, y, r, h, satt, i) {
    const pk = 13, ph = i * 1.7, p = new Path2D(), pts = [];
    for (let k = 0; k < pk; k++) { const w = k / pk * 2 * Math.PI + UHR * .12, f = .84 + .1 * Math.sin(k * 2.7 + ph) + .06 * Math.cos(k * 5.1 + ph); pts.push([x + Math.cos(w) * r * f * 1.1, y + Math.sin(w) * r * f * .92]); }
    pts.forEach((q, k) => { const n = pts[(k + 1) % pk], m = [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]; if (!k) p.moveTo(m[0], m[1]); else p.quadraticCurveTo(q[0], q[1], m[0], m[1]); });
    p.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); p.closePath();
    const farben = satt ? [hsl(h, 32, 64), hsl(h, 26, 38), hsl(h, 30, 16)] : [hsl(h, 10, 52), hsl(h, 10, 30), hsl(h, 12, 13)];
    const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r * 1.1); farben.forEach((c, k) => gr.addColorStop(k / 2, c));
    g.fillStyle = gr; g.fill(p);
    g.save(); g.clip(p);
    for (let k = 0; k < 5; k++) { const w = k * 1.9 + ph + UHR * .12, d = r * (.2 + .45 * ((k * .37 + .2) % 1)), cr = r * (.1 + .07 * (k % 3)), cx = x + Math.cos(w) * d, cy = y + Math.sin(w) * d * .85;
      g.fillStyle = "rgba(10,6,25,.35)"; g.beginPath(); g.ellipse(cx, cy, cr, cr * .8, 0, 0, 7); g.fill();
      g.strokeStyle = satt ? hsl(h, 30, 75, .35) : "rgba(200,200,230,.15)"; g.lineWidth = Math.max(1, cr * .18); g.beginPath(); g.ellipse(cx, cy, cr, cr * .8, 0, .2, 1.9); g.stroke(); }
    g.fillStyle = satt ? hsl(h, 60, 90, .12) : hsl(h, 25, 80, .06);
    for (let k = 1; k <= 10; k++) { const d = r * .028 * k, q = new Path2D(p); q.addPath(p, new DOMMatrix().translate(-d * .7, d * .7)); g.fill(q, "evenodd"); }
    g.restore();
  }
  function planet(i, art, skal, wackel, boden) {
    const z = stationZ(i), { Zr, x, y0, r, y } = planetGeo(z, skal); if (Zr < .1) return;
    const h = stationen[i].h, satt = !!art;
    g.globalAlpha = boden;
    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(x, y0 + 2, r * 1.5, r * .32, 0, 0, 7); g.fill();
    g.save();
    if (wackel) { const [dy, rot, sk] = wackel(r); g.translate(x, y + dy); g.rotate(rot); g.scale(sk, sk); g.translate(-x, -y); }
    if (art === "aktiv") { const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.3); gr.addColorStop(0, hsl(h, 90, 60, .38 + .12 * Math.sin(UHR * 2.6))); gr.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * (2.1 + .25 * Math.sin(UHR * 2.6)), 0, 7); g.fill(); }
    if (stationen[i].spiel) asteroid(x, y, r, h, satt, i);   // 594: Spielstation als Asteroid
    else {
      const farben = satt ? [hsl(h, 85, 72), hsl(h, 60, 42), hsl(h, 60, 18)] : [hsl(h, 18, 58), hsl(h, 18, 34), hsl(h, 22, 16)];
      g.strokeStyle = satt ? hsl(h, 90, 62) : hsl(h, 15, 52); g.lineWidth = Math.max(1, 4.5 / Zr * skal);
      g.beginPath(); g.ellipse(x, y, r * 1.75, r * .42, -.12, Math.PI, 2 * Math.PI); g.stroke();
      const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); farben.forEach((c, k) => gr.addColorStop(k / 2, c));
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      // 594: Randlicht – weiche helle Sichel oben rechts, gegenüber dem Hauptlicht: Kreis minus versetzter Kreis, in Lagen nach innen auslaufend
      g.fillStyle = satt ? hsl(h, 95, 90, .12) : hsl(h, 35, 80, .06); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
      for (let k = 1; k <= 10; k++) { const d = r * .028 * k; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x - d * .7, y + d * .7, r, 0, 7); g.fill("evenodd"); }
      g.restore();
      g.beginPath(); g.ellipse(x, y, r * 1.75, r * .42, -.12, 0, Math.PI); g.stroke();
    }
    g.restore();
    if (Zr < 7) { g.globalAlpha = boden; g.fillStyle = satt ? hsl(h, 80, 80) : "#9aa8d6"; g.font = `${satt ? 700 : 400} ${Math.max(9, Math.min(13, 28 / Zr))}px ${SCHRIFT}`; g.textAlign = "center";
      g.fillText(stationen[i].name, x, y0 + Math.max(12, r * .45 + 11)); }
    g.globalAlpha = 1;
  }
  function farbFlaeche(h) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, hsl(h, 45, 13)); bg.addColorStop(1, hsl(h, 55, 24)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    [[.2, .18, -16, 320], [.85, .42, 12, 280], [.35, .82, 5, 340], [.95, .02, 24, 220], [.05, .6, -6, 240]].forEach(([fx, fy, dh, rr], i) => {
      const x = W * fx + 40 * Math.sin(UHR * .35 + i * 2), y = H * fy + 50 * Math.cos(UHR * .28 + i * 1.3), gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, hsl(h + dh, 75, i % 2 ? 50 : 38, .5)); gr.addColorStop(1, hsl(h + dh, 75, 40, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  }
  // Tore (Minispiel): Antworten je Bahn, Frage als Schild darüber
  function tore(boden) {
    const ai = TORE.findIndex((_, i) => !ergebnis[i]), vorE = ai > 0 ? ergebnis[ai - 1] : null;
    for (let i = TORE.length - 1; i >= 0; i--) {
      const tor = TORE[i], Zr = tor.z - camZ; if (Zr < .55 || Zr > EIN.sicht) continue;
      const e = ergebnis[i], vorbei = e ? UHR - e.t : 0, sichtA = clamp((EIN.sicht - Zr) / 1.5);
      const [mx] = proj(pfadX(tor.z), Zr, .28), bp = bahnPx(Zr), boxW = bp * EIN.spalte / (EIN.spalte + SPALT_ABST);
      const felder = tor.w.map((wort, j) => { const [, y] = proj(pfadX(tor.z), Zr, .28), x = mx + (j - 1) * bp, pad = boxW * .09, innen = boxW - 2 * pad;
        let fs = Math.max(3, boxW * EIN.schrift); g.font = `800 ${fs}px ${SCHRIFT}`;
        const laengstes = Math.max(...String(wort).split(" ").map(w => g.measureText(w).width)); if (laengstes > innen) { fs *= innen / laengstes; g.font = `800 ${fs}px ${SCHRIFT}`; }
        const zeilen = []; for (const w of String(wort).split(" ")) { const z = zeilen.length ? zeilen[zeilen.length - 1] + " " + w : w; if (zeilen.length && g.measureText(z).width <= innen) zeilen[zeilen.length - 1] = z; else zeilen.push(w); }
        return { j, x, y, fs, zeilen, hh: Math.max(fs * 1.9, zeilen.length * fs * 1.18 + pad * 1.4) }; });
      const hhR = Math.max(...felder.map(f => f.hh)), reiheY = felder[Math.min(1, felder.length - 1)].y;
      for (const { j, x, y, fs, zeilen, hh } of felder) {
        const richtig = j === tor.ok, gewaehlt = e && e.wahl === j;
        const a = boden * sichtA * (e ? (richtig || gewaehlt ? clamp(1 - (vorbei - (e.ok ? .4 : 1.1)) / .35) : clamp(1 - vorbei / .25)) : 1); if (a <= 0) continue;
        const farbe = e && richtig ? "0,229,212" : e && gewaehlt ? "255,107,129" : null;
        if (farbe) schein(x, y, boxW * .7, farbe, .7 * clamp(1 - vorbei / .6));
        g.globalAlpha = a; g.fillStyle = farbe ? `rgba(${farbe},.35)` : "rgba(19,40,74,.97)"; g.strokeStyle = farbe ? `rgb(${farbe})` : "#7c6bff"; g.lineWidth = Math.max(1, boxW / 60);
        g.beginPath(); g.roundRect(x - boxW / 2, y - hh / 2, boxW, hh, Math.min(hh / 2, boxW * .22)); g.fill(); g.stroke();
        g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${fs}px ${SCHRIFT}`;
        zeilen.forEach((z, n) => g.fillText(z, x, y + 1 + (n - (zeilen.length - 1) / 2) * fs * 1.18)); g.textBaseline = "alphabetic"; g.globalAlpha = 1;
      }
      let aF = 0; if (i === ai) aF = vorE ? clamp((UHR - vorE.t - .45) / .3) : 1; else if (e && i === ai - 1) aF = clamp(1 - vorbei / .12); else if (ai < 0 && e && i === TORE.length - 1) aF = clamp(1 - vorbei / .12);
      aF *= boden * clamp((EIN.sicht + 1 - Zr) / 1.5);
      if (i === ai && aF > 0 && EIN.vorlesen && !gesprochen.has(i)) { gesprochen.add(i); cb.sprich?.(tor.frage, tor.frageSprache); }
      if (!EIN.zeigen) aF = 0;
      if (aF > 0) { const fs = clamp(boxW * .3, 10, 72), unten = reiheY - hhR / 2 - 10, ph = fs * 1.5, y0 = Math.max(unten - ph, HOR - ph - 6);
        g.font = `900 ${Math.round(fs)}px ${SCHRIFT}`; const bwF = Math.min(W - 12, Math.max(g.measureText(tor.frage).width + fs * 1.6, fs * 5.5));
        g.globalAlpha = aF; g.fillStyle = "rgba(14,22,62,.94)"; g.strokeStyle = "#a99bff"; g.lineWidth = Math.max(2, fs / 14); g.beginPath(); g.roundRect(mx - bwF / 2, y0, bwF, ph, fs * .55); g.fill(); g.stroke();
        let fs2 = fs; if (g.measureText(tor.frage).width > bwF - fs * .8) { fs2 = fs * (bwF - fs * .8) / g.measureText(tor.frage).width; g.font = `900 ${Math.round(fs2)}px ${SCHRIFT}`; }
        g.textAlign = "center"; g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(tor.frage, mx, y0 + ph / 2 + fs2 * .04); g.textBaseline = "alphabetic"; g.globalAlpha = 1; }
    }
  }
  function tempoStreifen() { const st = clamp((schub.faktor - 1) / (SCHUB - 1)); if (st <= .02) return;
    const pkt = (sx, Zr) => { const [xm, y] = proj(pfadX(camZ + Zr), Zr); return [xm + sx * bahnPx(Zr), y]; };
    g.lineCap = "round"; g.strokeStyle = "#cfe0ff";
    for (const [sx, ph, v] of STREIFEN) { const u = (UHR * .9 * v + ph) % 1, Zr = lerp(6.5, .5, u), Z2 = Zr * 1.5 + .3, [x1, y1] = pkt(sx, Zr), [x2, y2] = pkt(sx, Z2);
      g.globalAlpha = st * .6 * Math.sin(u * Math.PI); g.lineWidth = Math.max(.8, 3.2 / Zr); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x1, y1); g.stroke(); }
    g.globalAlpha = 1; g.lineCap = "butt"; }
  function rueckmeldung(rx, ry) {
    for (const [i, e] of Object.entries(ergebnis)) { const u = UHR - e.t; if (u < 0 || u > 1.4) continue;
      const farbe = e.ok ? "0,229,212" : "255,90,110", tor = TORE[i], ra = (e.ok ? .45 : .7) * clamp(1 - u / (e.ok ? .5 : .75));
      if (ra > 0) { const gr = g.createRadialGradient(CX, H / 2, H * .3, CX, H / 2, H * .62); gr.addColorStop(0, `rgba(${farbe},0)`); gr.addColorStop(1, `rgba(${farbe},${ra})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      if (e.ok && u < .6) { const v = easeOut(u / .6); g.globalAlpha = 1 - u / .6; g.strokeStyle = `rgb(${farbe})`; g.lineWidth = 6 * (1 - v) + 1; g.beginPath(); g.arc(rx, ry, 18 + 110 * v, 0, 7); g.stroke();
        for (let k = 0; k < 14; k++) { const w = k / 14 * 6.283 + +i, d = 20 + 95 * v; kreis(rx + Math.cos(w) * d, ry + Math.sin(w) * d * .8, 3 * (1 - v) + 1, "#b8fff8", 1 - u / .6); } }
      if (u < 1.25) { const pop = u < .15 ? 1.2 * easeOut(u / .15) : 1.2 - .2 * clamp((u - .15) / .15), al = clamp(1 - (u - .9) / .35);
        g.save(); g.globalAlpha = al; g.translate(CX, ry - 92); g.scale(pop, pop); g.textAlign = "center"; g.lineJoin = "round";
        g.font = `900 32px ${SCHRIFT}`; g.strokeStyle = "rgba(8,12,40,.85)"; g.lineWidth = 7; const txt = e.ok ? "✓ Richtig" : "✗ Falsch";
        g.strokeText(txt, 0, 0); g.fillStyle = `rgb(${farbe})`; g.fillText(txt, 0, 0);
        if (!e.ok) { g.font = `800 18px ${SCHRIFT}`; const t2 = "richtig: " + tor.w[tor.ok]; g.lineWidth = 5; g.strokeText(t2, 0, 28); g.fillStyle = "#fff"; g.fillText(t2, 0, 28); }
        g.restore(); } }
    g.globalAlpha = 1;
  }
  function miniKopf(rx, ry) {
    const e = Object.values(ergebnis).filter(x => x.t > 0), ok = e.filter(x => x.ok).length;
    g.textAlign = "left"; g.font = `800 13px ${SCHRIFT}`; g.fillStyle = "#00e5d4"; g.fillText(`↑ ${ok}`, 18, 74); g.fillStyle = "#ff6b81"; g.fillText(`↓ ${e.length - ok}`, 58, 74);
    for (const [i, x] of Object.entries(ergebnis)) { const u = (UHR - x.t) / .9; if (u < 0 || u > 1 || !TORE[i].gewertet) continue; g.globalAlpha = 1 - u; g.textAlign = "center"; g.font = `900 17px ${SCHRIFT}`;
      g.fillStyle = x.ok ? "#00e5d4" : "#ff6b81"; g.fillText(x.ok ? "+1 Stufe" : "−1 Stufe", rx, ry + 52 + 18 * easeOut(u)); }
    g.globalAlpha = 1; rueckmeldung(rx, ry);
  }

  // Sternbild am Himmel: Sterne, die schon oben sind; die übrigen als zarte Punkte (am Tagesziel: offen = gestrichelter Kreis)
  const T_LINIEN = 2.25, SCHRITT = .26, T_NAME = T_LINIEN + (Math.max(0, ...TIEFE.filter(Number.isFinite)) + 1) * SCHRITT + .3, T_HOCH = T_NAME + .9, T_STAT = T_HOCH + .5;
  // 608: solange über einer Spielstation die Anleitung im Himmel steht, treten die Sterne dahinter zurück – ein Schleier in der Farbe des Himmels
  let schleier = 0;
  function daempfe(dt) {
    schleier += clamp((phase === "warten" && stationen[nach]?.spiel ? 1 : 0) - schleier, -dt * 3, dt * 1.8); if (schleier <= 0) return;
    const farbe = y => { const u = clamp(y / HOR), m = (p, q) => Math.round(lerp(p, q, u)); return `${m(13, 27)},${m(16, 24)},${m(51, 88)}`; }, v = g.createLinearGradient(0, 0, 0, HOR);
    for (const [y, a] of [[0, 0], [22, 0], [60, .4], [104, .84], [HOR - 62, .84], [HOR - 24, 0], [HOR, 0]]) v.addColorStop(clamp(y / HOR), `rgba(${farbe(y)},${a * schleier})`);
    g.fillStyle = v; g.fillRect(0, 0, W, HOR);
  }
  function sternbild(boden) {
    const ft = phase === "himmel" ? 99 : fin ? fin.t : -1;
    const u = easeOut(clamp((ft - T_HOCH) / .8)), k = lerp(1, .86, u), dy = lerp(0, -18, u);
    const pos = i => himmelPos(BILD.S[i], k, dy, CX);
    if (ft > T_LINIEN) for (const [a, b] of BILD.L) {
      const t0 = T_LINIEN + Math.min(TIEFE[a], TIEFE[b]) * SCHRITT, v = easeOut(clamp((ft - t0) / .32)); if (v <= 0) continue;
      const [p, q] = TIEFE[a] <= TIEFE[b] ? [a, b] : [b, a], [x1, y1] = pos(p), [x2, y2] = pos(q), luecke = endZ(a) === "offen" || endZ(b) === "offen";
      g.strokeStyle = luecke ? "rgba(0,229,212,.35)" : "rgba(0,229,212,.85)"; g.lineWidth = luecke ? 1.2 : 1.8; g.lineCap = "round"; g.setLineDash(luecke ? [3, 4] : []);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, v), lerp(y1, y2, v)); g.stroke(); g.setLineDash([]); g.lineCap = "butt";
    }
    for (let i = 0; i < BILD.S.length; i++) {
      const [x, y] = pos(i), reicht = T_LINIEN + TIEFE[i] * SCHRITT + .1, auf = ft > reicht ? clamp(1 - (ft - reicht) / .4) : 0;
      const z = oben.has(i) ? sternZ(i) : null, unterwegs = steigt.some(s => s.i === i && UHR - s.t0 < FLUGZEIT);
      if (ft > reicht && endZ(i) === "offen") { g.strokeStyle = "rgba(154,168,214,.7)"; g.setLineDash([1.5, 2]); g.lineWidth = 1; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.stroke(); g.setLineDash([]); continue; }
      if ((!z || z === "offen" || unterwegs) && !(ft > reicht)) { kreis(x, y, 1.2, "#c9d3ff", .2 * (boden < 1 ? 1 : .9)); continue; }
      const zz = z || endZ(i);
      if (zz === "schwach") schwachStern(x, y); else if (zz === "hell") hellStern(x, y, (1 + auf * .9) * (BILD.GR[i] || 1));
      if (auf > 0) schein(x, y, 16 * auf, "255,255,255", .7 * auf);
    }
    if (ft > T_NAME && BILD.name) { const a = easeOut(clamp((ft - T_NAME) / .6)); g.globalAlpha = a; g.fillStyle = "#fff"; g.font = `900 26px ${SCHRIFT}`; g.textAlign = "center";
      const ys = BILD.S.length ? Math.max(...BILD.S.map((_, i) => pos(i)[1])) : 200; g.fillText(BILD.name, CX, ys + 34 + (1 - a) * 8); g.globalAlpha = 1; }
  }
  const endZ = i => sternZ(i) || "offen";
  function aufsteigende() {
    for (const s of steigt) { const u = (UHR - s.t0) / FLUGZEIT; if (u < 0 || u > 1) continue;
      const e = ease(u), [x1, y1] = himmelPos(BILD.S[s.i], 1, 0, CX), cx = s.x0 + (s.x0 < CX ? -40 : 40), cy = lerp(y1, s.y0, .35);
      const px = (1 - e) ** 2 * s.x0 + 2 * (1 - e) * e * cx + e * e * x1, py = (1 - e) ** 2 * s.y0 + 2 * (1 - e) * e * cy + e * e * y1;
      if (sternZ(s.i) === "schwach") schwachStern(px, py); else { hellStern(px, py, (1.3 - .3 * e) * (BILD.GR[s.i] || 1)); funkel(px, py, 6 - 2 * e, "#fff"); } }
  }

  let letzteRakete = [CX, 540];
  function bild(dt) {
    UHR += dt;
    // Zeit vorwärts je Phase
    if (phase === "mini") {
      const ai = TORE.findIndex((_, i) => !ergebnis[i]);
      if (schub.aktiv && (ai < 0 || ai !== schub.ziel)) schub.aktiv = false;
      schub.faktor = lerp(schub.faktor, schub.aktiv ? SCHUB : 1, clamp(dt * (schub.aktiv ? 14 : 4)));
      miniS += dt * schub.faktor;
      if (miniS >= MINI_DAUER) { phase = "vorFinale"; t = 0; }
    } else t += dt;
    if (einblenden) einblenden.t += dt;
    if (phase === "rueck" && t >= RUECK) { phase = "abflug"; t = 0; if (nachLetztem()) { phase = MIT_MINI && TORE.some((_, i) => !ergebnis[i]) ? "mini" : "vorFinale"; miniS = 0; } }
    if (phase === "flug" && t >= FLUG + .45) { phase = "warten"; t = 0; seit = UHR; }
    if (phase === "abflug" && t >= FLUG + .45) { phase = "warten"; t = 0; seit = UHR; }
    if (phase === "zoom" && t >= ZOOM) { phase = "fertigZoom"; cb.planet?.(nach); }
    if (phase === "vorFinale" && t >= (von >= 0 && !MIT_MINI && start.modus === "rueck" ? HUEPF : 0)) {
      const z = rz(), cz = camBei(z); camZ = cz; camX = kamX(cz + HINTEN);
      const [x0, y0] = MIT_MINI ? proj(pfadX(MINI_ZE) + raketeX, HINTEN, .14) : proj(pfadX(za + .3), za + .3 - cz, .14);
      fin = { t: 0, x0, y0, camZ: cz, camX: camX, rz: z };
      phase = "finale"; t = 0;
      // Sterne, die noch auf der Strecke liegen (ohne Minispiel: gleich beim Abflug), steigen jetzt auf
      WEG.filter(w => !w.fertig).forEach((w, k) => { w.fertig = true; if (w.zustand !== "offen") setTimeout(() => sternSteigt(w.i, x0 + (k % 5 - 2) * 14, y0 - 10), 120 * k); else oben.add(w.i); });
      cb.phase?.("finale");
    }
    if (fin && phase === "finale") { fin.t += dt; if (fin.t >= T_STAT) { phase = "ziel"; cb.ziel?.(); } }
    if (fin && phase === "ziel") fin.t += dt;

    const z = rz();
    if (!fin) { camZ = camBei(z); camX = phase === "mini" ? kamX(camZ + HINTEN) : pfadX(camZ + HINTEN) * lerp(.85, 1, gerade(camZ + HINTEN)); }
    else { camZ = fin.camZ; camX = fin.camX; }
    F = phase === "mini" ? lerp(300, EIN.fov, glatt(0, 1.2, miniS)) : fin ? lerp(EIN.fov, 300, glatt(.3, 1.8, fin.t)) * (MIT_MINI ? 1 : 0) + (MIT_MINI ? 0 : 300) : 300;
    const boden = phase === "himmel" ? 0 : fin ? 1 - clamp((fin.t - 2.0) / .9) : einblenden ? clamp(einblenden.t / .8) : 1;

    // Minispiel: Rakete seitlich, Tore auswerten
    if (phase === "mini") {
      raketeX = lerp(raketeX, BAHN[raketeBahn], clamp(dt * 9));
      TORE.forEach((tor, i) => { if (!ergebnis[i] && z >= tor.z) {
        const wahl = BAHN.map((b, j) => [Math.abs(b - raketeX), j]).sort((a, b) => a[0] - b[0])[0][1], ok = wahl === tor.ok;
        ergebnis[i] = { ok, wahl, t: UHR };
        try { navigator.vibrate?.(ok ? 35 : [70, 50, 70]); } catch { /* egal */ }
        cb.mini?.(tor.key, ok, tor.gewertet);
        if (tor.gewertet) { wortZ[tor.key] = ok ? "hell" : "offen"; sternKeys.forEach((ks, si) => { if (ks.includes(tor.key) && sternZ(si) && !oben.has(si)) { if (sternZ(si) === "offen") oben.add(si); else sternSteigt(si, letzteRakete[0], letzteRakete[1] - 20); } }); }
      } });
    }

    let zk = 1, ueber = 0;
    if (phase === "zoom") { const u = clamp(t / ZOOM); zk = lerp(1, 1.7, glattU(u)); ueber = glattU(clamp((u - .12) / .8)); }
    if (phase === "fertigZoom") { zk = 1.7; ueber = 1; }
    if (phase === "rueck") ueber = 1 - glattU(clamp((t - .3) / (RUECK - .3)));
    g.save();
    if (zk !== 1) { const p = planetGeo(zb, GROSS); g.translate(p.x, p.y); g.scale(zk, zk); g.translate(-p.x, -p.y); }
    kulisse(boden);
    if (boden > 0) {
      weg(z, boden); tempoStreifen();
      const dinge = [];
      for (let i = 0; i < N; i++) { const Zr = stationZ(i) - camZ; if (Zr < .1 || Zr > 40) continue;
        let wackel = null;
        if (i === nach && phase === "warten") { const d = UHR - seit - HINWEIS; if (d > 0) { const zyk = 2.4 + WPAUSE, c = d % zyk, ph = c < 2.4 ? c : c - 2.4; wackel = r => huepf(ph, r); } }
        if (i === von && (phase === "abflug" || ((phase === "mini" || phase === "vorFinale" || phase === "finale") && start.modus === "rueck"))) { const tt = phase === "abflug" ? t : phase === "mini" ? miniS : fin ? fin.t : t; if (tt < HUEPF) wackel = r => huepf(tt, r); }
        dinge.push({ Zr, mal: () => planet(i, artVon(i), skalVon(i), wackel, boden) }); }
      for (const w of WEG) { if (w.fertig && w.zustand !== "offen") continue; const Zr = w.z - camZ; if (Zr < .45) continue;
        dinge.push({ Zr, mal: () => { const [x, y] = proj(pfadX(w.z), Zr, .2), k = 1.9 / Zr; g.globalAlpha = 1;
          if (w.zustand === "offen") { const a = flacker(UHR + w.z) * boden; schein(x, y, 12 * k, "255,179,107", .55 * a); funkel(x, y, 6 * k, "#ffd2a6", a); }
          else { schein(x, y, 13 * k, "200,215,255", .5 * boden); funkel(x, y, 7 * k * (1 + .08 * Math.sin(UHR * 5 + w.z)), "#fff", boden); } } }); }
      const rakZeigen = phase === "flug" || phase === "abflug" || phase === "mini";
      if (rakZeigen) dinge.push({ Zr: z - camZ + 1e-4, mal: () => {
        const Zr = z - camZ, lane = phase === "mini" ? raketeX : 0, [x, y] = proj(pfadX(z) + lane, Zr, .14); letzteRakete = [x, y];
        const sk = phase === "mini" ? 1 : clamp((FLUG - t) / .04), gier = clamp(Math.atan(pfadD(z) * .8), -.6, .6);
        g.save();
        const vonZ = phase === "mini" ? (N ? MZ : null) : von >= 0 ? za : null;
        if (vonZ != null && z - vonZ < 1.6) { const p = planetGeo(vonZ, GROSS); if (p.Zr > .3) { g.beginPath(); g.rect(-W, -H, 3 * W, H + p.y - p.r); g.clip(); } }   // taucht hinter der Oberkante auf
        const fe = Object.values(ergebnis).filter(e => !e.ok && UHR - e.t >= 0 && UHR - e.t < .5).pop(), wx = fe ? Math.sin((UHR - fe.t) * 55) * 9 * (1 - (UHR - fe.t) / .5) : 0;
        rakete(x + wx, y, 58 * sk * HINTEN / Zr, gier, 40); g.restore(); } });
      dinge.sort((a, b) => b.Zr - a.Zr).forEach(d => d.mal());
      if (MIT_MINI && (phase === "mini" || phase === "vorFinale" || (fin && fin.t < 1))) tore(boden);
      // Sterne auf der Strecke steigen auf, sobald die Rakete vorbei ist
      if (phase === "flug" || phase === "abflug" || phase === "mini") for (const w of WEG) if (!w.fertig && z >= w.z) { w.fertig = true; const [x, y] = proj(pfadX(w.z), Math.max(.5, w.z - camZ), .2); if (w.zustand === "offen") oben.add(w.i); else sternSteigt(w.i, x, y); }
    }
    g.restore();
    sternbild(boden); daempfe(dt);
    aufsteigende();
    if (phase === "mini" || (phase === "vorFinale" && MIT_MINI)) miniKopf(letzteRakete[0], letzteRakete[1]);
    // Finale: aus der Bewegung in einem Bogen zum Sternbild
    if (fin && fin.t < 2.1 && MITTE >= 0) { const u = clamp(fin.t / 2.0), [mx, my] = himmelPos(BILD.S[MITTE], 1, 0, CX), e2 = u * u * (3 - 2 * u) * .25 + u * u * .75, cx = fin.x0, cy = lerp(fin.y0, my, .55);
      const x = (1 - e2) ** 2 * fin.x0 + 2 * (1 - e2) * e2 * cx + e2 * e2 * mx, y = (1 - e2) ** 2 * fin.y0 + 2 * (1 - e2) * e2 * cy + e2 * e2 * my;
      const dx = 2 * (1 - e2) * (cx - fin.x0) + 2 * e2 * (mx - cx), dy = 2 * (1 - e2) * (cy - fin.y0) + 2 * e2 * (my - cy);
      rakete(x, y, lerp(58, 0, Math.pow(e2, 2.2)), lerp(0, Math.atan2(dx, -dy) * .6, clamp(u * 2)), lerp(40, 68, e2)); }
    if (fin && MITTE >= 0 && fin.t > 1.95) { const [mx, my] = himmelPos(BILD.S[MITTE], 1, 0, CX); blitz(mx, my, (fin.t - 1.95) / .7); }
    if (ueber > 0) { g.globalAlpha = ueber; farbFlaeche(nach < N && phase !== "rueck" ? stationen[nach].h : von >= 0 ? stationen[von].h : 220); g.globalAlpha = 1; }
    if (einblenden && einblenden.t < .8) { g.globalAlpha = 1 - clamp(einblenden.t / .8); g.fillStyle = "#0d1033"; g.fillRect(0, HOR, W, H - HOR); g.globalAlpha = 1; }
  }
  let vorher = performance.now(), id = 0, letztePhase = null;
  const schleife = jetzt => { if (!lauf) return; const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt; bild(dt);
    if (phase !== letztePhase) { letztePhase = phase; cb.phase?.(phase); } id = requestAnimationFrame(schleife); };
  id = requestAnimationFrame(schleife);

  // ── Eingabe ──
  const imBild = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / S, (e.clientY - r.top) / S]; };
  let geste = null;
  const schubStart = () => { const ai = TORE.findIndex((_, i) => !ergebnis[i]); if (ai >= 0 && phase === "mini") { schub.aktiv = true; schub.ziel = ai; } };
  const bahnWechsel = d => { raketeBahn = clamp(raketeBahn + d, 0, 2); };
  const tippBahn = px => { const [xm] = proj(pfadX(rz()), HINTEN, .14), bp = bahnPx(HINTEN); raketeBahn = [0, 1, 2].map(j => [Math.abs(xm + (j - 1) * bp - px), j]).sort((a, b) => a[0] - b[0])[0][1]; };
  const runter = e => {
    const [px, py] = imBild(e); geste = { x: px, y: py, erledigt: false };
    if (phase === "mini") { try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } return; }
    if (phase !== "warten") return;
    const p = planetGeo(zb, GROSS); if (Math.hypot(px - p.x, py - p.y) < p.r * 1.9) { phase = "zoom"; t = 0; }
  };
  const bewegt = e => {
    if (!geste || geste.erledigt || phase !== "mini") return; const [px, py] = imBild(e), dx = px - geste.x;
    if (!geste.schritte && geste.y - py > 30 && geste.y - py > Math.abs(dx)) { schubStart(); geste.erledigt = true; return; }
    if (!geste.schritte && Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(py - geste.y)) { geste.richtung = Math.sign(dx); geste.schritte = 1; bahnWechsel(geste.richtung); }
    else if (geste.schritte === 1 && dx * geste.richtung > 150) { geste.schritte = 2; bahnWechsel(geste.richtung); geste.erledigt = true; }
  };
  const hoch = e => { if (geste && !geste.erledigt && !geste.schritte && phase === "mini") { const [px, py] = imBild(e); if (Math.hypot(px - geste.x, py - geste.y) < 18) tippBahn(px); } geste = null; };
  const taste = e => { if (phase !== "mini") return; if (e.key === "ArrowLeft") bahnWechsel(-1); else if (e.key === "ArrowRight") bahnWechsel(1); else if (e.key === "ArrowUp") { e.preventDefault(); schubStart(); } };
  cv.addEventListener("pointerdown", runter); cv.addEventListener("pointermove", bewegt); cv.addEventListener("pointerup", hoch); cv.addEventListener("pointercancel", () => { geste = null; });
  addEventListener("keydown", taste);
  return {
    stop() { lauf = false; cancelAnimationFrame(id); removeEventListener("resize", groesse); removeEventListener("keydown", taste);
      cv.removeEventListener("pointerdown", runter); cv.removeEventListener("pointermove", bewegt); cv.removeEventListener("pointerup", hoch); },
    antippen() { if (phase === "warten") { phase = "zoom"; t = 0; } },
    /** 605: Lage der Station, an der die Rakete hielt, und des Horizonts – in Bildpunkten der Leinwand (für die Anleitung) */
    ort() { if (nach >= N) return null; const p = planetGeo(stationZ(nach), GROSS); return { x: p.x * S, y: p.y * S, r: p.r * S, hor: HOR * S }; },
    /** Minispiel überspringen: offene Tore bleiben offen, weiter zum Finale */
    ueberspringen() { if (phase === "mini") { phase = "vorFinale"; t = 0; } },
    setzeEinst(e) { Object.assign(EIN, e); if (e.vorlesen) { const ai = TORE.findIndex((_, i) => !ergebnis[i]); if (ai >= 0) gesprochen.delete(ai); } },
    bahn(j) { raketeBahn = clamp(j, 0, 2); },   // für Tests
    zustand: () => ({ phase, t, nach, von, miniS, tor: TORE.findIndex((_, i) => !ergebnis[i]), tore: TORE.length, oben: [...oben], fin: fin?.t ?? null }),
    toreDaten: () => TORE.map(x => ({ key: x.key, z: x.z, ok: x.ok })),
  };
}
