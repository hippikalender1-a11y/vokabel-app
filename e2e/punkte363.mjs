import puppeteer from "puppeteer-core";
import { menueShim, listeWaehlen, paketGroesse, zuListen, listenKopfMenue } from "./hilfen.mjs";

// 363: erneuter langer Druck auf dasselbe Element schließt die Tafel; 364: „In mehrere Quiz aufteilen“ unter „📊 Lernen ›“;
// 365: Paket-Leiste (je Paket ein Rechteck, Breite = Vokabelzahl, rechts die Gesamtzahl); 366: Mindeststreifen „heute“;
// 367: gewählte Kachel nur mit Rahmen; 368: Punkte im Statistik-Kopf; 369: Tabs – gewählter hell, die anderen farbig
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
await page.evaluateOnNewDocument(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const s = window.speechSynthesis; s.getVoices = () => []; s.speak = () => {}; s.cancel = () => {}; });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bild = async (name, h = 400) => { if (process.env.BILD) await page.screenshot({ path: `${process.env.BILD}/${name}.png`, clip: { x: 0, y: 0, width: 390, height: h } }); };
const kontext = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
};
const menueOffen = () => page.evaluate(() => !!document.querySelector("[data-info-menue]"));
const tab = async name => { await page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), name); await sleep(400); };
const leiste = () => page.evaluate(() => { const l = document.querySelector("[data-paket-leiste]"); if (!l) return null;
  return { n: l.dataset.paketLeiste, stand: l.dataset.kopfFortschritt, gesamt: l.querySelector("[data-paket-gesamt]")?.textContent,
    teile: [...l.querySelectorAll("[data-paket-teil]")].map(t => `${t.dataset.paketTeil}:${t.dataset.paketN}`).join(","),
    fuell: l.querySelector('[data-paket-teil="aktuell"] > span')?.style.width || "" }; });
const antworte = async n => { for (let k = 0; k < n; k++) {
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(250);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(1300); } };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const alt = new Date(Date.now() - 20 * 86400000).toISOString();   // fällig: gelernt (Score 3), Stufe seit 20 Tagen
  const liste = (id, name, n, heute = 0, faellig = []) => { localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1,
    vokabeln: Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `w${i}`, falsch: [] }, D1: { wert: `W${i}`, falsch: [] },
      ...(i < heute ? { fortschritt: { score: 1, letzteAbfrage: Date.now() } } : faellig.includes(i) ? { fortschritt: { score: 3, letzteAbfrage: alt, stufeSeit: alt } } : {}) })) })); return { id, name, sprache: "en" }; };
  const b = liste("liste_1700000000001", "Beta", 12);
  const g = liste("liste_1700000000002", "Gross", 1100, 3, Array.from({ length: 14 }, (_, i) => 10 + i));   // 3 von 1100 heute = 0,27 %; 14 fällige
  const d = liste("liste_1700000000003", "Delta", 20, 0, [0, 1]);   // 374: 2 eigene fällige; Langzeit: die fälligen aus Gross
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ ...b, platz:{z:0,s:0} }, { ...g, platz:{z:1,s:0} }, { ...d, platz:{z:2,s:0} }]));
  const k = ids => ({ listenIds: ids, vokabelAuswahl: [], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [
    { id:"sA", name:"Teil A", timestamp:1, konfiguration:k(["liste_1700000000001"]), platz:{z:0,s:0} },
    { id:"sB", name:"Teil B", timestamp:2, konfiguration:k(["liste_1700000000001"]), platz:{z:1,s:0} },
    { id:"sC", name:"Teil C", timestamp:3, konfiguration:k(["liste_1700000000001"]), platz:{z:2,s:0} },
    { id:"sG", name:"Zz Gross", timestamp:4, konfiguration:k(["liste_1700000000002"]), platz:{z:3,s:0} }] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);

// ── 369: Tabs – der gewählte hell wie der App-Kopf, die anderen grün hinterlegt ──
await tab("Quiz");
const tabs = await page.evaluate(() => { const bg = e => getComputedStyle(e).backgroundColor;
  return { aktiv: bg(document.querySelector(".tab.aktiv")), andere: [...document.querySelectorAll(".tab:not(.aktiv)")].map(bg), kopf: bg(document.querySelector(".tabs")) }; });
await bild("b369", 200);
ok(tabs.aktiv === tabs.kopf && tabs.andere.every(f => f !== tabs.aktiv && f !== "rgba(0, 0, 0, 0)"), `369: gewählter Tab wie der Kopf, die anderen farbig (${JSON.stringify(tabs)})`);

// ── 363/364: Listenmenü – „Aufteilen“ unter Lernen; erneuter langer Druck schließt ──
await zuListen(page);
await listenKopfMenue(page, "liste_1700000000001");   // Kopf der geöffneten Liste: „📊 Lernen ›“ und „📚 Inhalt ›“
const gruppen = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-info-gruppe]")].map(b => [b.dataset.infoAktion, b.dataset.infoGruppe])));
ok(await menueOffen() && /In mehrere Quiz aufteilen/.test(gruppen["📊 Lernen ›"] || "") && !/aufteilen/.test(gruppen["📚 Inhalt ›"] || ""),
  `364: „▦ In mehrere Quiz aufteilen“ unter „📊 Lernen ›“, nicht mehr unter Inhalt (${JSON.stringify(gruppen)})`);
