import puppeteer from "puppeteer-core";

// 467: Einstellungen › Farben › Oberfläche: Klassisch (Standard, unverändert) oder Nebula.
// Nebula: eigene Formen/Hintergrund (Klasse ober-nebula), eigene Vorlage „Nebula“ (nur dort in der Liste),
// 701: Nebula ist die einzige Oberfläche; Vorlagen und eigene Schemata bleiben wählbar.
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
const vorlagen = async () => {
  await page.evaluate(() => { const b = document.querySelector('[data-farb-tab="vorlagen"]'); if (!document.querySelector('[data-farbschema="natur"]')) b.click(); }); await sleep(300);
  return page.evaluate(() => [...document.querySelectorAll("[data-farbschema]")].map(b => b.dataset.farbschema));
};

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload(); await sleep(600);
await zuFarben();
let s = await stand();
ok(s.nebula && s.hg === "#0b1230", `Start: Nebula mit der Vorlage Nebula (${s.hg})`);
ok(s.knopf === undefined && !(await page.$("[data-oberflaeche-wahl]")), "701: keine Wahl der Oberfläche mehr");
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
ok(/radial-gradient/.test(bg), "Hintergrund mit Leuchtflecken");
const ecke = await page.evaluate(() => getComputedStyle(document.querySelector(".einst-kopf")).borderRadius);
ok(ecke === "14px", `Rundung der Kacheln aus der festen Stufe (${ecke})`);
const v = await vorlagen();
ok(v[0] === "nebula" && v.length > 20 && v.includes("ozean"), `Vorlage „Nebula“ steht vorn, die übrigen bleiben wählbar (${v.length})`);
await klick('[data-farbschema="mitternacht"]'); await sleep(300);
s = await stand();
ok(s.hg === "#0f1624" && s.einst.farbschemaNebula === "mitternacht", "anderes Schema wählbar");
await page.reload(); await sleep(700);
ok((await stand()).hg === "#0f1624", "nach Neuladen: weiter Mitternacht");

// 701: wer vorher Klassisch benutzt hat, bekommt Nebula; seine eigenen Schemata bleiben wählbar
await page.evaluate(() => localStorage.setItem("vokabel_einstellungen", JSON.stringify({ oberflaeche: "klassisch", farbschema: "eigen_1", eigeneSchemata: [{ id: "eigen_1", name: "Meins", basis: "natur", farben: { haupt: "#884422" } }], sprache: "alle" })));
await page.reload(); await sleep(700); await zuFarben();
s = await stand();
ok(s.nebula && s.hg === "#0b1230", `früher Klassisch: jetzt Nebula (${s.hg})`);
await klick('[data-farb-tab="eigene"]');
ok(!!(await page.$('[data-farbschema="eigen_1"]')), "eigenes Schema aus Klassisch ist noch da");
await klick('[data-farbschema="eigen_1"]'); await sleep(300);
ok((await stand()).einst.farbschemaNebula === "eigen_1", "… und lässt sich in Nebula verwenden");

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
