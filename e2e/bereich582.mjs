import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 582: Bereichsleiste – sechs Bereiche (Schule, Quiz, Sammlungen, Listen, Statistik, Einstellungen); der aktive als Streifen genau in der Mitte
// (Symbol + Name), die anderen nur als Symbol; antippen wechselt direkt, seitlich wischen zum Nachbarn (am Ende Schluss).
// Rubrik-Zeile unter dem Kopf entfällt; Kasten zu: nur die Lasche ▾; offen: erste Zeile „N Vokabeln · ● x % gelernt · ^“,
// Vokabeln einblenden über die Lasche, dann die Zeile mit Liste und Nr.-Bereich, ohne Lasche. Statistik zeigt das zuletzt Geöffnete.
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);

const lade = async neb => {
  await page.goto(URL);
  await page.evaluate((W, neb) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Eng 6", sprache:"en", spalten: sp, naechste_id: 31,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, ...(i < 8 ? { fortschritt: { score: 3, letzteAbfrage: "2026-01-01T10:00:00.000Z" } } : {}) })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Eng 6", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys.slice(0, 25), bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:1}, schule:{ seit: 1 } }],
      gespeichert:[{ id:"q1", name: "Eng 6 Quiz", timestamp: 1, konfiguration: k, sessionFortschritt: null, platz:{z:0,s:0} }] }));
  }, W, neb);
  await page.reload(); await sleep(900);
};
const leiste = () => page.evaluate(() => {
  const l = document.querySelector("[data-bereich-leiste]"), f = l.querySelector(".bereich-fenster").getBoundingClientRect();
  const knoepfe = [...l.querySelectorAll("[data-bereich]")];
  const a = l.querySelector(".bereich-knopf.aktiv").getBoundingClientRect();
  const nameSichtbar = b => b.querySelector(".bereich-name").getBoundingClientRect().width > 2;
  return { bereich: l.dataset.bereichLeiste, reihe: knoepfe.map(b => b.dataset.bereich).join(","), mitte: Math.round(a.left + a.width / 2 - (f.left + f.width / 2)),
    aktivName: nameSichtbar(l.querySelector(".bereich-knopf.aktiv")), andereNamen: knoepfe.filter(b => !b.classList.contains("aktiv")).some(nameSichtbar),
    symbole: document.body.classList.contains("ober-nebula") ? knoepfe.every(b => b.querySelector("svg.nsym"))   // Klassisch: Emojis, keine Nebula-Symbole
      : knoepfe.every(b => b.querySelector(".bereich-emoji") && !b.querySelector("svg.nsym")), rubrik: document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter,
    rubrikSichtbar: [...document.querySelectorAll(".info-umschalter")].some(x => x.getBoundingClientRect().height > 0) };
});
const tipp = async b => { await page.evaluate(b => document.querySelector(`[data-bereich="${b}"]`).click(), b); await sleep(600); };
const cdp = await page.createCDPSession();
const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const wisch = async dx => { await finger("touchStart", 200, 600); await finger("touchMove", 200 + dx / 2, 600); await finger("touchMove", 200 + dx, 600); await finger("touchEnd"); await sleep(600); };
const ruhe = async () => { await sleep(400); await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.transitionProperty).map(a => a.finished.catch(() => null)))); };

