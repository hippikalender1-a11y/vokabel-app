import puppeteer from "puppeteer-core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { zuListen, menueShim } from "./hilfen.mjs";

// 190: Quiz schließen → Quiz-Tab mit offener Quiz-Auswahl; 191: „Alle Quiz“ gelb;
// 192: Gesten – antippen übernimmt sofort, kurz halten wählt (Blätter-Modus), lang halten startet die Mehrfach-Auswahl,
//      darin kurz halten = dazu, lang halten = nichts (227), übernehmen über den grünen Kopf;
// 193/194: Ordner bis 3 Ebenen (Quiz und Listen), leere Ordner über Pfad, Ordner-Kachel und freien Platz;
// 195: Import in den geöffneten Listen-Ordner bzw. in einen neuen Ordner darin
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
const halte = async (sel, ms) => { const p = await mitte(sel); await sleep(150); await finger("touchStart", p.x, p.y); await sleep(ms); await finger("touchEnd"); await sleep(450); };
const kontext = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
};
const menue = () => page.evaluate(() => [...__aktionen()].map(b => b.dataset.infoAktion));
const aktion = async label => { await page.evaluate(l => [...__aktionen()].find(b => b.dataset.infoAktion === l)?.click(), label); await sleep(400); };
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
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_alte_ansicht", "1");
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name) => ({ id, name, sprache:"en", spalten: sp, naechste_id: 11,
    vokabeln: Array.from({length:10},(_, i) => ({ id: i+1, E1: { wert: "word"+i, falsch: [] }, D1: { wert: "Wort"+i, falsch: [] } })) });
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify(liste("l_a", "Unit 1")));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify(liste("l_b", "Unit 2")));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:1,s:0} }]));
  const k = (von, bis) => ({ listenIds:["l_a"], vokabelAuswahl: Array.from({length: bis - von + 1}, (_, i) => `l_a__${von + i}`), bereichTyp:"bereich", quizBereichTyp:"bereich",
    quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert: [1, 2, 3].map(i =>
    ({ id:"s"+i, name:"Teil "+i, timestamp:i, konfiguration:k(i * 3 - 2, i * 3), sessionFortschritt:null, platz:{z:i - 1,s:0} })) }));
});
await page.reload(); await sleep(800); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await auswahlAuf();

// ── 191/197: oben ist „Alle Quiz“ die aktuelle Ebene – schlicht (gelb erst in einem Ordner, siehe unten) ──
const GELB = "rgb(246, 196, 69)";
const bg = sel => page.evaluate(s => { const el = document.querySelector(s); return el ? getComputedStyle(el).backgroundColor : null; }, sel);
const farbe = await bg("[data-alle-sessions]");
ok(farbe === GELB, `446: oben „Alle Quiz“ ebenfalls als gelber Knopf (${farbe})`);
// ── 196: so viele Spalten wie belegt (hier eine) ──
const spaltenAnz = () => page.evaluate(() => document.querySelector(".slot-raster")?.dataset.rasterSpaltenAnz);
ok(await spaltenAnz() === "1", `196: Quiz nur in Spalte 1 → eine Spalte (${await spaltenAnz()})`);

// ── 375: antippen wählt nur „Teil 1“ aus (Mehrfachauswahl), der Name im Kopf lädt ──
await halte('[data-slot-id="s1"]', 60); await sleep(500);
let k = await kopf();
await sleep(1500);   // länger als das verzögerte Zuklappen nach dem Laden
k = await kopf();
const geladen384 = await page.evaluate(() => localStorage.getItem("vokabel_letzter_slot") || Object.entries(localStorage).find(([x]) => /letzter/.test(x))?.[1]);
ok(k.zustand === "offen" && k.multi === "s1" && k.name === "Teil 1" && /s1/.test(geladen384 || ""), `375/384: antippen wählt „Teil 1“ aus und lädt es sofort, die Auswahl bleibt offen, Kopf ohne „laden“ (${JSON.stringify(k)}, ${geladen384})`);
await page.evaluate(() => document.querySelector("[data-slot-laden]")?.click()); await sleep(600);
k = await kopf();
ok(k.zustand !== "offen" && /Teil 1/.test(k.name), `375: Kopf lädt „Teil 1“, Auswahl zu (${JSON.stringify(k)})`);

