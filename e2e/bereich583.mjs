import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 583: Kopfzeile – kein ⓘ, Titel ganz links, Statistik/Einstellungen als Symbole oben rechts; der weiße Streifen der Leiste
// ist der Sprachfilter (Flagge hinter dem Namen, bei „Alle“ nichts), in der Statistik bleibt der zuletzt geöffnete Bereich weiß.
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 800 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lade = async neb => {
  await page.goto(URL);
  await page.evaluate(neb => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Fremd",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    for (const [id, s] of [["l_en", "en"], ["l_fr", "fr"]]) localStorage.setItem("vokabel_liste_" + id, JSON.stringify({ id, name: id, sprache: s, spalten: sp, naechste_id: 3,
      vokabeln: [1, 2].map(i => ({ id: i, E1: { wert: s + i, falsch: [] }, D1: { wert: "W" + i, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_en", name: "Unit en", sprache: "en" }, { id: "l_fr", name: "Unité fr", sprache: "fr" }]));
  }, neb);
  await page.reload(); await sleep(1500);
};
const pille = () => page.evaluate(() => { const a = document.querySelector(".bereich-knopf.aktiv"); return { bereich: a.dataset.bereich, flagge: a.querySelector(".bereich-flagge")?.textContent || null, text: a.textContent }; });
const tippePille = async () => { await page.evaluate(() => document.querySelector(".bereich-knopf.aktiv").click()); await sleep(400); };
const menue = () => page.evaluate(() => [...document.querySelectorAll("[data-sprach-menue] [data-sprache-wahl]")].map(x => x.dataset.spracheWahl).join());
const sprache = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).sprache);

for (const neb of [true, false]) {
  const wo = neb ? "Nebula" : "Klassisch";
  await lade(neb);
  const kopf = await page.evaluate(() => { const t = document.querySelector(".topbar-title").getBoundingClientRect(), k = [...document.querySelectorAll("[data-kopf-bereiche] [data-bereich]")];
    return { info: !!document.querySelector("[data-info-schalter], .info-schalter"), links: Math.round(t.left), knoepfe: k.map(b => b.dataset.bereich).join(), rechts: Math.round(innerWidth - k[k.length - 1].getBoundingClientRect().right),
      gleicheZeile: k.every(b => Math.abs((b.getBoundingClientRect().top + b.getBoundingClientRect().bottom) / 2 - (t.top + t.bottom) / 2) < 8), chip: [...document.querySelectorAll(".topbar button")].some(b => b.textContent.includes("▾")) }; });
  ok(!kopf.info && kopf.links <= 20 && kopf.knoepfe === "statistik,einstellungen" && kopf.rechts <= 20 && kopf.gleicheZeile && !kopf.chip,
    `${wo}: kein ⓘ, Titel links, Statistik/Einstellungen rechts in derselben Zeile, kein Sprach-Knopf (${JSON.stringify(kopf)})`);
  let p = await pille();
  ok(p.bereich === "listen" && p.flagge === null, `${wo}: „Alle“ – keine Flagge im Streifen (${JSON.stringify(p)})`);
  await tippePille();
  ok(await menue() === "alle,en,fr", `${wo}: weißen Streifen antippen öffnet die Sprachauswahl (${await menue()})`);
  await page.evaluate(() => document.querySelector('[data-sprache-wahl="fr"]').click()); await sleep(500);
  p = await pille();
  ok(await sprache() === "fr" && p.flagge && !(await page.$("[data-sprach-menue]")) && !/▾/.test(p.text), `${wo}: Französisch gewählt – Menü zu, Flagge im Streifen, kein ▾ (${JSON.stringify(p)})`);
  ok(await page.evaluate(() => document.body.innerText.includes("Unité fr") && !document.body.innerText.includes("Unit en")), `${wo}: Listen gefiltert`);
  // anderer Bereich: Filter gilt weiter, Flagge wandert mit
  await page.evaluate(() => document.querySelector('[data-bereich="quiz"]').click()); await sleep(600);
  p = await pille();
  ok(p.bereich === "quiz" && p.flagge, `${wo}: Quiz – derselbe Filter, Flagge im Streifen (${JSON.stringify(p)})`);
  // Statistik: Leiste behält Quiz weiß, Antippen öffnet dort den Filter
  await page.evaluate(() => document.querySelector('[data-bereich="statistik"]').click()); await sleep(800);
  p = await pille();
  ok(p.bereich === "quiz" && await page.evaluate(() => document.querySelector('[data-kopf-bereiche] [data-bereich="statistik"]').classList.contains("aktiv")), `${wo}: Statistik – Symbol oben hervorgehoben, Quiz bleibt weiß`);
  // 607: Umriss statt voller Fläche; der erste Tipp führt zurück, erst der zweite öffnet den Filter
  const umriss = await page.evaluate(() => { const l = document.querySelector(".bereich-leiste"), s = getComputedStyle(l.querySelector(".bereich-knopf.aktiv")); return l.classList.contains("bezug") && s.boxShadow.includes("inset"); });
  ok(umriss, `${wo}: Statistik – der zugehörige Bereich steht als Umriss da`);
  await tippePille(); await sleep(300);
  ok(!(await page.$("[data-sprach-menue]")) && !(await page.$("[data-kopf-bereiche] .aktiv")) && !(await page.$(".bereich-leiste.ruhend")), `${wo}: aus der Statistik führt der erste Tipp zurück, kein Filter`);
  await tippePille();
  ok(await menue() === "alle,en,fr", `${wo}: der zweite Tipp öffnet den Filter`);
  await page.evaluate(() => document.querySelector('[data-sprache-wahl="alle"]').click()); await sleep(500);
  p = await pille();
  ok(await sprache() === "alle" && p.flagge === null, `${wo}: zurück auf Alle – keine Flagge`);
  // Menü schließt beim Tippen daneben
  await tippePille(); await page.mouse.click(200, 700); await sleep(300);
  ok(!(await page.$("[data-sprach-menue]")), `${wo}: Tippen daneben schließt die Sprachauswahl`);
}
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
process.exit(fehler ? 1 : 0);
