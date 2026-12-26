import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";
// 630/631: Startrampe statt der Plan-Karte (Fenster = Los, Tank = Wörter pro Tag, Katze je nach Aussage, Buch, Sternbild, Planet, Tage), neue Wörter im Schlauch, Tagebuch und Tages-Statistik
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

// ── Rampe statt Karte ──
await lade({ himmel: true }); await imOrdner(); await sleep(500); await foto("a_morgens");
ok(!!(await page.$("[data-rampe='o1']")) && !(await page.$(".plan-karte")), "Schulordner zeigt die Startrampe statt der Karte");
ok(/16 Wörter an Bord/.test(await text("[data-rampe-rede]")), "die Katze nennt die Wörter von heute");
for (const s of ["[data-plan-himmel]", "[data-rampe-planet]", "[data-plan-weiter]", "[data-rampe-tank]", "[data-rampe-buch]", "[data-rampe-katze]", "[data-rampe-statistik]", "[data-rampe-einstellungen]", "[data-rampe-zurueck]"]) ok(await frei(s), `frei antippbar: ${s}`);
{ const r = await page.evaluate(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(innerHeight - r.bottom), Math.round(r.width)] : null; }, "[data-rampe-zurueck]"); ok(r && r[0] < 30 && r[1] < 30 && r[2] >= 40, `678: Zurück unten links (${r})`); }
ok(await page.evaluate(() => { const f = document.querySelector(".rampe-heute-platz").getBoundingClientRect(), t = document.querySelector("[data-plan-tage]").getBoundingClientRect(); return f.left >= document.querySelector("[data-rampe-zurueck]").getBoundingClientRect().right && f.left < 80 && f.width >= 80 && f.top >= t.bottom - 1 && f.bottom <= innerHeight; }), "unten links unter den Balken ist neben Zurück Platz für „Heute“");
ok(!/Sternbilder|Vokabeln|Englisch/.test(await page.evaluate(() => document.querySelector("[data-rampe]").innerText)), "keine Beschriftungen an Sternbild, Planet und Buch");

