import puppeteer from "puppeteer-core";
import { listeOeffnen, listeWaehlen } from "./hilfen.mjs";
import { zuListen, bereichZu } from "./hilfen.mjs";

// Vokabel erreicht mit „Gewusst“ die Gelernt-Schwelle → Karte leuchtet kurz hellgelb; andere nicht.
// Mini-Kreis bei 100 % komplett grün gefüllt.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clickText = async (sel, text, exact = false) => {
  const done = await page.evaluate((sel, text, exact) => {
    const el = [...document.querySelectorAll(sel)].find(e => exact ? e.textContent.trim() === text : e.textContent.trim().includes(text));
    if (el) el.click();
    return !!el;
  }, sel, text, exact);
  // Ende eines Durchlaufs: „Weiter“ führt zur Quiz-Auswertung mit den Knöpfen
  if (!done && await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); return clickText(sel, text, exact); }
  if (!done && await bereichZu(page)) return clickText(sel, text, exact);   // offener Bereich blendet den Rest aus
  if (!done) throw new Error(`nicht gefunden: ${sel} "${text}"`);
  await sleep(300);
};
const frage = () => page.evaluate(() => document.querySelector(".quiz-frage-text")?.textContent.trim());
const blitz = () => page.evaluate(() => !!document.querySelector(".quiz-antwort-box.gelernt-blitz"));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = s => ({ score: s, streak: 0, aufgedecktStreak: 0, letzteAbfrage: "2026-10-20T10:00:00.000Z" });
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id: 3, vokabeln: [
    { id:1, E1:{wert:"aller",falsch:[]}, D1:{wert:"gehen",falsch:[]}, fortschritt: f(2) },     // 2 → 3: erreicht die Schwelle 3
    { id:2, E1:{wert:"venir",falsch:[]}, D1:{wert:"kommen",falsch:[]}, fortschritt: f(-2) } ] }; // −2 → −1: nicht
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Verbes", sprache:"fr" }]));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await zuListen(page);
await listeWaehlen(page, "Verbes");   // 408: „Quiz starten“ in der Liste entfällt – antippen in der Auswahl lädt sie
await page.evaluate(() => [...document.querySelectorAll(".toggle-opt")].find(b => b.textContent.trim() === "Listenplatz")?.click());
await clickText("[data-start-knopf]", "");
await sleep(300);

const gesehen = {};
let effekt = null;
for (let i = 0; i < 2; i++) {
  const f = await frage();
  await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(200);
  await clickText(".karte-btn-ja", "Gewusst");
  gesehen[f] = await blitz();
  if (gesehen[f]) effekt = await page.evaluate(() => { const b = document.querySelector(".quiz-antwort-box.gelernt-blitz");
    const w = document.querySelector("[data-score-symbole][data-welle]");   // 353: Sterne über den Score-Punkten
    return { sterne: w ? w.querySelectorAll("[data-gelernt-sterne] .stern").length : 0, ring: /67, 180, 184/.test(getComputedStyle(b.closest(".ek-offen")).boxShadow), imKasten: b.querySelectorAll(":scope > [data-gelernt-sterne]").length, dauer: getComputedStyle(b).animationDuration,
      farbe: getComputedStyle(document.documentElement).getPropertyValue("--gelernt-effekt").trim() }; });
  if (gesehen[f]) effekt.breite = await page.evaluate(async () => { let m = 0; for (let t = 0; t < 8; t++) { m = Math.max(m, document.documentElement.scrollWidth); await new Promise(r => setTimeout(r, 80)); } return m; });   // 353: Sterne ohne seitliches Scrollen
  if (process.env.SHOT && f === "gehen") { await sleep(60); await page.screenshot({ path: "blitz_shot.png", clip: { x: 0, y: 60, width: 390, height: 420 } }); }
  await sleep(1200);
}
console.log("     Aufleuchten:", JSON.stringify(gesehen));
ok(gesehen.gehen === true, "„gehen“ (Score 2 → 3, Schwelle 3): Karte leuchtet hellgelb");
ok(gesehen.kommen === false, "„kommen“ (Score −2 → −1): kein Aufleuchten");
console.log("     Effekt:", JSON.stringify(effekt));
ok(effekt?.breite <= 390, `353: Sterne lösen kein seitliches Scrollen aus (Breite ${effekt?.breite})`);
ok(effekt?.sterne === 8 && effekt?.imKasten === 0 && effekt?.ring && effekt?.farbe === "#9ff3ff", "Gelernt-Effekt: Sternenregen (8), Ring um die Karte, eigene Farbe (helles Türkis)");

// 412: Listen-Kachel bei 100 %: Balken voll in der Gelernt-Farbe mit ✓ (statt Mini-Kreis)
await clickText("button", "Zur Übersicht").catch(() => {});
await zuListen(page);
await page.evaluate(() => { const l = JSON.parse(localStorage.getItem("vokabel_liste_l_fr")); l.vokabeln.forEach(v => v.fortschritt = { score: 4 }); localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l)); });
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await zuListen(page);
const balken = await page.evaluate(() => { const f = document.querySelector('[data-liste-id="l_fr"] [data-listen-balken]'); return { pct: f?.dataset.listenBalken, voll: !!f?.querySelector(".kachel-balken.voll"), haken: !!f?.querySelector(".kachel-voll"), kreise: !!document.querySelector("[data-listen-kreise]") }; });
console.log("     Balken:", JSON.stringify(balken));
ok(balken.pct === "100" && balken.voll && balken.haken && !balken.kreise, "412/422: 100 % – Balken voll mit ✓, keine Mini-Kreise mehr");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
