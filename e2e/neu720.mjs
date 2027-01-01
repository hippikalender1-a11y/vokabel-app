import puppeteer from "puppeteer-core";
import { menueShim, tagAuf } from "./hilfen.mjs";

// 720: Planeten mit Bergen, mehr Dingen und farbigen Monden – die Ansicht läuft ohne Fehler, der Planet dreht sich, das Bild zeigt bunte Monde, und der Aufbau bleibt kurz
const URL = process.env.URL || "http://localhost:4199/vokabel-app/", SHOT = process.env.SHOT, sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run", "--use-angle=d3d11", "--enable-gpu"] });
let fehler = 0; const seite = [], ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); };
for (const [oid, n] of [["o5", 290], ["o9", 200], ["o2", 90], ["o7", 12], ["o7", 3]]) {
  const k = await b.createBrowserContext(), p = await k.newPage(); await p.setViewport({ width: 412, height: 860, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await p.evaluateOnNewDocument(menueShim); p.on("pageerror", e => seite.push(e.message)); p.on("console", m => { if (/Welten ohne WebGL|GL_INVALID|INVALID_/.test(m.text())) seite.push(m.text()); }); await p.goto(URL);
  await p.evaluate((n, oid) => {
    localStorage.clear(); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, arten: ["karte"] } }));
    const heute = new Date().toLocaleDateString("sv"), jetzt = new Date().toISOString(), N = 300, sp = Object.fromEntries(["E1", "E2", "E3", "D1", "D2", "i1", "i2"].map(t => [t, { name: { E1: "Englisch", D1: "Deutsch" }[t] || "", aktiv: ["E1", "D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id: "l_en", name: "Unit 1", sprache: "en", spalten: sp, naechste_id: N + 1, vokabeln: Array.from({ length: N }, (_, i) => ({ id: i + 1, E1: { wert: `word${i + 1}`, falsch: [] }, D1: { wert: `Wort${i + 1}`, falsch: [] }, ...(i < n ? { fortschritt: { score: 1, letzteAbfrage: jetzt, stufeSeit: jetzt } } : {}) })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_en", name: "Unit 1", sprache: "en" }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [{ id: oid, name: "Englisch", platz: { z: 0, s: 0 }, schule: { seit: 1 }, plan: { menge: n } }], gespeichert: [{ id: "a1", name: "Unit 1", timestamp: 1, sessionFortschritt: null, ordner: oid, platz: { z: 0, s: 0 }, schule: { art: "aufgabe", datum: heute }, konfiguration: { listenIds: ["l_en"], vokabelAuswahl: Array.from({ length: N }, (_, i) => `l_en__${i + 1}`), bereichTyp: "bereich", quizBereichTyp: "bereich", quizAusgewaehlt: ["D1", "E1"], quizFrageTyp: "D1", quizAntwortTypenGeordnet: ["E1"], quizInfoTypenSession: [], quizSpalteModus: { E1: "karte" }, quizZeigeInfo: {} } }] }));
  }, n, oid);
  await p.reload(); await sleep(900); await p.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(500); if (!(await p.$("[data-rampe]"))) { await p.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await p.evaluate(s => document.querySelector(`[data-schul-ordner="${s}"]`)?.click(), oid); } await sleep(1800);
  await tagAuf(p); await sleep(2200); await p.evaluate(() => document.querySelector("[data-tag-ansicht][data-wachs]")?.click()); await sleep(1800);
  const Z = () => p.evaluate(() => window.__planet?.zustand()), a = await Z(); await sleep(900); const c = await Z(); ok(a?.webgl && c.n === n && Math.abs(c.dreh - a.dreh) > .05, `${n} Wörter (${c?.thema}): der Planet steht und dreht sich`);
  const bild = await p.evaluate(() => { const s = document.querySelector(".planet-live"), c = document.createElement("canvas"); c.width = c.height = 120; window.__planet && 0; const g = c.getContext("2d"); return new Promise(r => requestAnimationFrame(function f(i) { g.clearRect(0, 0, 120, 120); g.drawImage(s, 0, 0, 120, 120); const d = g.getImageData(0, 0, 120, 120).data; let voll = 0; const F = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { voll++; F.add((d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5)); } if (voll > 50) r([voll, F.size]); else requestAnimationFrame(f); })); });
  ok(bild[0] > 300 && bild[1] > (n < 6 ? 2 : 25), `${n} Wörter: gemalt (${bild})`); if (SHOT) await p.screenshot({ path: `${SHOT}/neu720_${n}.png` });
  if (n === 90) {   // von Hand drehen und loslassen
    const r = await p.evaluate(() => { const q = document.querySelector("[data-planet-knopf]").getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); await p.mouse.move(...r); await p.mouse.down(); for (let i = 1; i < 9; i++) { await p.mouse.move(r[0] + i * 9, r[1] + i * 7); await sleep(25); } const d = await Z(); await p.mouse.up(); await sleep(2600); const e = await Z(); ok(d.kipp > .05 && e.kipp < d.kipp, `von Hand gekippt (${d.kipp.toFixed(2)}) richtet er sich wieder auf (${e.kipp.toFixed(2)})`);
  }
  await k.close();
}
ok(!seite.length, `keine Seitenfehler ${seite.join(" | ")}`); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await b.close(); process.exit(fehler ? 1 : 0);
