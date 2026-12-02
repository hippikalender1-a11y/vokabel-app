import puppeteer from "puppeteer-core";
import { zuListen, menueShim } from "./hilfen.mjs";

// 392: Listenansicht – Spalten und Anordnung in einem Fenster, erst OK übernimmt; „Frei“ = eigene Reihenfolge ohne Lücken:
// gezogene Kacheln landen genau dort, die übrigen rücken nach (kein Tauschen); Ziehen in „automatisch“ wechselt zu „Frei“
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cdp = await page.createCDPSession();
const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const mitte = sel => page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
const kontext = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
};
const menue = () => page.evaluate(() => [...__aktionen()].map(b => b.dataset.infoAktion));
const aktion = async re => { await page.evaluate(r => [...__aktionen()].find(b => new RegExp(r).test(b.dataset.infoAktion))?.click(), re); await sleep(400); };

// 406: Listenansicht – lang drücken auf den Knopf Quiz / Listen / Heute (der Eintrag im Kontextmenü entfällt)
const ansicht = async () => { await page.evaluate(() => { const el = document.querySelector("[data-auswahl-umschalter]"); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5 })); }); await sleep(400); };
const ansichtStand = () => page.evaluate(() => { const w = document.querySelector("[data-listenansicht]"); return w ? `${w.querySelector("[data-anordnung-modus]")?.dataset.anordnungModus}|${w.querySelector("[data-anordnen-aktiv]")?.dataset.anordnen || "-"}|${w.querySelector("[data-spalten-aktiv]")?.dataset.spaltenWahl}` : null; });
const ansichtZu = async () => { await page.evaluate(() => [...document.querySelectorAll("[data-listenansicht] .btn")].find(b => b.textContent === "Abbrechen")?.click()); await sleep(250); };
const panelZu = async () => { await page.evaluate(() => document.querySelector("[data-info-schliessen]")?.click()); await sleep(300); };
const einst = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen") || "{}"));
// Listen-Raster: Name → angezeigter Platz
const raster = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".listen-raster [data-liste-id]")]
  .map(z => [z.querySelector(".karte-zeile-name")?.textContent.trim(), z.dataset.rasterZelle])));
const reihe = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_listen_index")).filter(l => !l.ordner)
  .sort((a, b) => a.platz.s - b.platz.s || a.platz.z - b.platz.z).map(l => l.name.replace("Unit ", "")).join(""));
const rueckt = () => page.evaluate(() => [...document.querySelectorAll("[data-rueckt]")].map(e => (e.querySelector(".karte-zeile-name")?.textContent || e.dataset.slotId || "").replace("Unit ", "").trim()).sort().join(""));
// lang halten, anheben, ziehen bis auf `nach`, (warten), loslassen; liefert die Vorschau „rückt“ kurz vor dem Loslassen
const zieh = async (von, nach, warten = 150) => {
  const h = await mitte(von);
  await finger("touchStart", h.x, h.y); await sleep(1300);
  for (let i = 1; i <= 3; i++) { await finger("touchMove", h.x + 5 * i, h.y + 4 * i); await sleep(40); }
  await sleep(250);
  const z = await page.evaluate(sel => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, nach);
  for (let i = 1; i <= 8; i++) { await finger("touchMove", h.x + (z.x - h.x) * i / 8, h.y + (z.y - h.y) * i / 8); await sleep(40); }
  await sleep(warten);
  const v = await rueckt();
  await finger("touchEnd"); await sleep(600);
  return v;
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name) => ({ id, name, sprache:"en", spalten: sp, naechste_id: 3,
    vokabeln: [1, 2].map(i => ({ id: i, E1: { wert: id + "w" + i, falsch: [] }, D1: { wert: "Wort" + i, falsch: [] } })) });
  const ids = [1, 2, 3, 4, 5].map(i => "l_" + i);
  ids.forEach((id, i) => localStorage.setItem("vokabel_liste_" + id, JSON.stringify(liste(id, "Unit " + (i + 1)))));
  localStorage.setItem("vokabel_listen_index", JSON.stringify(ids.map((id, i) => ({ id, name: "Unit " + (i + 1), sprache: "en", platz: { z: 4 - i, s: i % 2 } }))));
  localStorage.setItem("vokabel_listen_ordner", "[]");
  const k = id => ({ listenIds:[id], vokabelAuswahl: [], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [1, 2, 3].map(i =>
    ({ id: "s" + i, name: "Teil " + i, timestamp: i, konfiguration: k("l_" + i), sessionFortschritt: null, platz: { z: 3 - i, s: 0 } })) }));
});
await page.reload(); await sleep(900);
await zuListen(page);

// ── Ausgang: automatisch nach Name, 2 Spalten (spaltenweise) ──
let r = await raster();
ok(r["Unit 1"] === "0|0" && r["Unit 2"] === "1|0" && r["Unit 3"] === "2|0" && r["Unit 4"] === "0|1" && r["Unit 5"] === "1|1", `Ausgang: nach Name, 2 Spalten (${JSON.stringify(r)})`);