await kontext("[data-liste-kopf-name]");
ok(!(await menueOffen()), "363: erneuter langer Druck auf denselben Listen-Kopf schließt das Menü");
await page.evaluate(() => document.querySelector(".topbar-back")?.click()); await sleep(400);
await tab("Quiz");
await listeWaehlen(page, "Beta");
await kontext("[data-slot-kopf-name]");
ok(await menueOffen(), "363: langer Druck auf den Kopf öffnet sein Menü");
await kontext("[data-slot-kopf-name]");
ok(!(await menueOffen()), "363: erneuter langer Druck auf denselben Kopf schließt das Menü");
await kontext("[data-slot-kopf-name]");
ok(await menueOffen(), "363: dritter langer Druck öffnet es wieder");
await kontext("[data-slot-kopf-name]");

// ── 365: Paket-Leiste ──
await paketGroesse(page, 5); await sleep(300);
const startT = await page.evaluate(() => __txt(document.querySelector("[data-start-titel]")));
ok(/0\/12 Vokabeln \+ ◇ 0\/3/.test(startT || ""), `437: Beta – 12 Vokabeln + ◇ 3 Fällige aus anderen Listen (25 %) (${startT})`);
await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
let l = await leiste();
ok(l && l.n === "3" && l.teile === "aktuell:5,leer:5,leer:5" && l.gesamt === "15" && l.stand === "0/15", `365/437: drei Pakete 5 · 5 · 5, rechts 15 (12 + ◇ 3) (${JSON.stringify(l)})`);
ok(await page.evaluate(() => /^1 \/ 5$/.test(document.querySelector(".topbar-title > span")?.textContent.trim())), "365: „1 / 5“ bleibt in der Kopfzeile");
await antworte(2);
l = await leiste();
await bild("b365", 260);
ok(l?.stand === "2/15" && l.fuell === "40%", `365: das laufende Paket füllt sich (2 von 5 → 40 %) (${JSON.stringify(l)})`);
await antworte(3);
await page.evaluate(() => document.querySelector("[data-zur-auswertung]")?.click()); await sleep(400);
// 391: „Paket fertig“ – unter „Nächstes Paket“ auch „Alle“ (die übrigen in einem Paket)
const pa = () => page.evaluate(() => ({ alle: document.querySelector("[data-paket-alle]")?.className, n: document.querySelector("[data-naechstes-paket]")?.dataset.naechstesPaket,
  knoepfe: [...document.querySelectorAll("[data-paket-groessen] button")].map(b => b.textContent.trim()).join(),
  rest: (m => m ? String(Number(m[2]) - Number(m[1])) : null)(document.body.innerText.match(/(\d+) von (\d+) Vokabeln abgefragt/)),
  text: document.querySelector("[data-naechstes-paket]")?.textContent.trim() }));
let p = await pa();
ok(p.knoepfe === "5,Alle" && !/aktiv/.test(p.alle) && p.n === "5", `391: Knöpfe „5, Alle“, Paket 5 gewählt (${JSON.stringify(p)})`);
await page.evaluate(() => document.querySelector("[data-paket-alle]").click()); await sleep(300);
p = await pa();
ok(/aktiv/.test(p.alle) && p.n === "10" && p.text === "Letzte 10 Vokabeln", `391/438: „Alle“ → nächstes Paket mit allen übrigen – 15 − 5 = 10 samt Fälligen (${JSON.stringify(p)})`);
await page.evaluate(() => [...document.querySelectorAll("[data-paket-groessen] button")].find(b => b.textContent.trim() === "5").click()); await sleep(300);
await page.evaluate(() => document.querySelector("[data-naechstes-paket]")?.click()); await sleep(900);
l = await leiste();
ok(l?.teile === "voll:5,aktuell:5,leer:5" && l.stand === "5/15", `365: zweites Paket – erstes gefüllt (${JSON.stringify(l)})`);
const sf = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_session_aktiv") || "{}").paketGroessen);
ok(JSON.stringify(sf) === "[5]", `365: Paketgrößen werden gemerkt (${JSON.stringify(sf)})`);
await antworte(1);
await page.evaluate(() => document.querySelector("[data-quiz-pause]")?.click()); await sleep(600);
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /Fortsetzen/.test(b.textContent))?.click()); await sleep(600);
l = await leiste();
const sf2 = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_session_aktiv") || "{}").paketGroessen);
ok(l?.teile === "voll:5,aktuell:5,leer:5" && JSON.stringify(sf2) === "[5]", `365: Pause + Fortsetzen – Teil-Paket nicht doppelt (${JSON.stringify(l)}, ${JSON.stringify(sf2)})`);
await page.evaluate(() => document.querySelector("[data-quiz-pause]")?.click()); await sleep(600);
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /Zur Übersicht/.test(b.textContent))?.click()); await sleep(800);

