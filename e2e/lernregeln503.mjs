import puppeteer from "puppeteer-core";
import { slotLaden, einstUnter } from "./hilfen.mjs";

// 503 Schritt 1: Lernregeln in Einstellungen › Lernen (Vorgabe aus); Prüfform sperrt den Aufstieg; steigende Schwierigkeit wählt die Antwortart
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = [["chien", "Hund"], ["chat", "Katze"]];

const lade = async (lernRegeln, modus, scores, neb = false) => {
  await page.goto(URL);
  await page.evaluate((W, lernRegeln, modus, scores, neb) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ modus: "schwer", gelerntSchwelle: 3, sprache: "alle", ...(lernRegeln ? { lernRegeln } : {}), ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Mix", sprache:"fr", spalten: sp, naechste_id: 3,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, ...(scores[i] != null ? { fortschritt: { score: scores[i], letzteAbfrage: null } } : {}) })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Mix", sprache:"fr" }]));
    const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
      quizInfoTypenSession:[], quizSpalteModus:{ E1: modus }, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g", name:"Mix", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  }, W, lernRegeln, modus, scores, neb);
  await page.reload(); await sleep(500);
};
const zumQuiz = async (starten = true) => {
  await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mix")).click()); await sleep(700); await slotLaden(page);
  if (starten) { await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800); }
};
const scores = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_fr")).vokabeln.map(v => v.fortschritt?.score ?? null).join(","));
const frageWort = () => page.evaluate(() => document.querySelector(".quiz-frage-text")?.textContent.trim() || "");
// MC: die richtige Antwort antippen (bis zum Ende des Quiz)
const mcDurch = async () => {
  for (let n = 0; n < 6; n++) {
    if (!(await page.$("[data-mc-raster]"))) break;
    const de = await frageWort();
    const fr = (W.find(([, d]) => de.includes(d)) || [])[0];
    await page.evaluate(z => [...document.querySelectorAll("[data-mc-raster] button")].find(b => b.textContent.trim() === z)?.click(), fr); await sleep(500);
    await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(1300);
  }
};

// ── Einstellungen ──
for (const neb of [false, true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  await lade(null, "mc", [null, null], neb);
  await einstUnter(page, "lernen", "lernregeln");
  const st = await page.evaluate(() => ({
    panel: !!document.querySelector("[data-lernregeln-einst]"),
    aktiv: [...document.querySelectorAll("[data-lernregel].aktiv")].map(b => `${b.dataset.lernregel}=${b.dataset.lernregelWert}`).join(","),
    arten: document.querySelectorAll("[data-lernmodus-art]").length }));
  ok(st.panel && st.aktiv === "an=false,tastaturKurz=false,planNeuZufall=false,reise=false" && st.arten === 0, `${wo}: Lernmodus – Vorgabe aus, keine Unter-Einstellungen sichtbar, Tagesplan-Zeilen mit Vorgabe (${st.aktiv})`);
  await page.click('[data-lernregel="an"][data-lernregel-wert="true"]'); await sleep(300);
  const st2 = await page.evaluate(() => ({
    aktiv: [...document.querySelectorAll("[data-lernregel].aktiv")].map(b => `${b.dataset.lernregel}=${b.dataset.lernregelWert}`).join(","),
    arten: [...document.querySelectorAll("[data-lernmodus-art]")].map(b => b.dataset.an).join(","),
    zeile: document.querySelector('[data-einst-unter="lernregeln"]')?.textContent.trim() || "" }));
  ok(st2.aktiv === "an=true,pruefform=karte,leichtMittel=false,tastaturKurz=false,planNeuZufall=false,reise=false", `${wo}: An – Unter-Einstellungen erscheinen (${st2.aktiv})`);
  ok(st2.arten.split(",").length === 13 && st2.arten.split(",").filter(x => x === "aus").length === 1 && /An/.test(st2.zeile), `${wo}: 538 – 12 von 13 Antwortarten angehakt (Tastatur aus), Zeile „An“ (${st2.arten})`);
  await page.click('[data-lernmodus-art="mc"]'); await sleep(250);
  const r = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).lernRegeln);
  ok(r.an === true && Array.isArray(r.arten) && r.arten.length === 11 && !r.arten.includes("mc"), `${wo}: MC abgewählt und gespeichert`);
  await page.click('[data-lernmodus-art="mc"]'); await sleep(250);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).lernRegeln.arten) === null, `${wo}: wieder wie die Vorgabe → gespeichert als Vorgabe`);
}
// 538: echte Vorgabe (ohne die alte Test-Vorgabe aus stumm.mjs) – Lernmodus an, Prüffrage „nur Karte“, Tastatur aus
await lade(null, "mc", [null, null], false);
await page.evaluate(() => { localStorage.setItem("e2e_vorgabe", "echt"); const e = JSON.parse(localStorage.getItem("vokabel_einstellungen")); delete e.lernRegeln; localStorage.setItem("vokabel_einstellungen", JSON.stringify(e)); }); await page.reload(); await sleep(2000);
await einstUnter(page, "lernen", "lernregeln");
const vg = await page.evaluate(() => ({ aktiv: [...document.querySelectorAll("[data-lernregel].aktiv")].map(b => `${b.dataset.lernregel}=${b.dataset.lernregelWert}`).join(","),
  tippen: document.querySelector('[data-lernmodus-art="tippen"]')?.dataset.an, zeilen: [...document.querySelectorAll("[data-lernregel]")].map(b => b.dataset.lernregel).filter((x, i, a) => a.indexOf(x) === i).join(",") }));
