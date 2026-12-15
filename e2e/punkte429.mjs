import puppeteer from "puppeteer-core";
import { zuListen, menueShim } from "./hilfen.mjs";

// 429: Listenauswahl – „＋ Quiz erstellen“ auch für mehrere Listen bzw. einen Ordner (ein Quiz aus allen);
// Listen-Ordner: „🗑 Ordner mit Inhalt löschen“ (wie 423 beim Quiz-Ordner) mit Bestätigung
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kontext = async sel => { await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(400); };
const panel = () => page.evaluate(() => [...document.querySelectorAll("[data-info-panel] [data-info-aktion]")].map(b => `${b.dataset.infoAktion}${b.classList.contains("haupt") ? "#haupt" : ""}`));
const menue = () => page.evaluate(() => [...__aktionen()].map(b => b.dataset.infoAktion));
const aktion = async p => { await page.evaluate(p => [...__aktionen()].find(b => b.dataset.infoAktion.startsWith(p)).click(), p); await sleep(500); };
const stand = () => page.evaluate(() => `${JSON.parse(localStorage.getItem("vokabel_listen_index")).map(l => l.id).sort()}|${JSON.parse(localStorage.getItem("vokabel_listen_ordner") || "[]").map(o => o.id).sort()}|${["l_a","l_b","l_c"].filter(id => localStorage.getItem("vokabel_liste_" + id)).join(",")}`);

const start = async () => {
  await page.goto(URL);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("vokabel_stufen_v1", "1");
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const vok = n => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `word${i + 1}`, falsch: [] }, D1: { wert: `Wort${i + 1}`, falsch: [] } }));
    for (const [id, name, n] of [["l_a","Unit 1",10],["l_b","Unit 2",8],["l_c","Unit 3",6]])
      localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache:"en", spalten: sp, naechste_id: n + 1, vokabeln: vok(n) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", ordner:"o1", platz:{z:0,s:0} },
      { id:"l_b", name:"Unit 2", sprache:"en", ordner:"o2", platz:{z:0,s:0} }, { id:"l_c", name:"Unit 3", sprache:"en", platz:{z:0,s:1} }]));
    localStorage.setItem("vokabel_listen_ordner", JSON.stringify([{ id:"o1", name:"Kapitel", platz:{z:0,s:0} }, { id:"o2", name:"Unter", ordner:"o1", platz:{z:0,s:1} }]));
  });
  await page.reload(); await sleep(900);
  await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
  await zuListen(page);
};

// mehrere: Unit 3 und der Ordner (mit Unit 1 und Unit 2) → ein Quiz aus allen drei Listen
await start();
await kontext('[data-liste-id="l_c"]');
await kontext('[data-lordner-id="o1"]');
const m = await panel();
ok(m.includes("＋ Quiz erstellen#haupt"), `mehrere gewählt: „＋ Quiz erstellen“ breit (${m.join(" | ")})`);
await page.evaluate(() => document.querySelector('[data-info-aktion="＋ Quiz erstellen"]').click()); await sleep(700);
ok(/Unit/.test(await page.evaluate(() => document.querySelector("[data-neu-listen]")?.textContent || "")) && !!(await page.$('[data-neue-session-art="eine"]')), "514: „Quiz erstellen“ – Ein Quiz / aufteilen");
await page.click('[data-neue-session-art="eine"]'); await sleep(700);
await page.click('[data-erstellen-weiter="eins"]'); await sleep(500);
ok(!!(await page.$("[data-erstellen-ok]")), "Weiter: Fenster Ort und Name");
await page.evaluate(() => document.querySelector("[data-erstellen-ok]").click()); await sleep(900);
const q = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots") || "null")?.gespeichert || []);
ok(q.length === 1 && JSON.stringify([...(q[0].konfiguration?.listenIds || [])].sort()) === '["l_a","l_b","l_c"]', `ein Quiz aus allen drei Listen (${q.map(x => `${x.name}:${x.konfiguration?.listenIds}`).join(",")})`);

// ein Ordner allein: ebenfalls „＋ Quiz erstellen“ und „🗑 Ordner mit Inhalt löschen“
await start();
await kontext('[data-lordner-id="o1"]');
const m2 = await menue();
ok(m2.includes("＋ Quiz erstellen") && m2.includes("📤 Ordner auflösen") && m2.includes("🗑 Ordner mit Inhalt löschen"), `Ordner-Menü (${m2.join(" | ")})`);
await aktion("🗑 Ordner mit Inhalt löschen");
const dlg = await page.evaluate(() => ({ titel: document.querySelector("[data-auswahl-loeschen] .modal-titel")?.textContent, text: document.querySelector("[data-ordner-komplett]")?.textContent,
  namen: document.querySelector("[data-auswahl-namen]")?.textContent }));
ok(/Ordner „Kapitel“ mit Inhalt löschen\?/.test(dlg.titel || "") && /2 Listen und 1 Unterordner/.test(dlg.text || "") && /Unit 1/.test(dlg.namen) && /Unit 2/.test(dlg.namen) && !/Unit 3/.test(dlg.namen),
  `Bestätigung nennt Ordner, 2 Listen und den Unterordner (${JSON.stringify(dlg)})`);
await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-loeschen] button")].find(b => b.textContent.trim() === "Abbrechen")?.click()); await sleep(300);
ok(await stand() === "l_a,l_b,l_c|o1,o2|l_a,l_b,l_c", `Abbrechen: nichts gelöscht (${await stand()})`);
await kontext('[data-lordner-id="o1"]');
await aktion("🗑 Ordner mit Inhalt löschen");
await page.evaluate(() => document.querySelector("[data-auswahl-loeschen-ok]")?.click()); await sleep(700);
ok(await stand() === "l_c||l_c", `Löschen: Ordner, Unterordner und ihre Listen weg, Unit 3 bleibt (${await stand()})`);
ok(!(await page.$('[data-lordner-id="o1"]')) && !!(await page.$('[data-liste-id="l_c"]')), "Kachel des Ordners weg, Unit 3 noch da");

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
