import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 485: Nebula, Quiz-Tab – der Kopf wechselt nur die BREITE: Einstellungen schmal im Kasten, Auswahl (Listen/Quiz/Sammlungen) breit über den
// Kasten hinaus; nur der Hintergrund wächst (Inhalt steht still), Übergang animiert (Nachfedern); der Kasten steht in beiden Ansichten gleich;
// in der Auswahl im Kasten „Quiz · Listen · Sammlungen“ – nur die Wörter schalten um, der Rest der Zeile klappt die Info; kleiner Pfeil statt ▼.
// Klassisch: nichts davon.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lade = async neb => {
  await page.setViewport({ width: 390, height: 844 });
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const mk = (id, name, n) => { const vok = Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: "word " + i, falsch: [] }, D1: { wert: "Wort " + i, falsch: [] }, ...(i % 3 ? { fortschritt: { score: i % 5 } } : {}) }));
      localStorage.setItem("vokabel_liste_" + id, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1, vokabeln: vok })); };
    mk("l_u3", "Englisch Unit 3", 40); mk("l_u4", "Englisch Unit 4", 32);
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_u3", name: "Englisch Unit 3", sprache: "en", platz: { z: 0, s: 0 } }, { id: "l_u4", name: "Englisch Unit 4", sprache: "en", platz: { z: 0, s: 1 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Quiz"))?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-liste-id="l_u3"]')?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(1000);
};
const ansicht = () => page.evaluate(() => document.querySelector("[data-quiz-ansicht]")?.dataset.quizAnsicht);
// erst messen, wenn die Größenänderung ganz fertig ist (Übergänge laufen ~0,8 s)
const ruhe = () => page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.transitionProperty === "left" || a.transitionProperty === "right").map(a => a.finished.catch(() => null))));
const mass = async () => { await ruhe(); return page.evaluate(() => {
  const k = document.querySelector(".slot-kopf-kachel"), r = k.getBoundingClientRect(), v = getComputedStyle(k, "::before"), kopf = document.querySelector("[data-slot-kopf]");
  const kr = kopf.getBoundingClientRect(), ka = getComputedStyle(kopf, "::after");
  const sym = k.querySelector("svg.kopf-symbol")?.getBoundingClientRect(), name = k.querySelector(".slot-kopf-text")?.getBoundingClientRect();
  return { kl: r.left, kr: r.right, kt: r.top, kh: r.height, vorL: parseFloat(v.left), vorR: parseFloat(v.right), vorInhalt: v.content,
    kastenL: kr.left + parseFloat(ka.left), kastenT: kr.top + parseFloat(ka.top), kastenInhalt: ka.content, sym: sym ? [Math.round(sym.left), Math.round(sym.top)] : null, name: name ? Math.round(name.left) : null };
}); };
const zieh = () => page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click());

