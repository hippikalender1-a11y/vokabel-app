import puppeteer from "puppeteer-core";
import { quizEinstellungen, bereichZu, menueShim, auswahlEnde } from "./hilfen.mjs";

// Lang-Druck per Touch auf gespeicherte Konfiguration: nur Name in der Erklärung, Menü-Knöpfe frei schwebend,
// Lang-Druck + Ziehen → Menü weg, Verschieben-Modus, Eintrag auf neuen Platz; Fenster oben (Tastatur)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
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
  await sleep(250);
};
const mitte = k => page.evaluate(k => { const r = document.querySelector(`[data-raster-zelle="${k}"]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, k);
const plaetze = () => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem("vokabel_slots")).gespeichert.map(x => [x.name, `${x.platz.z}|${x.platz.s}`])));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_alte_ansicht", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const l = { id:"l_fr", name:"Wörter", sprache:"fr", spalten: sp, naechste_id:3, vokabeln: [{ id:1, E1:{wert:"chat",falsch:[]}, D1:{wert:"Katze",falsch:[]} }] };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
  const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizSpalteModus:{E1:"karte"}, quizModus:"sequenziell" };
  const e = (id, name, platz) => ({ id, name, timestamp:1, konfiguration:k, sessionFortschritte:{}, platz });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[
    e("g1", "Unregelmäßige Verben Kapitel 3 – Wiederholung", {z:0,s:0}), e("g2", "0 bis 20", {z:0,s:1}) ] }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz");
await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(300);   // 215: Quiz-Tab im Quiz-Tab klappt die Auswahl um

// 1) Lang-Druck: Erklärung = voller Name, Knöpfe getrennt von der Blase
let p = await mitte("0|0");
await page.touchscreen.touchStart(p.x, p.y);
await sleep(450);   // 234: kurz halten wählt aus (Menü)
await page.touchscreen.touchEnd();
await sleep(500);
const blase = await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.innerText.trim());   // 427: der Name steht im Kopf
console.log("     Info:", blase);
ok((blase || "").startsWith("Unregelmäßige Verben Kapitel 3 – Wiederholung"), "Lang-Druck: ausgewählt, die Info oben zeigt den vollen Namen");
ok(await page.$("[data-info-menue]") && !(await page.$("[data-info-blase]")), "Menü-Knöpfe unten, ohne schwarze Box");
// Auswahl-Tafel: Tipp daneben bewirkt nichts, der Wechsel Quiz/Listen schließt (241)
{ const k = await page.evaluate(() => { const r = document.querySelector("[data-ordner-navi]").getBoundingClientRect(); return { x: r.x + r.width - 12, y: r.y + r.height / 2 }; });   // 427: freie Stelle rechts in der Pfad-Zeile
  await page.touchscreen.tap(k.x, k.y); await sleep(300); }   // eindeutig neben den Kacheln
ok(await page.$("[data-info-menue]"), "Tipp daneben: Auswahl-Tafel bleibt offen");
await auswahlEnde(page); await sleep(300);
ok(!(await page.$("[data-info-menue]")), "241: Wechsel Quiz/Listen schließt das Menü");
ok(Object.keys(await plaetze()).length === 2 && !(await page.evaluate(() => document.body.innerText.includes("Jetzt den Zielplatz"))), "Nichts geladen oder verschoben");

// 2) Kurz halten (angehoben) + Ziehen auf freien Platz 2|1 → Verschieben-Modus, Eintrag verschoben
p = await mitte("0|0");
await page.touchscreen.touchStart(p.x, p.y);
await sleep(1200);   // 234: lang halten hebt an (verschieben)
const angehoben = await page.evaluate(() => !!document.querySelector("[data-angehoben]") && !document.querySelector("[data-info-menue]"));
await page.touchscreen.touchMove(p.x + 15, p.y + 20);
ok(angehoben, "Nach langem Halten: Kachel angehoben, kein Menü");
await sleep(150);
ok(!(await page.$('[role="status"]')) && !(await page.$("[data-info-menue]")) && !(await page.$("[data-angehoben]")), "Sobald gezogen wird: keine Erklärung, kein Menü")
ok(await page.evaluate(() => /Fertig/.test(document.querySelector("[data-slot-fertig]")?.innerText || "")), "… und Verschieben-Modus an");
const ziel = await mitte("2|1");
for (let i = 1; i <= 8; i++) { await page.touchscreen.touchMove(p.x + (ziel.x - p.x) * i / 8, p.y + (ziel.y - p.y) * i / 8); await sleep(40); }
await page.touchscreen.touchEnd();
await sleep(300);
const pl = await plaetze();
console.log("     Plätze:", JSON.stringify(pl));
ok(pl["Unregelmäßige Verben Kapitel 3 – Wiederholung"] === "2|1", "Lang-Druck + Ziehen: Eintrag auf den neuen Platz verschoben");

// 3) Fenster oben (Umbenennen über das Menü)
ok(!(await page.evaluate(() => /Fertig/.test(document.querySelector("[data-slot-fertig]")?.innerText || ""))), "nach dem Ablegen ist der Verschieben-Modus wieder aus");
p = await mitte("0|1");
await page.touchscreen.touchStart(p.x, p.y);
await sleep(450);   // 234: kurz halten wählt aus (Menü)
await page.touchscreen.touchEnd();
await sleep(500);
await page.evaluate(() => __aktion('✎ Umbenennen').click());
await sleep(300);
const oben = await page.evaluate(() => document.querySelector(".modal").getBoundingClientRect().top);
console.log("     Umbenennen-Fenster oben bei", Math.round(oben), "px von", 844);
ok(oben < 844 * 0.15, "Umbenennen-Fenster sitzt oben (nicht von der Tastatur verdeckt)");
await page.screenshot({ path: "langdruck_fenster.png" });
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
