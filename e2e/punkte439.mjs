import puppeteer from "puppeteer-core";
import { menueShim, listeWaehlen, paketGroesse } from "./hilfen.mjs";

// 439: Das Quiz endet erst, wenn auch die geplanten Fälligen abgefragt sind – bleiben nach den letzten neuen
// Vokabeln Fällige übrig, kommen sie in ein weiteres Paket. Start-Knopf und Verlauf-Knopf zählen samt Fälliger.
// 8 neue + 4 Fällige, Paket 5, Zufall fest hoch (Fällige erst, wenn die neuen eines Pakets aufgebraucht sind):
// Paket 1 = 5 neue, Paket 2 = 3 neue + 2 Fällige, Paket 3 = 2 Fällige
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
await page.evaluateOnNewDocument(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const s = window.speechSynthesis; s.getVoices = () => []; s.speak = () => {}; s.cancel = () => {}; Math.random = () => 0.99; });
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
const start = () => page.evaluate(() => ({ knopf: __txt(document.querySelector("[data-start-knopf] span")), neuerDurchlauf: !!document.querySelector("[data-start-knopf]")?.textContent.includes("Neuer Durchlauf"),
  nurF: !!document.querySelector("[data-nur-faellige]") }));
const chip = async () => {
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(300);
  await page.evaluate(() => document.querySelector('[data-verlauf-kopf="zu"]')?.click()); await sleep(300);
  const t = await page.evaluate(() => document.querySelector("[data-verlauf-id]")?.textContent || null);
  await page.evaluate(() => document.querySelector('[data-verlauf-kopf="offen"]')?.click()); await sleep(200);
  return t; };
const pause = async () => { await page.evaluate(() => document.querySelector("[data-pause]")?.click()); await sleep(900); };
const naechstesPaket = async () => {
  await page.evaluate(() => [...document.querySelectorAll("[data-paket-groessen] button")].find(b => b.textContent.trim() === "5")?.click()); await sleep(300);
  await page.evaluate(() => document.querySelector("[data-naechstes-paket]")?.click()); await sleep(900);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const alt = new Date(Date.now() - 20 * 86400000).toISOString();
  const voks = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, E1: { wert: i < 8 ? `neu${i}` : `fae${i}`, falsch: [] }, D1: { wert: i < 8 ? `Neu${i}` : `Fällig${i}`, falsch: [] },
    ...(i >= 8 ? { fortschritt: { score: 3, letzteAbfrage: alt, stufeSeit: alt } } : {}) }));
  localStorage.setItem("vokabel_liste_liste_1700000000004", JSON.stringify({ id: "liste_1700000000004", name: "Epsilon", sprache: "en", spalten: sp, naechste_id: 13, vokabeln: voks }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "liste_1700000000004", name: "Epsilon", sprache: "en", platz: { z: 0, s: 0 } }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await listeWaehlen(page, "Epsilon");
await paketGroesse(page, 5);
let s = await start();
ok(s.knopf === "12 Vokabeln (davon ◇ 4)", `439: Start-Knopf zeigt die Gesamtzahl (${s.knopf})`);
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
await antworte(5);
let k = await zumPaketEnde();
ok(k.text === "Nächste 5 Vokabeln", `nach Paket 1: „Nächste 5 Vokabeln“ (${k.text})`);
await pause();
s = await start();
ok(s.knopf === "7 Vokabeln (davon ◇ 4)", `439: nach der Pause – Start-Knopf 7 samt Fälliger (${s.knopf})`);

await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
let l = await leiste();
ok(l?.gesamt === "12" && l.stand === "5/12", `Paket 2: Leiste 5/12 (${JSON.stringify(l)})`);
await antworte(5);
k = await zumPaketEnde();
const titel2 = await page.evaluate(() => document.querySelector(".topbar-title")?.textContent);
const jubel2 = await page.evaluate(() => !!document.querySelector("[data-jubel]"));
ok(titel2 === "Paket fertig" && !jubel2, `439: nach den letzten neuen ist das Quiz nicht zu Ende – 2 Fällige fehlen noch („${titel2}“, Jubel: ${jubel2})`);
ok(k.text === "Letzte 2 Vokabeln", `439: Knopf „Letzte 2 Vokabeln“ (${k.text})`);
await pause();
s = await start();
ok(!s.neuerDurchlauf && !s.nurF && s.knopf === "2 Vokabeln (davon ◇ 2)", `439: nach der Pause weiter im Quiz – kein „Neuer Durchlauf“ / „Nur Fällige“ (${JSON.stringify(s)})`);

await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
l = await leiste();
ok(l?.gesamt === "12" && l.stand === "10/12" && l.teile === "voll:5,voll:5,aktuell:2", `439: drittes Paket mit den 2 übrigen Fälligen (${JSON.stringify(l)})`);
await antworte(2);
await zumPaketEnde();
const ende3 = await page.evaluate(() => { const t = document.body.innerText; return { jubel: !!document.querySelector("[data-jubel]"), auswertung: /Quiz-Auswertung/.test(t) && /4 Fällige/i.test(t) }; });
ok(ende3.jubel || ende3.auswertung, `439: jetzt ist das Quiz zu Ende – Auswertung mit 4 Fälligen (${JSON.stringify(ende3)})`);
const fae = gefragt.filter(x => /Fällig/.test(x)), neu = gefragt.filter(x => /^Neu/.test(x));
ok(new Set(fae).size === 4 && fae.length === 4 && new Set(neu).size === 8 && neu.length === 8, `439: 8 neue + 4 Fällige, keine doppelt (${gefragt.join(",")})`);

// Verlauf-Knopf eines angefangenen Quiz (ohne gespeicherten Eintrag): Stand nach zwei Paketen, 8 neue + 4 Fällige geplant
await page.goto(URL); await sleep(300);
await page.evaluate(() => {
  localStorage.removeItem("vokabel_session_aktiv");
  const L = "liste_1700000000004", k = { listenIds: [L], vokabelAuswahl: [], bereichTyp: "alle", quizBereichTyp: "alle", quizAusgewaehlt: ["D1","E1"], quizFrageTyp: "D1", quizAntwortTypenGeordnet: ["E1"],
    quizInfoTypenSession: [], quizSpalteModus: { E1: "karte" }, quizZeigeInfo: {}, quizModus: "sequenziell", quizReihenfolge: "listennr" };
  const abg = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `${L}__${i}`);
  localStorage.setItem("vokabel_slots", JSON.stringify({ ordner: [], gespeichert: [], verlauf: [{ id: "v1", name: "Engl · 06.12.26, 10:15", timestamp: Date.now(), konfiguration: k, paket: true,
    sessionFortschritte: { uebersetzung: { abgefragt: abg, gesamt: 8, paketGroesse: 5, startScores: Object.fromEntries([1,2,3,4,5,6,7,8].map(i => [`${L}__${i}`, null])), faelligZiel: 4, faelligIds: abg.slice(8), paketGroessen: [5, 5] } } }] }));
});
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
const c = await chip();
ok(/· 10\/12$/.test(c || ""), `439: Verlauf-Knopf zählt die geplanten Fälligen mit – 10/12 statt 10/8 (${c})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
