import puppeteer from "puppeteer-core";
import { quizEinstellungen, listenZu, listeWaehlen } from "./hilfen.mjs";

// 455: Quiz mit 25 Vokabeln – 15 zu lernen, 4 heute abgefragte (Gewusst), 6 heute gelernt gewordene.
// Früher: „Fäll./Gel.“ gesperrt (die heute Gelernten zählten nirgends) → nur 19 erreichbar. Jetzt: Gelernte lassen sich einschalten.
// 456: Gelernte zählen die heute abgefragten mit, solange „Heute“ an ist (doppelt gezeigt); ein Knopf mit 0 ist immer deaktiviert.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const jetzt = new Date().toISOString(), alt = new Date(Date.now() - 5 * 86400000).toISOString();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = i => i < 15 ? { score: 1, letzteAbfrage: alt } : i < 19 ? { score: 1, letzteAbfrage: jetzt } : { score: 3, letzteAbfrage: jetzt, stufeSeit: jetzt };
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Eng 6", sprache:"en", spalten: sp, naechste_id: 26,
    vokabeln: Array.from({ length: 25 }, (_, i) => ({ id: i + 1, E1: { wert: "w" + i, falsch: [] }, D1: { wert: "W" + i, falsch: [] }, fortschritt: f(i) })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Eng 6", sprache:"en" }]));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await quizEinstellungen(page);
await listeWaehlen(page, "Eng 6");
await listenZu(page); await sleep(400);

const stand = () => page.evaluate(() => {
  const k = s => document.querySelector(`[data-schalter="${s}"]`);
  return { zuLernen: k("grund")?.textContent.trim(), fg: k("faellig")?.textContent.trim(), fgGesperrt: k("faellig")?.hasAttribute("data-gesperrt"),
    stufe: k("faellig")?.dataset.filterStufe, heute: k("heute")?.textContent.trim(), teile: document.querySelector("[data-start-teile]")?.textContent.trim() };
});
let s = await stand();
console.log("     vorher:", JSON.stringify(s));
ok(s.zuLernen === "15" && /4/.test(s.heute) && s.teile === "15 zu lernen", "Ausgangslage wie beim Nutzer: 15 zu lernen, Heute 4");
ok(s.fg === "0" && s.fgGesperrt, `456: Heute aus – „Fäll./Gel.“ zeigt 0 und ist deaktiviert (alle 6 Gelernten heute schon dran) (${s.fg})`);
await page.click('[data-schalter="heute"]'); await sleep(300);
s = await stand();
console.log("     Heute an:", JSON.stringify(s));
ok(s.fg === "6" && !s.fgGesperrt && /^[+] 4$/.test(s.heute), `456: Heute an – „Fäll./Gel.“ zeigt 6 (was antippen bringt), freigegeben (${s.fg} / ${s.heute})`);
await page.click('[data-schalter="faellig"]'); await sleep(300);
s = await stand();
const summe = (s.teile.match(/\d+/g) || []).map(Number).reduce((a, b) => a + b, 0);
console.log("     Gelernte an:", JSON.stringify(s));
ok(s.stufe === "gelernt", "antippen: Stufe „Gelernte“ (keine Fälligen)");
ok(/^[+] 6$/.test(s.fg) && /^[+] 10$/.test(s.heute), `456: Gelernte „+ 6“ und Heute „+ 10“ (die 6 doppelt gezeigt) (${s.fg} / ${s.heute})`);
ok(summe === 25, `Gelernte + Heute an: alle 25 abfragbar (${s.teile})`);
await page.click('[data-schalter="heute"]'); await sleep(300);
s = await stand();
console.log("     Heute aus:", JSON.stringify(s));
ok(s.fg === "0" && s.fgGesperrt, `456: Heute wieder aus – Gelernte 0 und deaktiviert (${s.fg})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
