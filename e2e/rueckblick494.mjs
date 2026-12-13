import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 494: Rückblick (in der Abfrage zurückgewischt) – Vokabel noch einmal vorlesen: Karte antippen (wie in der Abfrage) oder
// Lautsprecher-Knopf im Kopf von Frage und Antwort; beim Zurückwischen selbst wird nichts automatisch vorgelesen. Beide Oberflächen.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.evaluateOnNewDocument(() => {
  window.__gesprochen = [];
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = ""; this.voice = null; } };
  Object.defineProperty(window, "speechSynthesis", { value: {
    getVoices: () => [], cancel() {}, addEventListener() {}, speaking: false, pending: false,
    speak(u) { window.__gesprochen.push({ text: u.text, lang: u.lang }); },
  } });
});
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const gesprochen = () => page.evaluate(() => window.__gesprochen.map(x => `${x.text}@${(x.lang || "").slice(0, 2)}`));
const leeren = () => page.evaluate(() => { window.__gesprochen = []; });

const lade = async ober => {
  await page.goto(URL);
  await page.evaluate(ober => {
    localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l1", JSON.stringify({ id: "l1", name: "Beta", sprache: "en", spalten: sp, naechste_id: 4,
      vokabeln: [["one","eins"],["two","zwei"],["three","drei"]].map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l1", name: "Beta", sprache: "en", platz: { z: 0, s: 0 } }]));
    const k = { listenIds: ["l1"], vokabelAuswahl: [], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
      quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [{ id:"sB", name:"Teil B", timestamp:2, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", autoplay: true, vorlesen: ["E1", "D1"], oberflaeche: ober }));
  }, ober);
  await page.reload(); await sleep(900);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(600);
  await page.evaluate(() => document.querySelector('[data-liste-id="l1"]')?.click()); await sleep(900);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(900);
  await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(900);
  await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(300);
  await page.evaluate(() => document.querySelector(".karte-btn-ja")?.click()); await sleep(1400);
};
const wischeZurueck = async () => {
  await page.evaluate(() => { const s = document.querySelector(".sektion"); const t = x => new Touch({ identifier: 1, target: s, clientX: x, clientY: 400 });
    s.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [t(60)], changedTouches: [t(60)] }));
    s.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, touches: [t(330)], changedTouches: [t(330)] }));
    s.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [t(330)] })); }); await sleep(600);
};

for (const ober of ["klassisch", "nebula"]) {
  await lade(ober);
  await leeren();
  await wischeZurueck();
  ok(await page.$("[data-rueckblick]"), `${ober}: zurückgewischt – Rückblick`);
  ok((await gesprochen()).length === 0, `${ober}: beim Zurückwischen nichts automatisch vorgelesen (${(await gesprochen()).join(" | ")})`);
  const kn = await page.evaluate(() => [...document.querySelectorAll("[data-rueck-vorlesen]")].map(b => b.dataset.rueckVorlesen + ":" + (b.querySelector("svg.nsym")?.dataset.nsym || (b.querySelector("svg") ? "ico" : "-"))));
  ok(kn.length === 2 && kn[0].startsWith("frage:") && kn[1].startsWith("antwort-0:") && kn.every(x => x.endsWith(ober === "nebula" ? ":lautsprecher" : ":ico")),
    `${ober}: Lautsprecher-Knopf bei Frage und Antwort (${kn.join(", ")})`);
  const fahne = await page.evaluate(() => { const b = document.querySelector("[data-rueck-markieren]"); return b?.querySelector("svg.nsym")?.dataset.nsym || b?.textContent; });
  ok(fahne === (ober === "nebula" ? "markieren" : "🚩"), `495: Fähnchen im Rückblick ${ober === "nebula" ? "als Symbol" : "wie bisher"} (${fahne})`);
  const fr = await page.evaluate(() => document.querySelector("[data-rueck-frage] .quiz-frage-text").textContent.trim());
  const an = await page.evaluate(() => document.querySelector("[data-rueck-antwort] strong").textContent.trim());
  const paar = { eins: "one", zwei: "two", drei: "three" };
  ok(paar[fr] === an, `${ober}: Rückblick zeigt ${fr} → ${an}`);
  await page.evaluate(() => document.querySelector('[data-rueck-vorlesen="frage"]').click()); await sleep(200);
  ok((await gesprochen()).join("|") === `${fr}@de`, `${ober}: Knopf an der Frage liest die Frage (deutsch) (${(await gesprochen()).join(" | ")})`);
  await leeren();
  await page.evaluate(() => document.querySelector('[data-rueck-vorlesen="antwort-0"]').click()); await sleep(200);
  ok((await gesprochen()).join("|") === `${an}@en`, `${ober}: Knopf an der Antwort liest die Antwort (englisch) (${(await gesprochen()).join(" | ")})`);
  await leeren();
  await page.evaluate(() => document.querySelector("[data-rueck-antwort] strong").click()); await sleep(200);
  ok((await gesprochen()).join("|") === `${an}@en`, `${ober}: Antwortkarte antippen liest vor (${(await gesprochen()).join(" | ")})`);
  await leeren();
  await page.evaluate(() => document.querySelector("[data-rueck-frage] .quiz-frage-text").click()); await sleep(200);
  ok((await gesprochen()).join("|") === `${fr}@de` && await page.$("[data-rueckblick]"), `${ober}: Fragekarte antippen liest vor, Rückblick bleibt (${(await gesprochen()).join(" | ")})`);
}

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