// ── Tank: Wörter pro Tag ──
await page.tap("[data-rampe-tank]"); await sleep(200); await klick("[data-plan-menge-schritt='+1']"); await sleep(300);
ok(!(await page.evaluate(() => window.__rampe.fliegt())), "Tank antippen startet nicht");
ok((await text("[data-plan-menge]")) === "20" && (await page.$eval(`[data-plan-tag='${HEUTE}']`, e => e.dataset.planGesamt)) === "20", "Tank: 16 → 20 am Tag, der Balken folgt"); ok(await page.evaluate(() => window.__rampe.strom()), "mehr Wörter pro Tag strömen durch den Schlauch");
ok((await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")).ordner[0].plan.menge)) === 20, "die Menge ist gespeichert"); ok(/Schön ruhig/.test(await text("[data-rampe-rede]")), "die Katze sagt etwas dazu"); await foto("b_tank");
await page.tap("[data-rampe-tank]"); await sleep(3500); ok(!(await page.$("[data-plan-menge]")) && /20 Wörter an Bord, 20 davon neu|20 Wörter an Bord, alle neu/.test(await text("[data-rampe-rede]")), `nochmal antippen schließt (${await text("[data-rampe-rede]")})`);

// ── Katze: neue Wörter ansehen, danach „Bist du bereit?“ ──
ok((await page.$eval("[data-rampe-katze]", e => e.dataset.rampeKatze)) === "neu" && !(await page.$("[data-plan-lernen]")), "Katze: neue Wörter, kein Knopf „neu“ mehr unten");
await page.tap("[data-rampe-katze]"); await sleep(900); ok(!(await page.$("[data-rampe]")), "Antippen öffnet das Ansehen der neuen Wörter"); await foto("b_lernen"); await page.reload(); await sleep(1000); if (!(await page.$("[data-rampe]"))) await imOrdner();
ok(!!(await warteAuf(() => page.$("[data-rampe-katze='bereit']"), 3000)) && /Bist du bereit/.test(await text("[data-rampe-rede]")), "angesehen: sie fragt, ob du bereit bist"); ok(!(await page.evaluate(() => window.__rampe.strom())), "ohne neue Wörter strömt nichts");

// ── Tage: frei nehmen, zurück zu heute ──
await klick(`[data-plan-tag='${tagV(1)}']`); await sleep(200); await klick("[data-rampe-frei]"); await sleep(300);
ok((await page.$eval(`[data-plan-tag='${tagV(1)}']`, e => "planFrei" in e.dataset)), "ein kommender Tag lässt sich frei nehmen"); await klick("[data-rampe-frei]"); await sleep(300);
ok(!(await page.$eval(`[data-plan-tag='${tagV(1)}']`, e => "planFrei" in e.dataset)), "und wieder zum Lerntag machen");
await page.evaluate(() => { document.querySelector("[data-plan-tage]").scrollLeft = 900; }); await sleep(300); ok(await frei("[data-plan-zu-heute]") && (await text("[data-plan-zu-heute]")) === "‹ Heute", "weggerollt: „‹ Heute“ erscheint");
await page.tap("[data-plan-zu-heute]"); await sleep(900); ok((await page.$eval("[data-plan-zu-heute]", e => e.dataset.planZuHeute)) === "da", "führt zurück zu heute");
ok(!(await page.$("[data-rampe-frei]")), "ohne angetippten Tag kein Frei-Knopf"); await page.tap(`[data-plan-tag='${HEUTE}']`); await sleep(200); ok(!!(await page.$("[data-rampe-frei='nein']")), "heute antippen: Frei erscheint"); await klick("[data-rampe-frei]"); await sleep(400);
ok(/Heute ist Pause/.test(await text("[data-rampe-rede]")), "heute frei: die Katze schläft"); await foto("c_pause"); await page.tap("[data-rampe-katze]"); await sleep(200); await klick("[data-rampe-wecken]"); await sleep(400); ok((await page.$eval("[data-rampe]", e => e.dataset.planHeute)) === "offen", "Katze wecken: heute ist wieder Lerntag");

// ── Himmel, Buch, Planet ──
await page.tap("[data-plan-himmel]"); ok(!!(await warteAuf(() => page.$("[data-himmel]"))), "Sternbild öffnet den Himmel"); await klick("[data-himmel-zurueck]"); await sleep(400); ok(!!(await page.$("[data-rampe]")), "zurück: wieder die Rampe");
await page.tap("[data-rampe-buch]"); await sleep(500); ok(!!(await page.$("[data-schul-neu='aufgabe']")), "Buch öffnet die Aufgabenliste"); await foto("c_liste"); await klick("[data-schul-rampe]"); await sleep(400); ok(!!(await page.$("[data-rampe]")), "‹ führt zur Rampe zurück");
await page.tap("[data-rampe-planet]"); await sleep(500); await foto("d_planeten"); ok((await text("[data-rampe-ordner] h2")) === "Was üben wir heute?", "678: Ordnerwahl fragt „Was üben wir heute?“"); await wische(-200, 640); ok(!!(await page.$("[data-rampe-ordner]")), "Wischen im Blatt wechselt nicht den Bereich");
await klick("[data-rampe-welt='o2']"); await sleep(500); ok(!!(await page.$("[data-rampe='o2']")) && /Noch keine Wörter/.test(await text("[data-rampe-rede]")), "Planet wechselt den Schulordner, leerer Ordner: Hinweis der Katze"); await foto("e_leer"); await page.tap("[data-rampe-katze]"); await sleep(400); ok(!!(await page.$("[data-schul-neu='aufgabe']")), "leerer Ordner: die Katze führt zum Buch"); await klick("[data-schul-rampe]"); await sleep(400);
await page.tap("[data-rampe-planet]"); await sleep(400); await klick("[data-rampe-welt='o1']"); await sleep(400);

// ── Zahnrad und ‹ ──
await page.tap("[data-rampe-einstellungen]"); await sleep(500); ok(!!(await page.$("[data-einst-bereiche]")) && !(await page.$("[data-rampe]")), "Zahnrad öffnet die Einstellungen");
await klick("[data-bereich='schule']"); await sleep(600); ok(!!(await page.$("[data-rampe]")), "Schule führt zurück zur Rampe");
await page.tap("[data-rampe-zurueck]"); await sleep(500); ok(!(await page.$("[data-rampe]")) && !!(await page.$("[data-bereich='listen']")), "‹ führt zu Quiz, Sammlungen und Listen"); await klick("[data-bereich='schule']"); await sleep(600);

// ── Start: vier Arten einzusteigen, zufällig, nie zweimal dieselbe ──
await page.evaluate(() => { document.querySelector(".rampe").classList.add("flug"); }); if (SHOT) for (const [a, z] of [["laufen", 1], ["beamen", .9], ["buchstaben", 1], ["aufzug", .8]]) { await page.evaluate((a, z) => { const R = window.__rampe; R.starte(false, a); R.setzeZeit(z, a); }, a, z); await sleep(150); await foto("f_" + a); }
await page.reload(); await sleep(1000); if (!(await page.$("[data-rampe]"))) await imOrdner(); await sleep(400);
const wie = []; await page.tap("[data-plan-weiter]"); await sleep(3700); ok(await page.evaluate(() => window.__rampe?.fliegt()), "die Rakete fliegt los"); await foto("f_flug"); wie.push(await page.evaluate(() => window.__rampe?.einstieg()));
ok(!!(await warteAuf(() => page.$("[data-reise-malen]"), 12000)), "nach dem Flug beginnt die Reise");
{ const r = await page.evaluate(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(innerHeight - r.bottom), Math.round(r.width)] : null; }, "[data-reise-zurueck]"); ok(r && r[0] < 30 && r[1] < 30 && await frei("[data-reise-zurueck]"), `678: Zurück im Flug unten links (${r})`); await foto("flug_zurueck"); } await klick("[data-reise-zurueck]"); await sleep(600); ok(!!(await page.$("[data-rampe]")), "zurück aus der Reise: die Rampe");
{ const t0 = Date.now(); await page.tap("[data-plan-weiter]"); await sleep(300); wie.push(await page.evaluate(() => window.__rampe?.einstieg())); await page.tap("[data-plan-weiter]"); await warteAuf(() => page.$("[data-reise-malen]")); ok(Date.now() - t0 < 3000, `nochmal antippen überspringt den Start (${Date.now() - t0} ms)`); ok(wie[0] && wie[1] && wie[0] !== wie[1], `zweimal verschieden eingestiegen (${wie.join(", ")})`); }

