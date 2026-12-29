import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 517: Rubrik „🎓 Schule“ neben Quiz · Listen · Sammlungen (nur im Quiz-Tab): Schulordner stehen nur dort (flach, mit Pfad,
// Aufgaben und nächster Schulaufgabe), nicht mehr bei den Quiz; ein Schulordner öffnet sich darin mit Plan und Zeitleiste.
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
const rubrik = () => page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter);
const zu = async art => {
  for (let i = 0; i < 5 && await rubrik() !== art; i++) {
    await page.evaluate(a => (document.querySelector(`[data-auswahl-stufe="${a}"]`) || document.querySelector("[data-auswahl-umschalter]"))?.click(), art); await sleep(300);
  }
};
const menue = async (sel, aktion) => {
  await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
  const gibt = await page.evaluate(async a => { const b = window.__aktion(a); if (!b) return false; await b.click(); return true; }, aktion);
  await sleep(500);
  return gibt;
};
const heute = new Date(), zwei = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const inTagen = n => iso(new Date(Date.now() + n * 864e5));

await page.goto(URL);
await page.evaluate((h, t3) => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const vok = (n, p) => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${p}word${i + 1}`, falsch: [] }, D1: { wert: `${p}Wort${i + 1}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 13, vokabeln: vok(12, "a") }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }]));
  const k = n => ({ listenIds:["l_a"], vokabelAuswahl: Array.from({ length: n }, (_, i) => `l_a__${i + 1}`), bereichTyp:"bereich", quizBereichTyp:"bereich" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[
    { id:"o1", name:"Englisch", platz:{z:0,s:0} },
    { id:"p1", name:"Schule", platz:{z:0,s:1} },
    { id:"s1", name:"Eng 6a", ordner:"p1", platz:{z:0,s:0}, schule:{ seit: 1 } },
    { id:"s2", name:"Franz 6", platz:{z:1,s:0}, schule:{ seit: 1 } },
  ], gespeichert:[
    { id:"g1", name:"Mein Quiz", timestamp:1, konfiguration:k(5), sessionFortschritt:null, ordner:"o1", platz:{z:0,s:0} },
    { id:"a1", name:"Aufgabe", timestamp:1, konfiguration:k(4), sessionFortschritt:null, ordner:"s1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum:h } },
    { id:"t1", name:"Ex", timestamp:1, konfiguration:k(4), sessionFortschritt:null, ordner:"s1", platz:{z:0,s:1}, schule:{ art:"ex", termin:t3, aufgaben:["a1"], schwerpunkt:"seit", auffrischen:3, generalprobe:true } },
  ] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
}, iso(heute), inTagen(3));
await page.reload(); await sleep(900);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await zu("quiz");

// ── Quiz: keine Schulordner ──
ok(await rubrik() === "quiz", `Rubrik Quiz (${await rubrik()})`);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-stufe]")].map(e => e.dataset.auswahlStufe).join()) === "quiz,listen,heute,schule" || !(await da("[data-auswahl-stufe]")),
  "Umschalter: Quiz · Listen · Sammlungen · Schule");
ok(await da('[data-ordner-id="o1"]') && await da('[data-ordner-id="p1"]') && !(await da('[data-ordner-id="s2"]')), "Quiz zeigt Englisch und Schule-Ordner, nicht den Schulordner Franz 6");
await page.click('[data-ordner-id="p1"]'); await sleep(400);
ok(!(await da('[data-ordner-id="s1"]')), "auch tiefer kein Schulordner (Eng 6a in „Schule“)");
await page.evaluate(() => document.querySelector("[data-alle-sessions]")?.click()); await sleep(300);

