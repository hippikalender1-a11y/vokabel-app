import puppeteer from "puppeteer-core";

// Statistik „Akzente“ ohne Wörter mit Akzent: bleibt in der Statistik, Hinweis statt Kreis, Mitte „Akzente ⇄“ schaltet weiter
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
const mitte = async () => { await page.evaluate(() => document.querySelector("[data-kreismitte]").dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(300); };
const art = () => page.evaluate(() => document.querySelector("[data-kreismitte] [data-st-art-name]")?.textContent.replace("⇄", "").trim());

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const l = { id:"l_en", name:"English", sprache:"en", spalten: sp, naechste_id:3, vokabeln: [
    { id:1, E1:{wert:"house",falsch:[]}, D1:{wert:"Haus",falsch:[]} },
    { id:2, E1:{wert:"tree",falsch:[]},  D1:{wert:"Baum",falsch:[]} } ] };
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:l.name, sprache:"en" }]));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click()); await sleep(400);

// Standard: Akzente für Englisch aus → die Mitte überspringt „Akzente“
await mitte();
const a1 = await art(); await mitte();
ok(a1 === "Diktat" && await art() === "Übersetzung", `Englisch ohne Akzente (Standard): Mitte wechselt Übersetzung → Diktat → Übersetzung (${a1}, ${await art()})`);
// Akzente für Englisch einschalten: Akzente-Statistik mit Hinweis „keine Akzente“
await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("vokabel_einstellungen") || "{}"); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], gelerntSchwelle: 3, ...e, akzenteSprachen: { en: true } })); });
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click()); await sleep(400);

ok(await art() === "Übersetzung", "Start: Übersetzung");
const lage = () => page.evaluate(() => { const r = document.querySelector("[data-kreismitte]").getBoundingClientRect(); return Math.round(r.top) + "," + Math.round(r.left); });
const lageVorher = await lage();
await mitte(); await mitte();
const t = await page.evaluate(() => document.body.innerText);
ok(await art() === "Akzente", `Mitte zeigt „Akzente“ (${await art()})`);
ok(/Für dieses Quiz sind keine Akzente vorhanden\./.test(t) && await page.$("[data-statistik-balken] [data-keine-akzente]"), "Hinweis im Statistik-Feld: keine Akzente in dieses Quiz");
ok(!(await page.$("[data-st-balken]")) && !/Zur Übersetzungs-Statistik/.test(t), "keine Balken, kein Wechsel-Knopf");
ok(await page.$("[data-slot-info]") && /keine Akzente/.test(t), "Info-Zeile bleibt oben („keine Akzente“ im Hinweis)");   // 449: statt der Kopfzeile „Lernfortschritt“
console.log("     Mitte vorher/nachher:", lageVorher, await lage());
ok(await lage() === lageVorher, "Kreis-Mitte an derselben Stelle wie bei Übersetzung");
await page.screenshot({ path: "keineakzente.png" });
await mitte();
ok(await art() === "Übersetzung" && await page.$("[data-st-balken]"), "Mitte antippen: weiter zu Übersetzung mit Balken");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
