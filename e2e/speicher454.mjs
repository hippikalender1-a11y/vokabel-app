import puppeteer from "puppeteer-core";

// 454: Speicher-Anzeige (480: Einstellungen › App, offen ohne Antippen), Hinweis „fast voll“ (ab 80 %, „Später“ = einen Tag still)
// und Warnung, wenn eine Änderung nicht gespeichert werden konnte (vorher verschluckt)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const warnung = () => page.evaluate(() => { const w = document.querySelector("[data-speicher-warnung]"); return w ? { art: w.dataset.speicherWarnung, text: w.innerText.replace(/\s+/g, " ") } : null; });
const zurSicherung = async () => {
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen") && !t.matches(".kopf-bereich.aktiv"))?.click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="sicherung"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(300);
  await page.evaluate(() => { if (!document.querySelector("[data-sicherung]")) document.querySelector('[data-einst-unter="sicherung"]').click(); }); await sleep(300);
};
const zurApp = async () => {
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen") && !t.matches(".kopf-bereich.aktiv"))?.click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="app"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(300);
};
const stand = () => page.evaluate(() => { const z = document.querySelector("[data-speicher-stand]"); return z ? { p: Number(z.dataset.speicherStand), text: z.innerText.replace(/\s+/g, " ") } : null; });

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload(); await sleep(500);
await zurSicherung();
ok(!(await page.$("[data-sicherung] [data-speicher-stand]")), "480: nicht mehr unter Sicherung");
await zurApp();
ok(!!(await page.$('[data-einst-kopf="app"] ~ * [data-speicher-stand], .einst-inhalt [data-speicher-karte]')) && !(await page.evaluate(() => document.querySelector('[data-einst-unter].offen'))), "480: unter App offen sichtbar, ohne einen Knopf zu öffnen");
let s = await stand();
console.log("     leer:", JSON.stringify(s));
ok(s && /^Speicher \d+,\d MB von ca\. 5,0 MB belegt \(\d+ %\)$/.test(s.text) && s.p <= 1, "Einstellungen › App: Zeile „Speicher … MB von ca. 5,0 MB belegt (… %)“");
ok(!(await warnung()), "fast leer: keine Warnung");

// fast voll: 85 %
await page.evaluate(() => localStorage.setItem("x_fuellung", "a".repeat(Math.round(5 * 1024 * 1024 * 0.85))));
await page.reload(); await sleep(600);
let w = await warnung();
console.log("     85 %:", JSON.stringify(w));
ok(w?.art === "fast" && /Speicher fast voll/.test(w.text) && /8[45] %/.test(w.text), "85 %: Hinweis „Speicher fast voll“ mit Stand");
await zurApp();
s = await stand();
ok(s.p >= 84 && s.p <= 86, `Einstellungen zeigt ${s.p} %`);
await page.click('[data-speicher-knopf="spaeter"]'); await sleep(200);
ok(!(await warnung()), "„Später“: Hinweis weg");
await page.reload(); await sleep(600);
ok(!(await warnung()), "nach Neuladen: bleibt für heute still");

// voll: Speicher bis zum Rand füllen, dann eine Änderung speichern lassen
const voll = await page.evaluate(() => { let n = 0, stueck = "b".repeat(64 * 1024);
  try { for (;;) { localStorage.setItem("x_rand" + n, stueck); n++; } } catch { /* voll */ }
  let klein = "c".repeat(1024); try { for (let i = 0; ; i++) localStorage.setItem("x_klein" + i, klein); } catch { /* ganz voll */ }
  localStorage.removeItem("vokabel_einstellungen");   // die Einstellungen werden gleich NEU geschrieben (Überschreiben gleich großer Einträge gelingt auch bei vollem Speicher)
  try { for (let i = 0; ; i++) localStorage.setItem("x_mini" + i, "d"); } catch { /* wieder ganz voll */ }
  return n; });
console.log("     zusätzlich", voll, "Stücke à 64 KB geschrieben, bis der Speicher voll war");
ok(!(await warnung()), "noch kein Speichern versucht: keine Warnung");
await zurSicherung();
await page.evaluate(() => document.querySelector('[data-einst-unter="erinnerung"]')?.click()); await sleep(300);
await page.evaluate(() => { const b = [...document.querySelectorAll("[data-sicherung-tage-wahl]")].find(x => !x.classList.contains("aktiv")); b?.click(); }); await sleep(400);
w = await warnung();
console.log("     voll:", JSON.stringify(w));
ok(w?.art === "voll" && /Speicher voll/.test(w.text) && /nicht gespeichert/.test(w.text), "Änderung scheitert: Warnung „⚠ Speicher voll – … nicht gespeichert“");
await page.click('[data-speicher-knopf="ok"]'); await sleep(200);
ok(!(await warnung()) || (await warnung()).art === "fast", "„OK“ schließt die Warnung");

await page.evaluate(() => localStorage.clear());
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
