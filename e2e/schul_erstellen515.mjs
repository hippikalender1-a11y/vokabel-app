import puppeteer from "puppeteer-core";
import { menueShim, neueSessionMenue, zuListen } from "./hilfen.mjs";

// 515: „Quiz erstellen“ → „🎓 Aufgabe im Schulordner“: nur Schulordner (flach, mit Pfad, auch tief verschachtelt),
// Wahl öffnet (516) die Aufgabe im Quiz-Tab mit der normalen Vokabel-Auswahl; nach „Fertig“ ist der Schulordner offen. Neuer Schulordner direkt im Schritt.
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
const listeZu = async () => { if (await da("[data-vok-bestaetigen]")) { await page.click("[data-vok-bestaetigen]"); await sleep(300); } };
const zeilen = () => page.evaluate(() => document.querySelectorAll('.vok-zeile[data-such-ziel="quiz"]').length);
const kontext = async sel => { await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(400); };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const vok = (n, p) => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${p}word${i + 1}`, falsch: [] }, D1: { wert: `${p}Wort${i + 1}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 13, vokabeln: vok(12, "a") }));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify({ id:"l_b", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 11, vokabeln: vok(10, "b") }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:0,s:1} }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[], ordner:[
    { id:"o1", name:"Englisch", platz:{z:0,s:0} },
    { id:"p1", name:"Schule", platz:{z:0,s:1} },
    { id:"p2", name:"Klasse 6", ordner:"p1", platz:{z:0,s:0} },
    { id:"s1", name:"Eng 6a", ordner:"p2", platz:{z:0,s:0}, schule:{ seit: 1 } },
  ] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);
await zuListen(page);

// ── A: Liste lang → ＋ Quiz erstellen → 🎓 Aufgabe → nur Schulordner ──
await kontext('[data-liste-id="l_b"]');
await page.evaluate(() => __aktion("＋ Quiz erstellen").click()); await sleep(500);
ok(await da('[data-neue-session-art="aufgabe"]'), "Schritt 1 bietet „Aufgabe im Schulordner“");
await page.click('[data-neue-session-art="aufgabe"]'); await sleep(400);
const wahl = await page.evaluate(() => [...document.querySelectorAll("[data-neu-schulordner]")].map(b => [b.dataset.neuSchulordner, b.textContent.trim()]));
ok(await da('[data-neue-session-dialog="schule"]') && wahl.length === 1 && wahl[0][0] === "s1", `nur der Schulordner steht zur Wahl (${JSON.stringify(wahl)})`);
ok(/Eng 6a/.test(wahl[0]?.[1] || "") && !/›/.test(wahl[0]?.[1] || ""), `524: ohne Pfad – Schulordner liegen an fester Stelle (${wahl[0]?.[1]})`);
ok(await text("[data-neu-listen]") === "Unit 2", "die Liste wird genannt");
await page.click('[data-neu-schulordner="s1"]'); await sleep(500);
ok(await zeilen() === 10, `Quiz-Tab: normale Vokabel-Auswahl mit den 10 Wörtern von Unit 2 (${await zeilen()})`);
await kontext('.vok-zeile[data-such-id="l_b__1"]'); await page.click('.vok-zeile[data-such-id="l_b__10"]'); await sleep(250);
await listeZu();
ok(await page.evaluate(() => document.querySelector("[data-aufgabe-woerter]")?.dataset.aufgabeWoerter) === "10" && /Eng 6a/.test(await text("[data-aufgabe-kasten]") || ""),
  `lang 1 … 10: 10 Wörter, Kasten nennt den Schulordner (${await page.evaluate(() => document.querySelector("[data-aufgabe-woerter]")?.dataset.aufgabeWoerter)})`);
// weitere Liste dazu: Wörter aus beiden Listen
await page.select("[data-aufgabe-liste-dazu]", "l_a"); await sleep(300);
ok(await da('[data-aufgabe-liste="l_a"]') && await da('[data-aufgabe-liste="l_b"]'), "＋ Liste: Unit 1 dazu, die Aufgabe bleibt");
await page.click("[data-aufgabe-woerter]"); await sleep(400);
ok(await zeilen() === 22, `beide Listen in der Auswahl (${await zeilen()})`);
await page.click('.vok-zeile[data-such-id="l_a__3"]'); await sleep(150);
await listeZu();
ok(await page.evaluate(() => document.querySelector("[data-aufgabe-woerter]")?.dataset.aufgabeWoerter) === "11", "11 Wörter aus zwei Listen");
await page.click("[data-aufgabe-fertig]"); await sleep(700);
let s = await slots();
const auf = s.gespeichert.find(x => x.schule?.art === "aufgabe");
ok(auf && auf.ordner === "s1" && auf.konfiguration.vokabelAuswahl.length === 11 && auf.konfiguration.listenIds.join() === "l_b,l_a", `Aufgabe im Schulordner s1 mit 11 Wörtern (${auf?.ordner}, ${auf?.konfiguration?.vokabelAuswahl?.length}, ${auf?.konfiguration?.listenIds})`);
// 527/548: danach im Schulordner – Tagesansicht mit den neuen Wörtern; die Aufgabe steht in der Aufgabenliste
const planDa = await page.evaluate(() => !!document.querySelector("[data-plan-heute]") && document.querySelector("[data-schul-kopf]")?.dataset.schulKopf === "s1");
if (!(await page.$("[data-schul-aktionen]"))) { await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400); }
const sichtbar = await page.evaluate(n => [...document.querySelectorAll(".slot-chip")].some(c => c.textContent.includes(n.slice(0, 6)) && c.getBoundingClientRect().height > 0), auf?.name || "?");
ok(planDa && sichtbar, `danach ist der Schulordner offen (Tagesansicht ${planDa}), in der Aufgabenliste die Aufgabe „${auf?.name}“`);

