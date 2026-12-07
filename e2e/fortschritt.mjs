import puppeteer from "puppeteer-core";
import { quizEinstellungen, listenZu, bereichZu, listeWaehlen, paketGroesse, infoStand } from "./hilfen.mjs";

const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 820, height: 1300 });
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
  // Ende eines Durchlaufs: „Weiter →“ führt zur Quiz-Auswertung mit den Knöpfen
  if (!done && await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); return clickText(sel, text, exact); }
  if (!done && await bereichZu(page)) return clickText(sel, text, exact);   // offener Bereich blendet den Rest aus
  if (!done) throw new Error(`nicht gefunden: ${sel} "${text}"`);
  await sleep(300);
};
const text = () => page.evaluate(() => document.body.innerText);
const listenZeilen = () => page.evaluate(() => (document.body.innerText.match(/\b(aller|venir|partir|sortir) – /g) || []).length);

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_statistik_liste_zu", "false");  // Vokabelliste offen
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = s => ({ score: s, streak: 0, aufgedecktStreak: 0, letzteAbfrage: "2026-10-20T10:00:00.000Z" });
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id:5, vokabeln: [
    { id:1, E1:{wert:"aller",falsch:[]},  D1:{wert:"gehen",falsch:[]},     fortschritt: f(3) },
    { id:2, E1:{wert:"venir",falsch:[]},  D1:{wert:"kommen",falsch:[]},    fortschritt: f(3) },
    { id:3, E1:{wert:"partir",falsch:[]}, D1:{wert:"abfahren",falsch:[]},  fortschritt: f(2) },
    { id:4, E1:{wert:"sortir",falsch:[]}, D1:{wert:"ausgehen",falsch:[]} },
  ] };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], modus:"schwer", autoplay:false, vorlesen:["E1"], gelerntSchwelle:3, sprache:"alle" }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz

// ── Statistik der ganzen Liste ──
await clickText(".tab", "Statistik");
await sleep(400);
let t = await text();
let info = await infoStand(page);   // 449: Info-Zeile statt Kopfzeile „Lernfortschritt“
console.log("     Info:", info.zahlen, "·", info.gelernt);
ok(/67 % gelernt/.test(info.zahlen), "Lernfortschritt 67 % (100+100+67+0)/4");
ok(/^4 Vokabeln/.test(info.zahlen) && info.gelernt === "2 gelernt", "„4 Vokabeln“, „2 gelernt“");
ok(await page.evaluate(() => document.querySelector('[data-st-balken="gelernt"]')?.closest(".st-spalte").querySelector(".st-zahl").textContent.startsWith("2 ·")), "Balken „✓ Gelernt 2“");
ok(await listenZeilen() === 4, "Liste zeigt alle 4 Vokabeln");
await page.screenshot({ path: "fortschritt_alle.png" });

await page.evaluate(() => document.querySelector('[data-st-balken="gelernt"]')?.click());
await sleep(300);
t = await text();
ok(await listenZeilen() === 2, `Gelernt ausgeblendet: Liste zeigt 2 Vokabeln (${await listenZeilen()})`);
ok(await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent) === "2", "302/449: die eingeblendete Anzahl folgt den Filtern: 2 (Gelernt ausgeblendet)");

// ── Quiz-Runde: gelernte sind ausgeblendet → partir + sortir, beide gewusst ──
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await listeWaehlen(page, "Verbes");
await listenZu(page);   // Listen-Auswahl zu → Quiz-Optionen sichtbar
await paketGroesse(page, "alle"); await sleep(300);
await clickText("[data-start-knopf]", "2 zu lernen");
await sleep(400);
for (let k = 0; k < 2; k++) {
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click());
  await sleep(250);
  await clickText(".karte-btn", "Gewusst");
  await sleep(1200);
}
await clickText("button", "Zur Statistik");
await sleep(500);
t = await text();
info = await infoStand(page);
console.log("     Runde:", info.zahlen, "·", info.gelernt);
// „Alle“ ist ein Quiz-Paket: danach Statistik des ganzen Quiz (4 Verben, aller + venir + jetzt partir gelernt)
ok(/83 % gelernt/.test(info.zahlen) && !/Global/.test(info.text), "Quiz-Statistik nach der Runde: 83 %, kein Global");
ok(/^4 Vokabeln/.test(info.zahlen) && info.gelernt === "3 gelernt", "Quiz: 4 Vokabeln, „3 gelernt“");
await page.screenshot({ path: "fortschritt_runde.png" });

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