// ── Tagebuch und Statistik ──
const am = (n, score) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(0, 1, 0, 0); return { score, letzteAbfrage: d.toISOString() }; };
const fort = W.map((_, i) => i < 5 ? am(0, 1) : i < 8 ? am(0, 3) : i < 10 ? am(0, 4) : i < 14 ? am(-1, 3) : null), S0 = Object.fromEntries(W.map((_, i) => [`l_en__${i + 1}`, i < 5 ? null : i < 8 ? 2 : i < 10 ? 3 : i < 14 ? 3 : null]));
await lade({ himmel: true, extra: { fort, plan: { verlauf: { [tagV(-3)]: 12 } }, buch: { tage: { [tagV(-3)]: { n: 12 }, [tagV(-1)]: { n: 14, neu: 4, ueb: 8, wdh: 2, gel: 4, gesamt: 6, sek: 540, k: { "l_en__11": "u+", "l_en__12": "n" } } }, morgen: { datum: HEUTE, s: S0 } } } });
await imOrdner(); await sleep(600); await foto("g_unterwegs");
const heuteB = await page.evaluate(h => JSON.parse(localStorage.getItem("vokabel_tagebuch630_o1")).tage[h], HEUTE);
ok(heuteB?.n === 10 && heuteB.neu === 5 && heuteB.ueb === 3 && heuteB.wdh === 2 && heuteB.gel === 3, `Tagebuch von heute: ${JSON.stringify({ ...heuteB, k: undefined })}`);
ok((await page.$eval(`[data-plan-tag='${tagV(-1)}']`, e => e.querySelectorAll("u").length === 1 && !!e.querySelector("u.rt-nur"))), "gestern: ein blauer Balken"); await klick(`[data-plan-tag='${tagV(-1)}']`); await sleep(200); ok(/14 Wörter 4 neu 8 geübt 2 wiederholt/.test(await text("[data-rampe-tag]")), "Antippen nennt die Aufteilung");
await page.tap("[data-rampe-statistik]"); await sleep(500); ok((await page.$eval("[data-ts-karte]", e => e.dataset.tsKarte)) === HEUTE && /10 Wörter/.test(await text("[data-ts-karte]")) && /3 neu gelernt/.test(await text("[data-ts-karte]")), "Statistik öffnet mit heute"); await foto("h_statistik");
await page.evaluate(() => document.querySelectorAll("[data-ts-karte] .ts-blaettern button")[0].click()); await sleep(200); ok(/Gestern/.test(await text("[data-ts-karte]")) && /9 Min\./.test(await text("[data-ts-karte]")), "‹ zeigt gestern mit Lernzeit"); await klick("[data-ts-liste]"); await sleep(200); ok(/word11/.test(await text("[data-ts-karte]")) && /gelernt/.test(await text(".ts-woerter")), "Wörter des Tages"); await foto("i_gestern");
for (const z of ["monat", "gesamt"]) { await klick(`[data-ts-zeit='${z}']`); await sleep(250); await foto("j_" + z); ok(!!(await page.$(z === "monat" ? ".ts-kalender" : ".ts-kacheln")), "Ansicht " + z); }
await wische(-200, 420); ok(!!(await page.$("[data-tages-statistik]")), "Wischen verlässt die Statistik nicht"); await klick("[data-ts-zurueck]"); await sleep(500); ok(!!(await page.$("[data-rampe] canvas")) && !!(await page.evaluate(() => window.__rampe)), "zurück zur Rampe, die Bühne läuft wieder");