// ── B: neuer Schulordner direkt im Schritt ──
await zuListen(page);
await kontext('[data-liste-id="l_a"]');
await page.evaluate(() => __aktion("＋ Quiz erstellen").click()); await sleep(500);
await page.click('[data-neue-session-art="aufgabe"]'); await sleep(400);
ok(await page.evaluate(() => document.querySelector("[data-neu-schulordner-anlegen]")?.disabled) === true, "＋ ohne Namen gesperrt");
await page.type("[data-neu-schulordner-name]", "Franz 7"); await sleep(200);
await page.click("[data-neu-schulordner-anlegen]"); await sleep(600);
s = await slots();
const neu = s.ordner.find(o => o.name === "Franz 7");
ok(neu && neu.schule && !neu.ordner, `neuer Schulordner „Franz 7“ oben angelegt (${JSON.stringify(neu)})`);
ok(await zeilen() === 12, "Aufgabe mit Unit 1 (12 Wörter)");
await page.click('.vok-zeile[data-such-id="l_a__1"]'); await sleep(150);
await listeZu();
ok(/Franz 7/.test(await text("[data-aufgabe-kasten]") || ""), "Kasten nennt den neuen Schulordner");
await page.click("[data-aufgabe-abbrechen]"); await sleep(400);
ok(!(await da("[data-aufgabe-kasten]")) && (await slots()).gespeichert.filter(x => x.schule?.art === "aufgabe").length === 1, "Abbrechen: keine weitere Aufgabe");

// ── C: Zurück führt zu Schritt 1 ──
await zuListen(page);
await kontext('[data-liste-id="l_a"]');
await page.evaluate(() => __aktion("＋ Quiz erstellen").click()); await sleep(500);
await page.click('[data-neue-session-art="aufgabe"]'); await sleep(300);
ok((await page.evaluate(() => document.querySelectorAll("[data-neu-schulordner]").length)) === 2, "jetzt zwei Schulordner zur Wahl");
await page.evaluate(() => [...document.querySelectorAll(".modal-actions button")].find(b => b.textContent === "Zurück").click()); await sleep(300);
ok(await da('[data-neue-session-dialog="art"]'), "Zurück: wieder Ein Quiz / aufteilen / Aufgabe");
await page.evaluate(() => [...document.querySelectorAll(".modal-actions button")].find(b => b.textContent === "Abbrechen").click()); await sleep(300);

// ── D (518): ohne vorgegebene Liste („＋ Neues Quiz aus Listen“) – nach dem Schulordner die Listenauswahl ──
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="quiz"]')?.click()); await sleep(300);
await neueSessionMenue(page);
await page.click('[data-neue-session-art="aufgabe"]'); await sleep(300);
await page.click('[data-neu-schulordner="s1"]'); await sleep(400);
const an = () => page.evaluate(() => [...document.querySelectorAll('[data-neu-liste][data-an="an"]')].map(b => b.dataset.neuListe).sort().join());
ok(await da('[data-neue-session-dialog="liste"]') && /Eng 6a/.test(await text(".modal-titel") || "") && await an() === "l_a,l_b",
  `Listenauswahl mit den Listen der letzten Aufgabe angehakt (${await an()}, ${await text(".modal-titel")})`);
await page.evaluate(() => [...document.querySelectorAll(".modal-actions button")].find(b => b.textContent === "Zurück").click()); await sleep(300);
ok(await da('[data-neue-session-dialog="schule"]'), "Zurück: wieder die Schulordner");
await page.click('[data-neu-schulordner="s1"]'); await sleep(400);
await page.click('[data-neu-liste="l_a"]'); await sleep(150);
await page.click("[data-neu-weiter]"); await sleep(600);
const zD = await zeilen();
await listeZu();
ok(zD === 10 && await da('[data-aufgabe-liste="l_b"]') && !(await da('[data-aufgabe-liste="l_a"]')), `Weiter: Aufgabe nur mit Unit 2 (${zD} Wörter)`);
await page.click("[data-aufgabe-abbrechen]"); await sleep(400);
// leerer Schulordner „Franz 7“: nichts angehakt, Weiter gesperrt
await neueSessionMenue(page);
await page.click('[data-neue-session-art="aufgabe"]'); await sleep(300);
await page.click(`[data-neu-schulordner="${neu.id}"]`); await sleep(400);
ok(await an() === "" && await page.evaluate(() => document.querySelector("[data-neu-weiter]")?.disabled) === true, "leerer Schulordner: keine Liste angehakt, Weiter gesperrt");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
