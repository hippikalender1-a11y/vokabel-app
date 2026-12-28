// 587 Reise: Flugansicht (Canvas) – aus dem Prototyp m587/prototyp8 übernommen und verallgemeinert.
// Die Rakete fliegt auf einem geschwungenen Pfad in die Tiefe zu den Planeten (je Abschnitt einer, Farbe nach Antwortart).
// Ablauf je Aufruf (start.modus):
//   "anflug"  von -> nach, danach wartet der Planet, bis er angetippt wird; Zoom + Überblenden in seine Farbe -> cb.planet(i)
//   "warten"  die Rakete steht schon im Planeten
//   "rueck"   aus der Abfrage zurück: Farbfläche löst sich, Planet hüpft, Rakete fliegt weiter (zum nächsten Planeten oder ins Ende)
//   "ende"    alle Abschnitte geschafft: Minispiel (falls Wiederholungen da sind), dann Finale
//   "himmel"  Tagesziel schon erreicht: das fertige Sternbild
// 617 Achterbahn: Die Strecke schraubt sich um eine Achse, jede Station hat ihre eigene Drehung; beim Anflug dreht sich die Kamera in deren Lage.
//   Antippen = Landung (landung), danach geht es immer vorwärts weiter (abheben) – zum nächsten Planeten, ins Minispiel oder ins Finale.
//   Der Nebel liegt als eigene Fläche hinter der Bühne (nebel.js), Ringe der Planeten: ringe.js. Einstellbar über daten.optik { bahn, nebel, ring }.
//   Bei reduzierter Bewegung: gerade Strecke, statt Landung und Abheben nur Überblenden.
// Ende: Minispiel (drei Bahnen, Wiederholungen; cb.mini(key, ok)), dann Bogen zum Sternbild, Linien bauen sich auf -> cb.ziel().
// Sterne: Wörter, die im letzten Abschnitt entschieden wurden (daten.sterne.unterwegs), liegen auf der Strecke und steigen auf,
// wenn die Rakete vorbeifliegt; offene flackern orange. Im Minispiel steigt der Stern direkt am Tor auf.
import { himmelPos, linienTiefe } from "./sterne.js";
import { nebelStarten } from "./nebel.js";
import { baueRinge } from "./ringe.js";
import { TAKT, blatt, miss } from "./spielbau.js";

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

// 617: Stufen der Einstellungen (Einstellungen › Lernmodus › Reise)
export const BAHN_STUFE = { ohne: 0, leicht: .75, mittel: 1.6, wild: 3.2 }, NEBEL_STUFE = { zart: .45, mittel: .75, kraeftig: 1.15 };

