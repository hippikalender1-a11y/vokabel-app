// 698 Zufall, Farben mischen und Rauschen für die kleinen Welten; der Zeichner (maler.js) rechnet dasselbe Rauschen auf der Grafikkarte
const lerp = (a, b, u) => a + (b - a) * u;
export const rng = s => { let x = (s * 2654435761 >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
export const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const PERM = (() => { const z = rng(4711), p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i; i--) { const j = Math.floor(z() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return Uint8Array.from([...p, ...p]); })();
const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); }, f5 = t => t * t * t * (t * (t * 6 - 15) + 10);
function rausch(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const a = X & 255, b = Y & 255, c = Z & 255, u = f5(x), v = f5(y), w = f5(z), P = PERM, A = P[a] + b, AA = P[A] + c, AB = P[A + 1] + c, B = P[a + 1] + b, BA = P[B] + c, BB = P[B + 1] + c;
  return lerp(lerp(lerp(gr(P[AA], x, y, z), gr(P[BA], x - 1, y, z), u), lerp(gr(P[AB], x, y - 1, z), gr(P[BB], x - 1, y - 1, z), u), v), lerp(lerp(gr(P[AA + 1], x, y, z - 1), gr(P[BA + 1], x - 1, y, z - 1), u), lerp(gr(P[AB + 1], x, y - 1, z - 1), gr(P[BB + 1], x - 1, y - 1, z - 1), u), v), w); }
// 713 Flüsse: schmale Bänder entlang einer Nulllinie des Rauschens; im Hochland (h groß) versiegen sie. Der Zeichner (maler.js) rechnet dasselbe.
export const FLUSS = { f: 1.9, x: 17.3, y: 4.1, z: 9.7 };
const stufe = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** true = hier fließt etwas (mit etwas Ufer). p schon verschoben, h = Höhe des Bodens, breit = P.fluss */
export const imFluss = ([x, y, z], h, breit) => { if (!breit) return false; const b = breit * (1 - stufe(.5, .72, h)); return b > .001 && Math.abs(fbm(x * FLUSS.f + FLUSS.x, y * FLUSS.f + FLUSS.y, z * FLUSS.f + FLUSS.z, 3)) < b * 1.35; };
export const fbm = (x, y, z, n = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < n; i++) { s += a * rausch(x * f, y * f, z * f); a *= .5; f *= 2.03; } return s; };
