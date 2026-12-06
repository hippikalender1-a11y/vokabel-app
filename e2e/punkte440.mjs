import puppeteer from "puppeteer-core";
import { menueShim, listeWaehlen, paketGroesse } from "./hilfen.mjs";

// 440: zentrale Zählung – über dem Start-Knopf die Gesamtzahl des ganzen Quiz (ohne Aufteilung), auf dem Knopf die Aufschlüsselung
// (zu lernen · fällig · heute · gelernt); „Heute“ wirkt nur auf die Gruppe aus „Zu lernen“ (Filter) und Gelernten;
// Fällige mit Anteil (lang drücken, bezogen auf „Zu lernen“); Schalter aus = „◇ Fäll./Gel.“; Leiste, Pause und Übersicht stimmen überein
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
const stand = () => page.evaluate(() => {
  const s = k => document.querySelector(`[data-schalter-zeile] [data-schalter="${k}"]`);
  return { titel: __txt(document.querySelector("[data-start-titel]")), knopf: __txt(document.querySelector("[data-start-teile]")),
    zl: __txt(s("grund")).replace(/\D.*$/, ""), f: __txt(s("faellig")), fLabel: s("faellig")?.closest(".quiz-zeile-zelle")?.querySelector(".quiz-zeile-label") ? __txt(s("faellig").closest(".quiz-zeile-zelle").querySelector(".quiz-zeile-label")) : null,
    h: __txt(s("heute")) }; });
