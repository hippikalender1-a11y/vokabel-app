import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 681: startet der Browser seinen Grafikprozess neu (auf dem Handy bei Speichermangel, hier erzwungen), zeichnen die Spiele danach in richtiger Größe weiter
// und vorgemalte Bilder sind noch da (Spielhalle, nur Testversion). URL=http://localhost:4388/vokabel-app-test/ node --import ./e2e/stumm.mjs e2e/absturz681.mjs [spiel …] · SHOT=Ordner
const URL = process.env.URL || "http://localhost:4199/vokabel-app/", SHOT = process.env.SHOT, SPIELE = process.argv.length > 2 ? process.argv.slice(2) : ["schnuppen", "sprung", "mahjong", "planeten", "labyrinth", "rubbeln", "sudoku"];
let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
for (const spiel of SPIELE) {
  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] }), p = await b.newPage(); p.on("pageerror", e => ok(false, `Seitenfehler ${e.message}`)); await p.setViewport({ width: 390, height: 780, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 }); await p.evaluateOnNewDocument(menueShim);
  await p.evaluateOnNewDocument(() => { window.__weg = 0; addEventListener("contextlost", () => { window.__weg++; }, true); });
  await p.goto(URL); await sleep(500); if (!(await p.$("[data-testleiste]"))) { console.log("normale App: nichts zu prüfen"); await b.close(); break; }
  await p.goto("about:blank"); await p.goto(`${URL}#spiel=${spiel}`); await sleep(2500); if (SHOT) await p.screenshot({ path: `${SHOT}/a681_${spiel}_vor.png` });
  const d = await b.target().createCDPSession(); await d.send("Browser.crashGpuProcess").catch(e => console.log("     ", e.message)); await sleep(3000);
  const s = await p.evaluate(() => { const cv = document.querySelector("[data-reise-buehne]"), g = cv.getContext("2d"); return { weg: window.__weg, a: g.getTransform().a, soll: cv.width / cv.getBoundingClientRect().width, verloren: g.isContextLost?.() }; }); if (SHOT) await p.screenshot({ path: `${SHOT}/a681_${spiel}_nach.png` });
  ok(s.weg > 0, `${spiel}: der Absturz wurde wirklich ausgelöst`); ok(Math.abs(s.a - s.soll) < .02 && !s.verloren, `${spiel}: nach dem Neustart des Grafikprozesses stimmt die Skalierung (${s.a}, verloren gemeldet: ${s.weg})`); await b.close();
}
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); process.exit(fehler ? 1 : 0);