// ── Ziehen in „automatisch“: Unit 5 auf Unit 2 – setzt ein (davor), die übrigen rücken nach; wechselt zu „Frei“ ──
let v = await zieh('[data-liste-id="l_5"]', '[data-liste-id="l_2"]');
ok(v === "234", `Vorschau: Unit 2, 3, 4 rücken nach (${v})`);
r = await raster();
ok(await reihe() === "15234" && r["Unit 1"] === "0|0" && r["Unit 5"] === "1|0" && r["Unit 2"] === "2|0" && r["Unit 3"] === "0|1" && r["Unit 4"] === "1|1",
  `Unit 5 steht jetzt vor Unit 2, nichts getauscht (${await reihe()} · ${JSON.stringify(r)})`);
ok((await einst()).ebenenAnordnung?.liste === "luecken", `Anordnung von selbst auf „Frei“ (${JSON.stringify((await einst()).ebenenAnordnung)})`);
const sp = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_listen_index")).map(l => l.platz.s).join(""));
ok(sp === "00000", `gespeichert als Reihenfolge ohne Lücken (Spalten der Plätze: ${sp})`);

// ── nach unten ziehen: Unit 1 auf Unit 3 – landet auf dem Platz von Unit 3 (dahinter) ──
v = await zieh('[data-liste-id="l_1"]', '[data-liste-id="l_3"]');
ok(await reihe() === "52314" && v === "235", `Unit 1 nach unten auf Unit 3 – Reihe 5 2 3 1 4 (${await reihe()}, Vorschau ${v})`);

// ── auf einen freien Platz hinter der letzten Kachel: ans Ende ──
v = await zieh('[data-liste-id="l_5"]', '.listen-raster [data-raster-zelle="2|1"]');
r = await raster();
ok(await reihe() === "23145" && r["Unit 5"] === "1|1" && r["Unit 2"] === "0|0", `freier Platz am Ende – Unit 5 ans Ende, Lücke geschlossen (${await reihe()} · ${JSON.stringify(r)})`);

// ── über einer Kachel verweilen bildet weiterhin einen Ordner ──
await zieh('[data-liste-id="l_4"]', '[data-liste-id="l_2"]', 1700);
const ord = await page.evaluate(() => ({ o: JSON.parse(localStorage.getItem("vokabel_listen_ordner")), idx: JSON.parse(localStorage.getItem("vokabel_listen_index")) }));
ok(ord.o.length === 1 && ord.idx.filter(l => l.ordner === ord.o[0]?.id).map(l => l.id).sort().join(",") === "l_2,l_4", `verweilen: Ordner aus Unit 2 + Unit 4 (${JSON.stringify(ord.o.map(o => o.name))})`);
r = await page.evaluate(() => [...document.querySelectorAll(".listen-raster [data-raster-zelle]")].filter(z => z.dataset.listeId || z.classList.contains("ordner-kachel")).map(z => z.dataset.rasterZelle).sort().join(","));
ok(r === "0|0,0|1,1|0,1|1", `Ordner an der Stelle, keine Lücke (${r})`);