await page.goto(URL);
await lade(true);
console.log("  — Nebula");
ok(await ansicht() === "einstellungen", "Start: Einstellungsansicht");
const e = await mass();
ok(e.vorInhalt !== "none" && Math.abs(e.vorL + 1.5) < 0.6 && Math.abs(e.vorR + 1.5) < 0.6, `Einstellungen: Kopf-Hintergrund schmal (so breit wie der Kopf: ${e.vorL}/${e.vorR})`);
ok(e.kastenInhalt !== "none" && e.kl - e.kastenL >= 6, `Einstellungen: Kopf im Kasten mit Abstand (${Math.round(e.kl - e.kastenL)} px)`);
ok(!!e.sym, "Einstellungen: Buch im Kopf");
await zieh(); await sleep(60);
const anim = await page.evaluate(() => document.getAnimations().filter(a => a.transitionProperty === "left" || a.transitionProperty === "right").length);
ok(anim === 2, `Wechsel animiert (${anim} Übergänge: links/rechts)`);
const dauer = () => page.evaluate(() => document.getAnimations().filter(a => a.transitionProperty === "left").map(a => Math.round(a.effect.getTiming().duration))[0]);
const dGross = await dauer();
ok(dGross === 225, `497: groß werden bleibt 0,225 s (${dGross} ms)`);
// 485: erst die Kopfbreite, dann die Ansicht (Inhalt wechselt nach ~0,2 s)
const frueh = await page.evaluate(() => ({ a: document.querySelector("[data-quiz-ansicht]").dataset.quizAnsicht, b: document.querySelector("[data-quiz-ansicht]").dataset.kopfBreit }));
ok(frueh.a === "einstellungen" && frueh.b === "ja", `kurz nach dem Antippen: Knopf wird schon breit, Ansicht noch die alte (${frueh.a}/${frueh.b})`);
await zieh(); await sleep(30);
ok(await page.evaluate(() => document.querySelector("[data-quiz-ansicht]").dataset.kopfBreit) === "ja", "doppeltes Antippen während des Wechsels wird abgefangen");
await sleep(1000);
ok(await ansicht() === "auswahl", "Kopf antippen → Auswahl");
const a = await mass();
ok(Math.abs(a.vorL + 14.5) < 0.6 && Math.abs(a.vorR + 14.5) < 0.6, `Auswahl: Hintergrund breiter (${a.vorL}/${a.vorR})`);
ok(e.kl + e.vorL - (a.kl + a.vorL) > 10 && e.kastenL - (a.kl + a.vorL) > 3, `Auswahl: Hintergrund ragt über den Kasten hinaus (${Math.round(a.kastenL - (a.kl + a.vorL))} px)`);
ok(Math.abs(a.kl - e.kl) < 0.6 && Math.abs(a.kr - e.kr) < 0.6 && Math.abs(a.kt - e.kt) < 0.6 && Math.abs(a.kh - e.kh) < 0.6, "Inhalt steht still: Kopf-Kachel gleich groß und an derselben Stelle");
ok(JSON.stringify(a.sym) === JSON.stringify(e.sym) && a.name === e.name, `Buch und Name an derselben Stelle (${JSON.stringify(e.sym)} / ${e.name})`);
ok(Math.abs(a.kastenL - e.kastenL) < 0.6 && Math.abs(a.kastenT - e.kastenT) < 0.6, "Kasten steht gleich (links, Oberkante)");
ok(await page.evaluate(() => getComputedStyle(document.querySelector("[data-quiz-ansicht] > .slot-info"), "::before").content) !== "none", "Auswahl: Info-Zeile als unterer Teil des Kastens");
ok(await page.evaluate(() => { const p = document.querySelector("[data-quiz-ansicht] > .slot-info .slot-info-pfeil"); return !!p.querySelector("svg.nsym") && !/[▼▲]/.test(p.textContent); }), "kleiner Pfeil statt ▼");
// nur die Wörter schalten um, der Rest der Zeile klappt die Info
const stufe = () => page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter);
const zu = () => page.evaluate(() => document.querySelector("[data-quiz-ansicht] > .slot-info").hasAttribute("data-slot-info-zu"));
const s0 = await stufe(), z0 = await zu();
await page.evaluate(() => { const u = document.querySelector(".info-umschalter").getBoundingClientRect(), i = document.querySelector("[data-quiz-ansicht] > .slot-info").getBoundingClientRect();
  document.elementFromPoint((u.right + i.right) / 2 - 20, u.top + u.height / 2).click(); }); await sleep(500);
ok(await stufe() === s0 && await zu() !== z0, `Zeile neben den Wörtern: Info klappt (${z0 ? "auf" : "zu"}), Ansicht bleibt ${s0}`);
await page.evaluate(() => [...document.querySelectorAll(".info-umschalter-teil")].find(x => !x.hasAttribute("data-aktuell"))?.click()); await sleep(500);
ok(await stufe() !== s0, `Wort antippen: wechselt (${s0} → ${await stufe()})`);
await zieh(); await sleep(60);
const frueh2 = await page.evaluate(() => ({ a: document.querySelector("[data-quiz-ansicht]").dataset.quizAnsicht, b: document.querySelector("[data-quiz-ansicht]").dataset.kopfBreit }));
ok(frueh2.a === "auswahl" && frueh2.b === "nein", `zurück: Knopf wird schon schmal, Ansicht noch die alte (${frueh2.a}/${frueh2.b})`);
const dKlein = await dauer();
ok(dKlein === 150, `497: klein werden 0,15 s – ein Drittel schneller (${dKlein} ms)`);
await sleep(1000);
const z = await mass();
ok(await ansicht() === "einstellungen" && Math.abs(z.vorL + 1.5) < 0.6, "zurück: Einstellungen, Hintergrund wieder schmal");

await lade(false);
console.log("  — Klassisch");
ok(await page.evaluate(() => getComputedStyle(document.querySelector(".slot-kopf-kachel"), "::before").content) === "none", "Klassisch: kein wachsender Hintergrund");
await zieh(); await sleep(600);
ok(await page.evaluate(() => /[▼▲]/.test(document.querySelector(".slot-info-pfeil")?.textContent || "")), "Klassisch: Pfeil ▼ wie bisher");
await zieh(); await sleep(60);
ok(await ansicht() === "einstellungen", "Klassisch: Ansicht wechselt sofort wie bisher");

await page.evaluate(() => localStorage.clear());
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
