import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 653: Schwarzer Kater, Klingeln, Domino, Planeten, Werft, Sternschnuppen, Wendekacheln in der Spielhalle (nur Testversion): jedes lässt sich zu Ende spielen,
// Fehler und Tipp werden gewertet, „Weiter“ führt zurück. In der normalen App prüft der Test nur, dass die Entwürfe nicht mitgeliefert werden.
// URL=http://localhost:4388/vokabel-app-test/ node --import ./e2e/stumm.mjs e2e/paket653.mjs [spiel]
const URL = process.env.URL || "http://localhost:4199/vokabel-app/", SHOT = process.env.SHOT, NUR = process.argv[2];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] }), page = await browser.newPage();
await page.setViewport({ width: 390, height: 780, hasTouch: true, isMobile: true }); await page.evaluateOnNewDocument(menueShim); const seite = []; page.on("pageerror", e => { seite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); }, sleep = ms => new Promise(r => setTimeout(r, ms)), warteAuf = async (f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(60); } return null; }, klick = s => page.evaluate(s => { const e = document.querySelector(s); e?.click(); return !!e; }, s), foto = n => SHOT && page.screenshot({ path: `${SHOT}/${n}.png` });
const z = () => page.evaluate(() => window.__reiseSpiel?.zustand() || null), tap = q => page.mouse.click(...q), zieh = async (a, b) => { await page.mouse.move(...a); await page.mouse.down(); for (let i = 1; i <= 5; i++) { await page.mouse.move(a[0] + (b[0] - a[0]) * i / 5, a[1] + (b[1] - a[1]) * i / 5); await sleep(15); } await page.mouse.up(); };
await page.goto(URL); await sleep(700);
if (!(await page.$("[data-testleiste]"))) ok(!(await page.evaluate(async () => { const l = [...document.querySelectorAll("script[src]")].map(s => s.src); for (const u of l) if (/Oh nein, der Schwarze Kater|Unser Sternbild ist fertig|Alle Schiffe sind unterwegs/.test(await (await fetch(u)).text())) return true; return false; })), "normale App: Entwürfe nicht enthalten");
else {
  await page.evaluate(() => localStorage.clear()); await page.reload(); await sleep(700); await klick("[data-testleiste]"); await sleep(200); await klick("[data-spielhalle-auf]"); await warteAuf(() => page.$("[data-halle]"));
  // art: "gut" ohne Fehler, "falsch" zweimal dasselbe Falsche und ein Tipp, "voll" (Planeten) immer weit weg vom Partner
  const PLAN = [["kater", "falsch"], ["kater", "gut"], ["klingel", "falsch"], ["klingel", "falschwahl"], ["klingel", "gut"], ["domino", "falsch"], ["domino", "zieh"], ["planeten", "gut"], ["planeten", "voll"], ["werft", "falsch"], ["werft", "zieh"], ["schnuppen", "falsch"], ["schnuppen", "warten"], ["schnuppen", "gut"], ["wende", "falsch"], ["wende", "gut"], ["wende", "gut"], ["wende", "gut"], ["wende", "gut"]];
  const welten = new Set(); for (const [spiel, art] of PLAN) {
    if (NUR && NUR !== spiel) continue; await klick(`[data-halle-spiel="${spiel}"]`); let s = await warteAuf(async () => { const q = await z(); return q?.spiel === spiel && q.bereit && q; }); ok(!!s && !s.ende, `${spiel} (${art}) öffnet sich${s?.welt ? ` – ${s.welt}` : ""}`); if (s?.welt) { ok(!welten.has(s.welt), "jedes Mal eine andere Welt"); welten.add(s.welt); } if (!s) continue; await sleep(500); await foto(`p653_${spiel}_${art}`);
    let falsch = art === "falsch" ? 2 : 0, tipp = art === "falsch" ? 1 : 0, n = 0, letzte = Date.now(), rest = s.rest, saug = 0; const t0 = Date.now();
    while (Date.now() - t0 < 200000) {
      s = await z(); if (!s || s.ende) break; saug = s.gesaugt || 0; if (s.rest !== rest) { rest = s.rest; letzte = Date.now(); }
      if (falsch && s.falsche && s.bereit) { falsch--; for (const t of s.falsche) await tap(t); await sleep(700); continue; }
      if (art === "falschwahl" && n < 1) { if (s.falschwahl && s.bereit) { for (const q of s.falschwahl) { await tap(q); await sleep(120); } n++; const q = await z(); ok(!q.suche && !q.pause && !q.gewaehlt.length, "falsches Paar gewählt: weiter geht es ohne Karte"); } await sleep(60); continue; }   // Klingeln: das Paar selbst wählen
      if (tipp && !falsch && s.taps && s.bereit) { tipp--; await tap([340, 754]); await sleep(60); const q = await z(); ok(!!q && !q.ende, "Tipp"); }
      if (art === "warten" && n < 2) { if (Date.now() - t0 > 20000) n = 2; await sleep(200); continue; }   // zwei Runden nichts tun: das richtige Wort fliegt hinaus und kommt später wieder
      if (s.taps && s.bereit) {
        if (art === "voll" && s.faellt) { await tap([s.taps[0][0] < 195 ? 340 : 50, s.taps[0][1]]); } else if (art === "zieh" && s.taps.length === 2) await zieh(...s.taps); else for (const t of s.taps) { await tap(t); await sleep(s.taps.length > 1 ? 40 : 190); } n++; letzte = Date.now();
      } await sleep(60); if (Date.now() - letzte > 25000) { console.log("HAENGT", JSON.stringify(s).slice(0, 600)); break; }
    }
    ok(s?.ende, `lässt sich zu Ende spielen (${Math.round((Date.now() - t0) / 1000)} s, ${n} Züge${saug ? `, ${saug}× abgesaugt` : ""})`); s = await warteAuf(async () => { const q = await z(); return q?.ende && q.knopf && q; }); if (!s) continue; await sleep(900); await foto(`p653_${spiel}_${art}_ende`);
    if (art === "voll") ok(saug > 0, `zu volles Glas: die Katze saugt Planeten ab (${saug}×)`);
    if (art === "falsch" && spiel !== "klingel" && spiel !== "wende") ok(s.ergebnis.some(e => e.ok === false) || s.sterne < s.n, `Fehler werden gewertet (${s.sterne} von ${s.n} Sternen)`); else if (art === "gut" || art === "zieh") ok(saug ? s.ergebnis.every(e => e.ok !== false) : s.sterne === s.n && s.ergebnis.every(e => e.ok === true), `ohne Fehler: ${saug ? "nichts falsch" : "alle Sterne"} (${s.sterne} von ${s.n})`); if (art === "falschwahl") ok(s.sterne < s.n, `falsch gewähltes Wort zählt nicht als sauber (${s.sterne} von ${s.n})`); if (art === "warten") ok(s.sterne < s.n && s.rest === 0, `verpasste Wörter kommen wieder (${s.sterne} von ${s.n} Sternen)`);
    await tap([195, s.knopf]); ok(!!(await warteAuf(() => page.$("[data-halle]"))), "„Weiter“ führt zurück in die Spielhalle"); await sleep(150);
  }
}
ok(!seite.length, `keine Seitenfehler ${seite.join(" | ")}`); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