// ── Fenster „Listenansicht“: Spalten + Anordnung, erst OK übernimmt ──
await kontext("[data-alle-listen]");
const m = await menue();
ok(!m.some(x => /Listenansicht|Spalten \(|Anordnen/.test(x)), `406: Menü ohne „Listenansicht“, Spalten, Anordnen (${m.join(" | ")})`);
await panelZu();
await ansicht();
let d = await page.evaluate(() => ({ titel: document.querySelector("[data-listenansicht] .modal-titel")?.textContent, sp: document.querySelector("[data-spalten-aktiv]")?.dataset.spaltenWahl,
  modus: document.querySelector("[data-anordnung-modus]")?.dataset.anordnungModus, modi: [...document.querySelectorAll("[data-modus-wahl]")].map(b => b.textContent).join(","), sort: !!document.querySelector("[data-anordnen]") }));
if (process.env.BILD) await page.screenshot({ path: `${process.env.BILD}/b392a.png` });
ok(d.titel === "Listenansicht" && d.sp === "2" && d.modus === "luecken" && d.modi === "Automatisch,Frei" && !d.sort, `Fenster: 2 Spalten, „Frei“ aktiv, kein „Mit Lücken“, keine Sortierung (${JSON.stringify(d)})`);
await page.evaluate(() => document.querySelector('[data-spalten-wahl="3"]').click()); await sleep(200);
await page.evaluate(() => document.querySelector('[data-modus-wahl="auto"]').click()); await sleep(200);
await page.evaluate(() => document.querySelector('[data-anordnen="name"]').click()); await sleep(300);
d = await page.evaluate(() => ({ offen: !!document.querySelector("[data-listenansicht]"), sp: document.querySelector("[data-spalten-aktiv]")?.dataset.spaltenWahl, sort: document.querySelector("[data-anordnen-aktiv]")?.dataset.anordnen,
  anz: document.querySelector(".listen-raster")?.dataset.rasterSpaltenAnz }));
if (process.env.BILD) await page.screenshot({ path: `${process.env.BILD}/b392b.png` });
ok(d.offen && d.sp === "3" && d.sort === "name" && d.anz === "2" && (await einst()).ebenenAnordnung?.liste === "luecken", `vorgemerkt: 3 Spalten, nach Name – Fenster bleibt offen, noch nichts geändert (${JSON.stringify(d)})`);
await page.evaluate(() => [...document.querySelectorAll("[data-listenansicht] .btn")].find(b => b.textContent === "Abbrechen").click()); await sleep(300);
ok(!(await page.$("[data-listenansicht]")) && (await einst()).ebenenAnordnung?.liste === "luecken" && !(await einst()).ebenenSpalten?.liste, "Abbrechen: nichts übernommen");
await ansicht();
await page.evaluate(() => document.querySelector('[data-spalten-wahl="3"]').click()); await sleep(150);
await page.evaluate(() => document.querySelector('[data-modus-wahl="auto"]').click()); await sleep(150);
await page.evaluate(() => document.querySelector('[data-anordnen="datum"]').click()); await sleep(150);
await page.click("[data-listenansicht-ok]"); await sleep(500);
const e = await einst();
d = await page.evaluate(() => ({ offen: !!document.querySelector("[data-listenansicht]"), anz: document.querySelector(".listen-raster")?.dataset.rasterSpaltenAnz }));
ok(!d.offen && d.anz === "3" && e.ebenenAnordnung?.liste === "auto" && e.ebenenSortierung?.liste === "datum" && e.ebenenSpalten?.liste === 3,
  `OK: 3 Spalten, automatisch nach Datum übernommen (${JSON.stringify({ d, a: e.ebenenAnordnung, s: e.ebenenSortierung, sp: e.ebenenSpalten })})`);

// ── Quiz-Kacheln: Ziehen in „automatisch“ setzt ein und wechselt zu „Frei“ ──
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(500);
await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(400);
const qraster = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".slot-raster [data-slot-id]")].map(b => [b.dataset.slotId, b.dataset.rasterZelle])));
let q = await qraster();
ok(q.s1 === "0|0" && q.s2 === "1|0" && q.s3 === "0|1", `Quiz: nach Name, 2 Spalten (${JSON.stringify(q)})`);
await ansicht();
ok(await ansichtStand() === "auto|name|2", `406: Quizansicht per Lang-Druck auf den Knopf (${await ansichtStand()})`);
await ansichtZu();
await page.keyboard.press("Escape"); await page.mouse.click(5, 830); await sleep(300);
v = await zieh('[data-slot-id="s3"]', '[data-slot-id="s1"]');
q = await qraster();
const sl = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")).gespeichert.sort((a, b) => a.platz.s - b.platz.s || a.platz.z - b.platz.z).map(x => x.id).join(","));
ok(sl === "s3,s1,s2" && q.s3 === "0|0" && q.s1 === "1|0" && q.s2 === "0|1" && (await einst()).ebenenAnordnung?.slot === "luecken",
  `Quiz: Teil 3 vor Teil 1 eingesetzt, „Frei“ (${sl} · ${JSON.stringify(q)} · Vorschau ${v})`);

// ── 393/406: lang drücken auf den Knopf Quiz / Listen / Heute – Fenster „Listenansicht“ der angezeigten Ebene ──
const spaltenOk = async n => { await page.evaluate(n => document.querySelector(`[data-spalten-wahl="${n}"]`).click(), n); await sleep(150); await page.click("[data-listenansicht-ok]"); await sleep(400); };
await ansicht();
ok(await ansichtStand() === "luecken|-|2", `406: Quiz – Fenster mit dem Stand der Quiz-Ebene (${await ansichtStand()})`);
await spaltenOk(3);
ok(await page.evaluate(() => document.querySelector(".slot-raster")?.dataset.rasterSpaltenAnz) === "3" && (await einst()).ebenenSpalten?.slot === 3, "393/406: Quiz in 3 Spalten");
await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]").click()); await sleep(400);   // → Listen
await ansicht();
ok((await ansichtStand())?.endsWith("|3") && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]").dataset.auswahlUmschalter) === "listen", `406: Listen – Fenster mit 3 Spalten (${await ansichtStand()})`);
await spaltenOk(1);
ok(await page.evaluate(() => document.querySelector(".listen-raster")?.dataset.rasterSpaltenAnz) === "1" && (await einst()).ebenenSpalten?.liste === 1, "393/406: Listen in 1 Spalte");
await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]").click()); await sleep(400);   // → Heute
await ansicht();
ok((await ansichtStand())?.endsWith("|1"), `406: Heute – Fenster wie die Listen (${await ansichtStand()})`);
await spaltenOk(2);
ok(await page.evaluate(() => document.querySelector(".listen-raster")?.dataset.rasterSpaltenAnz) === "2" && (await einst()).ebenenSpalten?.liste === 2, "393/406: Heute in 2 Spalten");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
