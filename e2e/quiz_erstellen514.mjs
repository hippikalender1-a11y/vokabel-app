import puppeteer from "puppeteer-core";
import { menueShim, neueSessionMenue, slotLaden, zuListen } from "./hilfen.mjs";

// 514: EIN Ablauf „Quiz erstellen“ – 1. Ein Quiz / In mehrere Quiz aufteilen, 2. (ohne vorgegebene Liste) Listen wählen, 3. Quiz-Tab:
// Vokabeln (Ein Quiz: Alle | Bereich wie gewohnt; aufteilen: Kasten ohne Namen) und die Einstellungen, 4. „Weiter“ → Ort und Name
// (beim Aufteilen: Grundname + Vorschau + eigener Ordner). Mehrere Listen beim Aufteilen wie eine. Abbrechen lädt das Vorherige wieder.
const URL = process.env.APP_URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots") || "null"));
const da = sel => page.evaluate(s => !!document.querySelector(s), sel);
const text = sel => page.evaluate(s => document.querySelector(s)?.textContent.trim() ?? null, sel);
const kontext = async sel => { await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(400); };
const kopfName = () => page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent.trim());

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const vok = (n, p) => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${p}word${i + 1}`, falsch: [] }, D1: { wert: `${p}Wort${i + 1}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 41, vokabeln: vok(40, "a") }));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify({ id:"l_b", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 11, vokabeln: vok(10, "b") }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:0,s:1} }]));
  const k = { listenIds:["l_b"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell" };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:1} }], gespeichert:[{ id:"g1", name:"Mein Quiz", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(800);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mein Quiz"))?.click()); await sleep(900); await slotLaden(page);
ok(await kopfName() === "Mein Quiz", `vorher geladen: Mein Quiz (${await kopfName()})`);

// ── A: Liste lang → ＋ Quiz erstellen → Ein Quiz → Bereich → Weiter → Ort und Name ──
await page.click("[data-slot-kopf-name]"); await sleep(300);
await zuListen(page);
await kontext('[data-liste-id="l_a"]');
await page.evaluate(() => __aktion("＋ Quiz erstellen").click()); await sleep(500);
ok(await da('[data-neue-session-dialog="art"]') && await text("[data-neu-listen]") === "Unit 1" && await text(".modal-titel") === "Quiz erstellen",
  `Schritt 1: „Quiz erstellen“ für Unit 1 – Ein Quiz / aufteilen (${await text("[data-neu-listen]")})`);
ok(await text('[data-neue-session-art="mehrere"]') === "In mehrere Quiz aufteilen", "Wahl heißt „In mehrere Quiz aufteilen“ (nicht Multiquiz)");
await page.click('[data-neue-session-art="eine"]'); await sleep(700);
ok(await da("[data-erstellen-eins]") && await da('[data-vokwahl="bereich"]') && await da('[data-erstellen-weiter="eins"]') && !(await da("[data-lernen-knopf]")),
  "Ein Quiz: Quiz-Tab mit Kopf „Neues Quiz“, Alle | Bereich, „Weiter“ statt Start");
ok(/Unit 1/.test(await text("[data-erstellen-eins]") || ""), `Kopf nennt die Liste (${await text("[data-erstellen-eins]")})`);
await page.click('[data-vokwahl="bereich"]'); await sleep(600);
ok(await page.evaluate(() => document.querySelectorAll('.vok-zeile[data-such-ziel="quiz"]').length) === 40 && !(await da("[data-erstellen-eins]")), "Bereich: die normale Bereichsauswahl (40 Vokabeln), Kopf ausgeblendet");
await page.evaluate(() => [...document.querySelectorAll('.vok-zeile[data-such-ziel="quiz"]')].slice(0, 5).forEach(z => z.click())); await sleep(300);
await page.click("[data-vok-bestaetigen]"); await sleep(600);
ok(await da("[data-erstellen-eins]") && /\(5 V\.\)/.test(await text('[data-anzahl="auswahl"]') || ""), `bestätigt: zurück, 5 Vokabeln (${await text('[data-anzahl="auswahl"]')})`);
await page.click('[data-erstellen-weiter="eins"]'); await sleep(500);
const nameA = await page.evaluate(() => document.querySelector("[data-erstellen-name]")?.value);
ok(await da("[data-erstellen-ok]") && /Unit 1/.test(nameA || "") && !(await da("[data-erstellen-vorschau]")), `Weiter: Ort und Name (${nameA})`);
await page.click('[data-erstellen-ordner-wahl="o1"]'); await sleep(200);
await page.click("[data-erstellen-ok]"); await sleep(900);
let d = await slots();
const neuA = d.gespeichert.find(x => x.id !== "g1");
ok(neuA && neuA.ordner === "o1" && JSON.stringify(neuA.konfiguration.listenIds) === '["l_a"]' && neuA.konfiguration.vokabelAuswahl.length === 5 && neuA.konfiguration.quizBereichTyp === "bereich",
  `gespeichert im Ordner „Englisch“, 5 Vokabeln aus Unit 1 (${neuA?.name} · ${neuA?.ordner} · ${neuA?.konfiguration?.vokabelAuswahl?.length})`);
