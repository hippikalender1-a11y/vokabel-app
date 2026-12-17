import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const tagPlus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const HEUTE = tagPlus(0), MORGEN = tagPlus(1), UEBERMORGEN = tagPlus(2);
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);
// 530/537/540/541/543/544/548/549: Tagesansicht im Schulordner
const lade = async (neb, { termin = null, verlauf = null, frei = null, menge = null } = {}) => {
  await page.goto(URL);
  await page.evaluate((W, heute, neb, termin, verlauf, frei, menge) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, tastatur: "immer", ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const jetzt = Date.now();
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
        ...(i < 6 ? { fortschritt: { score: 3, letzteAbfrage: new Date(jetzt - 4 * 864e5).toISOString() } } : i < 10 ? { fortschritt: { score: 1, letzteAbfrage: new Date(jetzt - 864e5).toISOString() } } : {}) })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
      quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    const plan = { ...(verlauf ? { verlauf } : {}), ...(frei ? { tage: { [frei]: { frei: true } } } : {}), ...(menge ? { menge } : {}) };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan }],
      gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
    if (termin) {
      const sl = JSON.parse(localStorage.getItem("vokabel_slots"));
      sl.gespeichert.push({ id: "t1", name: "Ex", timestamp: 2, konfiguration: { ...k }, sessionFortschritt: null, ordner: "o1", platz: { z: 1, s: 0 },
        schule: { art: "ex", termin, auffrischen: 3, generalprobe: true, schwerpunkt: "seit", aufgaben: ["a1"] } });
      localStorage.setItem("vokabel_slots", JSON.stringify(sl));
    }
  }, W, HEUTE, neb, termin, verlauf, frei, menge);
  await page.reload(); await sleep(600);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);
};
const SHOT = process.env.SHOT;
const foto = async name => { if (SHOT) await page.screenshot({ path: `${SHOT}/${name}.png` }); };
const info = () => page.evaluate(() => {
  const k = document.querySelector("[data-plan-heute]");
  const tage = [...k.querySelectorAll("[data-plan-tag]")];
  return { titel: k.querySelector("[data-plan-tag-titel]")?.textContent, menge: k.querySelector("[data-plan-menge]")?.textContent, zeile2: k.querySelector(".plan-zeile2")?.textContent,
    los: k.querySelector(".plan-heute-teil:not([data-plan-verdeckt]) [data-plan-weiter]")?.textContent.replace(/\s+/g, " ").trim(), zahl: k.querySelector("[data-plan-zahl]")?.dataset.planZahl,
    vergangen: tage.filter(t => "planVergangen" in t.dataset).map(t => +t.dataset.planVergangen), teile: [...new Set([...k.querySelectorAll("[data-plan-teil]")].map(t => t.dataset.planTeil))],
    plusKnoepfe: !!k.closest("body").querySelector("[data-schul-aktionen]"), delta: k.querySelectorAll("[data-plan-delta]").length };
});
const farbe = (sel, prop) => page.evaluate((s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e)[p] : null; }, sel, prop);
const rolle = name => page.evaluate(n => { const d = document.createElement("span"); d.style.color = `var(--${n})`; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }, name);

