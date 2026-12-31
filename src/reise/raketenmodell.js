// 716: aus buehne.js herausgelöst – dieselbe Rakete fliegt auch im Schlussbild der Spiele (raketenschluss.js)
const rad = d => d * Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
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

/** Rakete von hinten an der Stelle sx, sy; laenge in Punkten, neigGrad = Blick von oben, gier = Kurve, basis = eigene Achsen (Flugbühne) */
export function malRakete(g, sx, sy, laenge, gier, neigGrad, basis) {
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
