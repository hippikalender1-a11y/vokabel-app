// 698 Themen der kleinen Welten: Farben und was darauf wächst
import { hex } from "./rauschen.js";
const clamp = v => Math.max(0, Math.min(1, v));
// see = so hoch steht das Wasser (Meere, kleinere Werte = Seen, bei der Wüste nur Oasen), fluss = Breite der Flüsse, lava = darin fließt Lava (713)
// ── Themen: Farben und was darauf wächst. n = Natur, b = Bauten, w = Wahrzeichen (kommt mit etwa 70 Wörtern) ──
const P0 = { schnee: "#ffffff", stamm: "#8a5a44", licht: "#ffe27a", wasser: "#3aa8ff" };
export const THEMEN = {
  wiese: { luft: "#a8e4ff", boden: ["#2f9a62", "#58c677", "#a9e58a"], see: .44, fluss: .042, natur: "#2fae62", fels: "#8f97c9", wand: "#fff1dc", dach: "#f0604f", akzent: "#ffb43c", bluete: "#ff8fb4", flach: ["see", "blumen"], n: ["huegel", "baum", "berg", "baum", "tanne", "fels"], b: ["haus", "haeuschen", "windrad"], w: "burg" },
  winter: { luft: "#c9e6ff", boden: ["#8fb4ec", "#d3e5ff", "#ffffff"], wasser: "#5aa6f0", see: .37, fluss: .042, natur: "#2f8f86", schneit: 1, fels: "#7d93d6", wand: "#ffe9d2", dach: "#d9536f", akzent: "#7fd8ff", flach: ["see"], n: ["tanne", "berg", "tanne", "fels", "berg"], b: ["iglu", "schneemann", "haus"], w: "turm" },
  wueste: { luft: "#ffd3a0", boden: ["#c96a3a", "#eda04f", "#ffd58a"], natur: "#3aa877", fels: "#c8643f", wand: "#ffd896", dach: "#d9486a", akzent: "#ff6f9a", licht: "#fff0a0", wasser: "#35c4c9", see: .17, flach: ["krater", "see"], n: ["saeule", "kaktus", "bogen", "fels", "palme", "kaktus"], b: ["zelt", "haeuschen", "zelt"], w: "pyramide" },
  vulkan: { luft: "#ff9f7a", boden: ["#3a1f4a", "#5c2f5f", "#8a4470"], natur: "#8a3f7a", fels: "#7a4a7c", wand: "#d9a3a8", dach: "#ff7a4a", akzent: "#ff9a3c", licht: "#ffc23c", fluss: .034, lava: 1, flach: ["lava", "krater"], n: ["vulkan", "fels", "kristall", "saeule", "fels"], b: ["turm", "haeuschen", "kuppel"], w: "vulkan" },
  meer: { luft: "#9ff5ff", boden: ["#0e7fb4", "#1fa9cf", "#6fe0e0"], insel: "#ffe6a8", natur: "#2fbf7a", fels: "#7c8fd0", wand: "#fff4e2", dach: "#ff5f6a", akzent: "#ffc24a", flach: [], n: ["palme", "fels", "palme", "huegel"], b: ["haeuschen", "haus", "haeuschen"], w: "leucht" },
  mond: { luft: "#cfc6ff", boden: ["#7a6fc0", "#a79be0", "#d9d0ff"], natur: "#8f86cf", fels: "#8a80cc", wand: "#e8e6ff", dach: "#ff7a90", akzent: "#5ff0e0", licht: "#ffe58a", flach: ["krater", "krater"], n: ["fels", "berg", "fels"], b: ["kuppel", "schuessel", "kuppel"], w: "rakete" },
  zauber: { luft: "#d3a8ff", boden: ["#3c2a86", "#5b45b8", "#8f73e6"], natur: "#2fc6a8", bluete: "#fff0a0", fels: "#6a5bc0", wand: "#ffe9f4", dach: "#e0518c", akzent: "#ff8ac2", wasser: "#48e0d8", see: .34, fluss: .03, flach: ["see", "blumen"], n: ["pilz", "baum", "kristall", "pilz", "huegel"], b: ["pilzhaus", "pilzhaus", "haeuschen"], w: "turm" },
  bonbon: { luft: "#ffd0ea", boden: ["#f07fb0", "#ffa9cb", "#ffe0ee"], natur: "#7fdcc0", bluete: "#ffffff", fels: "#c79bff", wand: "#fff0d6", dach: "#ff7fa8", akzent: "#ff5f8f", wasser: "#8fd8ff", see: .34, fluss: .032, stamm: "#c98a6a", flach: ["see", "blumen"], n: ["lolli", "baum", "lolli", "huegel"], b: ["haeuschen", "haus", "lolli"], w: "torte" },
  hightech: { luft: "#7ff5ff", boden: ["#141a4e", "#23307e", "#3a50b4"], netz: "#2ff0e6", natur: "#2fa8c8", fels: "#4a5ab8", wand: "#8f9bea", dach: "#ff5fc4", akzent: "#2ff0e6", licht: "#fff0a0", flach: ["landeplatz"], n: ["neonturm", "kristall", "schwebe"], b: ["portal", "reaktor", "roboter", "schwebe"], w: "aufzug" },
  kolonie: { luft: "#ffb8a0", boden: ["#8a3f4a", "#c4614f", "#eb9a68"], natur: "#c87a5a", fels: "#b0584f", wand: "#eef0ff", dach: "#ff9a4a", akzent: "#4fe8ff", licht: "#ffe58a", flach: ["krater", "landeplatz"], n: ["fels", "berg", "bogen", "fels"], b: ["kuppel", "roboter", "schuessel", "reaktor"], w: "rakete" },
  stadt: { luft: "#9ab8ff", boden: ["#1f2a6e", "#33429a", "#5468c8"], natur: "#2fa88a", fels: "#5a66b8", wand: "#6f7fd9", dach: "#ff7ac0", akzent: "#4ff0e0", wasser: "#2f7fe0", see: .33, fluss: .038, flach: ["see"], n: ["baum", "huegel", "baum"], b: ["hochhaus", "kuppel", "hochhaus"], w: "hochhaus" },
  katzen: { luft: "#ffe0b0", boden: ["#e08a4a", "#ffb86a", "#ffe0a8"], natur: "#5fc48a", bluete: "#ffffff", fels: "#d9956a", wand: "#ffb45a", dach: "#ff7f8f", akzent: "#6fd0ff", wasser: "#4bb8ff", see: .34, fluss: .03, flach: ["blumen"], n: ["knaeuel", "baum", "fels", "knaeuel"], b: ["katzenhaus", "haeuschen", "katzenhaus"], w: "katzenhaus" },
};
/** Farbton aller Farben eines Themas verschieben – aus einem Thema werden mehrere stimmige Farbwelten */
function dreheFarbe(s, d) {
  const [r, g, b] = hex(s).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, c = M - m; if (c < .04) return s;
  let h = M === r ? (g - b) / c % 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4; h = (h * 60 + d + 720) % 360;
  const S = c / (1 - Math.abs(2 * l - 1) + 1e-6), a = S * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(clamp(l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, "0"); };
  return "#" + f(0) + f(8) + f(4);
}
export function palette(thema, ton = 0) {
  const T = { ...P0, ...THEMEN[thema] }, P = {};
  for (const k in T) P[k] = !ton || k === "licht" || k === "schnee" ? T[k] : k === "boden" ? T[k].map(q => dreheFarbe(q, ton)) : typeof T[k] === "string" && T[k][0] === "#" ? dreheFarbe(T[k], ton) : T[k];
  return P;
}
