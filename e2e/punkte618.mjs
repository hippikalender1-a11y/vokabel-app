import puppeteer from "puppeteer-core";
import { menueShim, zumHimmel } from "./hilfen.mjs";
// 618: Wischen im Himmel (drehen) wechselt dahinter nicht den Bereich – ‹ führt in den Schulordner
// 619: eigenes Sternbild benennen – beim Malen, auf der Karte „Tagesziel erreicht“, im Himmel
// 620: keine Satz-Frage ohne Beispielsatz (Planet mit fester Satz-Art, Wort vom Planeten davor)
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const HEUTE = (d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`)(new Date());
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);
const SHOT = process.env.SHOT; let fehler = 0; const fehlerSeite = [];
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const warteAuf = async (f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
let ctx, page;
// reise: Zustand der Reise beim Start (null = keine), himmel: Sternbild mit zwei Lücken im Schulordner
async function lade({ reise = null, himmel = false } = {}) {
  await ctx?.close(); ctx = await browser.createBrowserContext(); page = await ctx.newPage(); await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await page.evaluateOnNewDocument(menueShim); page.on("pageerror", e => { fehlerSeite.push(e.message); console.log("PAGEERROR", e.message); });
  await page.goto(URL);
  await page.evaluate((W, heute, reise, himmel) => {
    const slot = null;
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, arten: ["karte"] } }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31, vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 16 } }],
      gespeichert:[{ id:"a1", name:"Unit 2", timestamp:1, konfiguration:k, sessionFortschritt:null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }, { id:"q1", name:"Frei", timestamp:2, konfiguration:k, sessionFortschritt:null, ordner:null, platz:{z:0,s:1} }] }));
    if (slot) localStorage.setItem("vokabel_letzter_slot", JSON.stringify(slot));
    const S = [[100,100],[200,120],[150,220],[250,260]];
    const fr = i => ({ k:`l_en__${i}`, f:`Wort${i}`, a:`word${i}`, w:[`word${i}`,`word${i+1}`,`word${i+2}`] });
    localStorage.setItem("vokabel_himmel591_o1", JSON.stringify({ bilder:[{ d: heute, id:"x", n:"Testbild", S, L:[[0,1],[1,2],[2,3]], K:[[0,1],[1,2],[2,3]], z:"hhoo", o:{ 2:[fr(1)], 3:[fr(5)] }, c:{ w:16, a:14, n:2, r:0 } }] }));


    if (!himmel) localStorage.removeItem("vokabel_himmel591_o1");
    if (reise) localStorage.setItem("vokabel_reise587", JSON.stringify({ id: "t1", ordnerId: "o1", datum: heute, phase: "flug", minispiel: { gewertet: [], extra: [] }, miniTore: [], mini: {}, miniExtra: {}, versuche: {}, ruht: [], erst: {}, idx: 0, oben: [], unterwegs: [],
      startNr: 1, sichtbar: true, bild: { S, L: [[0,1],[1,2],[2,3]], GR: [1,1,1,1], eigen: true }, sterne: [["l_en__1"],["l_en__2"],["l_en__8"],["l_en__9"]], ...reise, ...(reise.titel ? { bild: { S, L: [[0,1],[1,2],[2,3]], GR: [1,1,1,1], eigen: true, titel: reise.titel } } : {}) }));
  }, W, HEUTE, reise, himmel);
  await page.evaluate(async () => { const db = await new Promise((res, rej) => { const r = indexedDB.open("vokabel_saetze", 1); r.onupgradeneeded = () => r.result.createObjectStore("saetze"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise(res => { const tx = db.transaction("saetze", "readwrite"), st = tx.objectStore("saetze"); for (const i of [1, 2]) st.put([{ s: `This is my *word${i}* today.`, u: `Das ist heute mein Wort${i}.` }], `l_en__${i}`); tx.oncomplete = res; }); db.close(); });
  await page.reload(); await sleep(900);
}
const imOrdner = async () => {
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(700);
};
const wische = async (dx, y = 330) => { const x0 = dx < 0 ? 300 : 90, c = await page.createCDPSession();
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 8; i++) { await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + dx * i / 8, y }] }); await sleep(16); }
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700); };
const klick = sel => page.evaluate(s => { const e = document.querySelector(s); e?.click(); return !!e; }, sel);
const setze = (sel, wert) => page.evaluate((s, w) => { const f = document.querySelector(s); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(f, w); f.dispatchEvent(new Event("input", { bubbles: true })); }, sel, wert);
const reiseLs = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587") || "null"));
const himmelLs = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_himmel591_o1") || "null")?.bilder || []);

// ── 618: Himmel drehen, Lücken schließen, zurück ──
await lade({ himmel: true }); await imOrdner();
ok(!!(await page.$("[data-plan-heute]")), "Schulordner offen");
await zumHimmel(page); await warteAuf(() => page.$("[data-himmel-schild]")); await sleep(500);
await wische(-200); await wische(-200); await wische(200);
ok(!!(await page.$("[data-himmel]")), "Wischen dreht den Himmel, er bleibt offen");
await klick("[data-himmel-zurueck]"); await sleep(900);
ok(!!(await page.$("[data-plan-heute]")), "nach dem Wischen: ‹ führt zurück in den Schulordner"); await klick("[data-tag-ok]"); await sleep(500);
await wische(-200);
ok(!(await page.$("[data-plan-heute]")), "ohne Himmel wechselt Wischen weiterhin den Bereich");

// ── 619: Name beim Malen ──
await lade(); await imOrdner(); await klick("[data-plan-weiter]");
ok(!!(await warteAuf(() => page.$("[data-reise-malen]"), 15000)) && await page.evaluate(() => !!document.querySelector("[data-reise-mal-name]") && !!document.querySelector("[data-reise-ueberraschung]") && !document.querySelector("[data-reise-los]") && !document.querySelector("[data-reise-leeren]") && /Wohin fliegen wir/.test(document.querySelector("[data-reise-malen]").innerText)), "leere Malfläche (674): die Katze fragt, Namensfeld und Überraschung sind da, noch kein „Los“");
if (SHOT) await page.screenshot({ path: `${SHOT}/674_leer.png` });
{ const m = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), z = r("[data-reise-zurueck]"), u = r("[data-reise-ueberraschung]"); return { z: [z.left, innerHeight - z.bottom], u: [innerWidth - u.right, innerHeight - u.bottom] }; }); ok(m.z[0] < 30 && m.z[1] < 40 && m.u[0] < 30 && m.u[1] < 40, `Zurück unten links, Überraschung unten rechts (${JSON.stringify(m)})`); }
await page.focus("[data-reise-mal-name]"); { const c = await page.evaluate(() => { const r = document.querySelector("[data-reise-malen] canvas").getBoundingClientRect(); return [r.left + 120, r.top + 260]; }); await page.mouse.move(...c); await page.mouse.down(); await page.mouse.move(c[0] + 80, c[1] + 60, { steps: 6 }); await page.mouse.up(); } ok(await page.evaluate(() => document.activeElement !== document.querySelector("[data-reise-mal-name]")) && !!(await warteAuf(() => page.$("[data-reise-los]"), 2000)) && !(await page.$("[data-reise-ueberraschung]")), "Malen schließt die Tastatur, aus der Überraschung wird „Los“");
await klick("[data-reise-leeren]"); ok(!!(await warteAuf(() => page.$("[data-reise-ueberraschung]"), 2000)) && !!(await page.$("[data-reise-rueckgaengig]:not(:disabled)")), "alles gelöscht: die Überraschung ist wieder da, Rückgängig bleibt möglich");
await page.evaluate(() => window.__reiseMalen.setzeTeile([{ art: "strich", pts: Array.from({ length: 41 }, (_, i) => [100 + i * 5, 400]), k: 1 }, { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [300 - i * 2.5, 400 - i * 5]), k: 1 }]));
ok(!!(await warteAuf(() => page.$("[data-reise-los]"), 3000)), "gemalt: „Los“ ist da");
if (await page.$("[data-reise-mal-name]")) { await setze("[data-reise-mal-name]", "  Mein Drache "); await sleep(200); }
if (SHOT) await page.screenshot({ path: `${SHOT}/618_malen.png` });
const lage = await page.evaluate(() => { const r = [...document.querySelectorAll(".mal-werkzeug > button")].map(e => e.getBoundingClientRect()); return r.every((a, i) => a.left >= 0 && a.right <= innerWidth && (!i || a.left >= r[i - 1].right)); });
ok(lage, "die Knöpfe überlappen nicht und passen in die Breite");
await klick("[data-reise-los]");
ok(!!(await warteAuf(async () => (await reiseLs())?.phase === "flug", 15000)) && (await reiseLs()).bild.titel === "Mein Drache", `Los: der Name gehört zum Bild (${(await reiseLs())?.bild?.titel})`);

// ── 619: Karte „Tagesziel erreicht“, dann Himmel (618: auch von hier zurück in den Schulordner) ──
const fertig = { abschnitte: [{ art: "karte", keys: ["l_en__1", "l_en__2", "l_en__8", "l_en__9"] }], erst: { l_en__1: "richtig", l_en__2: "richtig", l_en__8: "richtig", l_en__9: "falsch" }, idx: 1, start: { modus: "ende", von: 0, nach: 1 } };
await lade({ reise: { ...fertig, titel: "Mein Drache" } });
ok(!!(await warteAuf(() => page.$("[data-reise-ziel]"), 25000)), "Tagesziel erreicht");
ok((await himmelLs())[0]?.n === "Mein Drache", `im Himmel steht der vergebene Name (${(await himmelLs())[0]?.n})`);
ok(await page.evaluate(() => document.querySelector("[data-reise-bild-name]")?.textContent) === "Mein Drache", "Karte zeigt den Namen");
ok(await page.evaluate(() => window.__reiseBuehne.zustand().bildName) === "Mein Drache", "675: auch unter dem aufleuchtenden Sternbild steht der vergebene Name");
await sleep(800); if (SHOT) await page.screenshot({ path: `${SHOT}/618_ziel.png` });
await klick("[data-reise-bild-name]"); await sleep(200);
if (await page.$("[data-reise-bild-name-feld]")) { await setze("[data-reise-bild-name-feld]", "Feuerdrache"); await page.keyboard.press("Enter"); await sleep(300); }
ok((await himmelLs())[0]?.n === "Feuerdrache" && await page.evaluate(() => document.querySelector("[data-reise-bild-name]")?.textContent) === "Feuerdrache", "Karte: antippen ändert den Namen, auch im Himmel");
ok(await page.evaluate(() => window.__reiseBuehne.zustand().bildName) === "Feuerdrache", "… und unter dem Sternbild dahinter");
await klick("[data-reise-fertig]"); await warteAuf(() => page.$("[data-himmel-schild]"), 12000);
ok(await page.evaluate(() => document.querySelector("[data-himmel-name]")?.textContent) === "Feuerdrache", "Himmel zeigt den geänderten Namen"); await sleep(4500); if (SHOT) await page.screenshot({ path: `${SHOT}/675_himmel_neu.png` });
ok(await page.evaluate(() => { const r = document.querySelector("[data-himmel-weiter]")?.getBoundingClientRect(); return !!r && Math.abs((r.left + r.right) / 2 - innerWidth / 2) < 3 && innerHeight - r.bottom < 40 && document.querySelectorAll("[data-himmel-zurueck]").length === 1; }), "696: am Tagesende „Weiter“ unten in der Mitte, kein Zurück");
await klick("[data-himmel-name]"); await sleep(200); await setze("[data-himmel-name-feld]", "Verworfen"); await page.keyboard.press("Escape"); await sleep(200);
ok((await himmelLs())[0]?.n === "Feuerdrache", "Escape verwirft");
await wische(-200); await klick("[data-himmel-zurueck]"); await sleep(900);
ok(!!(await page.$("[data-plan-heute]")), "Tagesende: nach dem Wischen zurück in den Schulordner");
// ohne Namen: Datum wie bisher
await lade({ reise: fertig }); await warteAuf(() => page.$("[data-reise-ziel]"), 25000);
ok(/^Bild vom \d\d\.\d\d\.$/.test(await page.evaluate(() => document.querySelector("[data-reise-bild-name]")?.textContent || "")), "ohne Namen: „Bild vom …“");

// ── 620: Planet „Satz finden“, Wort9 (ohne Satz) kommt vom Planeten davor ──
await lade({ reise: { abschnitte: [{ art: "karte", keys: ["l_en__8", "l_en__9"] }, { art: "satzfinden", keys: ["l_en__1", "l_en__2", "l_en__9"] }], versuche: { l_en__9: 1 }, erst: { l_en__8: "richtig", l_en__9: "falsch" }, idx: 1, startNr: 2, start: { modus: "warten", von: 0, nach: 1 } } });
await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten")); await sleep(800);
await page.evaluate(() => window.__reiseBuehne.antippen()); await warteAuf(() => page.evaluate(() => /1 ?\/ ?3/.test(document.body.innerText)));
const gesehen = {};
for (let i = 0; i < 3; i++) {
  const b = await warteAuf(() => page.evaluate(() => { const wort = document.querySelector(".satz-frage-wort, .quiz-frage-text")?.textContent; return wort ? { wort, satz: !!document.querySelector("[data-satzfinden]"), karte: !!document.querySelector("[data-karte-verdeckt]") } : null; }), 5000);
  if (!b) break; gesehen[b.wort] = b.satz ? "satz" : b.karte ? "karte" : "leer";
  if (b.wort === "Wort9" && SHOT) await page.screenshot({ path: `${SHOT}/618_karte.png` });
  if (b.satz) { await klick("[data-satz-wort][data-satz-ziel]"); await sleep(1300); await page.evaluate(() => [...document.querySelectorAll("button")].find(x => /^Weiter/.test(x.textContent.trim()))?.click()); }
  else { await page.evaluate(() => document.querySelector(".sektion")?.click()); await sleep(400); await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(x => x.textContent.includes("Gewusst"))?.click()); }
  await sleep(1500);
}
ok(gesehen.Wort1 === "satz" && gesehen.Wort2 === "satz" && gesehen.Wort9 === "karte", `Wort ohne Beispielsatz kommt als Karte, die anderen mit Satz (${JSON.stringify(gesehen)})`);
if (await page.$("[data-zur-auswertung]")) await klick("[data-zur-auswertung]");
ok(!!(await warteAuf(async () => (await reiseLs())?.idx === 2, 6000)), "alle drei beantwortet, die Reise geht weiter");

ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