const klick = async k => { await page.evaluate(k => document.querySelector(`[data-schalter-zeile] [data-schalter="${k}"]`).click(), k); await sleep(300); };
const leiste = () => page.evaluate(() => { const l = document.querySelector("[data-paket-leiste]"); return l ? `${l.dataset.kopfFortschritt}|${l.querySelector("[data-paket-gesamt]")?.textContent}` : null; });
const antworte = async n => { for (let k = 0; k < n; k++) {
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(200);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(1100); } };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const tag = d => new Date(Date.now() - d * 86400000).toISOString(), jetzt = new Date().toISOString();
  const voks = []; let id = 1;
  const dazu = (n, art, f) => { for (let i = 0; i < n; i++, id++) voks.push({ id, E1: { wert: `${art}${i}`, falsch: [] }, D1: { wert: `${art}-${i}`, falsch: [] }, ...(f ? { fortschritt: f() } : {}) }); };
  dazu(40, "neu", null);
  dazu(30, "vergessen", () => ({ score: -1, letzteAbfrage: tag(5) }));
  dazu(45, "gewusst", () => ({ score: 1, letzteAbfrage: tag(5) }));
  dazu(22, "faellig", () => ({ score: 3, letzteAbfrage: tag(20), stufeSeit: tag(20) }));
  dazu(20, "gelernt", () => ({ score: 3, letzteAbfrage: tag(2), stufeSeit: tag(2) }));
  dazu(10, "hvergessen", () => ({ score: -1, letzteAbfrage: jetzt }));
  dazu(10, "hgewusst", () => ({ score: 1, letzteAbfrage: jetzt }));
  dazu(5, "hgelernt", () => ({ score: 3, letzteAbfrage: jetzt, stufeSeit: tag(2) }));
  dazu(6, "hneu", () => ({ score: 0, letzteAbfrage: jetzt }));   // heute zum ersten Mal abgefragt (Score 0) – zählt zu „Gewusst“, nicht zu „Neu“
  localStorage.setItem("vokabel_liste_liste_1700000000004", JSON.stringify({ id: "liste_1700000000004", name: "Eng 6", sprache: "en", spalten: sp, naechste_id: id, vokabeln: voks }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "liste_1700000000004", name: "Eng 6", sprache: "en", platz: { z: 0, s: 0 } }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await listeWaehlen(page, "Eng 6");
await paketGroesse(page, 20);
// „Zu lernen“ nur Vergessen · Gewusst
await klick("grund"); await page.evaluate(() => document.querySelector('[data-lern-teil="nie"]')?.click()); await sleep(300); await klick("grund");

let s = await stand();
ok(s.zl === "75" && s.f === "+ 22" && s.h === "26" && s.titel === "0/97 Vokabeln" && s.knopf === "75 zu lernen + ◇ 22 fällig",
  `Gesamtzahl 97 über dem Knopf, Knopf 75 zu lernen + ◇ 22 fällig; Heute 26 = nur aus Vergessen · Gewusst (ohne die heute abgefragte Gelernte) (${JSON.stringify(s)})`);
await klick("heute");
s = await stand();
ok(s.titel === "0/123 Vokabeln" && s.knopf === "75 zu lernen + ◇ 22 fällig + 26 heute", `Heute an: + 26, Gesamtzahl wächst genau darum (${JSON.stringify(s)})`);
await klick("faellig");   // → Gelernte
s = await stand();
ok(s.fLabel === "◆ Gelernte" || /Gelernte/.test(s.fLabel || ""), `Stufe Gelernte (${s.fLabel})`);
ok(s.h === "+ 31" && s.knopf === "75 zu lernen + ◇ 22 fällig + 31 heute + 20 gelernt" && s.titel === "0/148 Vokabeln",
  `Gelernte: fällige zuerst, heute abgefragte Gelernte unter „heute“, der Rest „gelernt“ – Rechnung geht auf (${JSON.stringify(s)})`);
await klick("faellig");   // → aus
s = await stand();
ok(/Fäll\.\/Gel\./.test(s.fLabel || "") && s.knopf === "75 zu lernen + 26 heute" && s.titel === "0/101 Vokabeln", `aus: Überschrift „◇ Fäll./Gel.“, nur zu lernen + heute (${JSON.stringify(s)})`);
await klick("faellig");   // → Fällige
await klick("heute");     // Heute aus
// Anteil der Fälligen: lang drücken → Regler, 20 % von 75 = 15
await page.evaluate(() => { const el = document.querySelector('[data-schalter-zeile] [data-schalter="faellig"]'), r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 5 })); }); await sleep(400);
const regler = await page.evaluate(() => document.querySelector("[data-info-regler-wert]")?.textContent);
ok(regler === "alle", `lang drücken auf „Fällige“: Regler, Vorgabe „alle“ (${regler})`);
await page.evaluate(() => { const i = document.querySelector("[data-info-regler] input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "20"); i.dispatchEvent(new Event("input", { bubbles: true })); }); await sleep(300);
await page.mouse.click(5, 400); await sleep(300);
s = await stand();
ok(s.f === "+ 15" && s.knopf === "75 zu lernen + ◇ 15 fällig" && s.titel === "0/90 Vokabeln", `Anteil 20 %: 15 der 22 fälligen (20 % von 75) (${JSON.stringify(s)})`);

// Quiz: Leiste rechts dieselbe Gesamtzahl, Pause-Seite und Übersicht danach auch
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(900);
ok(await leiste() === "0/90|90", `Leiste: 0/90, rechts 90 (${await leiste()})`);
const kopf = await page.evaluate(() => [...document.querySelectorAll(".topbar *")].map(e => e.childElementCount ? "" : e.textContent.trim()).find(t => /^\d+ \/ \d+$/.test(t)));
ok(kopf === "1 / 20", `oben die Stelle im laufenden Paket (${kopf})`);
await antworte(3);
await page.evaluate(() => document.querySelector("[data-quiz-pause]")?.click()); await sleep(800);
const pause = await page.evaluate(() => document.querySelector("[data-paket-ende-stand]")?.dataset.paketEndeStand);
ok(pause === "3/90", `Pause-Seite: 3/90 – nur die beantworteten zählen (${pause})`);
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Zur Übersicht")?.click()); await sleep(900);
s = await stand();
const summe = (s.knopf.match(/\d+/g) || []).reduce((a, b) => a + Number(b), 0);
ok(s.titel === "3/90 Vokabeln" && summe === 87, `Übersicht nach der Pause: 3/90, Knopf zusammen 87 = 90 − 3 (${JSON.stringify(s)})`);
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(900);
ok(await leiste() === "3/90|90", `weiter: Leiste 3/90 (${await leiste()})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