// ── geschafft und vorziehen ──
await lade({ extra: { fort: W.map((_, i) => i < 5 ? am(0, 1) : null), plan: { menge: 5, tag: { datum: HEUTE, keys: W.slice(0, 5).map((_, i) => `l_en__${i + 1}`), neu: W.slice(0, 5).map((_, i) => `l_en__${i + 1}`) } } } }); await imOrdner(); await sleep(500); await foto("k_geschafft");
ok(/Alle 5 geschafft/.test(await text("[data-rampe-rede]")), "alles geschafft: die Katze freut sich"); await page.tap("[data-rampe-katze]"); await sleep(300); await foto("l_mehr"); ok(!!(await page.$("[data-plan-vorziehen]")) && !(await page.evaluate(() => window.__rampe.fliegt())), "Katze antippen: Morgen vorziehen?"); await page.tap("[data-rampe-katze]"); await sleep(200); await page.tap("[data-plan-weiter]"); await sleep(200); ok(!!(await page.$("[data-plan-vorziehen]")), "auch über die Rakete");
await klick("[data-plan-vorziehen]"); await sleep(400); ok(Number(await page.$eval("[data-plan-weiter]", e => e.dataset.planOffen)) > 0, "vorgezogene Wörter sind an Bord"); ok((await page.evaluate(() => window.__rampe.strom())) && /von (über)?morgen/.test(await text("[data-rampe-rede]")), `Vorziehen strömt durch den Schlauch (${await text("[data-rampe-rede]")})`);

// ── neue Wörter: Schwall, Katze nennt die Zahl, Balken wachsen; Schulaufgabe ──
await lade({ himmel: true, extra: { rampe: { n: 18, tage: { [HEUTE]: 16, [tagV(1)]: 2 } } } }); await imOrdner(); await sleep(300); const hoch = () => page.$eval(`[data-plan-tag='${tagV(1)}'] .rampe-turm`, e => e.getBoundingClientRect().height), h0 = await hoch(); await sleep(700); await foto("n_schwall");
ok(/\+12 neue Wörter/.test(await text("[data-rampe-rede]")) && (await page.evaluate(() => window.__rampe.strom())), "12 Wörter dazugekommen: Schwall, die Katze nennt die Zahl"); await sleep(3800); const h1 = await hoch(); ok(h1 > h0 + 5, `danach wächst der Balken von morgen (${h0.toFixed(0)} → ${h1.toFixed(0)})`); ok(!(await page.evaluate(() => window.__rampe.strom())), "danach fließt es wieder ruhig");
await lade({ himmel: true, extra: { rampe: { n: 18, tage: {} } } }); await imOrdner(); await sleep(400); await page.touchscreen.tap(30, 240); await sleep(200); ok(!(await page.evaluate(() => window.__rampe.strom())) && !(await page.evaluate(() => window.__rampe.fliegt())), "Antippen überspringt den Schwall");
await lade({ extra: { test: tagV(3), fort: W.map((_, i) => i < 4 ? am(-1, 3) : i < 12 ? am(-1, 1) : null), rampe: { n: 30, tage: {}, angesehen: { datum: HEUTE, n: 30 } } } }); await imOrdner(); await sleep(400);
ok(/Noch 3 Tage bis/.test(await text("[data-rampe-rede]")), `Schulaufgabe: ${await text("[data-rampe-rede]")}`); await page.tap("[data-rampe-katze]"); await sleep(300); await foto("o_test"); ok((await page.$eval("[data-rampe-test]", e => e.dataset.rampeTest)) === "4/12", "Katze zeigt, was noch fehlt"); await klick("[data-rampe-test-liste]"); await sleep(400); ok(!!(await page.$("[data-schul-neu='aufgabe']")), "Ansehen führt zur Aufgabenliste");

// ── Größen, Schalter ──
await lade({ himmel: true }); await imOrdner();
for (const [w, h] of [[360, 640], [820, 1180], [1180, 820]]) { await page.setViewport({ width: w, height: h }); await sleep(600); await foto(`m_${w}`); ok(await page.evaluate(() => [...document.querySelectorAll(".rampe-rede,.rampe-zeile>*,.rampe-fuss button")].every(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; })), `${w}×${h}: nichts ragt heraus`); }
await lade({ extra: { regeln: { reiseRampe: false } } }); await imOrdner(); ok(!!(await page.$(".plan-karte")) && !(await page.$("[data-rampe]")), "Einstellung „Karte“: wie bisher");
ok(fehlerSeite.length === 0, `keine Seitenfehler ${fehlerSeite.join(" | ")}`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
