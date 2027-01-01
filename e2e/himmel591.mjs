import puppeteer from "puppeteer-core";
import { menueShim, zumHimmel } from "./hilfen.mjs";

// 591: Sternenhimmel – Reise wie in reise587 bis zum Tagesziel (2 nachgeholt, 1 Wiederholung im Minispiel falsch), dann:
// Sternbild im Archiv des Schulordners, nach „Fertig“ der Himmel mit dem neuen Bild, Lücken schließen (zählt nicht im Lernstand),
// Umbenennen, Sternsymbol in der Tagesansicht öffnet den Himmel wieder
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
await page.evaluateOnNewDocument(menueShim);
const fehlerSeite = []; page.on("pageerror", e => { fehlerSeite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const HEUTE = (d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`)(new Date());
const WDH = 4;
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);
const SHOT = process.env.SHOT, foto = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

await page.goto(URL);
await page.evaluate((W, heute) => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, arten: ["karte"] } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i >= 26 ? { fortschritt: { score: 3, letzteAbfrage: "2026-01-01T10:00:00.000Z", stufeSeit: "2026-01-01T10:00:00.000Z" } } : {}) })) }));   // 27–30: gelernt und fällig
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
  const keys = W.map((_, i) => `l_en__${i + 1}`);
  const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 16 } }],
    gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
}, W, HEUTE);
await page.reload(); await sleep(600);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);

const reise = () => page.evaluate(() => { const r = document.querySelector("[data-reise]"); return r ? { idx: +r.dataset.reiseIdx, n: +r.dataset.reiseAbschnitte, stand: r.querySelector("[data-reise-stand]")?.dataset.reiseStand, ziel: !!r.querySelector("[data-reise-ziel]"),
  zahlen: [...r.querySelectorAll(".reise-ziel-zahlen div")].map(d => d.textContent.replace(/\s+/g, " ").trim()), phase: window.__reiseBuehne?.zustand().phase } : null; });
const gespeichert = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587") || "null"));
const warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
// Karten beantworten: die ersten `falschN` nicht gewusst, den Rest gewusst
const karten = async falschN => { let n = 0;
  for (let i = 0; i < 20; i++) {
    if (!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 2500))) break;
    await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
    await page.evaluate(gut => [...document.querySelectorAll(gut ? ".karte-btn-ja" : ".karte-btn-nein, button")].find(b => gut ? b.textContent.includes("Gewusst") : /Noch nicht/.test(b.textContent))?.click(), n >= falschN); n++; await sleep(900);
  }
  if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
  return n; };

await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click());
// ── Bild malen ──
ok(!!(await warteAuf(() => page.$("[data-reise-malen]"), 12000)), "Weiter ▶ öffnet zuerst die Malfläche");
ok(await page.evaluate(() => !document.querySelector("[data-reise-los]") && !!document.querySelector("[data-reise-ueberraschung]")), "ohne Bild gibt es nur die Überraschung, kein „Los“");
await page.evaluate(() => window.__reiseMalen.setzeTeile([
  { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [100 + i * 5, 400]), k: 1 },
  { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [300 - i * 2.5, 400 - i * 5]), k: 1 },
  { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [200 - i * 2.5, 200 + i * 5]), k: 1 },
  { art: "punkt", x: 200, y: 330, stufe: 2, k: 1 }]));
await sleep(300);
const sternN = await page.evaluate(() => +document.querySelector("[data-reise-malen]")?.dataset.reiseSterneNeu || 0);
ok(sternN >= 4 && sternN <= 20, `Dreieck mit Stern: Vorschau zeigt die Sternzahl (${sternN})`);
await foto("reise_0_malen");
await page.evaluate(() => document.querySelector("[data-reise-los]").click());
ok(!!(await warteAuf(async () => !(await page.$("[data-reise-malen]")) && (await reise())?.phase, 15000)), "Los: das Bild wird zum Sternbild, die Reise beginnt");
let r = await warteAuf(reise, 4000);
ok(r && r.n === 2 && r.idx === 0, `Weiter ▶ startet die Reise mit 2 Abschnitten (${JSON.stringify(r)})`);
const g0 = await gespeichert();
const wdhN = g0?.minispiel?.gewertet?.length || 0, A = g0?.abschnitte?.map(a => a.keys.length) || [], TAG = 16 - wdhN;
ok(wdhN >= 1 && wdhN <= WDH && g0.minispiel.gewertet.every(k => +k.split("__")[1] > 26), `fällige Wörter des Tages gehen ins Minispiel (${g0?.minispiel?.gewertet})`);
ok(A.length === 2 && A[0] + A[1] === TAG && Math.abs(A[0] - A[1]) <= 1 && g0.abschnitte.every(a => a.art === "karte"), `übrige ${TAG} Wörter in 2 gleiche Abschnitte, Art Karte (${g0?.abschnitte?.map(a => a.art + a.keys.length)})`);
ok(g0?.bild?.eigen && g0.bild.S.length === sternN && g0.sterne?.length === sternN, `eigenes Bild mit ${sternN} Sternen gespeichert (${g0?.bild?.S?.length}, ${g0?.sterne?.length})`);
ok(g0?.miniTore?.length === Math.max(3, wdhN) && g0.miniTore.filter(t => t.gewertet).length === wdhN && g0.miniTore.every(t => t.w.length === 3 && t.w[t.ok] && new Set(t.w).size === 3),
  `Minispiel: ${wdhN} Wiederholungen + ${Math.max(0, 3 - wdhN)} Tageswort ungewertet, je 3 Antworten (${g0?.miniTore?.map(t => (t.gewertet ? "W:" : "T:") + t.w.join("/"))})`);
await sleep(1500); await foto("reise_1_anflug");
ok(!!(await warteAuf(async () => (await reise())?.phase === "warten", 15000)), "Rakete erreicht den ersten Planeten und wartet");
await sleep(3500); await foto("reise_2_wartet");
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 4000)), "Planet antippen: Abfrage des Abschnitts startet (Karte)");
await foto("reise_3_abfrage");
const n1 = await karten(2);
r = await warteAuf(reise, 4000);
const g1 = await gespeichert();
ok(n1 === A[0] && r?.idx === 1, `nach ${A[0]} Karten zurück in der Reise, nächster Abschnitt (${n1}, ${JSON.stringify(r)})`);
ok(g1?.abschnitte?.[1]?.keys.length === A[1] + 2 && Object.values(g1.versuche).length === 2, `2 Falsche kommen im nächsten Abschnitt wieder (${g1?.abschnitte?.[1]?.keys.length}, ${JSON.stringify(g1?.versuche)})`);
await sleep(700); await foto("reise_4_rueck");
ok(!!(await warteAuf(async () => (await reise())?.phase === "warten", 18000)), "Abflug und Anflug zum zweiten Planeten");
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 4000)), "zweiter Abschnitt startet");
const n2 = await karten(0);
// ── Minispiel: Bahn der richtigen Antwort wählen, beim ersten Tor absichtlich daneben ──
ok(!!(await warteAuf(async () => (await reise())?.phase === "mini", 18000)), "nach dem letzten Planeten: Minispiel");
ok(!!(await page.$("[data-reise-zeigen]")) && !!(await page.$("[data-reise-vorlesen]")) && !!(await page.$("[data-reise-ueberspringen]")), "Minispiel: Aa, 🔊 und „überspringen“");
await foto("reise_6_mini");
const tore = await page.evaluate(() => window.__reiseBuehne.toreDaten());
for (let k = 0; k < 400; k++) {
  const z = await page.evaluate(() => window.__reiseBuehne?.zustand());
  if (!z || z.phase !== "mini") break;
  const erstesW = tore.findIndex(t => g0.minispiel.gewertet.includes(t.key));   // beim ersten gewerteten Tor daneben
  if (z.tor >= 0) await page.evaluate((j, t, f) => window.__reiseBuehne.bahn(j === f ? (t.ok + 1) % 3 : t.ok), z.tor, tore[z.tor], erstesW);
  await sleep(60);
}
const g2 = await gespeichert();
ok(Object.values(g2?.mini || {}).filter(Boolean).length === wdhN - 1 && Object.values(g2?.mini || {}).filter(x => x === false).length === 1 && Object.keys(g2?.miniExtra || {}).length === Math.max(0, 3 - wdhN),
  `Minispiel: ${wdhN - 1} gewusst, 1 falsch, Tageswort ungewertet (${JSON.stringify(g2?.mini)} ${JSON.stringify(g2?.miniExtra)})`);
const scores = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln.filter(v => v.id > 26).map(v => v.fortschritt?.score));
ok(scores.filter(s => s === 4).length === wdhN - 1 && scores.filter(s => s === 2).length === 1 && scores.filter(s => s === 3).length === WDH - wdhN, `Wertung: gewusst +1 Stufe, falsch −1, nicht im Plan unverändert (${scores})`);
r = await warteAuf(async () => { const x = await reise(); return x?.ziel ? x : null; }, 15000);
ok(n2 === A[1] + 2 && r?.ziel, `alle beantwortet: Finale zum Sternbild, Auswertung (${n2}, ${JSON.stringify(r)})`);
ok(r && r.zahlen.join("|") === `${TAG}Wörter|${TAG - 2}auf Anhieb|2nachgeholt`, `Auswertung: ${TAG} Wörter, ${TAG - 2} auf Anhieb, 2 nachgeholt (${r?.zahlen.join("|")})`);
const zeilen = await page.evaluate(() => ({ mini: document.querySelector("[data-reise-minispiel]")?.dataset.reiseMinispiel, sterne: document.querySelector("[data-reise-sterne]")?.dataset.reiseSterne }));
const [hell, schwach, offen] = (zeilen.sterne || "").split("/").map(Number);
ok(zeilen.mini === `${wdhN - 1}/${wdhN}` && hell + schwach + offen === sternN && offen >= 2 && schwach === 0, `Auswertung (689: auch nachgeholte Wörter bleiben Lücken): Minispiel ${zeilen.mini}, Sterne hell/schwach/offen ${zeilen.sterne}`);
await sleep(1500); await foto("reise_5_ziel");
const himmelArchiv = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_himmel591_o1") || "null"));
let h = await himmelArchiv();
const e0 = h?.bilder?.[0];
ok(h?.bilder?.length === 1 && e0.d === HEUTE && e0.n === `Bild vom ${HEUTE.slice(8)}.${HEUTE.slice(5, 7)}.`, `Tagesziel: Sternbild im Himmel des Schulordners (${h?.bilder?.length}, ${e0?.n})`);
ok(e0 && e0.S.length === sternN && e0.z.length === sternN && (e0.z.match(/o/g) || []).length === offen && (e0.z.match(/s/g) || []).length === schwach, `Zustand je Stern wie in der Auswertung (${e0?.z})`);
const luecken = Object.values(e0?.o || {}).flat(), offeneWoerter = new Set(luecken.map(x => x.k)).size;
ok(luecken.length >= 1 && luecken.every(x => x.f && x.a && x.w?.length === 3 && x.w.includes(x.a)), `Lücken mit Frage, Antwort und Auswahl (${JSON.stringify(luecken.map(x => x.f + ">" + x.a))})`);
ok(e0?.c?.w === TAG && e0.c.a === TAG - 2 && e0.c.n === 2, `Zahlen des Tages gespeichert (${JSON.stringify(e0?.c)})`);
const scoreVor = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln.map(v => JSON.stringify(v.fortschritt || null)).join("|"));

// 718: die Lücken lassen sich gleich hier schließen
ok(+(await page.evaluate(() => document.querySelector("[data-reise-luecken]")?.dataset.reiseLuecken)) === offen && await page.evaluate(() => document.querySelector("[data-reise-fertig]").textContent) === "Weiter", `gleich nach der Reise: „${offen} Lücken schließen“ und „Weiter“`);
// Lücken schließen: die erste Frage falsch, alle weiteren richtig (Frage = deutsches Wort, Antwort = englisch)
await page.evaluate(() => document.querySelector("[data-reise-luecken]").click());
ok(!!(await warteAuf(() => page.$("[data-himmel-quiz]"), 2000)) && !(await page.$("[data-reise-ziel]")), "Knopf startet das Quiz unten, die Karte verschwindet");
await sleep(700); await foto("himmel_3_quiz");
let fragen = 0;
for (let i = 0; i < 30; i++) {
  const q = await page.evaluate(() => { const el = document.querySelector("[data-himmel-quiz]"); return el ? { stand: el.dataset.himmelQuiz, f: el.querySelector("[data-himmel-frage]").textContent, w: [...el.querySelectorAll("[data-himmel-wahl]")].map(b => b.dataset.himmelWahl) } : null; });
  if (!q) break;
  const richtig = q.f.replace("Wort", "word"), wahl = fragen === 0 && offeneWoerter > 1 ? q.w.find(w => w !== richtig) : richtig;
  await page.evaluate(w => document.querySelector(`[data-himmel-wahl="${w}"]`).click(), wahl); fragen++;
  await sleep(fragen === 1 ? 1700 : 1100);
  if (fragen === 2) await foto("himmel_4_zuenden");
}
ok(fragen === offeneWoerter, `je offenes Wort eine Frage (${fragen} von ${offeneWoerter})`);
await sleep(1200);
h = await himmelArchiv();
const e1 = h?.bilder?.[0], offenNach = (e1?.z.match(/o/g) || []).length, restWoerter = new Set(Object.values(e1?.o || {}).flat().map(x => x.k)).size;
ok(offeneWoerter > 1 ? restWoerter === 1 && offenNach >= 1 && offenNach < offen : restWoerter === 0 && offenNach === 0, `richtig = Lücke geschlossen, falsch bleibt offen (Wörter übrig ${restWoerter}, offene Sterne ${offenNach} von ${offen})`);
ok((e1?.z.match(/h/g) || []).length === hell + offen - offenNach && (e1?.z.match(/s/g) || []).length === schwach, `geschlossene Sterne sind voll hell (${e1?.z})`);
const scoreNach = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln.map(v => JSON.stringify(v.fortschritt || null)).join("|"));
ok(scoreNach === scoreVor, "Lücken schließen ändert den Lernstand nicht");
ok(!(await page.$("[data-himmel-quiz]")) && await page.evaluate(() => document.querySelector("[data-reise-sterne]")?.dataset.reiseSterne) === `${hell + offen - offenNach}/${schwach}/${offenNach}`, "danach wieder die Karte mit dem neuen Stand");
await page.evaluate(() => document.querySelector("[data-reise-fertig]").click()); await sleep(900);
ok(!(await page.$("[data-himmel]")) && !!(await page.$("[data-plan-heute]")), "Weiter: gleich zurück zum Planeten, ohne die Übersicht aller Sternbilder");
await zumHimmel(page); await warteAuf(() => page.$("[data-himmel-schild]"), 4000);
ok(await page.evaluate(() => window.__himmel.zustand().z[0]) === e1?.z, "Himmel zeigt den neuen Stand");
ok(await page.evaluate(() => { const r = document.querySelector("[data-himmel-zurueck]")?.getBoundingClientRect(); return !!r && Math.abs((r.left + r.right) / 2 - innerWidth / 2) < 3 && innerHeight - r.bottom < 40; }), "Zurück unten in der Mitte");
await foto("himmel_5_fertig");
// Umbenennen nur per Klick auf den Namen
await page.evaluate(() => document.querySelector("[data-himmel-name]").click()); await sleep(200);
await page.evaluate(() => { const f = document.querySelector("[data-himmel-name-feld]"); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(f, "Mein Dreieck"); f.dispatchEvent(new Event("input", { bubbles: true })); });
await page.keyboard.press("Enter"); await sleep(300);
ok((await himmelArchiv())?.bilder?.[0]?.n === "Mein Dreieck" && await page.evaluate(() => document.querySelector("[data-himmel-name]")?.textContent) === "Mein Dreieck", "Name antippen: umbenennen, gespeichert");
// Schalter Milchstraße
await page.evaluate(() => document.querySelector("[data-himmel-milch]").click()); await sleep(200);
ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_himmel591_einst") || "{}").milch === false), "Milchstraße ausschalten wird gemerkt");
await page.evaluate(() => document.querySelector("[data-himmel-zurueck]").click()); await sleep(600);
ok(!(await page.$("[data-himmel]")) && !!(await page.$("[data-plan-heute]")), "‹ zurück in den Schulordner");
ok(await page.evaluate(() => document.querySelector("[data-rampe-feld]")?.dataset.rampeFeld) === "bild", "Startbild: das Sternbild von heute");
await zumHimmel(page);
ok(!!(await warteAuf(() => page.$("[data-himmel-schild]"), 3000)), "der Planet von heute öffnet den Himmel, das Bild steht vorne");
ok(await page.evaluate(() => document.querySelector("[data-himmel-name]")?.textContent) === "Mein Dreieck" && await page.evaluate(() => document.querySelector("[data-himmel-milch]")?.dataset.himmelMilch) === "aus", "Name und Schalter bleiben");
// langer Druck = Auswertung des Tages
await sleep(800);
const pos = await page.evaluate(() => window.__himmel.bildPos?.(0));
if (pos) { await page.mouse.move(pos[0], pos[1]); await page.mouse.down(); await sleep(700); await page.mouse.up(); await sleep(300); }
ok(!!pos && !!(await page.$("[data-himmel-karte]")), `langer Druck aufs Bild: Auswertung (${JSON.stringify(pos)})`);
await foto("himmel_6_karte");
// 604: am selben Tag noch eine Reise (Morgen vorziehen) – das Bild kommt dazu, das erste bleibt samt Namen
await page.evaluate(() => { const r = JSON.parse(localStorage.getItem("vokabel_reise587")); localStorage.setItem("vokabel_reise587", JSON.stringify({ ...r, id: "zweite", fertig: false, ziel: false, sichtbar: true, spiel: null, bild: { ...r.bild, eigen: true }, miniTore: [], idx: r.abschnitte.length, start: { modus: "ende", von: r.abschnitte.length - 1, nach: r.abschnitte.length } })); });
await page.reload();
ok(!!(await warteAuf(async () => (await himmelArchiv())?.bilder?.length === 2, 20000)), "zweite Reise am selben Tag: zwei Sternbilder im Himmel");
{ const b = (await himmelArchiv())?.bilder || []; ok(b[0]?.n === "Mein Dreieck" && b[1]?.d === HEUTE && b[1]?.id === "zweite" && b[1]?.n !== b[0]?.n, `das erste bleibt (${b.map(x => x.n).join(", ")})`); }

ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