// 234: kurz halten wählt aus (nicht geladen) – antippen beginnt die Auswahl neu
await auswahlAuf();
await halte('[data-slot-id="s2"]', 450);
k = await kopf();
ok(k.zustand === "offen" && k.laden === "gespeichert:s2", `kurz halten wählt „Teil 2“ (nicht geladen) (${JSON.stringify(k)})`);
const haken = await page.evaluate(() => { const z = document.querySelector("[data-slot-info] [data-info-zu-anzahl]"); return z ? `· ${z.dataset.infoZuAnzahl} Vokabeln` : document.querySelector("[data-slot-info] [data-gelernt-haken]")?.parentElement?.textContent.trim(); });
ok(/^· \d+ Vokabeln?$|✓ \d+ % gelernt$/.test(haken || ""), `201/389: Info zu „· n Vokabeln“, offen „✓ n % gelernt“ (${haken})`);
await halte('[data-slot-id="s3"]', 60);
k = await kopf();
ok(k.zustand === "offen" && k.laden === "gespeichert:s3", `danach antippen: Auswahl neu mit „Teil 3“ (${JSON.stringify(k)})`);

// 234: weiteres kurz halten nimmt dazu; lang halten (ohne Bewegung) ändert die Auswahl nicht – übernommen wird über den grünen Kopf
await halte('[data-slot-id="s1"]', 450);
k = await kopf();
ok(k.multi === "s3,s1", `kurz halten nimmt „Teil 1“ dazu, „Teil 3“ bleibt Nr. 1 (${k.multi})`);
await halte('[data-slot-id="s2"]', 450);
k = await kopf();
ok(k.multi === "s3,s1,s2", `darin kurz halten nimmt „Teil 2“ dazu (${k.multi})`);
await halte('[data-slot-id="s3"]', 1500); await sleep(400);
k = await kopf();
ok(k.zustand === "offen" && k.multi === "s1,s2", `236: lang halten (ohne Ziehen) nimmt „Teil 3“ heraus (${JSON.stringify(k)})`);
await page.evaluate(() => document.querySelector("[data-wahl-fertig]")?.click()); await sleep(500);
k = await kopf();
ok(k.zustand !== "offen" && /^\d+ ausgewählt · \d+ Vokabeln/.test(k.name), `grüner Kopf übernimmt die Auswahl als Multiquiz (${JSON.stringify(k)})`);

// ── 190: Quiz schließen → Quiz-Auswahl offen ──
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
const imQuiz = await page.evaluate(() => !!document.querySelector(".topbar-back"));
await page.evaluate(() => document.querySelector(".topbar-back")?.click()); await sleep(600);   // Beenden → Auswertung
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Zur Übersicht")?.click()); await sleep(600);
k = await kopf();
ok(imQuiz && k.zustand !== "offen" && await page.$("[data-start-knopf]"), `420: nach Pausieren → „Zur Übersicht“: Quiz-Einstellungen, Auswahl zu (${k.zustand})`);
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.click()); await sleep(600);   // Auswahl wieder öffnen

// ── 196: beim Verschieben rechts eine freie Spalte; hineingesetzt → zwei Spalten ──
await kontext('[data-slot-id="s2"]');
await aktion("⇄ Verschieben");
ok(await spaltenAnz() === "2", `196: Verschieben zeigt rechts eine freie Spalte (${await spaltenAnz()})`);
await page.evaluate(() => document.querySelector('[data-raster-zelle="0|1"]')?.click()); await sleep(300);
await page.evaluate(() => document.querySelector("[data-slot-fertig]")?.click()); await sleep(300);
ok((await slots()).gespeichert.find(x => x.id === "s2")?.platz?.s === 1 && await spaltenAnz() === "2", `in die freie Spalte gesetzt: zwei Spalten (${await spaltenAnz()})`);
await kontext("[data-freier-platz]");
const freiMenue = await menue();
ok(freiMenue.includes("＋ Neues Quiz aus Listen") && freiMenue.includes("📁 Neuer Ordner"), `199: freier Platz: neues Quiz / neuer Ordner (${freiMenue.join(" | ")})`);
await page.keyboard.press("Escape"); await page.mouse.click(5, 5); await sleep(300);