// ── 366/367: Kacheln ──
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(600);
await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(400);
const gross = await page.evaluate(() => { const k = document.querySelector('[data-slot-id="sG"]'); return k ? { heute: k.dataset.heute, bild: k.style.backgroundImage } : null; });
ok(gross && gross.heute === "0" && /max\(5px/.test(gross.bild), `366: 3 von 1100 heute – Mindeststreifen statt leer (${JSON.stringify(gross)})`);
await page.evaluate(() => document.querySelector('[data-slot-id="sA"]')?.click()); await sleep(800);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(600);
const kach = await page.evaluate(() => { const st = e => e && { bg: getComputedStyle(e).backgroundColor, rand: getComputedStyle(e).borderTopColor, gew: e.classList.contains("kachel-gewaehlt") };
  return { a: st(document.querySelector('[data-slot-id="sA"]')), c: st(document.querySelector('[data-slot-id="sC"]')) }; });
await bild("b367", 500);
ok(kach.a?.gew && !kach.c?.gew && kach.a.bg === kach.c.bg && kach.a.rand === kach.c.rand, `367: gewählte Kachel innen wie die anderen, nur der Rahmen außen (${JSON.stringify(kach)})`);

// ── 368: Punkte im Statistik-Kopf ──
await tab("Statistik");
const punkte = () => page.evaluate(() => { const p = document.querySelector("[data-kopf-punkte]"); return p ? { n: p.dataset.kopfPunkte, aktiv: p.dataset.kopfPunktAktiv,
  gross: [...p.children].map(s => Math.round(s.getBoundingClientRect().width)).join(",") } : null; });
let p0 = await punkte();
ok(p0?.n === "4" && p0.aktiv === "0", `368: vier Punkte, der erste (Teil A) aktiv (${JSON.stringify(p0)})`);
await page.click('[data-kopf-pfeil="weiter"]'); await sleep(700);
let p1 = await punkte();
const breiten = (p1?.gross || "").split(",").map(Number);
await bild("b368", 260);
ok(p1?.aktiv === "1" && breiten[1] > breiten[0], `368: › rückt den großen Punkt weiter (${JSON.stringify(p1)})`);

// ── 370: keine Kreise Ü / D / A im Statistik-Kopf ──
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(600);
ok(!(await page.$("[data-slot-kopf] [data-statistik-art]")) && !(await page.$("[data-statistik-arten]")), "370: Statistik-Kopf ohne Kreise Ü / D / A");
// ── 371: Info-Modus – kein „beenden“-Knopf, das ⓘ oben ist orange (Hervorhebungsfarbe) ──
await page.click(".info-schalter"); await sleep(300);
const info = await page.evaluate(() => { const probe = document.createElement("span"); probe.style.color = "var(--bestaetigen)"; document.body.appendChild(probe);
  const f = getComputedStyle(probe).color; probe.remove();
  return { an: document.body.classList.contains("info-modus"), bg: getComputedStyle(document.querySelector(".info-schalter")).backgroundColor, orange: f,
    knopf: [...document.querySelectorAll("button")].some(b => /Info-Modus beenden/.test(b.textContent)) }; });
ok(info.an && info.bg === info.orange && !info.knopf, `371: ⓘ im Info-Modus in der Hervorhebungsfarbe, kein Beenden-Knopf (${JSON.stringify(info)})`);
await page.click(".info-schalter"); await sleep(300);
ok(!(await page.evaluate(() => document.body.classList.contains("info-modus"))), "371: ⓘ oben beendet den Info-Modus");

// ── 374: Fällige-Schalter ohne fällige wie „Heute“; Langzeit-Knopf „◆ dazu (alle verfügbaren)“ ──
await tab("Quiz");
const schalterF = () => page.evaluate(() => { const k = document.querySelector('[data-schalter="faellig"]'); return k ? { an: k.dataset.an, gesperrt: k.hasAttribute("data-gesperrt"), text: __txt(k).replace(/\s+/g, " ").trim() } : null; });
const langzeit = () => page.evaluate(() => { const k = document.querySelector("[data-langzeit]"); return k ? { an: k.dataset.langzeit, n: k.dataset.langzeitN, text: __txt(k).replace(/\s+/g, " ").trim() } : null; });
await listeWaehlen(page, "Beta");   // keine eigenen fälligen, nichts gelernt
const fb = await schalterF();
ok(fb?.an === "aus" && fb.gesperrt && /0$/.test(fb.text) && !fb.text.startsWith("+"), `374: ohne fällige – Schalter aus und gesperrt wie „Heute“ (${JSON.stringify(fb)})`);
await page.click('[data-schalter="faellig"]'); await sleep(400);
ok((await schalterF())?.an === "aus", "374: antippen schaltet ihn nicht ein");
await listeWaehlen(page, "Delta");
const fd = await schalterF();
ok(/2$/.test(fd?.text || "") && !/\(/.test(fd.text), `374: Fällige-Schalter mit 2 eigenen, ohne Klammer (${JSON.stringify(fd)})`);
for (let i = 0; i < 2 && (await langzeit())?.an !== "an"; i++) { await page.click("[data-langzeit]"); await sleep(400); }
let lz = await langzeit(), m = /(\d+) \((\d+) insgesamt\)$/.exec(lz?.text || "");
ok(lz?.an === "an" && lz.text.startsWith("+") && m && m[2] === lz.n && Number(m[1]) < Number(m[2]), `374: Langzeit an – „+ dazu (alle verfügbaren)“ (${JSON.stringify(lz)})`);
const anDazu = m?.[1];
if (process.env.BILD) { await page.evaluate(() => document.querySelector("[data-langzeit]").scrollIntoView({ block: "center" })); await sleep(200); await page.screenshot({ path: `${process.env.BILD}/b374.png` }); }
await page.click("[data-langzeit]"); await sleep(400);
lz = await langzeit(); m = /(\d+) \((\d+) insgesamt\)$/.exec(lz?.text || "");
ok(lz?.an === "aus" && !lz.text.startsWith("+") && m && m[1] === anDazu && m[2] === lz.n, `374: Langzeit aus – zeigt, was beim Einschalten dazukäme, in Klammern alle (${JSON.stringify(lz)})`);

// ── 377: kämen aus dem Langzeitgedächtnis keine dazu (keine fälligen in anderen Listen), ist der Knopf inaktiv ──
for (let i = 0; i < 2 && (await langzeit())?.an !== "an"; i++) { await page.click("[data-langzeit]"); await sleep(400); }   // eingeschaltet lassen
await page.evaluate(() => { const k = "vokabel_liste_liste_1700000000002", l = JSON.parse(localStorage.getItem(k));
  l.vokabeln.forEach(v => { if (v.fortschritt?.score === 3) delete v.fortschritt; }); localStorage.setItem(k, JSON.stringify(l)); });
await page.reload(); await sleep(900);
await listeWaehlen(page, "Delta");
const lz0 = await page.evaluate(() => { const k = document.querySelector("[data-langzeit]"); return k ? { an: k.dataset.langzeit, klasse: k.classList.contains("an"), gesperrt: k.hasAttribute("data-gesperrt"), n: k.dataset.langzeitN, text: __txt(k).replace(/\s+/g, " ").trim() } : null; });
ok(lz0?.n === "0" && !lz0.klasse && lz0.gesperrt && lz0.text === "0", `377: keine fälligen anderswo – Langzeit inaktiv „0“ (${JSON.stringify(lz0)})`);
await page.click("[data-langzeit]"); await sleep(400);
ok((await langzeit())?.an === lz0?.an, "377: antippen ändert nichts");

// ── 378: „Zu lernen“ bei 0 inaktiv dargestellt (alle übrigen gelernt) ──
await page.evaluate(() => { const k = "vokabel_liste_liste_1700000000003", l = JSON.parse(localStorage.getItem(k)), jetzt = new Date().toISOString();
  l.vokabeln.forEach(v => { if (!v.fortschritt) v.fortschritt = { score: 3, letzteAbfrage: jetzt, stufeSeit: jetzt }; }); localStorage.setItem(k, JSON.stringify(l)); });
await page.reload(); await sleep(900);
await listeWaehlen(page, "Delta");
const g0 = await page.evaluate(() => { const k = document.querySelector('[data-schalter="grund"]'); return k ? { an: k.dataset.an, klasse: k.classList.contains("an"), gesperrt: k.hasAttribute("data-gesperrt"), text: k.textContent.trim() } : null; });
ok(g0?.text === "0" && g0.an === "aus" && !g0.klasse && g0.gesperrt, `378: „Zu lernen“ 0 – inaktiv dargestellt und gesperrt (${JSON.stringify(g0)})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
