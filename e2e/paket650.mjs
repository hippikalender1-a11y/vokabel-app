import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 650: Mahjong und Sternenkurier in der Spielhalle (nur Testversion; in der normalen App prüft der Test nur, dass sie dort nicht mitgeliefert werden).
// URL=http://localhost:4388/vokabel-app-test/ node --import ./e2e/stumm.mjs e2e/paket650.mjs
const URL = process.env.URL || "http://localhost:4199/vokabel-app/", SHOT = process.env.SHOT;
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] }), page = await browser.newPage();
await page.setViewport({ width: 390, height: 780, hasTouch: true, isMobile: true }); await page.evaluateOnNewDocument(menueShim); const seite = []; page.on("pageerror", e => { seite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); }, sleep = ms => new Promise(r => setTimeout(r, ms)), warteAuf = async (f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(60); } return null; }, klick = s => page.evaluate(s => { const e = document.querySelector(s); e?.click(); return !!e; }, s), foto = n => SHOT && page.screenshot({ path: `${SHOT}/${n}.png` });
const z = () => page.evaluate(() => window.__reiseSpiel?.zustand() || null), tap = q => page.mouse.click(...q);
await page.goto(URL); await sleep(700);
if (!(await page.$("[data-testleiste]"))) ok(!(await page.evaluate(async () => { const l = [...document.querySelectorAll("script[src]")].map(s => s.src); for (const u of l) if (/Räumen wir den Himmel frei|Ich darf nur zweimal abbiegen/.test(await (await fetch(u)).text())) return true; return false; })), "normale App: Entwürfe nicht enthalten");
else {
  await page.evaluate(() => localStorage.clear()); await page.reload(); await sleep(700); await klick("[data-testleiste]"); await sleep(200); await klick("[data-spielhalle-auf]"); await warteAuf(() => page.$("[data-halle]"));
  const formen = new Set(); const himmel = new Set(), MAL = +process.env.MAL || 8; let blockiert = false;
  for (const [spiel, art, mal] of [["mahjong", "form", MAL], ["kurier", "feld", 3]]) for (let r = 0; r < mal; r++) {
    await klick(`[data-halle-spiel="${spiel}"]`); let s = await warteAuf(async () => { const q = await z(); return q?.spiel === spiel && q.bereit && q; }); ok(!!s && s.n === 12 && s.steine.length === 24, `${spiel} öffnet sich mit 12 Paaren (${s?.[art]})`); if (!s) continue; formen.add(s[art]); if (s.welt) { ok(!himmel.has(s.welt), `jedes Mal ein anderer Himmel (${s.welt})`); himmel.add(s.welt); await sleep(900); s = await z(); ok(s.steine.every(q => q.schrift > 7), `kleinste Schrift ${Math.min(...s.steine.map(q => q.schrift)).toFixed(1)}`); } await foto(`p650_${spiel}_${s.welt || s[art]}`);
    ok(s.steine.every(q => q.ort[0] > 0 && q.ort[0] < 390 && q.ort[1] > 70 && q.ort[1] < 780 - 92), "alle Steine liegen im Bild"); ok(!!s.paar, "von Anfang an ist ein Paar möglich");
    if (spiel === "mahjong") { const zu = s.steine.find(q => !q.frei); await tap(zu.ort); const q0 = await z(); ok(q0.wahl === null && q0.zeig === zu.text, `gesperrter Stein lässt sich nicht nehmen, zeigt aber sein Wort (${zu.text})`); const f = s.steine.find(q => q.frei); await tap(f.ort); ok((await z()).wahl === f.p, "freier Stein lässt sich nehmen"); await tap(f.ort); }
    else if (s.versperrt) { for (const k of s.versperrt) await tap(s.steine[k].ort); await sleep(60); const q = await z(); ok(q.rest === 24 && !q.ergebnis.length, "richtiges Paar ohne Weg: bleibt liegen, kein Fehler"); blockiert = true; }
    // zweimal dasselbe falsche Paar: zählt als falsch (nur im ersten Durchgang)
    let falsch = null; s = await z(); if (!r) { const f = s.steine.filter(q => q.frei !== false), a = f.find(q => !q.s && f.some(x => x.s && x.p !== q.p)), b = f.find(q => q.s && q.p !== a.p); for (let i = 0; i < 2; i++) { await tap(a.ort); await tap(b.ort); await sleep(120); } s = await z(); falsch = 2; ok(s.rest === 24 && s.ergebnis.filter(e => e.ok === false).length === 2, "falsches Paar zweimal: beide Wörter zählen als falsch"); }
    if (r === 1) { await tap(s.tipp || [340, 754]); const q = await z(); for (const k of q.paar) await tap(q.steine[k].ort); await sleep(100); s = await z(); ok(s.rest === 22 && s.ergebnis.some(e => e.ok === null), "Tipp zeigt ein Paar, es zählt dann nicht"); }
    if (r === 2 && spiel === "kurier") { const vor = (await z()).steine.map(q => q.p + "/" + q.s).sort().join(); await page.evaluate(() => window.__reiseSpiel.neuMischen()); await sleep(900); s = await z(); ok(s.steine.map(q => q.p + "/" + q.s).sort().join() === vor && !!s.paar, "Neumischen: dieselben Steine, wieder ein Paar möglich"); }
    for (let i = 0; i < 900; i++) { s = await z(); if (!s.rest) break; if (s.bereit && s.paar) { for (const k of s.paar) await tap(s.steine[k].ort); if (s.rest === 12) { await sleep(250); await foto(`p650_${spiel}_${s.welt || s[art]}_halb`); } } await sleep(40); }
    ok(!s.rest, "lässt sich leer spielen"); s = await warteAuf(async () => { const q = await z(); return q?.ende && q.knopf && q; }); await sleep(600); ok(s?.ergebnis.length === 12 && s.sterne === 12 - (falsch || (r === 1 ? 1 : 0)), `Ende: ${s?.sterne} Sterne`); await foto(`p650_${spiel}_${s.welt || s[art]}_ende`); await tap([195, s.knopf]); ok(!!(await warteAuf(() => page.$("[data-halle]"))), "„Weiter“ führt zurück in die Spielhalle"); await sleep(150);
  }
  ok(formen.size >= 5, `Formen wechseln sich ab (${[...formen]})`); ok(blockiert, "versperrter Weg kam vor");
}
ok(!seite.length, `keine Seitenfehler ${seite.join(" | ")}`); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
