import puppeteer from "puppeteer-core";
import { infoStand } from "./hilfen.mjs";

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
const text = () => page.evaluate(() => document.body.innerText);
const box = async (label) => {
  const done = await page.evaluate(l => {
    // 269: Filter über die Balken, „Nie abgefragte ausblenden“ bzw. die Kachel „Vokabeln“ (alles einblenden)
    const sel = { "Gesamt": '[data-st-kachel="gesamt"]', "Negativ": '[data-st-balken="negativ"]', "In Arbeit": '[data-st-balken="arbeit"]', "✓ Gelernt": '[data-st-balken="gelernt"]', "Nie abgefragt": "[data-nie-aus]" }[l];
    const g = sel && document.querySelector(sel); g?.click(); return !!g;
  }, label);
  if (!done) throw new Error("Box fehlt: " + label);
  await sleep(300);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  localStorage.setItem("vokabel_statistik_liste_zu", "false");  // Vokabelliste offen
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = s => ({ score: s, streak: 0, aufgedecktStreak: 0, letzteAbfrage: "2026-10-20T10:00:00.000Z" });
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id:6, vokabeln: [
    { id:1, E1:{wert:"aller",falsch:[]},  D1:{wert:"gehen",falsch:[]},    fortschritt: f(3) },
    { id:2, E1:{wert:"venir",falsch:[]},  D1:{wert:"kommen",falsch:[]},   fortschritt: f(4) },
    { id:3, E1:{wert:"partir",falsch:[]}, D1:{wert:"abfahren",falsch:[]}, fortschritt: f(2) },
    { id:4, E1:{wert:"sortir",falsch:[]}, D1:{wert:"ausgehen",falsch:[]} },
    { id:5, E1:{wert:"voir",falsch:[]},   D1:{wert:"sehen",falsch:[]},    fortschritt: f(-2) },
  ] };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], modus:"schwer", autoplay:false, vorlesen:["E1"], gelerntSchwelle:3, sprache:"alle" }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click());
await sleep(500);

let t = await text();
// (100 + 100 + 67 + 0 + 0) / 5 = 53 %
let info = await infoStand(page);   // 449: Info-Zeile statt Kopfzeile „Lernfortschritt“
ok(/^5 Vokabeln .*53 % gelernt/.test(info.zahlen) && info.gelernt === "2 gelernt", `Lernfortschritt 53 %, 5 Vokabeln, 2 gelernt (${info.zahlen} · ${info.gelernt})`);
const boxen = await page.evaluate(() => [...[["negativ", "Negativ"], ["arbeit", "In Arbeit"], ["gelernt", "✓ Gelernt"]].map(([k, n]) => n + "=" + document.querySelector(`[data-st-balken="${k}"]`).closest(".st-spalte").querySelector(".st-zahl").textContent.split(" ·")[0]),
  "Nie abgefragt=" + document.querySelector('[data-st-balken="nie"]').closest(".st-spalte").querySelector(".st-zahl").textContent.split(" ·")[0]]);
console.log("     Kreis:", boxen.join(" | "));
ok(["Negativ=1", "Nie abgefragt=1", "In Arbeit=1", "✓ Gelernt=2"].every(b => boxen.includes(b)), "Kreis: Negativ 1, Nie 1, In Arbeit 1, Gelernt 2");

await page.screenshot({ path: "gruppen.png", fullPage: true });

// Box "Gelernt" abwählen → Liste ohne gelernte, Prozent bleibt
await box("✓ Gelernt");
t = await text();
// ohne Gelernte: partir 67 %, sortir 0 %, voir 0 % → 22 %
ok(await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent) === "3", "Gelernt ausgeblendet – 302/449: die eingeblendete Anzahl folgt den Filtern (3)");
await box("Gesamt");
ok(await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent) === "5", "Gesamt: wieder alle 5");

// Schwelle +5 → venir (4) nicht mehr gelernt
await page.evaluate(() => {
  const e = JSON.parse(localStorage.getItem("vokabel_einstellungen")); e.gelerntSchwelle = 5;
  localStorage.setItem("vokabel_einstellungen", JSON.stringify(e));
});
await page.reload(); await sleep(400); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click());
await sleep(400);
t = await text();
info = await infoStand(page);
ok(info.gelernt === "2 gelernt", "157: Gelernt-Schwelle fest 3 – eine gespeicherte +5 wird nicht übernommen (weiter 2 / 5 gelernt)");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