// ── 193/194: leere Ordner, drei Ebenen ──
await kontext("[data-alle-sessions]");
ok((await menue()).includes("📁 Neuer Ordner"), "Lang-Druck auf „Alle Quiz“: „📁 Neuer Ordner“");
await aktion("📁 Neuer Ordner");
ok(await page.$('[data-in-gruppe-dialog="neu"]') !== null, "Dialog „Neuer Ordner“");
await ordnerAnlegen("A");
let d = await slots();
const oA = d.ordner?.find(o => o.name === "A");
ok(oA && !oA.ordner, "leerer Ordner „A“ oben angelegt");
await page.evaluate(id => document.querySelector(`[data-ordner-id="${id}"]`)?.click(), oA?.id); await sleep(400);
ok(await page.$("[data-freier-platz]") !== null, "leerer Ordner zeigt freie Plätze");
await kontext("[data-ordner-name]");
await aktion("📁 Neuer Ordner");
await ordnerAnlegen("B");
d = await slots();
const oB = d.ordner.find(o => o.name === "B");
ok(oB?.ordner === oA.id, "Lang-Druck auf den Ordnernamen: Unterordner „B“ in „A“");
await page.evaluate(id => document.querySelector(`[data-ordner-id="${id}"]`)?.click(), oB?.id); await sleep(400);
await kontext("[data-freier-platz]");
ok((await menue()).includes("📁 Neuer Ordner"), "Lang-Druck auf freien Platz: „📁 Neuer Ordner“");
await aktion("📁 Neuer Ordner");
await ordnerAnlegen("C");
d = await slots();
const oC = d.ordner.find(o => o.name === "C");
ok(oC?.ordner === oB.id && oC.platz?.z === 0 && oC.platz?.s === 0, `„C“ in „B“ auf dem gedrückten Platz (${JSON.stringify(oC?.platz)})`);
await page.evaluate(id => document.querySelector(`[data-ordner-id="${id}"]`)?.click(), oC?.id); await sleep(400);
const pfad = await page.evaluate(() => [...document.querySelectorAll("[data-ordner-pfad] > *")].map(e => e.textContent.trim()).join(" "));
ok(pfad === "← Alle Quiz › 📁 A › 📁 B › 📁 C", `Pfad mit drei Ebenen (${pfad})`);
const farben = { alle: await bg("[data-alle-sessions]"), a: await bg(`[data-ordner-pfad-teil="${oA.id}"]`), c: await bg("[data-ordner-name]") };
ok(farben.alle === GELB && farben.a === GELB && farben.c === GELB, `197/446: „← Alle Quiz“, „A“ und der geöffnete Ordner gelb (${JSON.stringify(farben)})`);
// 198: bis 5 Ebenen
for (const n of ["D", "E"]) { await kontext("[data-ordner-name]"); await aktion("📁 Neuer Ordner"); await ordnerAnlegen(n);
  const o = (await slots()).ordner.find(x => x.name === n); await page.evaluate(id => document.querySelector(`[data-ordner-id="${id}"]`)?.click(), o?.id); await sleep(400); }
