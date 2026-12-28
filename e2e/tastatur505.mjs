import puppeteer from "puppeteer-core";
import { slotLaden } from "./hilfen.mjs";

// 505: eigene Tastatur – Eingabefeld ohne Handy-Tastatur (inputmode none), Tasten schreiben ins Feld, ⌫, Sonderzeichen der Sprache,
// „Prüfen ↵“ prüft; Puzzle als Tastatur (nur Buchstaben des Worts antippbar, Zahl bei mehrfachen); Vorgabe (691) = auf Handy/Tablet die eigene; „Handy-Tastatur“ gewählt = Tastatur des Geräts.
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 800 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = [["été", "Sommer"]];

const lade = async (einst, modus) => {
  await page.goto(URL);
  await page.evaluate((W, einst, modus) => {
    localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", ...einst }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Mix", sprache:"fr", spalten: sp, naechste_id: 2,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Mix", sprache:"fr" }]));
    const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
      quizInfoTypenSession:[], quizSpalteModus:{ E1: modus }, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g", name:"Mix", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  }, W, einst, modus);
  await page.reload(); await sleep(500);
  await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mix")).click()); await sleep(700); await slotLaden(page);
  await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
};
const taste = z => page.evaluate(z => document.querySelector(`[data-tast="${z}"]`)?.click(), z);
const wert = () => page.evaluate(() => document.querySelector("input.inp")?.value);
const score = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_fr")).vokabeln[0].fortschritt?.score ?? null);

// ── Tippen mit eigener Tastatur ──
await lade({ tastatur: "immer" }, "tippen");
let st = await page.evaluate(() => ({ t: document.querySelector("[data-tastatur]")?.dataset.tastatur, im: document.querySelector("input.inp")?.getAttribute("inputmode"),
  sonder: [...document.querySelectorAll(".tast-sonder [data-tast]")].map(b => b.dataset.tast).join(""), pad: document.body.style.paddingBottom, pos: getComputedStyle(document.querySelector(".tastatur")).position,
  imKasten: !!document.querySelector(".tastatur")?.parentElement?.closest(".sektion") && document.querySelector(".tastatur").parentElement.contains(document.querySelector("input.inp")) }));
ok(st.t === "eingabe" && st.im === "none", `Tippen: eigene Tastatur da, Eingabefeld ohne Handy-Tastatur (${st.t}, inputmode=${st.im})`);
ok(st.sonder.includes("é") && st.sonder.includes("ç"), `Französisch: Sonderzeichen-Zeile (${st.sonder})`);
ok(st.imKasten && st.pos === "static" && !st.pad, `506: Tastatur im Antwortkasten unter dem Eingabefeld, nicht am Bildschirmrand (${st.pos}, im Kasten ${st.imKasten})`);
await taste("é"); await taste("t"); await taste("x"); await sleep(100);
ok(await wert() === "étx", `Tasten schreiben ins Feld (${await wert()})`);
await page.evaluate(() => document.querySelector("[data-tast-loeschen]").click()); await sleep(100);
ok(!(await page.$("[data-tast-gross]")) && !(await page.$('[data-tast="ä"]')), "697: bei Französisch weder ⇧ noch Umlaute"); await taste("e"); await taste("a"); await sleep(100);
ok(await wert() === "étea", `⌫ löscht (${await wert()})`);
for (let i = 0; i < 2; i++) await page.evaluate(() => document.querySelector("[data-tast-loeschen]").click());
await taste("é"); await sleep(100);
await page.evaluate(() => document.querySelector("[data-tast-enter]").click()); await sleep(900);
ok(await score() === 1 && !(await page.$("[data-tastatur]")), `„Prüfen ↵“ prüft – richtig, Tastatur weg (Score ${await score()})`);

// ── Puzzle als Tastatur ──
await lade({ tastatur: "immer", puzzleTastatur: true }, "puzzle");
st = await page.evaluate(() => ({ t: document.querySelector("[data-tastatur]")?.dataset.tastatur, kacheln: document.querySelectorAll("[data-puzzle-kachel]").length,
  frei: [...document.querySelectorAll("[data-tast-frei]")].map(b => `${b.dataset.tast}${b.dataset.tastFrei}`).sort().join(","),
  aus: document.querySelectorAll(".tast-puzzle .tast-taste.aus").length }));
ok(st.t === "puzzle" && st.kacheln === 0, `Puzzle: Tastatur statt Kacheln (${st.t})`);
ok(st.frei === "t1,é2", `nur die Buchstaben des Worts antippbar, é zweimal (${st.frei})`);
ok(st.aus > 20, `übrige Tasten grau (${st.aus})`);
await taste("é"); await sleep(150);
ok(await page.evaluate(() => document.querySelector('[data-tast="é"]')?.dataset.tastFrei) === "1", `é einmal verbraucht – noch 1`);
await taste("t"); await sleep(150); await taste("é"); await sleep(900);
ok(await score() === 1, `Puzzle über die Tastatur gelöst (Score ${await score()})`);

// ── Puzzle mit Kacheln (Vorgabe), eigene Tastatur (Vorgabe) und Handy-Tastatur (gewählt) ──
await lade({}, "puzzle");
st = await page.evaluate(() => ({ t: !!document.querySelector("[data-tastatur]"), kacheln: document.querySelectorAll("[data-puzzle-kachel]").length }));
ok(!st.t && st.kacheln === 3, `Vorgabe: Puzzle mit Kacheln (${st.kacheln})`);
await lade({}, "tippen"); ok(await page.evaluate(() => !!document.querySelector("[data-tastatur]") === matchMedia("(pointer: coarse)").matches), "691 Vorgabe: auf Touch-Geräten die eigene Tastatur, am PC keine");
await lade({ tastatur: "system" }, "tippen");
st = await page.evaluate(() => ({ t: !!document.querySelector("[data-tastatur]"), im: document.querySelector("input.inp")?.getAttribute("inputmode") }));
ok(!st.t && st.im == null, `Handy-Tastatur gewählt (keine eigene, kein inputmode)`);

// ── Einstellung ──
await page.goto(URL); await sleep(400);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen")).click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-einst-kopf="app"]').click()); await sleep(300);
await page.evaluate(() => document.querySelector("[data-tastatur-knopf]").click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-tastatur="handy"]').click()); await sleep(700);
await page.evaluate(() => document.querySelector("[data-puzzle-knopf]").click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-puzzle-art="tastatur"]').click()); await sleep(700);
const e = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")));
ok(e.tastatur === "handy" && e.puzzleTastatur === true, `Einstellungen › App: Tastatur und Puzzle wählbar (${e.tastatur}, ${e.puzzleTastatur})`);

console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
await browser.close();
process.exit(fehler ? 1 : 0);