for (const neb of [true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  await lade(neb); await sleep(1200); await ruhe();
  let l = await leiste();
  ok(l.reihe === "schule,quiz,sammlungen,listen" && l.symbole, `${wo}: 583 – vier Bereiche in der Leiste, alle mit Symbol (${l.reihe})`);
  ok(l.bereich === "listen" && Math.abs(l.mitte) <= 1 && l.aktivName && !l.andereNamen, `${wo}: aktiver Bereich genau in der Mitte mit Namen, die anderen nur Symbol (${JSON.stringify(l)})`);
  ok(!l.rubrikSichtbar, `${wo}: keine Rubrik-Zeile „Quiz · Listen · Sammlungen · Schule“ mehr`);
  await tipp("quiz"); await ruhe(); l = await leiste();
  ok(l.bereich === "quiz" && l.rubrik === "quiz" && Math.abs(l.mitte) <= 1, `${wo}: Quiz antippen – Rubrik Quiz, in der Mitte (${JSON.stringify(l)})`);
  ok(await page.evaluate(() => !!document.querySelector('[data-slot-id="q1"], [data-slot-kachel*="q1"]') || /Eng 6 Quiz/.test(document.querySelector(".listen-raster, .slot-raster, [data-slot-container]")?.textContent || document.body.textContent)), `${wo}: die gespeicherten Quiz stehen da`);
  await tipp("schule"); l = await leiste();
  ok(l.bereich === "schule" && l.rubrik === "schule" && await page.evaluate(() => !!document.querySelector('[data-kopf-symbol="schule"], [data-schul-kopf]')), `${wo}: Schule antippen – Schulordner (${l.rubrik})`);
  // wischen: nach links → nächster Bereich; am Anfang nach rechts → bleibt
  await wisch(150); l = await leiste();
  ok(l.bereich === "schule", `${wo}: am Anfang nach rechts wischen – bleibt bei Schule (${l.bereich})`);
  await wisch(-150); l = await leiste();
  ok(l.bereich === "quiz", `${wo}: nach links wischen – weiter zu Quiz (${l.bereich})`);
  // 583: Statistik/Einstellungen oben rechts; die Leiste behält den zuletzt geöffneten Bereich weiß
  await tipp("statistik"); l = await leiste();
  const akt = () => page.evaluate(() => [...document.querySelectorAll(".tab.aktiv")].map(t => t.dataset.bereich).join());
  ok(l.bereich === "quiz" && await akt() === "statistik,quiz" && await page.evaluate(() => !!document.querySelector("[data-kopf-bereiche] [data-bereich=statistik].aktiv")), `${wo}: Statistik antippen – Symbol oben hervorgehoben, Quiz bleibt weiß (${await akt()})`);
  await wisch(-150); l = await leiste();
  ok(await akt() === "statistik,quiz", `${wo}: in der Statistik wischt man nicht weiter (${await akt()})`);
  await page.evaluate(() => document.querySelector(".bereich-knopf.aktiv").click()); await sleep(400);
  ok(!(await page.$("[data-sprach-menue]")) && await akt() === "quiz", `${wo}: 607: in der Statistik führt der Bereich in der Mitte zurück (${await akt()})`);
  await tipp("statistik"); await tipp("statistik");
  ok(await akt() === "quiz", `${wo}: Statistik nochmal antippen – zurück zu Quiz (${await akt()})`);
  await tipp("einstellungen");
  ok(await akt() === "einstellungen,quiz", `${wo}: Einstellungen antippen (${await akt()})`);
  await tipp("quiz");
  ok(await akt() === "quiz", `${wo}: weißer Streifen in den Einstellungen – zurück (${await akt()})`);
  await tipp("listen"); await wisch(-150); l = await leiste();
  ok(l.bereich === "listen" && await akt() === "listen", `${wo}: am Ende der Leiste (Listen) nach links wischen – bleibt (${l.bereich})`);
  // Kasten: Quiz antippen, Quiz-Kachel antippen → Info
  await tipp("quiz");
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(600);
  await page.evaluate(() => document.querySelector('[data-slot-id="q1"]')?.click()); await sleep(600);
  const zu = await page.evaluate(() => { const i = document.querySelector("[data-quiz-ansicht] > .slot-info"); return { zu: i?.hasAttribute("data-slot-info-zu"), text: i?.innerText.replace(/\s+/g, " ").trim(), lasche: !!i?.querySelector(".info-lasche") }; });
  ok(zu.zu && zu.lasche && zu.text.length <= 2, `${wo}: Info zu – nur die Lasche ▾, sonst kein Text (${JSON.stringify(zu)})`);
  await page.evaluate(() => document.querySelector("[data-quiz-ansicht] > .slot-info .info-lasche").click()); await sleep(500);
  const auf = await page.evaluate(() => { const i = document.querySelector("[data-quiz-ansicht] > .slot-info"), z = i.querySelector(".info-kopfzeile");
    return { zu: i.hasAttribute("data-slot-info-zu"), erste: z?.innerText.replace(/\s+/g, " ").trim(), pfeil: !!z?.querySelector('[data-slot-info-pfeil="auf"]'), erstesKind: i.querySelector(":scope > :not([hidden])") === z,
      listenSichtbar: i.querySelector("[data-vorschau-listen]")?.getBoundingClientRect().width > 0, lasche: !!i.querySelector(".info-klapp-zeile.als-lasche .info-lasche") }; });
  ok(!auf.zu && /^25 Vokabeln/.test(auf.erste) && /8 ?% gelernt|32 % gelernt/.test(auf.erste) && auf.pfeil && auf.erstesKind, `${wo}: Info offen – erste Zeile „25 Vokabeln · ● % gelernt“ mit ^ (${JSON.stringify(auf)})`);
  ok(auf.lasche && !auf.listenSichtbar, `${wo}: offen – Zeile „Eng 6 · Nr. …“ entfällt, ▾ in der Lasche (${JSON.stringify(auf)})`);
  await page.evaluate(() => document.querySelector("[data-vorschau-vokabeln]").click()); await sleep(500);
  const vok = await page.evaluate(() => { const i = document.querySelector("[data-quiz-ansicht] > .slot-info");
    return { listen: i.querySelector("[data-vorschau-listen]")?.getBoundingClientRect().width > 0 ? i.querySelector("[data-vorschau-listen]").textContent : null, lasche: i.classList.contains("mit-lasche"), voks: document.querySelectorAll("[data-vorschau-nr]").length }; });
  ok(vok.listen && /Eng 6/.test(vok.listen) && /Nr\. 1–25/.test(vok.listen) && !vok.lasche && vok.voks === 25, `${wo}: Vokabeln eingeblendet – Zeile mit Liste und Nr.-Bereich, ohne Lasche (${JSON.stringify(vok)})`);
  // Statistik zeigt das zuletzt Geöffnete
  await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(900);
  await tipp("statistik");
  const st = await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent);
  ok(/Eng 6 Quiz/.test(st || ""), `${wo}: Statistik zeigt das zuletzt Geöffnete (${st})`);
  if (neb) {   // Kasten mit Lasche: zu ragt er unten so weit unter den Kopf wie oben
    await tipp("quiz");
    await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(800);
    await page.evaluate(() => { const i = document.querySelector("[data-quiz-ansicht] > .slot-info"); if (i && !i.hasAttribute("data-slot-info-zu")) i.querySelector('[data-slot-info-pfeil="auf"]')?.click(); }); await ruhe();
    const m = await page.evaluate(() => { const k = document.querySelector("[data-quiz-ansicht] > .slot-kopf"), kn = k.querySelector(".slot-kopf-kachel").getBoundingClientRect(), r = k.getBoundingClientRect(), a = getComputedStyle(k, "::after");
      const l = document.querySelector("[data-quiz-ansicht] > .slot-info .info-lasche")?.getBoundingClientRect();
      return { oben: Math.round(kn.top - (r.top + parseFloat(a.top))), unten: Math.round(r.bottom - kn.bottom), rechts: l ? Math.round(r.right - parseFloat(a.right) - l.right) : null }; });
    ok(Math.abs(m.oben - m.unten) <= 1 && m.rechts !== null && Math.abs(m.rechts) <= 1, `${wo}: Kasten zu – unten so viel Rand wie oben, Lasche bündig rechts (${JSON.stringify(m)})`);
  }
}
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
