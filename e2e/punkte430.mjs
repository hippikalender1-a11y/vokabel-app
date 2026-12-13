import puppeteer from "puppeteer-core";
import { menueShim, zuListen } from "./hilfen.mjs";

// 430: Kachel ganz gelernt und nichts fällig → Füllung wie heute ganz abgefragt (Quiz- und Listen-Kacheln)
// 432: Statistik, Langzeit-Balken – fällige Teile aufgehellt grün (Rolle --faellig-hell) statt weiß
// 433: Überschriften „◇ Fällige“ / „◆ Gelernte“ und „◇ 25 % Langzeitgedächtnis“
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const alt = "2026-01-01T10:00:00.000Z";

await page.goto(URL);
await page.evaluate(alt => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const jetzt = new Date(Date.now() - 3600000).toISOString(), gestern = new Date(Date.now() - 86400000 * 1.5).toISOString();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Fremd",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const ruht = { score: 3, streak: 0, aufgedecktStreak: 0, letzteAbfrage: gestern, stufeSeit: jetzt };
  const faellig = { score: 3, streak: 0, aufgedecktStreak: 0, letzteAbfrage: alt, stufeSeit: alt };
  const liste = (id, name, fs) => localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: fs.length + 1,
    vokabeln: fs.map((f, i) => ({ id: i + 1, E1: { wert: `${name}${i}`, falsch: [] }, D1: { wert: `${name.toUpperCase()}${i}`, falsch: [] }, ...(f ? { fortschritt: f } : {}) })) }));
  liste("l_a", "Fertig", [ruht, ruht, ruht, ruht]);
  liste("l_b", "Faellig", [ruht, ruht, ruht, faellig]);
  liste("l_c", "Neu", [null, null]);
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Fertig", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Faellig", sprache:"en", platz:{z:0,s:1} }, { id:"l_c", name:"Neu", sprache:"en", platz:{z:1,s:0} }]));
  const k = id => ({ listenIds:[id], vokabelAuswahl: [], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [
    { id:"sA", name:"Quiz Fertig", timestamp:1, konfiguration:k("l_a"), sessionFortschritt:null, platz:{z:0,s:0} },
    { id:"sB", name:"Quiz Faellig", timestamp:2, konfiguration:k("l_b"), sessionFortschritt:null, platz:{z:0,s:1} },
    { id:"sC", name:"Quiz Neu", timestamp:3, konfiguration:k("l_c"), sessionFortschritt:null, platz:{z:1,s:0} } ] }));
}, alt);
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
const offen = async () => { await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400); };
const zu = async () => { await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400); };
const modus = async m => { for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) !== m; i++) {
  await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.click()); await sleep(300); } };

// 430: Quiz-Kacheln
await offen(); await modus("quiz");
const quiz = await page.evaluate(() => Object.fromEntries(["sA","sB","sC"].map(id => { const el = document.querySelector(`[data-slot-id="${id}"]`); return [id, `${el?.dataset.heute}|${/heute-farbe/.test(el?.getAttribute("style") || "") ? "voll" : "leer"}`]; })));
ok(quiz.sA === "100|voll" && quiz.sB.startsWith("0|") && quiz.sC.startsWith("0|"), `Quiz-Kacheln: ganz gelernt ohne Fällige gefüllt, mit Fälliger bzw. neu nicht (${JSON.stringify(quiz)})`);
// 430: Listen-Kacheln
await modus("listen");
const listen = await page.evaluate(() => Object.fromEntries(["l_a","l_b","l_c"].map(id => [id, document.querySelector(`[data-liste-id="${id}"]`)?.dataset.heute])));
ok(listen.l_a === "100" && listen.l_b === "0" && listen.l_c === "0", `Listen-Kacheln: dasselbe (${JSON.stringify(listen)})`);

// 433: Überschriften im Quiz (Quiz mit fälliger Vokabel laden)
await modus("quiz");
await page.evaluate(() => document.querySelector('[data-slot-id="sB"]').click()); await sleep(900);
await zu();
const labels = await page.evaluate(() => [...document.querySelectorAll(".quiz-zeile-label")].map(x => x.textContent.trim()));
ok(labels.includes("Fällige") && labels.some(x => /^\d+ % Langzeitgedächtnis$/.test(x)), `492: Überschriften ohne Raute (${labels.join(" | ")})`);
await page.evaluate(() => document.querySelector('button[data-schalter="faellig"]')?.click()); await sleep(300);
const labels2 = await page.evaluate(() => [...document.querySelectorAll(".quiz-zeile-label")].map(x => x.textContent.trim()));
ok(labels2.includes("Gelernte"), `492: Stufe „Gelernte“ ohne Raute (${labels2.join(" | ")})`);

// 432: Statistik – Langzeit-Balken, fällige Teile aufgehellt
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Statistik"))?.click()); await sleep(900);
const teil = await page.evaluate(() => { const el = document.querySelector('[data-st-langzeit] [data-st-teil="f"]'); if (!el) return null;
  const c = getComputedStyle(el).backgroundColor, karte = getComputedStyle(document.body).getPropertyValue("--karte").trim(); return { inline: el.style.background, c, karte }; });
ok(teil && /faellig-hell/.test(teil.inline) && !/rgb\(255, 255, 255\)/.test(teil.c), `fällige Teile in --faellig-hell, nicht weiß (${JSON.stringify(teil)})`);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
