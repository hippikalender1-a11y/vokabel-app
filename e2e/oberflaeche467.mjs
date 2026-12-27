import puppeteer from "puppeteer-core";

// 467: Einstellungen › Farben › Oberfläche: Klassisch (Standard, unverändert) oder Nebula.
// Nebula: eigene Formen/Hintergrund (Klasse ober-nebula), eigene Vorlage „Nebula“ (nur dort in der Liste),
// jede Oberfläche merkt sich ihr eigenes Farbschema; Rollen „Verlauf 1/2“ nur in Nebula.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const klick = async sel => { await page.evaluate(s => document.querySelector(s)?.click(), sel); await sleep(350); };
const zuFarben = async () => {
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen")).click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="farben"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(300);
};
const stand = () => page.evaluate(() => ({
  nebula: document.body.classList.contains("ober-nebula"),
  hg: getComputedStyle(document.documentElement).getPropertyValue("--hintergrund").trim(),
  knopf: document.querySelector("[data-oberflaeche-knopf]")?.textContent.trim(),
  einst: JSON.parse(localStorage.getItem("vokabel_einstellungen") || "{}"),
}));
const waehle = async k => {
  await page.evaluate(() => { if (!document.querySelector("[data-oberflaeche-wahl]")) document.querySelector("[data-oberflaeche-knopf]").click(); }); await sleep(300);
  await klick(`[data-oberflaeche="${k}"]`); await sleep(500);
};
const vorlagen = async () => {
  await page.evaluate(() => { const b = document.querySelector('[data-farb-tab="vorlagen"]'); if (!document.querySelector('[data-farbschema="natur"]')) b.click(); }); await sleep(300);
  return page.evaluate(() => [...document.querySelectorAll("[data-farbschema]")].map(b => b.dataset.farbschema));
};

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload(); await sleep(600);
await zuFarben();
let s = await stand();
ok(!s.nebula && s.knopf === "Klassisch" && s.hg === "#f7f5f0", `Start: Klassisch mit Natur (${s.knopf}, ${s.hg})`);
let v = await vorlagen();
ok(v.length > 20 && !v.includes("nebula"), `Klassisch: Vorlage „Nebula“ nicht in der Liste (${v.length} Vorlagen)`);
await klick('[data-farbschema="ozean"]'); await sleep(300);
ok((await stand()).hg === "#f2f8f9", "Klassisch: Ozean gewählt");

await waehle("nebula");
s = await stand();
ok(s.nebula && s.einst.oberflaeche === "nebula" && s.hg === "#0b1230", `Nebula: Klasse ober-nebula, Hintergrund der Vorlage Nebula (${s.hg})`);
ok(s.einst.farbschema === "ozean" && !s.einst.farbschemaNebula, "Nebula: Klassisch-Schema (Ozean) bleibt gemerkt");
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
ok(/radial-gradient/.test(bg), "Nebula: Hintergrund mit Leuchtflecken");
const ecke = await page.evaluate(() => getComputedStyle(document.querySelector(".einst-kopf")).borderRadius);
ok(ecke === "14px", `Nebula: Rundung der Kacheln aus der festen Stufe (${ecke})`);
v = await vorlagen();
ok(v[0] === "nebula", "Nebula: Vorlage „Nebula“ steht vorn in der Liste");
await klick('[data-farbschema="mitternacht"]'); await sleep(300);
s = await stand();
ok(s.hg === "#0f1624" && s.einst.farbschemaNebula === "mitternacht" && s.einst.farbschema === "ozean", "Nebula: anderes Schema wählbar, gilt nur für Nebula");

await page.reload(); await sleep(700);
s = await stand();
ok(s.nebula && s.hg === "#0f1624", "nach Neuladen: Nebula mit Mitternacht");

await zuFarben();
await waehle("klassisch");
s = await stand();
ok(!s.nebula && s.hg === "#f2f8f9" && s.knopf === "Klassisch", "zurück zu Klassisch: wieder Ozean, keine Nebula-Klasse");
const css = await page.evaluate(() => [...document.querySelectorAll("style")].some(x => x.textContent.replaceAll(":not(.ober-nebula)", "").includes("ober-nebula")));
ok(!css, "Klassisch: keine Nebula-Regeln im Stil");

// Symbole: Nebula-Satz vorhanden (Komponente wird ab Schritt 3 auf den Bildschirmen eingesetzt)
ok(await page.evaluate(() => !document.querySelector("svg.nsym")), "Klassisch: keine Nebula-Symbole");

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
