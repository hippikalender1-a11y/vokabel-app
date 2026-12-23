import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";
// 632: Planet antippen führt immer weiter – beschädigte Reisen (leerer Planet, gelöschte Wörter, Liste weg, vom Quiz-Filter ausgeschlossene Wörter),
// App mitten in der Runde beendet, mehrfach angetippt; die Startrampe blitzt zwischen Planet und Quiz nicht auf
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
async function lade({ reise = null, himmel = false, extra = {} } = {}) {
  await ctx?.close(); ctx = await browser.createBrowserContext(); page = await ctx.newPage(); await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await page.evaluateOnNewDocument(menueShim); page.on("pageerror", e => { fehlerSeite.push(e.message); console.log("PAGEERROR", e.message); });
  await page.goto(URL);
  await page.evaluate((W, heute, reise, himmel, extra) => {
    const slot = null;
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, arten: ["karte"], ...(extra.regeln || {}) } }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31, vokabeln: W.map(([e, d], i) => ({ id: i + 1, ...(extra.fort?.[i] ? { fortschritt: extra.fort[i] } : {}), E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 16, ...(extra.plan || {}) } }, { id:"o2", name:"Französisch", platz:{z:0,s:1}, schule:{ seit: 2 }, plan: {} }],
      gespeichert:[{ id:"a1", name:"Unit 2", timestamp:1, konfiguration:k, sessionFortschritt:null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }, { id:"q1", name:"Frei", timestamp:2, konfiguration:k, sessionFortschritt:null, ordner:null, platz:{z:0,s:1} }] }));
    if (slot) localStorage.setItem("vokabel_letzter_slot", JSON.stringify(slot));
    const S = [[100,100],[200,120],[150,220],[250,260]];
    const fr = i => ({ k:`l_en__${i}`, f:`Wort${i}`, a:`word${i}`, w:[`word${i}`,`word${i+1}`,`word${i+2}`] });
    localStorage.setItem("vokabel_himmel591_o1", JSON.stringify({ bilder:[{ d: heute, id:"x", n:"Testbild", S, L:[[0,1],[1,2],[2,3]], K:[[0,1],[1,2],[2,3]], z:"hhoo", o:{ 2:[fr(1)], 3:[fr(5)] }, c:{ w:16, a:14, n:2, r:0 } }] }));


    if (extra.test) { const d = JSON.parse(localStorage.getItem("vokabel_slots")); d.gespeichert.push({ id:"t9", name:"Test", timestamp:3, konfiguration:{ ...k, vokabelAuswahl: keys.slice(0, 12) }, sessionFortschritt:null, ordner:"o1", platz:{z:0,s:1}, schule:{ art:"ex", termin: extra.test } }); localStorage.setItem("vokabel_slots", JSON.stringify(d)); }
    if (extra.rampe) localStorage.setItem("vokabel_rampe631_o1", JSON.stringify(extra.rampe));
    if (extra.buch) localStorage.setItem("vokabel_tagebuch630_o1", JSON.stringify(extra.buch));
    if (!himmel) localStorage.removeItem("vokabel_himmel591_o1");
    if (reise) localStorage.setItem("vokabel_reise587", JSON.stringify({ id: "t1", ordnerId: "o1", datum: heute, phase: "flug", minispiel: { gewertet: [], extra: [] }, miniTore: [], mini: {}, miniExtra: {}, versuche: {}, ruht: [], erst: {}, idx: 0, oben: [], unterwegs: [],
      startNr: 1, sichtbar: true, bild: { S, L: [[0,1],[1,2],[2,3]], GR: [1,1,1,1], eigen: true }, sterne: [["l_en__1"],["l_en__2"],["l_en__8"],["l_en__9"]], ...reise, ...(reise.titel ? { bild: { S, L: [[0,1],[1,2],[2,3]], GR: [1,1,1,1], eigen: true, titel: reise.titel } } : {}) }));
  }, W, HEUTE, reise, himmel, extra);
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