// ── 524: Schule öffnet gleich einen Schulordner (keine Übersicht); Kopf mit Name und ▾ ──
const kopfSchul = () => page.evaluate(() => document.querySelector("[data-schul-kopf]")?.dataset.schulKopf || null);
// 535: kurz tippen auf den Namen = Schulordner wechseln, lang drücken = verwalten (neu, umbenennen, kein Schulordner mehr, löschen)
const kopfKnopf = 'document.querySelector("[data-schul-kopf]")?.closest("button")';
const tippeKopf = () => page.evaluate(k => eval(k)?.click(), kopfKnopf);
const drueckeKopf = () => page.evaluate(k => { const b = eval(k); if (!b) return; const r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5 })); }, kopfKnopf);
const wechselMenue = async aktion => {
  if (/^(✓ )?🎓 (?!Kein)/.test(aktion)) await tippeKopf(); else await drueckeKopf();
  await sleep(350);
  const gibt = await page.evaluate(async a => { const b = window.__aktion(a); if (!b) return false; await b.click(); return true; }, aktion);
  await sleep(500); return gibt;
};
const roh = (await slots()).ordner.find(o => o.id === "s1");
ok(roh && !roh.ordner && !roh.platz, `524: Schulordner an fester Stelle – ohne Eltern-Ordner und Platz (${JSON.stringify(roh)})`);
await zu("schule");
ok(await rubrik() === "schule" && !(await da("[data-schul-uebersicht]")) && await kopfSchul() === "s1", `Schule öffnet Eng 6a direkt, Kopf „🎓 Eng 6a“ (${await kopfSchul()})`);
ok(!(await da("[data-schul-aktionen]")) && await da("[data-schul-ansicht]"), "548/549: Schulordner offen – Tagesansicht ohne Plan-Knöpfe, links im Kopf der Umschalter");
await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400);
ok(await da("[data-schul-aktionen]") && await da("[data-zeitleiste]") && !(await da("[data-plan-heute]")), "548: Umschalter – Aufgabenliste mit Plan-Knöpfen und Zeitleiste, ohne Tagesansicht");
ok(await page.evaluate(() => document.querySelector("[data-schul-gesamt]")?.textContent.includes("gesamt")), "549: rechts im Kopf die Gesamtzahl „gesamt“");
ok(!(await da("[data-ordner-navi]")), "523: unter Schule keine Pfad-Zeile");
await drueckeKopf(); await sleep(350);
const verw = await page.evaluate(() => window.__aktionen().map(b => b.dataset.infoAktion));
ok(verw.includes("＋ Neuer Schulordner") && verw.some(x => /Umbenennen/.test(x)) && !verw.includes("🎓 Franz 6"), `535: lang drücken – verwalten (${verw.join(" | ")})`);
await page.keyboard.press("Escape"); await page.evaluate(() => document.querySelector("[data-info-schliessen]")?.click()); await sleep(300);
await tippeKopf(); await sleep(350);
const punkte = await page.evaluate(() => window.__aktionen().map(b => b.dataset.infoAktion));
ok(punkte.includes("✓ 🎓 Eng 6a") && punkte.includes("🎓 Franz 6") && !punkte.includes("＋ Neuer Schulordner"), `535: kurz tippen – Schulordner wechseln (${punkte.join(" | ")})`);
await page.evaluate(async () => { await window.__aktion("🎓 Franz 6")?.click(); }); await sleep(500);   // im offenen Menü
ok(await kopfSchul() === "s2", `wechseln zu Franz 6 (${await kopfSchul()})`);
await zu("quiz"); await zu("schule");
ok(await kopfSchul() === "s2", `Schule merkt sich den zuletzt benutzten (${await kopfSchul()})`);
await page.evaluate(() => (document.querySelector('[data-auswahl-stufe="schule"]') || document.querySelector("[data-auswahl-umschalter]"))?.click()); await sleep(400);
ok(await rubrik() === "quiz", `„Schule“ antippen (schon gewählt): wieder Quiz (${await rubrik()})`);
await zu("schule");

// ── neuer Schulordner (über ▾) ──
ok(await wechselMenue("＋ Neuer Schulordner") && await da("[data-schul-ordner-name]"), "▾ › „＋ Neuer Schulordner“: Namensfeld");
ok(await page.evaluate(() => document.querySelector("[data-schul-ordner-anlegen]")?.disabled) === true, "＋ ohne Namen gesperrt");
await page.type("[data-schul-ordner-name]", "Latein 6"); await page.click("[data-schul-ordner-anlegen]"); await sleep(500);
const neu = (await slots()).ordner.find(o => o.name === "Latein 6");
ok(neu?.schule && !neu.ordner && !neu.platz && await da("[data-schul-aktionen]") && await kopfSchul() === neu?.id, "Latein 6 angelegt (ohne Platz) und geöffnet");

// ── zurück zu Quiz ──
await zu("quiz");
ok(await rubrik() === "quiz" && !(await da("[data-schul-aktionen]")) && await da('[data-ordner-id="o1"]') && !(await da(`[data-ordner-id="${neu?.id}"]`)), "Quiz: oberste Ebene ohne Schulordner");

// ── Ordner zum Schulordner machen → unter Schule ──
ok(await menue('[data-ordner-id="o1"]', "🎓 Schulordner"), "Menü „🎓 Schulordner“");
ok(await rubrik() === "schule" && await da("[data-schul-aktionen]") && await da('[data-slot-id="g1"]') && await kopfSchul() === "o1", `Englisch jetzt unter Schule geöffnet (${await rubrik()}, ${await kopfSchul()})`);
const o1 = (await slots()).ordner.find(o => o.id === "o1");
ok(o1?.schule && !o1.platz, "Englisch ohne Platz im Raster");
ok(await wechselMenue("🎓 Kein Schulordner mehr"), "▾ › „Kein Schulordner mehr“");
ok(await rubrik() === "quiz" && !(await da("[data-schul-aktionen]")) && await da('[data-slot-id="g1"]'), `wieder unter Quiz, Englisch offen (${await rubrik()})`);
await page.evaluate(() => document.querySelector("[data-alle-sessions]")?.click()); await sleep(500);
ok(await da('[data-ordner-id="o1"]'), "Englisch wieder als Kachel bei den Quiz");

// ── Statistik: 522 – auch dort Schule (eigener Test statistik522) ──
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Statistik"))?.click()); await sleep(600);
await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(600);
const stat = await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-stufe]")].map(e => e.dataset.auswahlStufe).join());
ok(stat.includes("schule"), `Statistik mit Schule (${stat || "–"})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
