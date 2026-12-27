import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 587: Tagesplan als Weltraum-Reise (Nebula, Einstellung „Tagesplan als Reise“) – Bild malen, Planeten je Abschnitt, Nachholen,
// Minispiel mit den Wiederholungen (+1/−1 Stufe), Sternbild und Auswertung am Tagesziel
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
    await page.evaluate(gut => [...document.querySelectorAll(gut ? ".karte-btn-ja" : ".karte-btn-nein, button")].find(b => gut ? b.textContent.includes("Gewusst") : /Nicht gewusst/.test(b.textContent))?.click(), n >= falschN); n++; await sleep(900);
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
const sternN = await page.evaluate(() => +document.querySelector("[data-reise-sternzahl]")?.dataset.reiseSternzahl || 0);
ok(sternN >= 4 && sternN <= 20, `Dreieck mit Stern: Vorschau zeigt die Sternzahl (${sternN})`);
await foto("reise_0_malen");
// 592: Sterne bearbeiten – echte Klicks auf die Malfläche
{
  ok(!!(await warteAuf(() => page.evaluate(() => window.__reiseMalen.zustand().leer < .05), 4000)), "687: „Zeichne ein Sternbild“ ist nach dem ersten Strich weg");
  const M = () => page.evaluate(() => { const m = window.__reiseMalen, r = document.querySelector("[data-reise-malen] canvas").getBoundingClientRect(), v = m.vorschau();
    return { v, z: m.zustand(), schirm: v.pkt.map(p => { const [x, y] = m.aufSchirm(p); return [r.left + x, r.top + y]; }) }; });
  const grad = (v, i) => v.lin.filter(l => l.includes(i)).length;
  let m = await M(); const n0 = m.v.pkt.length;
  const mitte = m.v.pkt.findIndex((_, i) => grad(m.v, i) === 2);
  const [mx, my] = m.schirm[mitte];
  await page.mouse.click(mx, my); await sleep(150); m = await M();
  ok(m.z.wahl === mitte && m.v.pkt.length === n0, `Stern in der Linie antippen wählt ihn aus (${m.z.wahl}/${mitte})`);
  await page.mouse.move(mx, my); await page.mouse.down(); await page.mouse.move(mx + 15, my + 10, { steps: 4 }); await page.mouse.move(mx + 30, my + 20, { steps: 4 }); await page.mouse.up(); await sleep(150);
  const m2 = await M();
  ok(Math.hypot(m2.schirm[mitte][0] - mx - 30, m2.schirm[mitte][1] - my - 20) < 3 && m2.v.pkt.length === n0 && m2.z.wahl === mitte, `ausgewählten Stern ziehen verschiebt ihn (${m2.schirm[mitte].map(Math.round)})`);
  await page.mouse.click(mx + 30, my + 20); await sleep(150); m = await M();
  ok(m.v.pkt.length === n0 - 1 && m.z.wahl === -1, `nochmal antippen nimmt ihn heraus (${n0} → ${m.v.pkt.length})`);
  ok(m.v.lin.length >= n0 - 2, `die Linie läuft weiter (${m.v.lin.length} Linien)`);
  const [a, b] = m.v.lin[0];
  await page.mouse.click((m.schirm[a][0] + m.schirm[b][0]) / 2, (m.schirm[a][1] + m.schirm[b][1]) / 2); await sleep(150); m = await M();
  ok(m.v.pkt.length === n0, `Linie antippen fügt einen Stern ein (${m.v.pkt.length})`);
  const frei = m.v.pkt.findIndex((_, i) => !grad(m.v, i)), st0 = m.v.stufe[frei], [fx, fy] = m.schirm[frei];
  await page.mouse.click(fx, fy); await sleep(120); m = await M();
  ok(frei >= 0 && m.v.stufe[frei] === st0 + 1, `freistehender Stern antippen: eine Stufe größer (${st0} → ${m.v.stufe[frei]})`);
  for (let i = m.v.stufe[frei]; i < 3; i++) { await page.mouse.click(fx, fy); await sleep(120); }
  m = await M(); ok(m.v.stufe[frei] === 3, `688: bis Stufe 3 (${m.v.stufe[frei]})`);
  await foto("reise_0b_bearbeitet");
  await page.mouse.click(fx, fy); await sleep(150); m = await M();
  ok(m.v.pkt.length === n0 - 1, `nach der 3. Stufe ist er weg (${m.v.pkt.length})`);
  await page.evaluate(() => document.querySelector("[data-reise-rueckgaengig]").click()); await sleep(150); m = await M();
  ok(m.v.pkt.length === n0 && m.v.stufe[frei] === 3, `↶ holt ihn zurück (${m.v.pkt.length}, Stufe ${m.v.stufe[frei]})`);
  await page.evaluate(() => window.__reiseMalen.setzeTeile([
    { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [100 + i * 5, 400]), k: 1 },
    { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [300 - i * 2.5, 400 - i * 5]), k: 1 },
    { art: "strich", pts: Array.from({ length: 41 }, (_, i) => [200 - i * 2.5, 200 + i * 5]), k: 1 },
    { art: "punkt", x: 200, y: 330, stufe: 2, k: 1 }])); await sleep(200);
}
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
ok(!!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 12000)), "Planet antippen: Abfrage des Abschnitts startet (Karte)");
await foto("reise_3_abfrage");
const n1 = await karten(2);
r = await warteAuf(reise, 4000);
const g1 = await gespeichert();
ok(n1 === A[0] && r?.idx === 1, `nach ${A[0]} Karten zurück in der Reise, nächster Abschnitt (${n1}, ${JSON.stringify(r)})`);
ok(g1?.abschnitte?.[1]?.keys.length === A[1] + 2 && Object.values(g1.versuche).length === 2, `2 Falsche kommen im nächsten Abschnitt wieder (${g1?.abschnitte?.[1]?.keys.length}, ${JSON.stringify(g1?.versuche)})`);
await sleep(700); await foto("reise_4_rueck");
ok(!!(await warteAuf(async () => (await reise())?.phase === "warten", 18000)), "Abflug und Anflug zum zweiten Planeten");
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 12000)), "zweiter Abschnitt startet");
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
await page.evaluate(() => document.querySelector("[data-reise-fertig]").click()); await sleep(800);
ok(!(await reise()) && !!(await page.$("[data-himmel]")), "Fertig: der Sternenhimmel geht auf (591)");
await page.evaluate(() => document.querySelector("[data-himmel-zurueck]").click()); await sleep(500);
ok(!!(await page.$("[data-plan-heute]")), "zurück im Schulordner");
ok((await gespeichert())?.fertig === true, "Reise als fertig gespeichert");
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
