// 724 Was sich die Weltraumkatze auf ihren Planeten baut: Gebäude mit Ohren und Gesicht, Statuen, Kratzbäume, Näpfe, Pfoten. Jede Welt baut in ihren eigenen Farben.
// Gesichter schauen schräg nach oben, damit man sie auch sieht, wenn man von oben auf den Planeten blickt.
import { f } from "./netz.js";
const PI = Math.PI, WEISS = [250, 250, 255], ROSA = "#ff8fa8", DUNKEL = "#2a1a52";
/** Katzenkopf: Mitte x/y/z, Halbmesser r, c = Farbe, kipp = so weit schaut er nach oben, steinern = Statue ohne bunte Teile */
function kopf(n, P, { x = 0, y = 0, z = 0, r = .25, c, kipp = .8, ry = 0, steinern = false, glas = 0 }) {
  n.mit({ x, y, z, ry }, n => n.mit({ rx: -kipp, s: r }, n => {
    n.kugel(0, 0, 0, 1, f(c), { n: 12, flach: .88, gl: glas });
    for (const s of [-1, 1]) {
      n.mit({ x: s * .58, y: .5, rz: -s * .3 }, n => { n.dreh([[.44, 0], [0, .92]], 4, f(c, .04), { eckig: true }); if (!steinern) n.mit({ z: .17, y: .04, s: .68 }, n => n.dreh([[.42, 0], [0, .9]], 4, f(ROSA), { eckig: true })); });
      n.kugel(s * .38, .12, .82, .23, f(steinern ? P.akzent : P.licht), { n: 7, gl: 1, flach: 1.15 }); if (!steinern) n.box(s * .38, -.06, 1.02, .09, .36, .05, f(DUNKEL));
      n.kugel(s * .15, -.28, .84, .2, steinern ? f(c, .12) : WEISS, { n: 6 }); for (const d of [-1, 1]) n.mit({ x: s * .3, y: -.24 + d * .07, z: .9, rz: d * s * .14 }, n => n.box(s * .42, 0, 0, .74, .045, .045, steinern ? f(c, .25) : WEISS));
      n.schein([s * .38, .12, 1], .45, steinern ? P.akzent : P.licht, .4);
    }
    n.kugel(0, -.14, 1, .1, f(steinern ? c : ROSA, steinern ? -.2 : 0), { n: 5 });
  }));
}
/** Schwanz: eine Kette dicker werdender Glieder entlang der Punkte L */
const schwanz = (n, L, r, c, spitze) => L.forEach(([x, y, z], i) => n.kugel(x, y, z, r * (1 - .25 * i / L.length), i > L.length - 3 ? spitze : c, { n: 6 }));
const pfote = (n, male) => { male(0, .12, .2, 1.15); for (const [x, z] of [[-.27, -.1], [-.1, -.25], [.1, -.25], [.27, -.1]]) male(x, z, .1, 1); };
const tuer = (n, P, z, b = .14, h = .2) => { n.box(0, 0, z, b, h, .03, f(DUNKEL)); n.box(0, 0, z + .01, b * .7, h * .8, .03, f(P.licht), .8); };

