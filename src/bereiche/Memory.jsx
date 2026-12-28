import { useEffect, useMemo, useState } from "react";
import { FELLE, kopfMalen } from "../reise/weltraumkatze.js";
import { licht, machSterne, sterneMalen } from "../reise/spielbau.js";
import { nach } from "../reise/strombild.js";
import { Rund } from "../reise/Knoepfe.jsx";
import { KleineKatze } from "./Funkspruch.jsx";
import { memorySpalten, mitHinweis } from "../quiz.jsx";

// 696 Memory in zwei Gestaltungen, die sich von Runde zu Runde abwechseln (Wahl des Nutzers):
//  fenster: Wand der Raumstation, vor jedem Fenster ein Rollo mit Pfote; ein gefundenes Paar = aus beiden Fenstern schaut dieselbe Katze heraus
//  mond:    auf der Rückseite sitzt eine Katze vor dem Mond; ein gefundenes Paar = dort wird es Morgen, und die Katze lacht
// Gemalt wird einmal je Bild (KARTEN), bewegt nur über CSS.
const KB = 108, KH = 124, D = 3, PI = Math.PI;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const funkel = (g, x, y, r, a = 1) => { g.save(); g.globalAlpha *= a; licht(g, x, y, r * 1.6, "255,240,210", .5); g.fillStyle = "#fff"; g.beginPath(); for (let k = 0; k < 8; k++) { const w = k * PI / 4 - PI / 2, q = k % 2 ? r * .18 : r; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.fill(); g.restore(); };
const kante = (g, a) => { g.save(); rr(g, 0, 0, KB, KH, 18); g.clip(); g.lineWidth = 3; g.strokeStyle = nach(g, 0, 0, 0, KH, [0, `rgba(255,255,255,${a})`], [.35, "rgba(255,255,255,.06)"], [1, "rgba(0,0,0,.18)"]); rr(g, 0, 0, KB, KH, 18); g.stroke(); g.restore(); };
const pfote = (g, x, y, s, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y + s * .35, s * .62, s * .5, 0, 0, 7); g.fill(); for (const [a, b, r] of [[-.72, -.2, .24], [-.26, -.58, .27], [.26, -.58, .27], [.72, -.2, .24]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, r * s, r * s * 1.2, a * .4, 0, 7); g.fill(); } };
const huegel = (g, y, a, p, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, KH); for (let x = 0; x <= KB; x += 3) g.lineTo(x, y - Math.sin(x / KB * 3.4 + p) * a); g.lineTo(KB, KH); g.fill(); };
const sitzt = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = f; g.beginPath(); g.moveTo(-11, 0); g.bezierCurveTo(-14, -12, -9, -21, -5, -25); g.bezierCurveTo(-12, -29, -11, -36, -9.5, -43); g.quadraticCurveTo(-6, -41, -4, -38.5); g.quadraticCurveTo(0, -39.6, 4, -38.5); g.quadraticCurveTo(6, -41, 9.5, -43); g.bezierCurveTo(11, -36, 12, -29, 5, -25); g.bezierCurveTo(9, -21, 14, -12, 11, 0); g.fill(); g.strokeStyle = f; g.lineWidth = 4.6; g.lineCap = "round"; g.beginPath(); g.moveTo(9, -2.5); g.bezierCurveTo(22, 0, 25, -8, 20, -15); g.stroke(); g.restore(); };
const TAG = [["#8ff0dd", "#36c5bd", "#2aa39d", "#1d8480"], ["#ffc9dc", "#ff8fb4", "#ef6f9c", "#d65385"], ["#fff0b8", "#ffc566", "#f3a03c", "#dc7f22"], ["#d9d0ff", "#a48cf6", "#8468e0", "#694bc6"]];   // je Katze ein Farbton
const KARTEN = {
  fenster: {
    rahmen(g) { g.save(); g.shadowColor = "rgba(40,30,110,.55)"; g.shadowBlur = 5 * D; g.shadowOffsetY = 2 * D; g.fillStyle = nach(g, 0, 0, 0, KH, [0, "#ffffff"], [.5, "#cfc9f2"], [1, "#9a92cf"]); rr(g, 2, 1, KB - 4, KH - 6, 24); g.fill(); g.restore(); g.fillStyle = nach(g, 0, 0, 0, KH, [0, "#8e86c6"], [1, "#efeaff"]); rr(g, 7, 6, KB - 14, KH - 16, 19); g.fill(); },
    zu(g) { g.fillStyle = nach(g, 0, 0, 0, KH, [0, "#7b6bea"], [.5, "#5a48c8"], [1, "#3f2f9f"]); g.fillRect(0, 0, KB, KH); for (let y = 0; y < KH; y += 13) { g.fillStyle = nach(g, 0, y, 0, y + 13, [0, "rgba(255,255,255,.2)"], [.25, "rgba(255,255,255,.03)"], [.8, "rgba(20,8,90,.02)"], [1, "rgba(20,8,90,.42)"]); g.fillRect(0, y, KB, 13); }
      licht(g, KB / 2, KH / 2, 52, "170,150,255", .6); pfote(g, KB / 2, KH / 2 + 3, 28, "rgba(30,14,110,.35)"); pfote(g, KB / 2, KH / 2, 28, "#ded6ff"); g.fillStyle = nach(g, 0, 0, KB, KH, [0, "rgba(255,255,255,.26)"], [.42, "rgba(255,255,255,.02)"], [1, "rgba(255,255,255,0)"]); g.fillRect(0, 0, KB, KH); },
    auf(g) { g.fillStyle = nach(g, 0, 0, 0, KH, [0, "#fffdf2"], [1, "#ffe3a6"]); g.fillRect(0, 0, KB, KH); g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(54, 0); g.lineTo(12, KH); g.lineTo(0, KH); g.fill(); },
    da(g, f) { const [a, b] = TAG[f]; g.fillStyle = nach(g, 0, 0, 0, KH, [0, a], [1, b]); g.fillRect(0, 0, KB, KH); licht(g, KB / 2, 50, 66, "255,255,235", .8); g.save(); g.translate(KB / 2, 58); kopfMalen(g, 41, FELLE[f], { freut: true, blick: [0, 0], t: 1 }); g.restore(); g.fillStyle = "rgba(255,255,255,.96)"; g.fillRect(0, KH - 41, KB, 41); },
  },
  mond: {
    zu(g) { let s = 21; const zz = () => (s = s * 16807 % 2147483647) / 2147483647; rr(g, 0, 0, KB, KH, 18); g.save(); g.clip(); g.fillStyle = nach(g, 0, 0, 0, KH, [0, "#140f52"], [.45, "#3b2a9c"], [.78, "#a050c4"], [1, "#e07ab0"]); g.fillRect(0, 0, KB, KH);
      for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(240,240,255,${.25 + .75 * zz() ** 2})`; g.beginPath(); g.arc(zz() * KB, zz() * KH * .6, .4 + zz() ** 3 * 1.1, 0, 7); g.fill(); } licht(g, KB * .55, 46, 74, "255,225,190", .75);
      const v = g.createRadialGradient(KB * .55 - 9, 36, 2, KB * .55, 46, 29); v.addColorStop(0, "#fffdf0"); v.addColorStop(.6, "#ffeebf"); v.addColorStop(1, "#f7c98e"); g.fillStyle = v; g.beginPath(); g.arc(KB * .55, 46, 27, 0, 7); g.fill(); g.fillStyle = "rgba(226,170,120,.35)"; for (const [a, b, c] of [[.44, 40, 5], [.64, 56, 6.5], [.62, 34, 3.4], [.5, 60, 3]]) { g.beginPath(); g.arc(KB * a, b, c, 0, 7); g.fill(); }
      g.fillStyle = "rgba(255,255,255,.2)"; for (const [x, y, w] of [[12, 66, 34], [74, 28, 40], [66, 74, 46]]) { rr(g, x, y, w, 5, 2.5); g.fill(); } huegel(g, KH - 34, 7, 2.6, "#6a3aa8"); huegel(g, KH - 20, 7, .2, "#2f1c78"); sitzt(g, KB * .5, KH - 23, .98, "#170d4c"); huegel(g, KH - 8, 5, 3.4, "#1b1059"); funkel(g, 17, 20, 7); funkel(g, KB - 13, 82, 4.5, .8); g.restore(); kante(g, .5); },
    auf(g) { rr(g, 0, 0, KB, KH, 18); g.save(); g.clip(); g.fillStyle = nach(g, 0, 0, 0, KH, [0, "#ffffff"], [1, "#dcd8ff"]); g.fillRect(0, 0, KB, KH); g.globalAlpha = .55; huegel(g, KH - 14, 6, .4, "#c4bcf7"); g.restore(); kante(g, .9); },
    da(g, f) { const [a, b, c, d] = TAG[(f + 2) % 4]; rr(g, 0, 0, KB, KH, 18); g.save(); g.clip(); g.fillStyle = nach(g, 0, 0, 0, KH, [0, a], [1, b]); g.fillRect(0, 0, KB, KH); licht(g, KB / 2, 80, 72, "255,255,255", .8); huegel(g, KH - 25, 7, 2.6, c); g.save(); g.translate(KB / 2, KH - 31); kopfMalen(g, 25, FELLE[f], { freut: true, blick: [0, 0], t: 1 }); g.restore(); huegel(g, KH - 9, 3, .2, d); g.restore(); kante(g, .9); },
  },
};
const lager = new Map();
/** Bild einer Karte als CSS-Wert, einmal gemalt */
function bild(stil, was, f = 0) {
  const k = `${stil}/${was}/${f}`; if (lager.has(k)) return lager.get(k); const c = document.createElement("canvas"); c.width = KB * D; c.height = KH * D; const g = c.getContext("2d"); g.scale(D, D); KARTEN[stil][was](g, f);
  const u = `url(${c.toDataURL("image/png")})`; lager.set(k, u); return u;
}
function himmel(cv, stil) {
  if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!W) return; cv.width = W * d; cv.height = H * d; const g = cv.getContext("2d"); g.scale(d, d);
  g.fillStyle = stil === "mond" ? nach(g, 0, 0, 0, H, [0, "#0d0a3e"], [.55, "#33238a"], [.85, "#7a3fa8"], [1, "#b05aa8"]) : nach(g, 0, 0, 0, H, [0, "#0c0a38"], [1, "#2a1e78"]); g.fillRect(0, 0, W, H); if (stil === "mond") licht(g, W * .8, 90, 220, "255,200,170", .22); else licht(g, W * .1, H * .4, 300, "110,80,250", .35); sterneMalen(g, W, H * .85, machSterne(100), 1); g.globalAlpha = 1;
  const [a, b] = stil === "mond" ? ["#3a2288", "#1b1059"] : ["#5b45b4", "#2a1a72"]; g.fillStyle = nach(g, 0, H - 80, 0, H, [0, a], [1, b]); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, H - 42 - Math.sin(x / W * 3 + .5) * 13); g.lineTo(W, H); g.fill();
}
let stift = null;
/** größte Schrift, mit der der Text (Umbruch an Leerzeichen) in b × h passt */
function schrift(text, b, h, max) { stift ||= document.createElement("canvas").getContext("2d"); const w = String(text).split(/\s+/); let f = max; for (; f > 9; f -= .5) { stift.font = `800 ${f}px system-ui, sans-serif`; let z = 1, x = 0, breit = 0; for (const q of w) { const l = stift.measureText(q).width; breit = Math.max(breit, l); if (x && x + l + f * .28 > b) { z++; x = l; } else x += (x ? f * .28 : 0) + l; } if (breit <= b && z * f * 1.15 <= h) break; } return f; }

let zuletzt = Math.random() < .5 ? "fenster" : "mond"; const runden = new Map();
const stilFuer = k => { if (!runden.has(k)) { zuletzt = zuletzt === "mond" ? "fenster" : "mond"; if (runden.size > 40) runden.clear(); runden.set(k, window.__memoryStil || zuletzt); } return runden.get(k); };   // __memoryStil: für Tests
const ZAHL = ["", "ein Paar", "zwei Paare", "drei Paare", "vier Paare", "fünf Paare", "sechs Paare", "sieben Paare", "acht Paare"];

export function MemorySeite({ z, stand, onPause, onKarte, tt }) {
  const n = z.mKarten.length, sp = memorySpalten(n), zeilen = Math.ceil(n / sp), stil = stilFuer(z.mKarten.map(k => k.id + k.seite).join()), [mass, setMass] = useState([innerWidth, innerHeight]);
  useEffect(() => { const f = () => setMass([innerWidth, innerHeight]); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const [W, H] = mass, L = 10, kb = Math.floor(Math.min((Math.min(W, 640) - 28 - (sp - 1) * L) / sp, (H - 76 - 128 - (zeilen - 1) * L) / zeilen * KB / KH, 170)), kh = Math.round(kb * KH / KB), k = kb / KB;
  const reihe = Object.keys(z.paarFarbe || {}), offen = z.mKarten.length / 2 - Object.keys(z.erledigt).length, falsch = z.mOffen.length === 2, letztes = reihe.length ? z.mKarten.filter(x => String(x.id) === reihe[reihe.length - 1]) : [];
  const [sagt, setSagt] = useState("Finde die Paare!");
  useEffect(() => { if (!reihe.length) return; setSagt([...letztes].sort((a, b) => a.seite - b.seite).map(x => x.text).join(" – ")); const t = setTimeout(() => setSagt(offen ? `Noch ${ZAHL[offen] || `${offen} Paare`}!` : "Alle Paare gefunden!"), offen ? 1900 : 700); return () => clearTimeout(t); }, [reihe.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const wand = useMemo(() => stil === "fenster" ? { left: -9, right: -9, top: -10, bottom: -10 } : null, [stil]);
  return (
    <div className={`memory-seite ${stil}`} data-memory={stil} data-wisch-aus>
      <canvas key={stil + mass.join()} ref={cv => himmel(cv, stil)}/>
      <Rund art="pause" data-quiz-pause onClick={onPause} aria-label="Pausieren" {...tt("Abfrage pausieren – Beantwortetes ist gespeichert, beim nächsten Start geht es weiter")}/>
      <span className="quiz-fortschritt" data-zuo-fortschritt>{stand}</span>
      <div className="memory-mitte"><div className="memory-raster" style={{ gridTemplateColumns: `repeat(${sp}, ${kb}px)`, gap: L }}>
        {wand && <i className="memory-wand" style={wand}/>}
        {z.mKarten.map((x, i) => {
          const da = x.id in z.erledigt, auf = da || z.mOffen.includes(i), nein = falsch && z.mOffen.includes(i), f = Math.max(0, reihe.indexOf(String(x.id))) % 4, unten = da && stil === "fenster", oben = da && stil === "mond";
          const fs = schrift(x.text, kb - (stil === "fenster" ? 30 : 16) * k, (unten ? 30 : oben ? 38 : 70) * k, (unten ? 17 : oben ? 20 : 22) * k);
          return (
            <button key={i} className={`memory-karte${auf ? " auf" : ""}${nein ? " falsch" : ""}${da ? " da" : ""}`} data-memory-karte={i} data-memory-id={x.id} data-memory-seite={x.seite} style={{ width: kb, height: kh, ...(stil === "fenster" ? { backgroundImage: bild(stil, "rahmen") } : {}) }} onClick={() => onKarte(i)}
              {...tt("Antippen: Karte aufdecken – zwei zusammengehörige (Frage und Antwort) bilden ein Paar")}>
              <span className="memory-dreh">
                <span className="memory-vorn" style={{ backgroundImage: bild(stil, da ? "da" : "auf", da ? f : 0), fontSize: fs, ...(unten ? { paddingTop: "67%" } : oben ? { paddingBottom: "52%" } : {}) }}>{auf ? <b>{mitHinweis(x.text)}</b> : null}</span>
                <span className="memory-rueck" style={{ backgroundImage: bild(stil, "zu") }}/>
              </span>
              {da && <span className="memory-haken"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></span>}
            </button>);
        })}
      </div></div>
      <div className="memory-katze"><KleineKatze froh={!falsch && !!reihe.length} traurig={falsch}/><div className="katzen-blase" data-memory-blase>{falsch ? "Die zwei gehören nicht zusammen." : sagt}</div></div>
    </div>
  );
}
