import puppeteer from "puppeteer-core";
import { zuListen, auswahlEnde, listeWaehlen, paketGroesse } from "./hilfen.mjs";

// 442: „📝 Vokabeln ändern“ im Menü eines Quiz (Kachel) – öffnet die Vokabelwahl ohne Fehler (vorher: Funktion fehlte)
// 441: „Nochmal!“ am selben Tag (Tagessperre) – startet wieder, „Heute“ wird eingeschaltet
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
let seitenFehler = 0;
page.on("pageerror", e => { seitenFehler++; console.log("PAGEERROR", e.message); });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cdp = await page.createCDPSession();
const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const mitte = sel => page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
const halte = async (sel, ms) => { const p = await mitte(sel); await sleep(150); await finger("touchStart", p.x, p.y); await sleep(ms); await finger("touchEnd"); await sleep(450); };
const kontext = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
};
const menue = () => page.evaluate(() => [...document.querySelectorAll("[data-info-aktion]")].map(b => b.dataset.infoAktion));
const aktion = async label => { await page.evaluate(l => [...document.querySelectorAll("[data-info-aktion]")].find(b => b.dataset.infoAktion === l)?.click(), label); await sleep(400); };
const ordnerAnlegen = async name => {
  await page.evaluate(n => { const f = document.querySelector("[data-in-gruppe-dialog] [data-ordner-name-feld]");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(f, n); f.dispatchEvent(new Event("input", { bubbles: true })); }, name);
  await sleep(150);
  await page.evaluate(() => document.querySelector("[data-ordner-neu]")?.click()); await sleep(400);
};
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")));
const kopf = () => page.evaluate(() => ({ zustand: document.querySelector("[data-slot-kopf]")?.dataset.slotKopf, name: document.querySelector("[data-slot-kopf-name]")?.textContent.trim(),
  laden: document.querySelector("[data-slot-laden]")?.dataset.slotLaden || null, multi: [...document.querySelectorAll("[data-multi-nr]")].sort((a, b) => a.dataset.multiNr - b.dataset.multiNr).map(b => b.dataset.slotId).join(",") }));
const auswahlAuf = async () => { await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(400); };

await page.goto(URL);

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name) => ({ id, name, sprache:"en", spalten: sp, naechste_id: 11,
    vokabeln: Array.from({length:10},(_, i) => ({ id: i+1, E1: { wert: id+"w"+i, falsch: [] }, D1: { wert: "Wort"+i, falsch: [] } })) });
  ["l_a","l_b","l_c"].forEach((id, i) => localStorage.setItem("vokabel_liste_" + id, JSON.stringify(liste(id, "Unit " + (i + 1)))));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:1,s:0} },
    { id:"l_c", name:"Unit 3", sprache:"en", ordner:"lo1", platz:{z:0,s:0} }]));
  localStorage.setItem("vokabel_listen_ordner", JSON.stringify([{ id:"lo1", name:"Kiste", platz:{z:2,s:0} }]));
  const k = (von, bis) => ({ listenIds:["l_a"], vokabelAuswahl: Array.from({length: bis - von + 1}, (_, i) => `l_a__${von + i}`), bereichTyp:"bereich", quizBereichTyp:"bereich",
    quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Mappe", platz:{z:3,s:0} }], gespeichert: [1, 2, 3, 4].map(i =>
    ({ id:"s"+i, name:"Teil "+i, timestamp:i, konfiguration:k(i * 2 - 1, i * 2), sessionFortschritt:null, ...(i === 4 ? { ordner:"o1", platz:{z:0,s:0} } : { platz:{z:i - 1,s:0} }) })) }));
});
await page.reload(); await sleep(800); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await auswahlAuf();
await page.evaluate(() => { window._vib = []; navigator.vibrate = m => { window._vib.push(JSON.stringify(m)); return true; }; });
const kopfText = () => page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.innerText.replace(/\s+/g, " ").trim());
const tafelZu = async () => { await auswahlEnde(page); };
const gruppeOffen = () => page.evaluate(() => document.querySelector("[data-info-menue]")?.dataset.infoGruppeOffen || null);

// ── 442: Vokabeln ändern ──
await halte('[data-slot-id="s1"]', 450);
await aktion("🗂 Ablage ›");
await aktion("📝 Vokabeln ändern"); await sleep(600);
const vw = await page.evaluate(() => ({ tab: document.querySelector(".tab.aktiv, .tab[aria-selected='true']")?.textContent?.trim() || null, zeilen: document.querySelectorAll("[data-vok-zeile], [data-vokabel-zeile], .vok-zeile").length,
  kopf: document.querySelector("[data-slot-kopf-name]")?.textContent.trim() }));
ok(seitenFehler === 0, `442: „📝 Vokabeln ändern“ ohne Fehler (${JSON.stringify(vw)})`);
ok(/Teil 1/.test(vw.kopf || ""), `442: das Quiz „Teil 1“ ist geladen (${vw.kopf})`);

// ── 441: „Nochmal!“ am selben Tag ──
await page.goto(URL);
await page.evaluate(() => { localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const voks = [1,2,3].map(i => ({ id: i, E1: { wert: `w${i}`, falsch: [] }, D1: { wert: `W${i}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l1", JSON.stringify({ id: "l1", name: "Mini", sprache: "en", spalten: sp, naechste_id: 4, vokabeln: voks }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l1", name: "Mini", sprache: "en", platz: { z: 0, s: 0 } }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" })); });
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await listeWaehlen(page, "Mini"); await paketGroesse(page, "alle");
const runde = async () => { for (let k = 0; k < 3; k++) { await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(200);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(1100); } };
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
await runde();
await page.evaluate(() => document.querySelector("[data-zur-auswertung]")?.click()); await sleep(600);
await page.evaluate(() => document.querySelector("[data-nochmal]")?.click()); await sleep(900);
const f = await page.evaluate(() => document.querySelector("[data-karte-frage] .quiz-frage-text")?.textContent.trim() || null);
const leiste = await page.evaluate(() => document.querySelector("[data-paket-leiste]")?.dataset.kopfFortschritt || null);
ok(!!f && leiste === "0/3", `441: „Nochmal!“ startet am selben Tag wieder mit allen 3 (${f}, ${leiste})`);
await runde();
await page.evaluate(() => document.querySelector("[data-zur-auswertung]")?.click()); await sleep(600);
const ausw = await page.evaluate(() => document.querySelector("[data-session-auswertung]")?.innerText.split(String.fromCharCode(10)).find(z => /Ganzes Quiz/i.test(z)) || null);
ok(/3 Vokabeln/i.test(ausw || ""), `442: Auswertung des zweiten Durchlaufs: 3 Vokabeln (${ausw})`);
await page.evaluate(() => document.querySelector("[data-zur-uebersicht]")?.click()); await sleep(800);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500);
const heute = await page.evaluate(() => document.querySelector('[data-schalter="heute"]')?.dataset.an || document.body.innerText.slice(0, 300).split(String.fromCharCode(10)).join(" | "));
ok(heute === "an", `441: danach ist „Heute“ eingeschaltet (${heute})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