export const KATZENBAU = {
  /** runder Turm mit Katzenkopf als Dach, der Schwanz ringelt sich am Turm herunter */
  katzenturm(n, P) { n.rohr(.25, .19, 0, .62, 12, f(P.wand)); n.rohr(.27, .27, .6, .68, 12, f(P.akzent)); tuer(n, P, .225); for (const s of [-1, 1]) { n.box(s * .2, .3, .06, .03, .13, .1, f(P.licht), 1); } kopf(n, P, { y: .86, r: .31, c: P.dach }); schwanz(n, [[0, .62, -.28], [.05, .5, -.33], [.13, .39, -.31], [.22, .31, -.24], [.3, .29, -.13], [.34, .34, -.02], [.34, .42, .05]], .06, f(P.dach), WEISS); },
  /** Burg: die Zinnentürme sind Ohren, das Tor ist das Maul */
  katzenburg(n, P) { n.box(0, 0, 0, .74, .34, .5, f(P.wand)); for (const s of [-1, 1]) for (const z of [-.2, .2]) { n.rohr(.14, .12, 0, .48, 8, f(P.wand, .06), { x: s * .36, z }); n.mit({ x: s * .36, y: .47, z }, n => { n.dreh([[.17, 0], [0, .34]], 4, f(P.dach), { eckig: true }); }); n.box(s * .36, .26, z * 1.62, .06, .1, .03, f(P.licht), 1); } kopf(n, P, { y: .44, z: .04, r: .3, c: P.akzent, kipp: .85 }); tuer(n, P, .25, .2, .2); },
  /** große sitzende Katze aus Stein, wie ein Denkmal */
  katzenstatue(n, P) { const c = P.wand, a = f(c, -.04); n.box(0, 0, 0, .56, .1, .5, f(c, -.15)); n.dreh([[.24, .1], [.25, .22], [.17, .48], [.12, .62]], 10, a, { z: -.05 }); for (const s of [-1, 1]) { n.rohr(.06, .055, .1, .44, 6, f(c, .2), { x: s * .1, z: .14 }); n.kugel(s * .1, .13, .2, .07, f(c, .25), { n: 6 }); n.kugel(s * .19, .2, -.02, .12, f(c, .05), { n: 7 }); } n.reif(.13, .03, f(P.akzent), { y: .6, n: 10, k: 4, gl: .5 }); kopf(n, P, { y: .78, z: .02, r: .26, c, steinern: true, kipp: .7 }); schwanz(n, [[.16, .15, -.24], [.27, .15, -.14], [.3, .15, 0], [.27, .16, .12], [.2, .17, .2]], .055, f(c, .15), f(c, .3)); },
  /** Kuppel aus Glas mit Ohren und Schnurrhaar-Antennen */
  katzenkuppel(n, P) { n.rohr(.42, .4, 0, .1, 14, f(P.wand, -.2)); for (let i = 0; i < 6; i++) { const w = i * PI / 3 + .3; n.kugel(Math.cos(w) * .41, .06, Math.sin(w) * .41, .035, f(P.licht), { n: 5, gl: 1 }); } n.kugel(0, .08, 0, .37, f(P.luft, .15), { n: 14, von: 0, gl: .2 }); for (const s of [-1, 1]) { n.mit({ x: s * .22, y: .3, rz: -s * .42 }, n => { n.dreh([[.15, 0], [0, .32]], 4, f(P.wand), { eckig: true }); n.mit({ z: .055, y: .02, s: .68 }, n => n.dreh([[.15, 0], [0, .32]], 4, f(P.dach), { eckig: true })); }); n.kugel(s * .13, .29, .25, .07, f(P.licht), { n: 7, gl: 1 }); n.box(s * .13, .25, .31, .025, .09, .03, f(DUNKEL)); for (const d of [0, 1]) n.mit({ x: s * .15, y: .17 + d * .05, z: .33, rz: s * (d * .3 - .1) }, n => n.box(s * .17, 0, 0, .28, .016, .016, WEISS)); n.schein([s * .13, .29, .32], .16, P.licht, .5); } n.kugel(0, .2, .35, .04, f(ROSA), { n: 5 }); },
  /** Kratzbaum so hoch wie ein Haus, ganz oben liegt ein Kätzchen */
  kratzturm(n, P) { const sisal = (x, y0, y1) => { for (let y = y0, i = 0; y < y1 - .01; y += .08, i++) n.rohr(.07, .07, y, Math.min(y1, y + .08), 8, f("#e8c592", i % 2 * -.16), { x }); }; n.rohr(.34, .34, 0, .07, 10, f(P.dach)); sisal(-.12, .07, .4); sisal(.14, .07, .68); n.rohr(.24, .24, .4, .46, 10, f(P.akzent), { x: -.12 }); n.box(-.14, .46, 0, .28, .22, .26, f(P.wand)); n.kugel(-.14, .57, .13, .075, f(DUNKEL), { n: 8, flach: 1 }); n.rohr(.26, .26, .68, .74, 10, f(P.dach, .15), { x: .12 }); n.kugel(.12, .83, -.03, .15, f(P.akzent), { n: 9, flach: .75 }); kopf(n, P, { x: .12, y: .93, z: .1, r: .16, c: P.akzent, kipp: .8 }); n.rohr(.008, .008, .2, .4, 4, WEISS, { x: -.32 }); n.kugel(-.32, .18, 0, .06, f(P.licht), { n: 6, gl: .5 }); },
  /** Futternapf mit Fisch */
  napf(n, P) { n.dreh([[.42, 0], [.34, .26], [.29, .26], [.27, .17]], 14, (i) => f(P.dach, i === 1 ? .25 : 0), { zu: false }); n.rohr(.28, .28, 0, .19, 12, f("#9a5f3e")); for (let i = 0; i < 9; i++) { const w = i * 2.4, r = .05 + i * .021; n.kugel(Math.cos(w) * r, .2, Math.sin(w) * r, .06, f("#b97547", i % 3 * .12), { n: 5 }); } n.mit({ y: .36, z: -.04, rz: .75, rx: -.3 }, n => { n.kugel(0, 0, 0, .2, f(P.akzent), { n: 9, flach: .55 }); for (const d of [-.015, .015]) n.tri([-.15, 0, d], [-.36, .15, d], [-.36, -.13, d], f(P.akzent, -.2)); n.kugel(.11, .04, .1, .03, f(DUNKEL), { n: 5 }); }); n.mit({ z: .385, y: .13, rx: -.25 }, n => pfote(n, (x, y, r) => n.kugel(x * .32, -y * .32, 0, r * .32, WEISS, { n: 6, flach: 1 }))); },
  /** Katze macht einen Buckel: ein Bogen, unter dem man hindurchgehen kann */
  katzenbogen(n, P) { const c = f(P.akzent), d = f(P.akzent, -.18); for (let i = 0; i <= 8; i++) { const w = PI * (.1 + .8 * i / 8); n.kugel(-Math.cos(w) * .36, .22 + Math.sin(w) * .36, 0, .13 + .03 * Math.sin(w), i % 2 ? d : c, { n: 8 }); } for (const x of [-.36, .36]) for (const z of [-.08, .08]) { n.rohr(.06, .055, 0, .32, 6, c, { x, z }); n.kugel(x + .03, .04, z, .07, WEISS, { n: 5 }); } kopf(n, P, { x: .5, y: .46, r: .19, c: P.akzent, ry: -PI / 2 + .5, kipp: .4 }); schwanz(n, [[-.44, .4, 0], [-.52, .5, 0], [-.55, .61, 0], [-.53, .72, 0], [-.47, .81, 0], [-.4, .87, 0]], .06, c, WEISS); },
  // flach auf dem Boden
  /** Teich, Lavabecken, Krater oder Leuchtfeld in Form einer Pfote */
  pfotensee(n, P) { const [c, gl] = P.netz ? [f(P.akzent), .9] : P.lava ? [f(P.licht, -.1), .95] : P.see || P.insel ? [f(P.wasser, .08), .12] : [f(P.boden[0], -.3), 0], rand = P.netz || P.lava ? f(P.fels, -.2) : f(P.boden[2], .2); pfote(n, (x, z, r, b) => n.mit({ x: x * 1.35, z: z * 1.35 }, n => { n.dreh([[r * 1.35 * b, 0], [r * 1.18 * b, .03], [r * 1.02 * b, .022]], 12, rand, { zu: false }); n.rohr(r * 1.06 * b, r * 1.06 * b, 0, .024, 12, c, { gl }); })); if (gl > .5) n.schein([0, .03, 0], .5, P.netz ? P.akzent : P.licht, .4); },
  // Kleinkram
  pfotchen(n, P) { const c = f(P.akzent, .1); pfote(n, (x, z, r, b) => n.kugel(x, 0, z, r * b, c, { n: 7, von: 0, flach: .45, gl: .15 })); },
  fischfahne(n, P) { n.rohr(.025, .02, 0, .8, 5, WEISS); n.mit({ x: .2, y: .64 }, n => { n.kugel(0, 0, 0, .17, f(P.dach), { n: 8, flach: .62 }); for (const d of [-.012, .012]) n.tri([.12, 0, d], [.32, .13, d], [.32, -.11, d], f(P.akzent)); n.kugel(-.09, .03, .09, .028, WEISS, { n: 5 }); }); },
  katzenkopf(n, P) { n.rohr(.05, .05, 0, .22, 6, f(P.stamm)); kopf(n, P, { y: .4, r: .24, c: P.akzent, kipp: .8 }); },
};