export function starteBuehne(cv, daten, cb = {}) {
  const g = cv.getContext("2d");
  const { stationen, start } = daten, N = stationen.length;
  const SAAT = daten.saat || 20261219, zuf = zufall(SAAT);
  const RUHIG = daten.ruhig ?? !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const KUL = { dreh: RUHIG ? 0 : BAHN_STUFE[daten.optik?.bahn] ?? BAHN_STUFE.wild, kraft: NEBEL_STUFE[daten.optik?.nebel] ?? NEBEL_STUFE.zart, ring: daten.optik?.ring || "gemischt", saat: SAAT % 40 };
  const STREIFEN = Array.from({ length: 34 }, () => [(zuf() < .5 ? -1 : 1) * (.55 + zuf() * 3.2), zuf(), .7 + zuf() * .6]);
  const EIN = { ...MINI_EIN, zeigen: true, vorlesen: false, ...(daten.einst || {}) };

  // ── Sternbild ──
  const BILD = daten.bild || { S: [], L: [], GR: [], name: "" };
  let bildName = daten.bildName ?? BILD.name;   // 675: steht am Tagesziel unter dem Sternbild
  const { mitte: MITTE, tiefe: TIEFE } = linienTiefe(BILD.S, BILD.L);
  const SD = daten.sterne || {};
  const wortZ = { ...(SD.woerter || {}) };   // key -> "hell" | "schwach" | "offen" | null
  const sternKeys = SD.keys || BILD.S.map(() => []);
  const sternZ = i => { const ks = sternKeys[i] || []; if (!ks.length) return null; const z = ks.map(k => wortZ[k] ?? null); if (z.includes(null)) return null; return z.includes("offen") ? "offen" : z.includes("schwach") ? "schwach" : "hell"; };
  const oben = new Set(SD.oben || []);   // schon am Himmel (hell/schwach) bzw. als offen vermerkt
  const steigt = [];                     // { i, x0, y0, t0 } – Stern auf dem Weg zum Himmel

  // ── Strecke ──
  const MINI = daten.mini || [], MZ = N ? stationZ(N - 1) : 0, MIT_MINI = MINI.length > 0;
  let AL = 1, W = VW, H = 780, S = 1, F = 300, CX = 195, HOR = 330, camZ = 0, camX = 0, UHR = 0, lauf = true;
  const groesse = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(TAKT.schaerfe, window.devicePixelRatio || 1); S = r.width / VW || 1; W = VW;   // 694: 2 statt 3 – mehr als doppelt so schnell, kaum zu sehen
    H = r.height / S || 780;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); CX = W / 2; HOR = Math.min(352, H * .45);
    const ys = BILD.S.length ? BILD.S.map(s => himmelPos(s)[1]) : [96, 240], o = Math.min(...ys), u = Math.max(...ys), platz = HOR - 72;
    K0 = 1; DY0 = 0; if (u > platz) { K0 = clamp((platz - (58 / S + 12)) / Math.max(1, u - o), .5, 1); DY0 = platz - 96 - (u - 96) * K0; }   // niedriger Bildschirm: Sternbild kleiner, damit die Bahn darunter Platz hat
    GR = Math.min(HOR - 34, u + 38); };
  let K0 = 1, DY0 = 0, GR = 282;
  // Platz des Sterns am Himmel (nach dem Malen von der gemalten Größe aus)
  const himmelOrt = (i, k = 1, dy = 0) => { const v = einblenden ? glatt(0, .8, einblenden.t) : 1; return himmelPos(BILD.S[i], lerp(1, K0, v) * k, DY0 * v + dy, CX); };
  groesse(); addEventListener("resize", groesse); cv.addEventListener("contextrestored", groesse);

  // ── Achterbahn: die Strecke schraubt sich um eine Achse; jede Station hat ihre eigene Drehung, die Kamera dreht sich beim Anflug in deren Lage ──
  const dz = zufall(SAAT + 4242), hz = zufall(SAAT + 977); dz(); hz();
  const DREH = [], HOCH = [], SEIT = []; { let w = 0, s = 1, y = 0; for (let i = 0; i < Math.max(1, N); i++) { if (dz() < .3) s = -s; w += s * (.6 + .5 * dz()); y = (hz() - .5) * .5; DREH.push(w); HOCH.push(y); SEIT.push((hz() - .5) * 1.0); } }
  const spline = T => { const Y = [0, 0, ...T, T[T.length - 1], T[T.length - 1]], n = Y.length, m = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) { const q = 4 - c[i - 1]; c[i] = 1 / q; d[i] = (6 * (Y[i + 1] - 2 * Y[i] + Y[i - 1]) - d[i - 1]) / q; } for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
    return z => { const k = clamp((z - Z0) / ABSTAND + 2, 0, n - 1.0001), i = Math.floor(k), b = k - i, a = 1 - b; return a * Y[i] + b * Y[i + 1] + ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) / 6; }; };
  // hinter der letzten Station läuft die Strecke gerade aus (Minispiel)
  const auslauf = T => { const s = spline(T), e = T[T.length - 1]; return z => z > MZ ? lerp(s(z), e, glatt(0, 3.2, z - MZ)) : s(z); };
  const sDreh = auslauf(DREH), sHoch = auslauf(HOCH), pfadX = auslauf(SEIT), pfadD = z => (pfadX(z + .01) - pfadX(z - .01)) / .02;
  const rolle = z => sDreh(z) * KUL.dreh, hoehe = z => sHoch(z) * (KUL.dreh ? 1 : 0);
  const frei = z => { let m = 1; for (let i = 0; i < N; i++) m = Math.min(m, glatt(0, 2.2, Math.abs(z - stationZ(i)))); return m; };
  let ROLL = 0, BX = 0, BY = 0, HC = 0, cR = 1, sR = 0;
  let LAND = 0, LI = 0, LK = null; const kamera = () => { const su = STARTF && phase === "abflug" ? clamp(t / (FLUG + NACH)) : 1, zc = camZ + HINTEN * glatt(0, .5, su);
    ROLL = rolle(zc); HC = hoehe(zc); camX = pfadX(zc); cR = Math.cos(ROLL); sR = Math.sin(ROLL); const w = frei(zc) * .55, tx = pfadD(zc) * w, ty = (hoehe(zc + .02) - hoehe(zc - .02)) / .04 * w; BX = -(tx * cR + ty * sR) * F * .8; BY = (-tx * sR + ty * cR) * F * .5; LK = null; LK = LAND > 0 ? landung(LAND) : su < .62 ? abheben(su) : null; };
  // Landung: Gleitflug entlang der Bahn – die Kamera behält ihre Richtung (kein Schwenk, keine Schräglage), fliegt geradeaus nach vorn, sinkt dabei
  // auf die Höhe der Planetenoberfläche und setzt oben auf. Die Entfernung schrumpft gleichmäßig, der Horizont steigt weich ins Bild.
  const PM = [0, -.8358, HINTEN], PR = 40 / 300 * GROSS;
  function landung(u) { const e = lerp(u * u * (3 - 2 * u), u * u * (2 - u), .5), c = .05, q = (Math.pow(c, e) - c) / (1 - c), hoch = PM[1] + PR * 1.03, E = [0, hoch * (1 - q), HINTEN * (1 - q) - .001], v = minus(E, PM), d = Math.hypot(...v), el = Math.atan2(v[1], -v[2]), al = Math.asin(PR / d);
    const d0 = Math.hypot(PM[1], PM[2]), T0 = Math.tan(Math.atan2(-PM[1], PM[2]) - Math.asin(PR / d0)) * F, T = lerp(T0, H * .4 - HOR, glatt(.12, 1, e)), p = el - al - Math.atan2(T, F);
    return { u, e, d, E, PM, aus: e, zo: 1.6 * e, fl: glatt(.12, .5, u), ring: 1 - glatt(.42, .72, u), sa: 1 - glatt(.45, .66, u), weg: Math.pow(e, 1.15), gross: 1 + 1.5 * e, grenze: 1 - glatt(0, .2, u), al, bank: 0, f: [0, -Math.sin(p), Math.cos(p)], R: [1, 0, 0], U: [0, Math.cos(p), Math.sin(p)], rho: F * Math.tan(al), oben: T }; }
  // Abheben: immer vorwärts – dicht über der Oberfläche los, über den Horizont hinweg, dabei steigen und die Nase heben, bis die normale Flugkamera erreicht ist
  function abheben(u) { const e = glatt(0, .6, u), M = punktK(stationZ(von), .1642), hoch = M[1] + PR * 1.03, E = [0, lerp(hoch, 0, glatt(.02, .6, u)), 0], p0 = Math.PI / 2 - Math.asin(1 / 1.03) - Math.atan2(H * .4 - HOR, F), p = p0 * (1 - glatt(0, .42, u)), v = minus(E, M);
    return { u, e, start: true, E, PM: M, d: Math.hypot(...v), f: [0, -Math.sin(p), Math.cos(p)], R: [1, 0, 0], U: [0, Math.cos(p), Math.sin(p)], bank: 0, aus: 0, zo: -.4 * (1 - e), fl: 1, ring: 0, sa: glatt(.1, .4, u), weg: .75 * (1 - glatt(.02, .55, u)), gross: lerp(.75, 1, glatt(.05, .58, u)), grenze: glatt(.3, .6, u) }; }
  const sicht = q => { if (!LK) return q; const v = [q[0] - LK.E[0], q[1] - LK.E[1], q[2] - LK.E[2]]; return [skal(v, LK.R), skal(v, LK.U), skal(v, LK.f)]; };
  // unendlich ferner Himmel (Sterne, Nebel, Sternbild): dreht sich nur mit der Kamera
  const HF = 430, ferne = (x, y) => { if (!LK) return [CX + BX + x, HOR + BY - y]; const v = [x / HF, y / HF, 1], c = skal(v, LK.f); return c < .1 ? [-999, -999] : [CX + BX + skal(v, LK.R) / c * HF, HOR + BY - skal(v, LK.U) / c * HF]; };
  const inKam = (wx, wy, Z) => [wx * cR + wy * sR, -wx * sR + wy * cR, Z];
  // unter dem Sternbild ist Schluss: die Bahn schmiegt sich an eine weiche Grenze
  const sanft = y => { const s = 13, v = (y - GR) / s; return v > 20 ? y : GR + s * Math.log(1 + Math.exp(v)); };
  const projW = (wx, wy, Z, frei0) => { const [a, b, c0] = sicht(inKam(wx, wy, Z)), c = Math.max(.03, c0), y = HOR + BY - b * F / c; return [CX + BX + a * F / c, frei0 ? y : LK ? lerp(y, sanft(y), LK.grenze) : sanft(y)]; };
  const senke = z => { if (!LK || LK.start) return 0; const w = Math.abs(z - stationZ(LI)); return .35 * LK.e * glatt(.1, 1.8, w) - .164 * glatt(0, .22, LK.e) * (1 - glatt(0, .8, w)); };   // beim Landen sinkt die Bahn ab
  const tief = z => LK ? sicht(punktK(z, 0))[2] : z - camZ;
  const imAll = (X, z, h) => { const p = rolle(z), c = Math.cos(p), s = Math.sin(p), m = pfadX(z), d = X - m, e = h - 1 - senke(z); return [m + d * c - e * s - camX, hoehe(z) + d * s + e * c - HC]; };
  const proj = (X, Z, h = 0) => projW(...imAll(X, Z + camZ, h), Z);
  // Lage der Rakete aus dem echten Verlauf der Bahn: Nase in Fahrtrichtung, Dach senkrecht auf der Bahn, dazu in die Kurve gelegt
  const punktK = (z, h) => inKam(...imAll(pfadX(z), z, h), z - camZ), minus = (a, b) => a.map((x, i) => x - b[i]), skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lage = z => { const e = .16, a = punktK(z - e, .06), m = punktK(z, .06), b = punktK(z + e, .06), T = norm(minus(b, a)), k = minus(norm(minus(b, m)), norm(minus(m, a)));
    let U = minus(punktK(z, 1.06), m); U = norm(minus(U, T.map(x => x * skal(U, T)))); const R0 = kreuz(U, T), n = clamp(skal(k, R0) * 5, -.6, .6); U = norm(U.map((x, i) => x + R0[i] * n)); return [kreuz(U, T), U, T].map(v => LK ? [skal(v, LK.R), skal(v, LK.U), skal(v, LK.f)] : v); };
  // Sterne schweben um die Bahn: gewusste nah, offene ein Stück zu weit draußen
  const sternOrt = (w, zr) => { if (w.w == null) { const q = zufall(w.i * 977 + 13); q(); const seite = q() < .5 ? -1 : 1; if (w.zustand === "offen") { w.dx = seite * (.62 + .3 * q()); w.dh = .1 + .55 * q(); } else { const a = q() * 6.283, r = .2 + .17 * q(); w.dx = Math.cos(a) * r; w.dh = .16 + Math.sin(a) * r * .8; } w.w = 1; }
    const zug = w.zustand === "offen" ? 0 : glatt(w.z - .55, w.z, zr); return [w.dx * (1 - zug), lerp(w.dh, .06, zug)]; };
  const kipp = z => ROLL - rolle(z);   // Drehung auf dem Bildschirm

  // 694: kleine Punkte und Lichtflecken einmal vormalen und nur noch aufkleben (vorher je Bild einige hundert Kreise und Verläufe)
  const PUNKTE = new Map(), SCHEINE = new Map();
  const punktBild = farbe => { let c = PUNKTE.get(farbe); if (!c) { c = blatt(); c.width = c.height = 32; const k = c.getContext("2d"); k.fillStyle = farbe; k.beginPath(); k.arc(16, 16, 15, 0, 7); k.fill(); PUNKTE.set(farbe, c); } return c; };
  const punkt = (x, y, r, farbe, a) => { r = Math.max(.1, r) * 16 / 15; g.globalAlpha = a * AL; g.drawImage(punktBild(farbe), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  const scheinBild = rgb => { let c = SCHEINE.get(rgb); if (!c) { c = blatt(); c.width = c.height = 128; const k = c.getContext("2d"), gr = k.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); k.fillStyle = gr; k.fillRect(0, 0, 128, 128); SCHEINE.set(rgb, c); } return c; };
  const kreis = (x, y, r, farbe, a = 1) => { g.globalAlpha = a * AL; g.fillStyle = farbe; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 7); g.fill(); g.globalAlpha = 1; };
  const schein = (x, y, r, rgb, a) => { if (r <= 0) return; const v = g.globalAlpha; g.globalAlpha = v * clamp(a * AL); g.drawImage(scheinBild(rgb), x - r, y - r, r * 2, r * 2); g.globalAlpha = v; };
  const funkel = (x, y, r, farbe, a = 1) => { g.globalAlpha = a; g.fillStyle = farbe; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * .18, y - r * .18, x + r, y); g.quadraticCurveTo(x + r * .18, y + r * .18, x, y + r); g.quadraticCurveTo(x - r * .18, y + r * .18, x - r, y); g.quadraticCurveTo(x - r * .18, y - r * .18, x, y - r); g.fill(); g.globalAlpha = 1; };
  const hellStern = (x, y, k = 1, a = 1) => { schein(x, y, 8 * k, "200,215,255", .85 * a); kreis(x, y, 2.6 * k, "#fff", a); };
  const schwachStern = (x, y, a = 1) => { schein(x, y, 5, "201,211,255", .35 * a); kreis(x, y, 1.9, "#c9d3ff", .75 * a); };
  const flacker = t => .55 + .45 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 4.3 + 1));
  const blitz = (x, y, u) => { if (u < 0 || u > 1) return; const a = u < .15 ? u / .15 : 1 - (u - .15) / .85, r = 14 + 26 * easeOut(u);
    schein(x, y, r * 1.6, "255,255,255", .9 * a); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.8; g.lineCap = "round";
    for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, r2 = r * (i % 2 ? .7 : 1); g.beginPath(); g.moveTo(x + 8 * Math.cos(w), y + 8 * Math.sin(w)); g.lineTo(x + r2 * Math.cos(w), y + r2 * Math.sin(w)); g.stroke(); }
    g.lineCap = "butt"; };

  function rakete(sx, sy, laenge, gier, neigGrad, basis) {
    if (laenge < 1) return;
    const neig = rad(neigGrad), rollen = -gier * .7, abst = 4.2, f = laenge / 2.5 * abst;
    const dreh = ([x, y, z]) => { if (basis) return [0, 1, 2].map(i => x * basis[0][i] + y * basis[1][i] + z * basis[2][i]); const cr = Math.cos(rollen), sr = Math.sin(rollen); [x, y] = [x * cr - y * sr, x * sr + y * cr]; const cg = Math.cos(gier), sg = Math.sin(gier); return [x * cg + z * sg, y, -x * sg + z * cg]; };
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

  const FERN = (() => { const zz = zufall(4711); return Array.from({ length: 200 }, () => { const w = zz() * 6.283, r = 680 * Math.sqrt(zz()); return [Math.cos(w) * r, Math.sin(w) * r, zz(), zz()]; }); })();
  const RAUM = (() => { const zz = zufall(99); return Array.from({ length: 120 }, () => [(zz() - .5) * 15, zz() * 26, (zz() - .5) * 15]); })();
  const maleRing = baueRinge(g, schein), ring = (x, y, r, h, satt, i, vorn, alpha) => maleRing(x, y, r, h, satt, i, vorn, alpha, KUL.ring, UHR);
  // Oberfläche des Planeten: Flecken und Krater auf der Kugel, erst beim Landen zu sehen
  const FLECK = (() => { const zz = zufall(31), o = []; for (let k = 0; k < 150; k++) { const fein = k >= 70, y = fein ? lerp(.8, 1, zz()) : lerp(-.1, 1, Math.pow(zz(), .7)), w = zz() * 6.283, q = Math.sqrt(1 - y * y), n = [Math.cos(w) * q, y, Math.sin(w) * q], a = norm(kreuz(n, [.3, .2, .9])), b = kreuz(n, a), gr = fein ? .006 + .022 * zz() : .025 + .16 * Math.pow(zz(), 3), eck = fein ? 6 : 10, ph = zz() * 6;
      o.push({ hell: zz() < .4, p: Array.from({ length: eck }, (_, i) => { const v = i / eck * 6.283, s = gr * (1 + .22 * Math.sin(v * 2 + ph) + .12 * Math.sin(v * 3 - ph)); return norm(n.map((x, j) => x + a[j] * Math.cos(v) * s + b[j] * Math.sin(v) * s)); }), n, gr: gr * 1.4 }); } return o; })();
  function oberflaeche(x, y, r, h) { const a = LK.fl; if (a <= 0 || r < 1) return; const dr = rolle(stationZ(LI)) - ROLL, dc = Math.cos(dr), ds = Math.sin(dr), lage3 = n => [n[0] * dc - n[1] * ds, n[0] * ds + n[1] * dc, n[2]]; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const zumAuge = minus(LK.E, LK.PM).map(v => v / LK.d);
    for (const f0 of FLECK) {
      { const n = LK.start ? lage3(f0.n) : f0.n, m = sicht(n.map((v, i) => LK.PM[i] + v * PR)), gr = f0.gr * PR;   // 694: Mitte und Größe zuerst – was neben dem Bildschirm liegt oder winzig ist, gar nicht erst ausrechnen
        if (m[2] > gr + .01) { const R = gr * F / (m[2] - gr), X = CX + BX + m[0] * F / m[2], Y = HOR + BY - m[1] * F / m[2]; if (R < .5 || X + R < 0 || X - R > W || Y + R < 0 || Y - R > H) continue; } }
      const f = { hell: f0.hell, p: LK.start ? f0.p.map(lage3) : f0.p }; if (!f.p.some(n => skal(n, zumAuge) > PR / LK.d)) continue; const k = f.p.map(n => sicht(n.map((v, i) => LK.PM[i] + v * PR))); if (k.some(q => q[2] < .004)) continue;
      const P = k.map(q => [CX + BX + q[0] * F / q[2], HOR + BY - q[1] * F / q[2]]), n = P.length; g.beginPath(); P.forEach((q, i) => { const v = P[(i + 1) % n], mx = (q[0] + v[0]) / 2, my = (q[1] + v[1]) / 2; if (!i) { const l = P[n - 1]; g.moveTo((l[0] + q[0]) / 2, (l[1] + q[1]) / 2); } g.quadraticCurveTo(q[0], q[1], mx, my); }); g.closePath(); g.fillStyle = f.hell ? hsl(h, 75, 74, .13 * a) : hsl(h, 65, 12, .2 * a); g.fill(); }
    g.restore();
    const d = Math.min(46, r * .22), gl = g.createRadialGradient(x, y, Math.max(0, r - 3), x, y, r + d); gl.addColorStop(0, hsl(h, 95, 82, .6 * a)); gl.addColorStop(.25, hsl(h, 90, 66, .3 * a)); gl.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r + d, 0, 2 * Math.PI); g.closePath(); g.moveTo(x + Math.max(0, r - 3), y); g.arc(x, y, Math.max(0, r - 3), 0, 2 * Math.PI, true); g.fill(); }
  const farbVon = i => i >= 0 && i < N ? stationen[i].h : 232;
  function kulisse(boden) {
    g.clearRect(0, 0, W, H);
    const landet = !!LK, zc = camZ + HINTEN, u = zb > za ? glatt(.1, .95, (zc - za) / (zb - za)) : 1, p = landet ? planetGeo(stationZ(LI), GROSS) : nach < N ? planetGeo(zb, GROSS) : { x: CX, y: HOR, Zr: 9 };
    const da = nebel.zeichne({ W, H, HOR, roll: ROLL, bx: BX, by: BY, weit: zc, h0: farbVon(von), h1: farbVon(nach), u: phase === "rueck" ? 0 : phase === "warten" || phase === "zoom" || phase === "fertigZoom" ? 1 : u, px: p.x, py: p.y, licht: clamp(1.9 / p.Zr) * (phase === "rueck" ? .4 : 1), aus: LK ? LK.aus : 0, zo: LK ? LK.zo : 0, R: LK?.R, U: LK?.U, f: LK?.f, kraft: KUL.kraft, saat: KUL.saat, ruhig: RUHIG });
    if (!da) {   // ohne Grafikbeschleunigung: ruhiger Verlauf mit farbigem Schimmer am Rand
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0a0d2a"); bg.addColorStop(1, "#0c1037"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const f = hsl(farbVon(LK || u > .5 ? nach : von), 60, 45, .28 * KUL.kraft / .45); for (const [x, y] of [[0, H * .62], [W, H * .2], [W, H * .95]]) { const gr = g.createRadialGradient(x, y, 0, x, y, 230); gr.addColorStop(0, f); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); } }
    for (const [x, y, r, w] of FERN) { const [sx, sy] = ferne(x * cR + y * sR, -x * sR + y * cR); if (sx < 0 || sx > W || sy < 0 || sy > H) continue; punkt(sx, sy, w < .1 ? 1.2 : .5 + r * .35, "#fff", .35 + .5 * r * (.6 + .4 * Math.sin(UHR * (.5 + r) + r * 40))); }
    if (einblenden && einblenden.t < .8) {   // nach dem Malen: der Himmel der Malfläche geht in den Nebel über, die Sterne bleiben stehen
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0d1033"); bg.addColorStop(.5, "#1b1858"); bg.addColorStop(1, "#0b1a44"); g.globalAlpha = 1 - einblenden.t / .8; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (LK) { AL = LK.sa; if (AL > 0) { const ax = lerp(CX, ferne(0, HOR - 170)[0], .22), ay = 170 - H * 1.25 * LK.weg; g.save(); g.translate(ax, ay); g.rotate(LK.bank * .5); g.scale(LK.gross, LK.gross); g.translate(-CX, -170); sternbild(boden); g.restore(); } AL = 1; }
    if (boden <= 0) return;
    for (const [X, z0, Y] of RAUM) { const z = ((z0 - camZ) % 26 + 26) % 26; if (z < .5 || Math.hypot(X, Y) < 1.5) continue; const [x, y] = projW(X, Y, z, 1); if (y > H || y < 0 || x < 0 || x > W) continue; punkt(x, y, Math.max(.35, 1.8 / z), "#d5dcff", Math.min(.7, 1.1 / Math.sqrt(z)) * boden * clamp((26 - z) / 12) * clamp((z - .5) / .8)); }
    g.globalAlpha = 1;
  }
  // ── Minispiel: Tore, Bahnen, Tempo ──
  const bahnPx = Zr => (EIN.spalte + SPALT_ABST) * Math.pow(HINTEN / Zr, KONV) * F / EIN.fov;
  const bw = (EIN.spalte + SPALT_ABST) * HINTEN / EIN.fov, BAHN = [-bw, 0, bw];
  const TORE = [];
  { const laenge = d => Math.max(...d.w.map(w => String(w).split(" ").length), String(d.frage).split(" ").length);
    let z = MZ + EIN.vorlauf - EIN.abstand;
    for (const d of MINI) { z += EIN.abstand * (1 + .35 * (Math.min(4, laenge(d)) - 1)); TORE.push({ ...d, z }); } }
  const MINI_ZE = TORE.length ? TORE[TORE.length - 1].z + 1.2 : MZ, WEG_ENDE = MIT_MINI ? MINI_ZE + 1.4 : N ? stationZ(N - 1) + 2.4 : 1.2;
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
  // ZIEL des Fluges: nächster Planet, Minispiel oder gleich das Finale; STARTF = Abheben nach einer Abfrage (immer vorwärts)
  const ZIEL = nach < N ? "planet" : MIT_MINI && TORE.some((_, i) => !ergebnis[i]) ? "mini" : "ende", STARTF = !RUHIG && start.modus === "rueck" && von >= 0;
  const za = von < 0 ? 0 : stationZ(von), zb = nach < N ? stationZ(nach) : STARTF ? za + (ZIEL === "mini" ? 3.4 : 1.9) : za;
  const FLUG = STARTF ? { planet: 3.4, mini: 2.3, ende: 1.9 }[ZIEL] : KUL.dreh ? 3.1 : 1.85, NACH = STARTF && ZIEL !== "planet" ? 0 : .35;   // NACH: so viel länger braucht die Kamera
  const zEnde = STARTF && ZIEL === "ende" ? zb : MIT_MINI ? MINI_ZE : za;   // dort steht die Rakete, bevor sie zum Sternbild zieht
  let phase = { anflug: nach < N ? "flug" : "ende", warten: "warten", rueck: STARTF ? "abflug" : "rueck", ende: "ende", himmel: "himmel" }[start.modus] || "flug", t = 0, seit = 0;
  const RUECK = 1.1, ZOOM = RUHIG ? .9 : 2.1, HUEPF = .5;
  let miniS = 0, fin = null;   // fin: Finale { t, x0, y0 }
  const einblenden = daten.einblenden ? { t: 0 } : null;
  const ersterMini = () => { const s = TORE.findIndex((_, i) => !ergebnis[i]); return s < 0 ? MINI_DAUER : Math.max(0, miniZeitBei(TORE[s].z - EIN.vorlauf * .8)); };
  if (phase === "ende") { if (MIT_MINI && TORE.some((_, i) => !ergebnis[i])) { phase = "mini"; miniS = ersterMini(); } else phase = "vorFinale"; }
  const nachLetztem = () => nach >= N;   // dieser Flug führt nicht mehr zu einem Planeten
  // Sterne auf dem Weg dieses Fluges: gleichmäßig zwischen den Planeten bzw. am Anfang des Minispiels
  const WEG = (SD.unterwegs || []).map((i, k, a) => {
    const n = a.length, [z0, z1] = !nachLetztem() ? [za + .9, zb - 1.1] : ZIEL === "mini" ? [MZ + .9, MZ + EIN.vorlauf * .55] : STARTF ? [za + .6, za + 1.7] : [za + .3, za + .6];
    return { i, z: z0 + (z1 - z0) * (k + .5) / n, zustand: sternZ(i) || "offen", fertig: false };
  });
  const sternSteigt = (i, x0, y0) => { if (oben.has(i)) return; oben.add(i); steigt.push({ i, x0, y0, t0: UHR }); };

  // Weg über die Zeit mit Anfangs- und Endtempo (a, b); ins Minispiel hinein mit dessen Tempo
  const tMini = ZIEL === "mini" ? tempoBei(zb) * FLUG : 0;
  const hr = (u, a, b) => 3 * u * u - 2 * u ** 3 + a * (u ** 3 - 2 * u * u + u) + b * (u ** 3 - u * u);
  const rz = () => {
    if (STARTF && phase === "abflug") return lerp(za, zb, hr(clamp(t / FLUG), .9, ZIEL === "mini" ? tMini / (zb - za) : ZIEL === "ende" ? .4 : .6));
    if (phase === "flug" || phase === "abflug") return lerp(za, zb, anfahrenU(clamp(t / FLUG)));
    if (phase === "mini") return miniZ(miniS);
    if (phase === "finale" || phase === "vorFinale" || phase === "ziel" || phase === "himmel") return fin?.rz ?? zEnde;
    return phase === "rueck" ? za : zb;
  };
  const camBei = z => {
    if (STARTF && phase === "abflug") return lerp(za, zb - HINTEN, hr(Math.pow(clamp(t / (FLUG + NACH)), 1.35), .05, ZIEL === "mini" ? tMini / (zb - HINTEN - za) / 1.35 : 0));
    if (phase === "flug" || phase === "abflug") return lerp(za, zb, glattU(clamp(t / (FLUG + .35)))) - HINTEN;
    if (phase === "mini") return z - HINTEN;
    if (fin) return fin.camZ;
    return (phase === "rueck" ? za : nachLetztem() ? zEnde : zb) - HINTEN;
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
    for (let q = camZ + (LK && LK.start ? .02 : .45), bis = Math.min(z, WEG_ENDE); q <= bis; q = q < bis - 1e-9 ? Math.min(bis, q + clamp((q - camZ) * .045, .02, .5)) : bis + 1) if (!LK || tief(q) > .07) { const Zr = q - camZ; li.push(proj(pfadX(q) - .03, Zr)); re.push(proj(pfadX(q) + .03, Zr)); }
    if (li.length > 1) { const gr = g.createLinearGradient(0, Math.min(H, li[0][1]), 0, li[li.length - 1][1]); gr.addColorStop(0, "rgba(0,229,212,0)"); gr.addColorStop(.35, "rgba(0,229,212,.5)"); gr.addColorStop(1, "rgba(0,229,212,.6)");
      g.beginPath(); [...li, ...re.reverse()].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = gr; g.fill(); }
    // 694: hinten liegen die Punkte enger als ein Bildpunkt – dort jeden 2., 4., 8. mit entsprechend mehr Deckkraft; kleine werden aufgeklebt statt gezeichnet
    const nah = punktBild("#9db0ff");
    for (let n = Math.ceil(Math.max(z + .16, camZ + .5) / .16), st; n * .16 <= WEG_ENDE; n += st) { const q = n * .16, Zr = q - camZ; if (Zr > 40) break;
      const w = Zr < 6 ? 1 : Zr < 12 ? 2 : Zr < 22 ? 4 : 8; st = n % w ? 1 : w; if (n % w) continue;
      const Zt = LK ? tief(q) : Zr; if (Zt < .12) continue; const [x, y] = proj(pfadX(q), Zr), rx = 8 / Zt, ry = 3.8 / Zt; if (x + rx < 0 || x - rx > W || y + rx < 0 || y - rx > H) continue;
      g.globalAlpha = boden * (1 - (1 - Math.min(.9, 2 / Zr)) ** w) * clamp((WEG_ENDE - q) / 1.5);
      if (rx < 2.6) g.drawImage(nah, x - rx, y - ry, rx * 2, ry * 2); else { g.fillStyle = "#9db0ff"; g.beginPath(); g.ellipse(x, y, rx, ry, kipp(q), 0, 7); g.fill(); } }
    if (MIT_MINI && TORE.length) {   // Bahnen des Minispiels: zarte Linien links und rechts
      const sicht = phase === "mini" ? clamp(miniS / .6 + .3) : phase === "abflug" && ZIEL === "mini" ? glatt(.5, 1, t / FLUG) : phase === "flug" || phase === "abflug" || phase === "rueck" ? 0 : 1;
      if (sicht > 0) for (const b of [BAHN[0], BAHN[2]]) for (let q = Math.ceil(Math.max(TORE[0].z - 1.8, camZ + .5) / .16) * .16; q <= Math.min(MINI_ZE, camZ + 18); q += .16) { const Zr = q - camZ, [xm, y] = proj(pfadX(q), Zr), x = xm + Math.sign(b) * bahnPx(Zr);
        g.globalAlpha = boden * sicht * Math.min(.5, 1 / Zr) * glatt(TORE[0].z - 1.8, TORE[0].z - 1.0, q) * clamp((MINI_ZE - q) / 1); g.fillStyle = "#7c6bff"; g.beginPath(); g.ellipse(x, y, 5 / Zr, 2 / Zr, 0, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  const planetGeo = (z, skal) => { if (LK && Math.abs(z - stationZ(LI)) < .01) { if (LK.start) { const v = sicht(LK.PM), q = Math.hypot(v[0], v[1]), al = Math.asin(Math.min(.999, PR / LK.d)), an = Math.atan2(q, v[2]) - al; if (an > 1.35) return { Zr: 0, x: CX, y: H * 3, y0: H * 3, r: 0 }; const rho = F * Math.tan(al), w = F * Math.tan(an) + rho, x = CX + BX + v[0] / q * w, y = HOR + BY - v[1] / q * w; return { Zr: 40 * skal / rho, x, y, r: rho, y0: y + rho * .55 }; } const w = LK.oben + LK.rho, x = CX + BX + w * Math.sin(LK.bank) * -1, y = HOR + BY + w * Math.cos(LK.bank); return { Zr: 40 * skal / LK.rho, x, y, r: LK.rho, y0: y + LK.rho * .55 }; } const Zr = Math.max(.03, tief(z)), [x, y0] = proj(pfadX(z), Zr, .08), r = 40 / Zr * skal; return { Zr, x, y0, r, y: y0 - r * .55 }; };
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
    g.fillStyle = satt ? hsl(h, 60, 90, r > 55 ? .032 : .12) : hsl(h, 25, 80, .06); const LN = r > 55 && satt ? 40 : 10;
    for (let k = 1; k <= LN; k++) { const d = r * .28 * k / LN, q = new Path2D(p); q.addPath(p, new DOMMatrix().translate(-d * .7, d * .7)); g.fill(q, "evenodd"); }
    g.restore();
  }
  const RAND = new Map(), RAND_M = 192, RAND_R = 186;   // halbe Blattgröße, Kugelradius darauf
  function randBild(h, satt, klein) {   // klein: für ferne Planeten, schon rund zugeschnitten
    const key = h + (satt ? "s" : "m") + (klein ? "k" : ""); let c = RAND.get(key); if (c) return c;
    c = blatt(); if (klein) { c.width = c.height = 104; const k = c.getContext("2d"), q = 52 * RAND_R / RAND_M; k.beginPath(); k.arc(52, 52, q, 0, 7); k.clip(); k.drawImage(randBild(h, satt), 0, 0, 104, 104); RAND.set(key, c); return c; }
    c.width = c.height = RAND_M * 2; const k = c.getContext("2d"), M = RAND_M, R = RAND_R, LN = satt ? 40 : 10; k.fillStyle = satt ? hsl(h, 95, 90, .032) : hsl(h, 35, 80, .06);
    // etwas über den Rand hinaus gemalt, die Kante schneidet der Kreis beim Aufkleben
    for (let n = 1; n <= LN; n++) { const d = R * .28 * n / LN; k.beginPath(); k.rect(0, 0, 2 * M, 2 * M); k.arc(M - d * .7, M + d * .7, R, 0, 7); k.fill("evenodd"); }
    RAND.set(key, c); return c;
  }
  function planet(i, art, skal, wackel, boden) {
    const z = stationZ(i), { Zr, x, y0, r, y } = planetGeo(z, skal), nah = LK && i === LI; if (Zr < (nah ? .001 : .15)) return;
    const h = stationen[i].h, satt = !!art;
    g.globalAlpha = boden;
    const ki = kipp(z) + (LK ? LK.bank : 0); g.save(); g.translate(x, y0); g.rotate(ki); g.translate(-x, -y0);
    g.save();
    if (wackel && !nah) { const [dy, rot, sk] = wackel(r); g.translate(x, y + dy); g.rotate(rot); g.scale(sk, sk); g.translate(-x, -y); }
    if (art === "aktiv" && !(nah && LK.u > .5)) { const gr = g.createRadialGradient(x, y, 0, x, y, r * (2.1 + .25 * Math.sin(UHR * 2.6))); gr.addColorStop(0, hsl(h, 90, 60, .38 + .12 * Math.sin(UHR * 2.6))); gr.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * (2.1 + .25 * Math.sin(UHR * 2.6)), 0, 7); g.fill(); }
    const flaeche = () => { if (nah && !stationen[i].spiel) oberflaeche(x, y, r, h); };
    if (stationen[i].spiel) asteroid(x, y, r, h, satt, i);   // 594: Spielstation als Asteroid
    else {
      const farben = satt ? [hsl(h, 85, 72), hsl(h, 60, 42), hsl(h, 60, 18)] : [hsl(h, 18, 58), hsl(h, 18, 34), hsl(h, 22, 16)];
      g.strokeStyle = satt ? hsl(h, 90, 62, nah ? LK.ring : 1) : hsl(h, 15, 52); g.lineWidth = Math.max(1, 4.5 / Zr * skal);
      ring(x, y, r, h, satt, i, 0, nah ? LK.ring : 1);
      const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); farben.forEach((c, k) => gr.addColorStop(k / 2, c));
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      // 594: Randlicht – weiche helle Sichel oben rechts, gegenüber dem Hauptlicht: Kreis minus versetzter Kreis, in Lagen nach innen auslaufend
      // 694: einmal vorgemalt (vorher lagen beim Heranzoomen 40 bildschirmgroße Schichten übereinander)
      if (r > 5) { const klein = r < 26, q = r * RAND_M / RAND_R, bild = randBild(h, satt, klein); if (klein) g.drawImage(bild, x - q, y - q, q * 2, q * 2); else { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(bild, x - q, y - q, q * 2, q * 2); g.restore(); } }
      g.beginPath(); g.moveTo(x, y); flaeche(); ring(x, y, r, h, satt, i, 1, nah ? LK.ring : 1);
    }
    g.restore();
    const nameA = (1 - glatt(1.5, 2.5, Zr)) * (nah ? LK.start ? 0 : 1 - glatt(.05, .3, LK.u) : i < nach && phase !== "warten" ? 1 - glatt(0, .5, t) : 1); if (nameA > .01) { g.globalAlpha = boden * nameA; g.fillStyle = satt ? hsl(h, 80, 80) : "#9aa8d6"; g.font = `${satt ? 700 : 400} ${Math.max(9, Math.min(13, 28 / Zr))}px ${SCHRIFT}`; g.textAlign = "center";
      g.shadowColor = "rgba(8,10,35,.9)"; g.shadowBlur = 6; g.fillText(stationen[i].name, x, y0 + Math.max(12, r * .45 + 11)); g.shadowBlur = 0; }
    g.restore();
    g.globalAlpha = 1;
  }
  // 694: auf ein kleines Blatt gemalt und weich aufgezogen (vorher sechs bildschirmgroße Verläufe je Bild)
  const FB = blatt();
  function farbFlaeche(h) {
    const ziel = g, KL = .16, b = Math.ceil(W * KL), hh = Math.ceil(H * KL); if (FB.width !== b || FB.height !== hh) { FB.width = b; FB.height = hh; }
    { const g = FB.getContext("2d"); g.setTransform(b / W, 0, 0, hh / H, 0, 0); farbVerlauf(g, h); }
    ziel.imageSmoothingEnabled = true; ziel.drawImage(FB, 0, 0, W, H);
  }
  function farbVerlauf(g, h) {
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
        g.beginPath(); g.roundRect(x - boxW / 2, y - hh / 2, boxW, hh, hh * .3); g.fill(); g.stroke();
        g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${fs}px ${SCHRIFT}`;
        zeilen.forEach((z, n) => g.fillText(z, x, y + 1 + (n - (zeilen.length - 1) / 2) * fs * 1.18)); g.textBaseline = "alphabetic"; g.globalAlpha = 1;
      }
      let aF = 0; if (i === ai) aF = vorE ? clamp((UHR - vorE.t - .45) / .3) : 1; else if (e && i === ai - 1) aF = clamp(1 - vorbei / .12); else if (ai < 0 && e && i === TORE.length - 1) aF = clamp(1 - vorbei / .12);
      aF *= boden * clamp((EIN.sicht + 1 - Zr) / 1.5);
      if (i === ai && aF > 0 && EIN.vorlesen && !gesprochen.has(i)) { gesprochen.add(i); cb.sprich?.(tor.frage, tor.frageSprache); }
      if (!EIN.zeigen) aF = 0;
      if (aF > 0) { const fs = clamp(boxW * .3, 10, 72), unten = reiheY - hhR / 2 - 10, ph = fs * 1.5, y0 = Math.max(unten - ph, HOR - ph - 6);
        g.font = `900 ${Math.round(fs)}px ${SCHRIFT}`; const bwF = Math.min(W - 12, Math.max(g.measureText(tor.frage).width + fs * 1.6, fs * 5.5));
        g.globalAlpha = aF; g.fillStyle = "rgba(14,22,62,.94)"; g.strokeStyle = "#a99bff"; g.lineWidth = Math.max(2, fs / 14); g.beginPath(); g.roundRect(mx - bwF / 2, y0, bwF, ph, fs * .42); g.fill(); g.stroke();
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
    // weiches Oval ohne Kanten, damit kein Horizont entsteht
    const hh = (GR - 34) / 2 + 26, ww = W * .66, v = g.createRadialGradient(0, 0, 0, 0, 0, ww); for (const [q, a] of [[0, .88], [.55, .86], [.78, .45], [1, 0]]) v.addColorStop(q, `rgba(10,13,45,${a * schleier})`);
    g.save(); g.translate(CX, 34 + (GR - 34) / 2); g.scale(1, hh / ww); g.fillStyle = v; g.beginPath(); g.arc(0, 0, ww, 0, 7); g.fill(); g.restore();
  }
  function sternbild(boden) {
    const ft = phase === "himmel" ? 99 : fin ? fin.t : -1;
    const u = easeOut(clamp((ft - T_HOCH) / .8)), k = lerp(1, .86, u), dy = lerp(0, -18, u);
    const pos = i => himmelOrt(i, k, dy);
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
    if (ft > T_NAME && bildName) { const a = easeOut(clamp((ft - T_NAME) / .6)); g.globalAlpha = a; g.fillStyle = "#fff"; g.font = `900 26px ${SCHRIFT}`; const br = g.measureText(bildName).width; if (br > W - 40) g.font = `900 ${26 * (W - 40) / br}px ${SCHRIFT}`; g.textAlign = "center";
      const ys = BILD.S.length ? Math.max(...BILD.S.map((_, i) => pos(i)[1])) : 200; g.fillText(bildName, CX, ys + 34 + (1 - a) * 8); g.globalAlpha = 1; }
  }
  const endZ = i => sternZ(i) || "offen";
  function aufsteigende() {
    for (const s of steigt) { const u = (UHR - s.t0) / FLUGZEIT; if (u < 0 || u > 1) continue;
      const e = ease(u), [x1, y1] = himmelOrt(s.i), cx = s.x0 + (s.x0 < CX ? -40 : 40), cy = lerp(y1, s.y0, .35);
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
    if (phase === "abflug" && !nachLetztem() && t >= FLUG + .45) { phase = "warten"; t = 0; seit = UHR; }
    if (phase === "abflug" && nachLetztem() && t >= FLUG) { if (ZIEL === "mini") { phase = "mini"; miniS = miniZeitBei(zb); } else phase = "vorFinale"; t = 0; }
    if (phase === "zoom" && t >= ZOOM) { phase = "fertigZoom"; cb.planet?.(nach); }
    if (phase === "vorFinale" && daten.nurFlug) { if (t > .7) { phase = "aus"; cb.ziel?.(); } }   // 696: Flug zwischendurch – kein Finale, die Reise geht weiter
    else if (phase === "vorFinale" && t >= (von >= 0 && !MIT_MINI && start.modus === "rueck" && !STARTF ? HUEPF : 0)) {
      camZ = camBei(zEnde); LAND = 0; kamera();
      const zr = zEnde + (STARTF || MIT_MINI ? 0 : .3), [x0, y0] = proj(pfadX(zr) + raketeX, zr - camZ, .06);
      fin = { t: 0, x0, y0, camZ, F0: F, rz: zEnde };
      phase = "finale"; t = 0;
      // Sterne, die noch auf der Strecke liegen (ohne Minispiel: gleich beim Abflug), steigen jetzt auf
      WEG.filter(w => !w.fertig).forEach((w, k) => { w.fertig = true; if (w.zustand !== "offen") setTimeout(() => sternSteigt(w.i, x0 + (k % 5 - 2) * 14, y0 - 10), 120 * k); else oben.add(w.i); });
      cb.phase?.("finale");
    }
    if (fin && phase === "finale") { fin.t += dt; if (fin.t >= T_STAT) { phase = "ziel"; cb.ziel?.(); } }
    if (fin && phase === "ziel") fin.t += dt;

    const z = rz();
    camZ = fin ? fin.camZ : camBei(z);
    const insMini = ZIEL === "mini" && phase === "abflug" ? clamp(t / FLUG) : 0;   // Flug ins Minispiel: Blickwinkel und Tore gleiten schon hinein
    const fovM = Math.min(EIN.fov, (H - 62 - HOR) / .752);   // breite, niedrige Bildschirme (iPad): die Rakete bleibt im Bild
    F = phase === "mini" ? (STARTF ? fovM : lerp(300, fovM, glatt(0, 1.2, miniS))) : fin ? lerp(fin.F0, 300, glatt(.3, 1.8, fin.t)) : lerp(300, fovM, glatt(.5, 1, insMini));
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

    let ueber = 0; LAND = 0;
    if (phase === "zoom") { const u = clamp(t / ZOOM); if (RUHIG) ueber = glattU(clamp((u - .12) / .8)); else { LAND = Math.max(1e-4, u); ueber = glatt(.76, 1, u); } }
    if (phase === "fertigZoom") { if (!RUHIG) LAND = 1; ueber = 1; }
    if (phase === "rueck") ueber = 1 - glattU(clamp((t - .3) / (RUECK - .3)));
    const hebtAb = STARTF && phase === "abflug"; if (hebtAb) ueber = 1 - glatt(0, .38, t);
    LI = hebtAb ? von : nach; kamera();
    const bahnA = boden * (LAND > 0 ? 1 - glatt(.22, .66, LAND) : LK ? glatt(.03, .16, LK.u) : 1);
    kulisse(boden);
    g.save();
    if (boden > 0) {
      if (bahnA > 0) weg(z, bahnA); tempoStreifen();
      const dinge = [];
      for (let i = 0; i < N; i++) { const Zr = stationZ(i) - camZ; if ((Zr < .1 && !(LK && i === LI)) || Zr > 40) continue;
        let wackel = null;
        if (i === nach && phase === "warten") { const d = UHR - seit - HINWEIS; if (d > 0) { const zyk = 2.4 + WPAUSE, c = d % zyk, ph = c < 2.4 ? c : c - 2.4; wackel = r => huepf(ph, r); } }
        if (i === von && (phase === "abflug" || ((phase === "mini" || phase === "vorFinale" || phase === "finale") && start.modus === "rueck"))) { const tt = phase === "abflug" ? t : phase === "mini" ? miniS : fin ? fin.t : t; if (tt < HUEPF) wackel = r => huepf(tt, r); }
        dinge.push({ Zr, mal: () => (LK && i === LI ? boden : bahnA) > 0 && planet(i, artVon(i), skalVon(i), wackel, LK && i === LI ? boden : bahnA) }); }
      for (const w of WEG) { if (w.fertig && w.zustand !== "offen") continue; const Zr = w.z - camZ; if (Zr < .45) continue;
        dinge.push({ Zr, mal: () => { const [dx, dh] = sternOrt(w, z), [x, y] = proj(pfadX(w.z) + dx, Zr, dh), k = 1.9 / Zr; g.globalAlpha = 1;
          if (w.zustand === "offen") { const a = flacker(UHR + w.z) * boden; schein(x, y, 12 * k, "255,179,107", .55 * a); funkel(x, y, 6 * k, "#ffd2a6", a); }
          else { schein(x, y, 13 * k, "200,215,255", .5 * boden); funkel(x, y, 7 * k * (1 + .08 * Math.sin(UHR * 5 + w.z)), "#fff", boden); } } }); }
      const rakZeigen = phase === "flug" || phase === "abflug" || phase === "mini";
      if (rakZeigen && !(STARTF && (z - za < .17 || tief(z) < .28))) dinge.push({ Zr: z - camZ + 1e-4, mal: () => {
        const Zr = z - camZ, lane = phase === "mini" ? raketeX : 0, [x, y] = proj(pfadX(z) + lane, Zr, .06); letzteRakete = [x, y];
        const sk = phase === "mini" || nachLetztem() ? 1 : clamp((FLUG - t) / .04), gier = clamp(Math.atan(pfadD(z) * .8), -.6, .6);
        g.save();
        const vonZ = phase === "mini" ? (N ? MZ : null) : von >= 0 ? za : null;
        if (vonZ != null && z - vonZ < 1.6 && !STARTF) { const p = planetGeo(vonZ, GROSS); if (p.Zr > .3) { const kv = kipp(vonZ); g.translate(p.x, p.y0); g.rotate(kv); g.beginPath(); g.rect(-2 * W, -2 * H, 4 * W, 2 * H - p.r * 1.55); g.clip(); g.rotate(-kv); g.translate(-p.x, -p.y0); } }   // taucht hinter der Oberkante auf
        const fe = Object.values(ergebnis).filter(e => !e.ok && UHR - e.t >= 0 && UHR - e.t < .5).pop(), wx = fe ? Math.sin((UHR - fe.t) * 55) * 9 * (1 - (UHR - fe.t) / .5) : 0;
        const rv = LK ? sicht(punktK(z, .06)) : [0, -1, HINTEN]; rakete(x + wx, y, 58 * sk * (STARTF ? glatt(.12, .5, z - za) : 1) * HINTEN / Math.max(.3, LK ? rv[2] : Zr), gier, LK ? clamp(Math.atan2(-rv[1], rv[2]) * 57.3, 8, 40) : 40, lage(z)); g.restore(); } });
      dinge.sort((a, b) => b.Zr - a.Zr).forEach(d => d.mal());
      if (MIT_MINI && (phase === "mini" || phase === "vorFinale" || (fin && fin.t < 1))) tore(boden);
      if (insMini > .5) tore(boden * glatt(.5, 1, insMini));
      // Sterne auf der Strecke steigen auf, sobald die Rakete vorbei ist
      if (phase === "flug" || phase === "abflug" || phase === "mini") for (const w of WEG) if (!w.fertig && z >= w.z) { w.fertig = true; const [x, y] = letzteRakete; if (w.zustand === "offen") oben.add(w.i); else sternSteigt(w.i, x, y); }
    }
    g.restore();
    if (!LK) sternbild(boden);
    daempfe(dt);
    aufsteigende();
    if (phase === "mini" || (phase === "vorFinale" && MIT_MINI)) miniKopf(letzteRakete[0], letzteRakete[1]);
    // Finale: aus der Bewegung in einem Bogen zum Sternbild
    if (fin && fin.t < 2.1 && MITTE >= 0) { const u = clamp(fin.t / 2.0), [mx, my] = himmelOrt(MITTE), e2 = u * u * (3 - 2 * u) * .25 + u * u * .75, cx = fin.x0, cy = lerp(fin.y0, my, .55);
      const x = (1 - e2) ** 2 * fin.x0 + 2 * (1 - e2) * e2 * cx + e2 * e2 * mx, y = (1 - e2) ** 2 * fin.y0 + 2 * (1 - e2) * e2 * cy + e2 * e2 * my;
      const dx = 2 * (1 - e2) * (cx - fin.x0) + 2 * e2 * (mx - cx), dy = 2 * (1 - e2) * (cy - fin.y0) + 2 * e2 * (my - cy);
      rakete(x, y, lerp(58, 0, Math.pow(e2, 2.2)), lerp(0, Math.atan2(dx, -dy) * .6, clamp(u * 2)), lerp(40, 68, e2)); }
    if (fin && MITTE >= 0 && fin.t > 1.95) { const [mx, my] = himmelOrt(MITTE); blitz(mx, my, (fin.t - 1.95) / .7); }
    if (ueber > 0) { g.globalAlpha = ueber; farbFlaeche(nach < N && phase !== "rueck" && !hebtAb ? stationen[nach].h : von >= 0 ? stationen[von].h : 220); g.globalAlpha = 1; }
  }
  camZ = camBei(rz());
  const nebel = nebelStarten(cv);
  let vorher = performance.now(), id = 0, letztePhase = null;
  const schleife = jetzt => { if (!lauf) return; const dt = Math.min(.05, (jetzt - vorher) / 1000); if (miss(jetzt - vorher)) groesse(); vorher = jetzt; bild(dt);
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
    stop() { lauf = false; nebel.stop(); cancelAnimationFrame(id); removeEventListener("resize", groesse); cv.removeEventListener("contextrestored", groesse); removeEventListener("keydown", taste);
      cv.removeEventListener("pointerdown", runter); cv.removeEventListener("pointermove", bewegt); cv.removeEventListener("pointerup", hoch); },
    setzeBildName(n) { bildName = n; },   // auf der Karte umbenannt
    antippen() { if (phase === "warten") { phase = "zoom"; t = 0; } },
    /** 605: Lage der Station, an der die Rakete hielt, und der untere Rand des Himmels (dort beginnt die Bahn) – in Bildpunkten der Leinwand (für die Anleitung) */
    ort() { if (nach >= N) return null; const p = planetGeo(stationZ(nach), GROSS); return { x: p.x * S, y: p.y * S, r: p.r * S, hor: (GR + 24) * S }; },
    /** Minispiel überspringen: offene Tore bleiben offen, weiter zum Finale */
    ueberspringen() { if (phase === "mini") { phase = "vorFinale"; t = 0; } },
    setzeEinst(e) { Object.assign(EIN, e); if (e.vorlesen) { const ai = TORE.findIndex((_, i) => !ergebnis[i]); if (ai >= 0) gesprochen.delete(ai); } },
    bahn(j) { raketeBahn = clamp(j, 0, 2); },   // für Tests
    zustand: () => ({ phase, t, nach, von, miniS, tor: TORE.findIndex((_, i) => !ergebnis[i]), tore: TORE.length, oben: [...oben], fin: fin?.t ?? null, bildName }),
    optik: () => ({ ...KUL, ruhig: RUHIG, nebel: nebel.da(), kameraZ: camZ + (LK ? LK.E[2] : 0), landet: LAND, grenze: GR }),   // für Tests
    toreDaten: () => TORE.map(x => ({ key: x.key, z: x.z, ok: x.ok })),
  };
}
