import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 677: Schlussbild der Minispiele (Spielhalle, nur Testversion) – jede Flugbahn und jeder Hintergrund läuft ohne Fehler, Flüge und Hintergründe wechseln, der Start liegt am Platz der Katze,
// bei Tauschen und Weltraumkatze kommt die Katze aus der Mitte nach vorn (679: Lichtblitz, Portal, Sternentunnel). 678: drehende Felsen in der Asteroiden-Welt der Sternschnuppen.
// URL=http://localhost:4388/vokabel-app-test/ node --import ./e2e/stumm.mjs e2e/schluss677.mjs · GR=360x620 · SHOT=Ordner
const URL = process.env.URL || "http://localhost:4199/vokabel-app/", SHOT = process.env.SHOT, [B, HH] = (process.env.GR || "390x780").split("x").map(Number);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] }), page = await browser.newPage();
await page.setViewport({ width: B, height: HH, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 }); await page.evaluateOnNewDocument(menueShim); const seite = []; page.on("pageerror", e => { seite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); }, sleep = ms => new Promise(r => setTimeout(r, ms)), warteAuf = async (f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(60); } return null; }, foto = n => SHOT && page.screenshot({ path: `${SHOT}/s677_${B}_${n}.png` });
const z = () => page.evaluate(() => window.__reiseSpiel?.zustand() || null), lauf = () => page.evaluate(() => { const l = window.__schlussLauf; return l ? { bahn: l.bahn, effekt: l.effekt, von: l.von } : null; }), tipp = async () => { await page.mouse.click(B - 50, HH - 26); await sleep(120); };
// Spiele, die sich allein mit dem Tipp schnell lösen lassen: Tauschen (drei Runden), Sudoku (eine)
async function spiele(spiel, wahl) {
  await page.goto("about:blank"); await page.goto(`${URL}#spiel=${spiel}`); await page.evaluate(w => { window.__schluss = w; }, wahl); if (!(await warteAuf(z))) return null; await sleep(500);
  const t0 = Date.now(); while (Date.now() - t0 < 60000) { const s = await z(); if (!s || s.ende) break; if (!s.start && !s.geloest) await tipp(); await sleep(140); } return warteAuf(async () => (await z())?.ende);
}
await page.goto(URL); await sleep(700);
if (!(await page.$("[data-testleiste]"))) console.log("normale App: Spielhalle gibt es nicht, nichts zu prüfen");
else {
  const BAHN = ["bogen", "umkreisen", "slalom", "ausDerFerne", "looping"], EFF = ["mond", "strahlen", "kranz", "feuerwerk", "faecher", "kometen", "polarlicht", "sternschnuppen", "nebel"];
  for (let i = 0; i < EFF.length; i++) {
    const w = { bahn: BAHN[i % 5], effekt: EFF[i] }; ok(await spiele("sudoku", w), `Sudoku gelöst, Schluss mit ${w.bahn} vor ${w.effekt}`); await sleep(900); await foto(`flug_${w.bahn}_${i}`);
    const s = await warteAuf(async () => { const q = await z(); return q?.knopf && q; }, 6000); await sleep(1100); await foto(`ende_${w.effekt}`); ok(s && s.knopf > HH * .6 && s.knopf < HH - 30, `„Weiter“ steht im Bild (${Math.round(s?.knopf)} von ${HH})`);
  }
  // freier Wechsel: nie zweimal hintereinander dasselbe, auch nach dem Neuladen
  const folge = []; for (let i = 0; i < 4; i++) { await spiele("sudoku", {}); folge.push(await warteAuf(lauf)); } ok(folge.every((x, i) => x && (!i || (x.bahn !== folge[i - 1].bahn && x.effekt !== folge[i - 1].effekt))), `Flüge und Hintergründe wechseln (${folge.map(x => x && `${x.bahn}/${x.effekt}`).join(", ")})`);
  ok(new Set(folge.map(x => x.bahn)).size >= 3, "vier Spiele, mindestens drei verschiedene Flüge (nach fünf wird neu gemischt)");
  let s; for (const auftritt of ["blitz", "portal", "tunnel"]) { ok(await spiele("tausch", { effekt: "polarlicht", auftritt }), `Tauschen gelöst, die Katze kommt aus der Mitte (${auftritt})`); const t0 = Date.now(); if (SHOT) for (const ms of [350, 600, 900]) { await sleep(Math.max(0, ms - (Date.now() - t0))); await foto(`auftritt_${auftritt}_${ms}`); } s = await warteAuf(async () => { const q = await z(); return q?.knopf && q; }, 6000); ok(s && (SHOT || Date.now() - t0 < 2300), `„Weiter“ kommt gleich (${Date.now() - t0} ms)`); await sleep(1300); await foto(`ende_tausch_${auftritt}`); }
  await page.evaluate(() => { window.__schluss = null; });
  await page.mouse.click(B / 2, s.knopf); ok(await warteAuf(() => page.$("[data-halle]")), "„Weiter“ führt zurück in die Spielhalle");
  for (let i = 0; i < 9; i++) { await page.goto("about:blank"); await page.goto(`${URL}#spiel=schnuppen`); const q = await warteAuf(z); if (q?.welt === "asteroiden") { await sleep(2500); await foto("asteroiden1"); await sleep(1500); await foto("asteroiden2"); const ms = await page.evaluate(() => new Promise(r => { let k = 0; const t0 = performance.now(), o = () => ++k < 60 ? requestAnimationFrame(o) : r((performance.now() - t0) / 60); requestAnimationFrame(o); })); ok(ms < 24, `Asteroiden mit drehenden Felsen laufen flüssig (${ms.toFixed(1)} ms je Bild)`); break; } if (i === 8) ok(false, "Asteroiden-Welt kam nicht dran"); }
}
ok(!seite.length, `keine Seitenfehler ${seite.join(" | ")}`); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