const pfad5 = await page.evaluate(() => [...document.querySelectorAll("[data-ordner-pfad] > *")].map(e => e.textContent.trim()).join(" "));
ok(pfad5 === "← Alle Quiz › 📁 A › 📁 B › 📁 C › 📁 D › 📁 E", `198: fünf Ebenen (${pfad5})`);
await kontext("[data-ordner-name]");
ok(!(await menue()).includes("📁 Neuer Ordner"), "in der fünften Ebene kein weiterer Ordner");
await page.keyboard.press("Escape"); await sleep(200);
// Pfad-Teil antippen geht in diese Ebene
await page.evaluate(id => document.querySelector(`[data-ordner-pfad-teil="${id}"]`)?.click(), oA.id); await sleep(400);
if (!(await page.evaluate(() => document.querySelector("[data-ordner-name]")?.textContent.trim() === "📁 A"))) {   // der erste Tipp schloss nur das Menü
  await page.evaluate(id => document.querySelector(`[data-ordner-pfad-teil="${id}"]`)?.click(), oA.id); await sleep(400); }
const nachTipp = await page.evaluate(() => document.querySelector("[data-ordner-name]")?.textContent.trim());
ok(nachTipp === "📁 A", `Pfad-Teil „A“ antippen öffnet „A“ (${nachTipp})`);
// Quiz in den tiefsten Ordner (Dialog „In Ordner…“ mit Pfaden)
await page.evaluate(() => document.querySelector("[data-ordner-zurueck]")?.click()); await sleep(400);
await kontext('[data-slot-id="s3"]');
await aktion("📁 In Ordner…");
const ziele = await page.evaluate(() => [...document.querySelectorAll("[data-in-gruppe]")].map(b => b.querySelector("b").textContent));
ok(ziele.includes("📁 A › B › C"), `„In Ordner…“ zeigt die Pfade (${ziele.join(" | ")})`);
await page.evaluate(id => document.querySelector(`[data-in-gruppe="${id}"]`)?.click(), oC.id); await sleep(400);
d = await slots();
ok(d.gespeichert.find(x => x.id === "s3")?.ordner === oC.id, "„Teil 3“ liegt in „C“");
const anzahlA = await page.evaluate(id => document.querySelector(`[data-ordner-id="${id}"] [data-ordner-anzahl]`)?.dataset.ordnerAnzahl, oA.id);
ok(anzahlA === "1", `Ordner-Kachel „A“ zählt das Quiz in „C“ mit (${anzahlA})`);
// 200: Tagesstand des Ordners – Anteil über alle Vokabeln darin (Teil 3 = Nr. 7–9, davon 2 heute geübt)
await page.evaluate(() => { const l = JSON.parse(localStorage.getItem("vokabel_liste_l_a")); const jetzt = new Date().toISOString();
  l.vokabeln.forEach(v => { if (v.id === 7 || v.id === 8) v.fortschritt = { score: 1, letzteAbfrage: jetzt }; }); localStorage.setItem("vokabel_liste_l_a", JSON.stringify(l)); });
await page.reload(); await sleep(800); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await auswahlAuf();
if (await page.$("[data-ordner-zurueck]")) { await page.evaluate(() => document.querySelector("[data-ordner-zurueck]").click()); await sleep(300); }
const heuteA = await page.evaluate(id => document.querySelector(`[data-ordner-id="${id}"]`)?.dataset.heute, oA.id);
ok(heuteA === "67", `200: Ordner „A“ zeigt den Tagesstand (2 von 3 Vokabeln: ${heuteA} %)`);