ok(vg.aktiv === "an=true,pruefform=nurkarte,leichtMittel=false,tastaturKurz=false,planNeuZufall=false,reise=true,reiseRampe=true,reiseMix=false,reiseSpiele=25,reiseBahn=wild,reiseNebel=zart,reiseRing=gemischt" && vg.tippen === "aus", `538: Vorgabe – Lernmodus an, nur Karte, Tastatur aus (${JSON.stringify(vg)})`);
ok(!/neustart|fastFaellig|planReihenfolge/.test(vg.zeilen), `538: keine Zeilen „Abstand neu starten“, „Fällig ab ⅔“, „Reihenfolge der Runde“ (${vg.zeilen})`);
await page.evaluate(() => localStorage.removeItem("e2e_vorgabe"));

// ── ohne Lernmodus wie bisher ──
await lade(null, "mc", [2, 2]); await zumQuiz(); await mcDurch();
ok(await scores() === "3,3", `ohne Lernmodus: MC richtig bei Score 2 → gelernt (${await scores()})`);

// ── Lernmodus: Antwortarten aus dem Modus, Prüffrage am Ende ──
await lade({ an: true, arten: ["mc"] }, "karte", [null, null]);
await zumQuiz();
let art = await page.evaluate(() => ({ karte: !!document.querySelector("[data-karte-verdeckt]"), mc: !!document.querySelector("[data-mc-raster]") }));
ok(art.mc && !art.karte, `Lernmodus (nur MC angehakt, Quiz auf Karte): neue Vokabel → MC`);
await lade({ an: true }, "mc", [2, 2]); await zumQuiz();
art = await page.evaluate(() => ({ karte: !!document.querySelector("[data-karte-verdeckt]"), mc: !!document.querySelector("[data-mc-raster]"), tippen: !!document.querySelector("input.inp, input.quiz-input, [data-tipp-eingabe], .quiz-frage input") }));
ok(!art.mc && (art.karte || art.tippen), `Lernmodus: Score 2 → Prüffrage (Karte oder Tastatur) statt MC`);
// Quiz-Einstellung: Knopf zeigt „Lernmodus“, statt der Antwortart-Knöpfe ein Hinweis-Chip
await lade({ an: true }, "mc", [null, null]); await zumQuiz(false);
ok(!!(await page.$("[data-lernmodus-knopf]")), `Quiz: Abfrage-Knopf zeigt „Lernmodus“`);
await page.click("[data-abfragemodus]"); await sleep(400);
const ui = await page.evaluate(() => ({ chip: !!document.querySelector("[data-lernmodus-chip]"), knoepfe: document.querySelectorAll("[data-modus-knopf]").length }));
ok(ui.chip && ui.knoepfe === 0, `Quiz aufgeklappt: Chip „Lernmodus“ statt Antwortart-Knöpfen (${ui.knoepfe} Knöpfe)`);
await lade(null, "mc", [null, null]); await zumQuiz(false);
await page.click("[data-abfragemodus]"); await sleep(400);
ok(!(await page.$("[data-lernmodus-knopf]")) && (await page.$$("[data-modus-knopf]")).length > 0, `ohne Lernmodus: Antwortart-Knöpfe wie bisher`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
