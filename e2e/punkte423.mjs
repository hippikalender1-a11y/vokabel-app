import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 423: Quiz-Ordner samt Inhalt löschen – „🗑 Ordner mit Inhalt löschen“ (Ablage), mit Bestätigung;
// löscht alle Quiz darin (auch in Unterordnern) und die Unterordner, andere Quiz bleiben
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")));
const langDruck = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(300);
};
const menue = () => page.evaluate(() => [...__aktionen()].map(b => b.dataset.infoAktion));
const aktion = async p => { await page.evaluate(p => [...__aktionen()].find(b => b.dataset.infoAktion.startsWith(p)).click(), p); await sleep(400); };
const stand = async () => { const d = await slots(); return `${d.gespeichert.map(x => x.id).sort().join(",")}|${(d.ordner || []).map(o => o.id).sort().join(",")}`; };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_alte_ansicht", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 31,
    vokabeln: Array.from({length:30},(_, i) => ({ id: i+1, E1: { wert: "w"+i, falsch: [] }, D1: { wert: "W"+i, falsch: [] } })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }]));
  const k = (von, bis) => ({ listenIds:["l_a"], vokabelAuswahl: Array.from({length: bis - von + 1}, (_, i) => `l_a__${von + i}`), bereichTyp:"bereich", quizBereichTyp:"bereich",
    quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[],
    ordner: [{ id:"o1", name:"Kapitel", platz:{z:0,s:0} }, { id:"o2", name:"Unter", ordner:"o1", platz:{z:0,s:1} }],
    gespeichert:[
      { id:"s1", name:"Teil 1", timestamp:1, konfiguration:k(1, 10), sessionFortschritt:null, ordner:"o1", platz:{z:0,s:0} },
      { id:"s2", name:"Teil 2", timestamp:2, konfiguration:k(11, 20), sessionFortschritt:null, ordner:"o2", platz:{z:0,s:0} },
      { id:"s3", name:"Teil 3", timestamp:3, konfiguration:k(21, 30), sessionFortschritt:null, platz:{z:1,s:0} } ] }));
});
await page.reload(); await sleep(700);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);

ok(await stand() === "s1,s2,s3|o1,o2", `Ausgang: drei Quiz, Ordner mit Unterordner (${await stand()})`);
await langDruck('[data-ordner-id="o1"]');
const m = await menue();
ok(m.includes("📤 Ordner auflösen") && m.includes("🗑 Ordner mit Inhalt löschen"), `Ordner-Menü: „Ordner auflösen“ und „Ordner mit Inhalt löschen“ (${m.join(" | ")})`);
await aktion("🗑 Ordner mit Inhalt löschen");
const dlg = await page.evaluate(() => ({ titel: document.querySelector("[data-auswahl-loeschen] .modal-titel")?.textContent, text: document.querySelector("[data-ordner-komplett]")?.textContent,
  namen: document.querySelector("[data-auswahl-namen]")?.textContent }));
ok(/Ordner „Kapitel“ mit Inhalt löschen\?/.test(dlg.titel || "") && /2 Quiz und 1 Unterordner/.test(dlg.text || "") && /Teil 1/.test(dlg.namen) && /Teil 2/.test(dlg.namen) && !/Teil 3/.test(dlg.namen),
  `Bestätigung nennt Ordner, 2 Quiz und den Unterordner (${JSON.stringify(dlg)})`);
await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-loeschen] button")].find(b => b.textContent.trim() === "Abbrechen")?.click()); await sleep(300);
ok(await stand() === "s1,s2,s3|o1,o2", `Abbrechen: nichts gelöscht (${await stand()})`);

await langDruck('[data-ordner-id="o1"]');
await aktion("🗑 Ordner mit Inhalt löschen");
await page.evaluate(() => document.querySelector("[data-auswahl-loeschen-ok]")?.click()); await sleep(600);
ok(await stand() === "s3|", `Löschen: Ordner, Unterordner und ihre Quiz weg, Teil 3 bleibt (${await stand()})`);
ok(!(await page.$('[data-ordner-id="o1"]')) && await page.$('[data-slot-id="s3"]'), "Kachel des Ordners weg, Teil 3 noch da");

// leerer Ordner: nur „🗑 Ordner löschen“ (wie bisher), kein zweiter Eintrag
await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("vokabel_slots")); d.ordner = [{ id:"o3", name:"Leer", platz:{z:0,s:1} }]; localStorage.setItem("vokabel_slots", JSON.stringify(d)); });
await page.reload(); await sleep(700);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500);
await langDruck('[data-ordner-id="o3"]');
const m2 = await menue();
ok(m2.includes("🗑 Ordner löschen") && !m2.includes("🗑 Ordner mit Inhalt löschen"), `leerer Ordner: nur „🗑 Ordner löschen“ (${m2.join(" | ")})`);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