for (const neb of [false, true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  const verlauf = { [tagPlus(-3)]: 7, [tagPlus(-1)]: 12 };
  await lade(neb, { verlauf, menge: 8, frei: tagPlus(2) });
  let i = await info();
  ok(i.titel === "Heute" && /^8\/Tag/.test(i.menge || ""), `${wo}: 544 Zeile 1 – „Heute“ und „8/Tag“ (${i.titel} | ${i.menge})`);
  const zs = (i.zeile2.match(/\d+/g) || []).reduce((a, x) => a + +x, 0), losN = +((i.los || "").match(/(\d+) (neu|Wörter)$/) || [])[1];
  ok(/üben/.test(i.zeile2) && /wiederholen/.test(i.zeile2) && zs === losN, `${wo}: 544/567 Zeile 2 – Offenes aufgeteilt, Summe = Los (${i.zeile2} | ${i.los})`);
  ok(/^Los( ▶)? ?\d+ (neu|Wörter)$/.test(i.los) && !/Min/.test(i.los), `${wo}: 544 – „Los ▶ N …“ ohne Minuten (${i.los})`);
  ok(i.zahl && /^0\//.test(i.zahl), `${wo}: 544 Zeile 3 – Fortschritt ${i.zahl}`);
  ok(i.teile.includes("neu") && i.teile.includes("ueben") && i.teile.includes("wdh") && !i.teile.includes("lernen"), `${wo}: 537 – Säulen mit neu, üben, wiederholen (${i.teile})`);
  ok(await farbe('[data-plan-teil="neu"]', "backgroundColor") === await rolle("arbeit"), `${wo}: 537 – neu in der Farbe „Gewusst“`);
  ok(JSON.stringify(i.vergangen) === "[0,7,0,12]" || JSON.stringify(i.vergangen.slice(-3)) === "[7,0,12]", `${wo}: 541 – vergangene Tage mit der Zahl der abgefragten Wörter (${i.vergangen})`);
  ok(await farbe('[data-plan-vergangen="7"] .plan-teil', "backgroundColor") === await rolle("haupt-hell"), `${wo}: 541 – vergangene Säulen blau (heute geübt)`);
  const hv = await page.evaluate(() => ["7", "12"].map(n => Math.round(document.querySelector(`[data-plan-vergangen="${n}"] .plan-teil`)?.getBoundingClientRect().height || 0)));
  ok(hv[0] >= 4 && hv[1] > hv[0], `${wo}: 562 – vergangene Säulen sichtbar hoch, mehr Wörter = höher (${hv})`);
  ok(i.delta === 0 && !i.plusKnoepfe, `${wo}: 531/548 – keine +n, Tagesansicht ohne ＋-Knöpfe`);
  ok(await page.evaluate(d => !!document.querySelector(`[data-plan-tag="${d}"] [data-nsym="frei"]`) && !document.querySelector(`[data-plan-tag="${d}"]`).textContent.includes("🔒"), tagPlus(2)), `${wo}: 540 – freier Tag mit zzz, kein Schloss`);
  ok(await farbe(`[data-plan-tag="${tagPlus(2)}"] .plan-zzz`, "color") === await rolle("orange"), `${wo}: 540 – zzz orange`);
  // 541: heute sichtbar am linken Rand, kein Heute-Knopf; in die Vergangenheit rollen → „Heute ›“
  const roll = () => page.evaluate(() => { const r = document.querySelector(".plan-tage-rahmen"); return { weg: r.dataset.heuteWeg || "", links: getComputedStyle(r.querySelector(".plan-heute-knopf.links")).display, rechts: getComputedStyle(r.querySelector(".plan-heute-knopf.rechts")).display, sl: r.querySelector(".plan-tage").scrollLeft }; });
  let r = await roll();
  ok(r.weg === "" && r.links === "none" && r.rechts === "none" && r.sl > 0, `${wo}: 541 – zu Beginn heute im Blick, Vergangenheit links (${JSON.stringify(r)})`);
  await foto(`tag_${wo}_start`);
  await page.evaluate(() => { document.querySelector(".plan-tage").scrollLeft = 99999; document.querySelector(".plan-tage").dispatchEvent(new Event("scroll")); }); await sleep(300);
  r = await roll();
  ok(r.weg === "links" && r.links === "block", `${wo}: 541 – in die Zukunft gerollt: „‹ Heute“ links (${JSON.stringify(r)})`);
  ok(await page.evaluate(() => document.querySelectorAll(".plan-tage button[data-plan-tag]").length) >= 40, `${wo}: 541 – bis 45 Tage voraus (${await page.evaluate(() => document.querySelectorAll(".plan-tage button[data-plan-tag]").length)})`);
  await page.click(".plan-heute-knopf.links"); await sleep(900);
  r = await roll();
  ok(r.weg === "", `${wo}: 541 – „Heute“ rollt zurück (${JSON.stringify(r)})`);
  // 549: Kopf – links Umschalter, rechts Gesamtzahl
  const kopf = await page.evaluate(() => ({ ansicht: !!document.querySelector("[data-schul-ansicht]"), gesamt: document.querySelector("[data-schul-gesamt]")?.textContent.replace(/\s+/g, " ").trim() }));
  ok(kopf.ansicht && /30/.test(kopf.gesamt) && /gesamt/.test(kopf.gesamt), `${wo}: 549 – Kopf: Umschalter, „30 … gesamt“ (${kopf.gesamt})`);
  const lage = await page.evaluate(() => { const x = s => document.querySelector(s)?.getBoundingClientRect().left ?? -1;
    const z = document.querySelector("[data-schul-gesamt]");
    return { symbol: x('[data-kopf-symbol="schule"]'), name: x("[data-slot-kopf-name]"), zahl: x("[data-schul-gesamt]"), umschalter: z?.dataset.schulAnsicht, alt: !!document.querySelector(".schul-ansicht-knopf"),
      pfeil: !!z?.querySelector(".kopf-pfeil"), hutImNamen: !!document.querySelector("[data-slot-kopf-name] [data-schul-kopf]")?.textContent.includes("🎓") }; });
  ok(lage.name < lage.zahl && lage.umschalter === "plan" && !lage.alt && (neb ? lage.symbol >= 0 && lage.symbol < lage.name && lage.pfeil && !lage.hutImNamen : lage.hutImNamen),
    `${wo}: 574 – Hut links (Nebula), Name, rechts die Zahl als Umschalter mit Pfeil; keine Umschalt-Symbole (${JSON.stringify(lage)})`);
  // 530/539: Tag antippen → Karte zeigt den Tag, Einstellen unter den Säulen; nochmal → frei; Abbrechen
  const d3 = tagPlus(3);
  const saeulenOben = () => page.evaluate(() => Math.round(document.querySelector("[data-plan-heute] .plan-tage-rahmen").getBoundingClientRect().top));
  const y0 = await saeulenOben();
  await page.click(`[data-plan-heute] [data-plan-tag="${d3}"]`); await sleep(400);
  const y1 = await saeulenOben();
  ok(y0 === y1, `${wo}: 552 – Balken bleiben beim Antippen an derselben Stelle (${y0} → ${y1})`);
  i = await info();
  ok(i.titel !== "Heute" && !i.los && await page.evaluate(() => !!document.querySelector(".plan-karte [data-plan-fenster]") && !document.querySelector(".modal [data-plan-fenster]")), `${wo}: 530 – gewählter Tag oben, Einstellen in der Karte (${i.titel})`);
  ok(!(await page.$("[data-plan-tagart]")) && !(await page.$("[data-plan-wochentag]")), `${wo}: 539 – keine Knöpfe Lerntag/Frei/Jeden … frei`);
  await foto(`tag_${wo}_einstellen`);
  await page.click(`[data-plan-heute] [data-plan-tag="${d3}"]`); await sleep(300);
  ok(await page.evaluate(d => "planFrei" in document.querySelector(`[data-plan-heute] [data-plan-tag="${d}"]`).dataset, d3) && /frei/.test((await info()).zeile2), `${wo}: 539 – nochmal antippen: frei`);
  // 561: eigenes Zahlenfeld für „Wörter pro Tag“ (keine Handy-Tastatur)
  await page.click("[data-plan-menge-wert]"); await sleep(250);
  const zf = await page.evaluate(() => ({ feld: !!document.querySelector("[data-ziffern-feld]"), mode: document.querySelector("[data-plan-menge-wert]").inputMode }));
  for (const z of ["1", "5"]) { await page.click(`[data-ziffer="${z}"]`); await sleep(120); }
  const w15 = await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert);
  await page.click('[data-ziffer="⌫"]'); await sleep(120);
  const w1 = await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert);
  await page.click('[data-ziffer="OK"]'); await sleep(200);
  ok(zf.feld && zf.mode === "none" && w15 === "15" && w1 === "1" && !(await page.$("[data-ziffern-feld]")), `${wo}: 561 – Zahlenfeld der App: 1 5 → 15, ⌫ → 1, OK schließt (${JSON.stringify(zf)} ${w15} ${w1})`);
  await page.click(`[data-plan-heute] [data-plan-tag="${d3}"]`); await sleep(300);
  ok(await page.evaluate(d => !("planFrei" in document.querySelector(`[data-plan-heute] [data-plan-tag="${d}"]`).dataset), d3), `${wo}: 539 – noch einmal: wieder Lerntag`);
  ok(await saeulenOben() === y0, `${wo}: 552 – auch nach Frei/Lerntag an derselben Stelle`);
  await page.click(`[data-plan-heute] [data-plan-tag="${d3}"]`); await sleep(300);
  await page.click("[data-plan-abbrechen]"); await sleep(300);
  ok((await info()).titel === "Heute" && !(await page.$("[data-plan-fenster]")) && await saeulenOben() === y0, `${wo}: Abbrechen – zurück zu heute, Balken an derselben Stelle`);
  ok(await page.evaluate(d => "planFrei" in document.querySelector(`[data-plan-heute] [data-plan-tag="${d}"]`).dataset, d3), `${wo}: 555 – freier Tag gilt sofort, bleibt nach Abbrechen`);

  // 543/544: mit Schulaufgabe – blau, Termin-Tag umrahmt, Zeile 2 rechts „★ Ex in …“
  await lade(neb, { termin: tagPlus(6) });
  i = await info();
  ok(/★ Ex in 6 Tagen/.test(i.zeile2), `${wo}: 544 Zeile 2 rechts – ★ Ex in 6 Tagen (${i.zeile2})`);
  const blau = await rolle("haupt-hell");
  ok(await farbe("[data-plan-test]", "color") === blau, `${wo}: 543 – Hinweis auf die Ex blau`);
  ok(await farbe(`[data-plan-tag="${tagPlus(6)}"] .plan-wt`, "color") === blau && (await farbe(`[data-plan-tag="${tagPlus(6)}"]`, "boxShadow")).includes("inset"), `${wo}: 543 – Termin-Tag umrahmt, Wochentag blau`);
  await foto(`tag_${wo}_ex`);
  await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400);
  ok(await farbe(".raster-chip.schul-test", "borderTopColor") === blau, `${wo}: 543 – Schulaufgaben-Kachel blau`);
  ok(!(await page.$("[data-plan-heute]")) && !!(await page.$("[data-schul-aktionen]")), `${wo}: 548 – Aufgabenliste mit ＋-Knöpfen, ohne Tagesansicht`);
  await foto(`tag_${wo}_liste`);

  // 557: Lernen vorab – nur die neuen Wörter der Tagesaufgabe; am Ende „Weiter ▶“ = Abfrage, „Zur Übersicht“ = zurück
  await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400);
  const vorLernen = await page.evaluate(() => ({ n: +document.querySelector("[data-plan-lernen]")?.dataset.planLernen || 0, offen: +document.querySelector("[data-plan-offen]")?.dataset.planOffen || 0 }));
  ok(vorLernen.n > 0 && vorLernen.n <= vorLernen.offen, `${wo}: 557 – Lernen-Knopf links neben Los (${JSON.stringify(vorLernen)})`);
  await foto(`tag_${wo}_lernknopf`);
  ok(await page.evaluate(() => document.querySelector("[data-plan-lernen] .lernen-knopf-text")?.textContent.trim()) === `${vorLernen.n} neu`, `${wo}: 572 – Lernknopf zeigt „${vorLernen.n} neu“`);
  let nurNeu = null;
  const lerneDurch = async () => {
    await page.click("[data-plan-lernen]"); await sleep(900);
    const gesamt = await page.evaluate(() => document.querySelector("[data-lernen-stand]")?.textContent.trim());
    nurNeu = await page.evaluate(() => document.querySelector("[data-lernen-nur-neu]")?.textContent.trim());
    for (let j = 0; j < 200 && !(await page.$("[data-lernen-fertig]")); j++) { await page.evaluate(() => document.querySelector("[data-lernen-vor]")?.click()); await sleep(30); }
    return gesamt;
  };
  const stand1 = await lerneDurch();
  ok(nurNeu === `Nur neue Wörter · ${vorLernen.n}`, `${wo}: 570 – oben „Nur neue Wörter · N“ (${nurNeu})`);
  ok(stand1 === `1 / ${vorLernen.n}` && await page.$("[data-lernen-fertig]") && await page.$("[data-lernen-plan-weiter]") && !(await page.$("[data-lernen-quiz]")),
    `${wo}: 557 – Lernen mit genau den ${vorLernen.n} neuen, am Ende „Weiter ▶“ statt „Quiz mit diesen“ (${stand1})`);
  await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Zur Übersicht")?.click()); await sleep(900);
  ok(!!(await page.$("[data-plan-heute]")) && !(await page.$("[data-lernen-fertig]")), `${wo}: 557 – „Zur Übersicht“ zurück zur Tagesansicht`);
  await lerneDurch();
  await page.click("[data-lernen-plan-weiter]"); await sleep(1200);
  const runde = await page.evaluate(() => document.querySelector(".topbar-title")?.textContent.trim());
  ok(runde === `1 / ${vorLernen.offen}`, `${wo}: 557 – „Weiter ▶“ startet die Abfrage der Tagesaufgabe (${runde}, erwartet 1 / ${vorLernen.offen})`);
}
await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