// ── 193: Listen-Ordner ──
await zuListen(page);
const lFarbe = await bg("[data-alle-listen]");
ok(lFarbe === GELB && !(await page.$("[data-liste-neu]")), `446/199: oben „Alle Listen“ gelb, kein breiter „＋ Neue Liste“-Knopf (${lFarbe})`);
await kontext("[data-alle-listen]");
await aktion("📁 Neuer Ordner");
await ordnerAnlegen("Englisch");
const lo = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_listen_ordner") || "[]"));
const idx = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_listen_index") || "[]"));
let lOrdner = await lo();
const oE = lOrdner.find(o => o.name === "Englisch");
ok(!!oE, "Listen-Ordner „Englisch“ angelegt");
await kontext('[data-liste-id="l_a"]');
await aktion("📁 In Ordner…");
await page.evaluate(id => document.querySelector(`[data-in-gruppe="${id}"]`)?.click(), oE?.id); await sleep(400);
ok((await idx()).find(l => l.id === "l_a")?.ordner === oE?.id, "„Unit 1“ liegt im Ordner „Englisch“");
const oben = await page.evaluate(() => ({ listen: [...document.querySelectorAll("[data-liste-id]")].map(e => e.dataset.listeId).join(","), ordner: document.querySelectorAll("[data-lordner-id]").length }));
ok(oben.listen === "l_b" && oben.ordner === 1, `oben: Ordner-Kachel + „Unit 2“ (${JSON.stringify(oben)})`);
await page.evaluate(id => document.querySelector(`[data-lordner-id="${id}"]`)?.click(), oE?.id); await sleep(400);
const drin = await page.evaluate(() => ({ listen: [...document.querySelectorAll("[data-liste-id]")].map(e => e.dataset.listeId).join(","), name: document.querySelector('[data-ordner-navi="liste"] [data-ordner-name]')?.textContent.trim() }));
ok(drin.listen === "l_a" && /Englisch/.test(drin.name || ""), `Ordner geöffnet: „Unit 1“, Pfad „Englisch“ (${JSON.stringify(drin)})`);
ok(await bg("[data-alle-listen]") === GELB, "197: im Ordner ist „← Alle Listen“ gelb");
// Liste antippen wählt sie aus (375), der Kopf lädt sie
await halte('[data-liste-id="l_a"]', 60); await sleep(300);
await page.evaluate(() => document.querySelector("[data-slot-laden]")?.click()); await sleep(600);
const offen = await page.evaluate(() => !!document.querySelector("[data-liste-detail], [data-listen-bereich]") || !document.querySelector('[data-liste-id="l_a"]'));
ok(offen, "375: Liste antippen + Kopf lädt sie");
await zuListen(page);
await page.evaluate(() => { document.querySelectorAll(".topbar-back").forEach(b => { if (/Zurück|Schließen|←/.test(b.textContent)) b.click(); }); }); await sleep(300);

// ── 195: Import in einen neuen Ordner im geöffneten Ordner ──
const datei = path.join(os.tmpdir(), "B9_alle_listen.json");
const jl = (id, name) => ({ id, name, sprache: "en", naechste_id: 2, spalten: { E1: { name: "Englisch", aktiv: true }, D1: { name: "Deutsch", aktiv: true } },
  vokabeln: [{ id: 1, E1: { wert: "cat", falsch: [] }, D1: { wert: "Katze", falsch: [] } }] });
fs.writeFileSync(datei, JSON.stringify([jl("x1", "B9-01"), jl("x2", "B9-02")]));
await kontext('[data-ordner-navi="liste"] [data-ordner-name]');   // 199: „＋ Neue Liste“ im Menü des Ordners
await aktion("＋ Neue Liste"); await sleep(300);
const input = await page.$('input[type="file"]');
await input.uploadFile(datei); await sleep(900);
ok(await page.$("[data-import-ordner]") !== null, "Import: Ordner-Wahl sichtbar");
await page.evaluate(() => document.querySelector("[data-import-neuer-ordner]")?.click()); await sleep(300);
const vorschlag = await page.evaluate(() => document.querySelector("[data-import-ordner-name]")?.value);
ok(vorschlag === "B9", `Ordnername aus dem Dateinamen vorbelegt (${vorschlag})`);
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /Alle importieren/.test(b.textContent))?.click()); await sleep(800);
lOrdner = await lo();
const oB9 = lOrdner.find(o => o.name === "B9");
const neu = (await idx()).filter(l => /^B9-/.test(l.name));
ok(oB9?.ordner === oE?.id && neu.length === 2 && neu.every(l => l.ordner === oB9.id), `Import: 2 Listen im neuen Ordner „B9“ in „Englisch“ (${JSON.stringify(neu.map(l => l.ordner))})`);
fs.unlinkSync(datei);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