const text = sel => page.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, " ").trim() ?? null, sel);
const tagV = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`; };
const foto = n => SHOT && page.screenshot({ path: `${SHOT}/${n}.png` });
const frei = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t === e || e.contains(t); }, sel);

const ks = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => `l_en__${a + i}`), R = (k1, k2 = ks(9, 16)) => ({ abschnitte: [{ art: "karte", keys: k1 }, { art: "karte", keys: k2 }], start: { modus: "warten", von: -1, nach: 0 } });
const wo = () => page.evaluate(() => document.querySelector("[data-rampe]") ? "rampe" : document.querySelector("[data-reise]") ? "karte" : document.querySelector("[data-karte-verdeckt]") ? "quiz" : "anderswo");
const wartet = () => warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 20000);
// antippen und jeden Bildwechsel mitschreiben, bis das Quiz da ist (oder die Zeit um ist)
const tippe = async (ms = 20000, mehrfach = false) => { await page.bringToFront(); await wartet(); await page.evaluate(() => { window.__orte = []; const f = () => { const o = document.querySelector("[data-rampe]") ? "rampe" : document.querySelector("[data-reise]") ? "karte" : document.querySelector("[data-karte-verdeckt]") ? "quiz" : "anderswo"; if (window.__orte.at(-1) !== o) window.__orte.push(o); }; f(); new MutationObserver(f).observe(document.documentElement, { childList: true, subtree: true }); window.__reiseBuehne.antippen(); });
  const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await wo()) === "quiz") break; if (mehrfach) await page.touchscreen.tap(195, 330); await sleep(120); } return page.evaluate(() => window.__orte.join(">")); };
const anzahl = () => page.evaluate(() => document.body.innerText.match(/\b(\d+) \/ (\d+)\b/)?.[2] ?? null);
const start = async o => { await lade({ himmel: true, ...o, reise: { ...o.reise, sichtbar: false } }); await imOrdner(); await page.tap("[data-plan-weiter]"); await sleep(300); await page.tap("[data-plan-weiter]"); await warteAuf(() => page.$("[data-reise]")); };
const antworte = async n => { for (let i = 0; i < n; i++) { await warteAuf(() => page.$("[data-karte-verdeckt]"), 3000); await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250); await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(900); } };

await start({ reise: R(ks(1, 8)) }); let w = await tippe(); ok(w === "karte>quiz", `Planet antippen: ohne Umweg zum Quiz (${w})`); ok((await anzahl()) === "8", "alle 8 Wörter");
await start({ reise: R(ks(1, 8)) }); w = await tippe(20000, true); ok(w.startsWith("karte>quiz"), `mehrfach antippen: trotzdem das Quiz (${w})`);
await start({ reise: R([]) }); w = await tippe(); ok(w === "karte>quiz", `leerer Planet: es geht mit dem nächsten weiter (${w})`); ok((await reiseLs()).abschnitte.length === 1, "der leere Planet ist weg");
await start({ reise: R(["l_en__91", "l_en__1"]) }); w = await tippe(); ok(w === "karte>quiz" && (await anzahl()) === "1", `gelöschtes Wort fällt weg, das andere wird gefragt (${w})`);
await start({ reise: R(["l_xx__1", "l_xx__2"]) }); w = await tippe(); ok(w === "karte>quiz", `Liste gibt es nicht mehr: nächster Planet (${w})`);
await start({ reise: R(["l_xx__1"], ["l_xx__2"]) }); await warteAuf(async () => (await reiseLs())?.abschnitte?.length > 1, 6000); { const g = await reiseLs(); ok(g?.abschnitte.flatMap(a => a.keys).length === 16 && g.bild?.S?.length === 4, `gar nichts mehr übrig: die Reise wird neu geplant, das Bild bleibt (${g?.abschnitte.map(a => a.keys.length)})`); } w = await tippe(); ok(w === "karte>quiz", `und das Quiz startet (${w})`);
// Wörter, die der Quiz-Filter ausschließt (zuletzt war ein eigenes Quiz mit Abfrageziel „bis Score 1“ geladen): zweiter Anlauf nur mit genau diesen Wörtern
{ const f = W.map((_, i) => i < 8 ? { score: 2, letzteAbfrage: new Date(Date.now() - 2 * 864e5).toISOString() } : null); await lade({ himmel: true, reise: { ...R(ks(1, 8)), sichtbar: false }, extra: { fort: f } });
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("vokabel_slots")), q = d.gespeichert.find(x => x.id === "q1"); Object.assign(q.konfiguration, { abfrageZielModus: "score", abfrageZielScore: 1, abfrageZielScoreTyp: "gesamt" }); localStorage.setItem("vokabel_slots", JSON.stringify(d)); localStorage.setItem("vokabel_letzter_slot", JSON.stringify({ typ: "gespeichert", id: "q1" })); });
  await page.reload(); await sleep(900); await imOrdner(); await page.tap("[data-plan-weiter]"); await sleep(300); await page.tap("[data-plan-weiter]"); await warteAuf(() => page.$("[data-reise]")); w = await tippe(); ok(w === "karte>quiz", `Quiz-Filter schließt alle aus: trotzdem gefragt (${w})`); }
// 641: vorher ein Quiz ohne brauchbare Spalten geladen (so war es beim Nutzer): kein Quiz, Planeten verschwanden, „0 von 0“
for (const [name, aend] of [["ohne Antwortspalte", { quizAntwortTypenGeordnet: [] }], ["ohne Spalten", { quizFrageTyp: "", quizAntwortTypenGeordnet: [], quizAusgewaehlt: [] }], ["wechselnd ohne Auswahl", { quizModus: "rotierend", quizAusgewaehlt: [] }]]) {
  await lade({ himmel: true }); await page.evaluate(aend => { const d = JSON.parse(localStorage.getItem("vokabel_slots")); Object.assign(d.gespeichert.find(x => x.id === "q1").konfiguration, aend); localStorage.setItem("vokabel_slots", JSON.stringify(d)); }, aend); await page.reload(); await sleep(900);
  await klick("[data-bereich='quiz']"); await sleep(500); const geladen = await page.evaluate(() => { const k = [...document.querySelectorAll("button,div")].filter(e => e.textContent.trim().startsWith("Frei") && e.children.length < 6).at(-1); k?.click(); return !!k; }); await sleep(800); await klick("[data-bereich='schule']"); await sleep(600); if ((await wo()) !== "rampe") await imOrdner();
  await page.tap("[data-plan-weiter]"); await sleep(300); await page.tap("[data-plan-weiter]"); await warteAuf(() => page.$("[data-reise-malen]")); await klick("[data-reise-ueberraschung]"); await warteAuf(async () => (await reiseLs())?.phase === "flug"); const g = await reiseLs(); w = await tippe(); ok(geladen && w === "karte>quiz" && g.miniTore.length >= 3 && (await reiseLs()).abschnitte.length === g.abschnitte.length, `Quiz „${name}“ war geladen: die Reise fragt trotzdem (${w}, ${g.miniTore.length} Tore)`); }
// lässt sich eine Runde wirklich nicht starten, bleibt der Planet stehen und es gibt eine Meldung
await start({ reise: R(ks(1, 8)) }); await page.evaluate(() => { const l = JSON.parse(localStorage.getItem("vokabel_liste_l_en")); l.vokabeln.slice(0, 8).forEach(v => { delete v.E1; }); localStorage.setItem("vokabel_liste_l_en", JSON.stringify(l)); }); await wartet(); await page.evaluate(() => window.__reiseBuehne.antippen()); ok(!!(await warteAuf(() => page.$("[data-reise-fehler]"), 9000)) && (await reiseLs()).abschnitte.length === 2, "Quiz unmöglich: Meldung, kein Planet verschwindet"); await foto("fehler"); await klick("[data-reise-fehler]"); await sleep(200); ok(!(await page.$("[data-reise-fehler]")) && (await wo()) === "karte", "Meldung schließt, die Karte bleibt");
// App mitten in der Runde beendet
await start({ reise: R(ks(1, 8)) }); await tippe(); await antworte(3); const z = (await reiseLs()).zwischen; ok(Object.keys(z?.erg || {}).length >= 2, `Zwischenstand steht im Speicher (${Object.keys(z?.erg || {}).length})`);
await page.reload(); await sleep(1200); if ((await wo()) !== "rampe") await imOrdner(); await page.tap("[data-plan-weiter]"); await sleep(300); await page.tap("[data-plan-weiter]"); await warteAuf(() => page.$("[data-reise]")); const n0 = Object.keys(z.erg).length; ok((await reiseLs()).abschnitte[0].keys.length === 8 - n0 && !(await reiseLs()).zwischen, `nach dem Neustart zählt das Beantwortete, ${8 - n0} bleiben`);
w = await tippe(); ok(w === "karte>quiz" && (await anzahl()) === String(8 - n0), `und der Planet geht mit den übrigen weiter (${w}, ${await anzahl()})`);
ok(fehlerSeite.length === 0, `keine Seitenfehler ${fehlerSeite.join(" | ")}`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
