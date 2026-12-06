import puppeteer from "puppeteer-core";
import { menueShim, listeWaehlen, paketGroesse } from "./hilfen.mjs";

// 437: Paket-Leiste zählt die Fälligen mit – Gesamtzahl von Anfang an = neue + geplante Fällige,
// die Leiste wächst unterwegs nicht mehr und ist am Ende genau voll
// 438: Knöpfe am Paket-Ende (Nächste N / Letzte N, Größenwahl) zählen die noch kommenden Fälligen mit
// (12 neue + 3 Fällige, Pakete 5 · 5 · 5 – so kann das Quiz nicht vor den Fälligen enden)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
await page.evaluateOnNewDocument(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const s = window.speechSynthesis; s.getVoices = () => []; s.speak = () => {}; s.cancel = () => {}; });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const leiste = () => page.evaluate(() => { const l = document.querySelector("[data-paket-leiste]"); if (!l) return null;
  return { stand: l.dataset.kopfFortschritt, gesamt: l.querySelector("[data-paket-gesamt]")?.textContent,
    teile: [...l.querySelectorAll("[data-paket-teil]")].map(t => `${t.dataset.paketTeil}:${t.dataset.paketN}`).join(",") }; });
const frage = () => page.evaluate(() => document.querySelector("[data-karte-frage] .quiz-frage-text")?.textContent.trim());
const gefragt = [];
const antworte = async n => { for (let k = 0; k < n; k++) {
  const f = await frage(); if (f) gefragt.push(f);
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(250);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(1300); } };
const knopf = () => page.evaluate(() => ({ text: document.querySelector("[data-naechstes-paket]")?.textContent.trim(),
  groessen: [...document.querySelectorAll("[data-paket-groessen] button")].map(b => b.textContent.trim()).join(",") }));
const zumPaketEnde = async () => { await page.evaluate(() => document.querySelector("[data-zur-auswertung]")?.click()); await sleep(400); return knopf(); };
const naechstesPaket = async () => {
  await page.evaluate(() => [...document.querySelectorAll("[data-paket-groessen] button")].find(b => b.textContent.trim() === "5")?.click()); await sleep(300);
  await page.evaluate(() => document.querySelector("[data-naechstes-paket]")?.click()); await sleep(900);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const alt = new Date(Date.now() - 20 * 86400000).toISOString();   // fällig: gelernt (Score 3), Stufe seit 20 Tagen
  // 12 neue + 3 eigene fällige
  const voks = Array.from({ length: 15 }, (_, i) => ({ id: i + 1, E1: { wert: i < 12 ? `neu${i}` : `fae${i}`, falsch: [] }, D1: { wert: i < 12 ? `Neu${i}` : `Fällig${i}`, falsch: [] },
    ...(i >= 12 ? { fortschritt: { score: 3, letzteAbfrage: alt, stufeSeit: alt } } : {}) }));
  localStorage.setItem("vokabel_liste_liste_1700000000004", JSON.stringify({ id: "liste_1700000000004", name: "Epsilon", sprache: "en", spalten: sp, naechste_id: 16, vokabeln: voks }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "liste_1700000000004", name: "Epsilon", sprache: "en", platz: { z: 0, s: 0 } }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await listeWaehlen(page, "Epsilon");
const titel = await page.evaluate(() => __txt(document.querySelector("[data-start-titel]")));
ok(/0\/12 Vokabeln \+ ◇ 0\/3/.test(titel || ""), `Start: 12 neue + 3 Fällige (${titel})`);
await paketGroesse(page, 5);
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);

let l = await leiste();
ok(l?.gesamt === "15" && l.stand === "0/15" && l.teile === "aktuell:5,leer:5,leer:5", `437: von Anfang an 15 (12 neue + 3 Fällige), Pakete 5 · 5 · 5 (${JSON.stringify(l)})`);
await antworte(5);
let k = await zumPaketEnde();
ok(k.text === "Nächste 5 Vokabeln" && k.groessen === "5,Alle", `438: nach Paket 1 – „Nächste 5“, 10 übrig samt Fälligen (${JSON.stringify(k)})`);
await naechstesPaket();
l = await leiste();
ok(l?.gesamt === "15" && l.stand === "5/15" && l.teile === "voll:5,aktuell:5,leer:5", `437: zweites Paket – Gesamtzahl bleibt 15 (${JSON.stringify(l)})`);
await antworte(5);
k = await zumPaketEnde();
ok(k.text === "Letzte 5 Vokabeln" && k.groessen === "", `438: nach Paket 2 – „Letzte 5 Vokabeln“ samt Fälligen (${JSON.stringify(k)})`);
await naechstesPaket();
l = await leiste();
ok(l?.gesamt === "15" && l.stand === "10/15" && l.teile === "voll:5,voll:5,aktuell:5", `437: letztes Paket – 5 übrig, kein neues Stück (${JSON.stringify(l)})`);
await antworte(4);
l = await leiste();
ok(l?.stand === "14/15" && l.gesamt === "15", `437: im letzten Paket 14/15 (${JSON.stringify(l)})`);
await antworte(1);
const fae = gefragt.filter(x => /Fällig/.test(x)).length, neu = gefragt.filter(x => /^Neu/.test(x)).length;
ok(fae === 3 && neu === 12, `437: abgefragt 12 neue + 3 Fällige (${neu} + ${fae}: ${gefragt.join(",")})`);
const ende = await page.evaluate(() => (document.body.innerText.match(/Alle (\d+) Vokabeln dieses Quiz abgefragt/) || [])[1] || null);
ok(ende !== null, `437: Quiz am Ende fertig (${ende})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