ok(!(await da("[data-erstellen-eins]")) && await kopfName() === neuA?.name, `danach geladen: ${await kopfName()}`);

// ── B: Abbrechen lädt das Vorherige wieder ──
await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mein Quiz"))?.click()); await sleep(300);
if (await kopfName() !== "Mein Quiz") { await page.click("[data-slot-kopf-name]"); await sleep(300); await page.evaluate(() => document.querySelector("[data-pfad-zurueck], [data-ordner-zurueck]")?.click()); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mein Quiz"))?.click()); await sleep(900); }
await slotLaden(page);
const vorB = await kopfName();
await page.click("[data-slot-kopf-name]"); await sleep(300);
await zuListen(page);
await kontext('[data-liste-id="l_a"]');
await page.evaluate(() => __aktion("＋ Quiz erstellen").click()); await sleep(500);
await page.click('[data-neue-session-art="eine"]'); await sleep(700);
await page.click("[data-erstellen-abbrechen-ablauf]"); await sleep(900);
ok(!(await da("[data-erstellen-eins]")) && await kopfName() === vorB && (await slots()).gespeichert.length === 2, `Abbrechen: nichts angelegt, „${vorB}“ wieder geladen (${await kopfName()})`);

// ── C: freie Stelle → In mehrere Quiz aufteilen → zwei Listen → Kasten ohne Namen → Weiter → Grundname, Vorschau, eigener Ordner ──
await page.click("[data-slot-kopf-name]"); await sleep(300);
await neueSessionMenue(page); await sleep(300);
await page.click('[data-neue-session-art="mehrere"]'); await sleep(300);
ok(await da('[data-neue-session-dialog="liste"]') && await da('[data-neu-liste="l_a"]') && await da('[data-neu-liste="l_b"]') && await page.evaluate(() => document.querySelector("[data-neu-weiter]").disabled),
  "Schritt 2: Listen wählen (mehrere möglich), Weiter erst mit Auswahl");
await page.click('[data-neu-liste="l_a"]'); await page.click('[data-neu-liste="l_b"]'); await sleep(200);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-neu-liste]")].every(b => b.dataset.an === "an")), "beide Listen gewählt");
await page.click("[data-neu-weiter]"); await sleep(700);
ok(await da("[data-aufteilen]") && !(await da("[data-aufteilen-name]")) && !(await da("[data-aufteilen-gruppe]")) && /Unit 1 \+ Unit 2/.test(await text("[data-aufteilen]") || ""),
  "Aufteilen-Kasten für „Unit 1 + Unit 2“ – ohne Name und Ordner-Haken");
await page.click('[data-aufteilen-groesse="25"]'); await sleep(300);
const vs = await page.evaluate(() => [...document.querySelectorAll("[data-aufteilen-vorschau] > span")].map(s => s.textContent.trim()));
ok(vs.join("|") === "(1 - 25)|(26 - 50)", `Vorschau über beide Listen wie eine (${vs.join(" | ")})`);
ok(/2 Quiz/.test(await text('[data-erstellen-weiter="mehrere"]') || ""), `Knopf „Weiter · 2 Quiz“ (${await text('[data-erstellen-weiter="mehrere"]')})`);
await page.click('[data-erstellen-weiter="mehrere"]'); await sleep(500);
await page.click("[data-erstellen-name]", { clickCount: 3 }); await page.keyboard.press("Backspace"); await page.type("[data-erstellen-name]", "Mix"); await sleep(300);
const vsD = await page.evaluate(() => [...document.querySelectorAll("[data-erstellen-vorschau] > span")].map(s => s.textContent.trim()));
ok(vsD.join("|") === "Mix (1 - 25)|Mix (26 - 50)" && await page.evaluate(() => document.querySelector("[data-aufteilen-gruppe]").checked), `Fenster: Grundname mit Vorschau, eigener Ordner an (${vsD.join(" | ")})`);
await page.click("[data-erstellen-ok]"); await sleep(900);
d = await slots();
const mix = d.ordner.find(o => o.name === "Mix"), teile = d.gespeichert.filter(x => x.ordner === mix?.id);
ok(mix && teile.length === 2 && JSON.stringify(teile.map(x => x.name)) === '["Mix (1 - 25)","Mix (26 - 50)"]', `Ordner „Mix“ mit 2 Quiz (${teile.map(x => x.name).join(", ")})`);
const t2 = teile.find(x => x.name === "Mix (26 - 50)");
ok(t2 && JSON.stringify(t2.konfiguration.listenIds) === '["l_a","l_b"]' && t2.konfiguration.vokabelAuswahl.length === 25 && t2.konfiguration.vokabelAuswahl.includes("l_b__10") && t2.konfiguration.vokabelAuswahl.includes("l_a__26"),
  `Paket 2: 15 aus Unit 1 + 10 aus Unit 2 (${t2?.konfiguration?.listenIds} · ${t2?.konfiguration?.vokabelAuswahl?.length})`);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
