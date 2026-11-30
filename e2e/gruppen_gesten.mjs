import puppeteer from "puppeteer-core";
import { listeOeffnen, menueShim, auswahlEnde } from "./hilfen.mjs";
import { zuListen } from "./hilfen.mjs";

// Gesten im Quiz- und Listen-Raster: Lang-Druck öffnet die Auswahl-Tafel (unten, bleibt offen; weitere antippen
// wählt mit aus; nur die Tafel beendet), Lang-Druck auf freie Stelle + ziehen sammelt ein, beim Ziehen 1,2 s über
// eines Quiz halten bildet eine Gruppe, auf „← Alle Quiz“ ziehen nimmt heraus, Gruppe mit eines Quiz löst sich auf
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")));
const kachel = id => `[data-slot-id="${id}"]`;
const mitte = sel => page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }, sel);
const cdp = await page.createCDPSession();
const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
// Auswahl-Tafel ohne schwarze Box (147): offen = Menü-Knöpfe da; der Name der Auswahl steht oben in der Info-Fläche
const tafel = () => page.evaluate(() => document.querySelector("[data-auswahl-tafel]") ? (document.querySelector("[data-slot-info-name]")?.innerText.trim() || "") : null);
// 329: Listen-Auswahl ohne Info-Sektion – der Kopf nennt die Auswahl
const tafelL = () => page.evaluate(() => document.querySelector("[data-auswahl-tafel]") ? (document.querySelector("[data-listen-wahl-kopf]")?.innerText.trim() || "") : null);
const tafelZu = async () => { await auswahlEnde(page); await sleep(100); };
const menue = () => page.evaluate(() => [...__aktionen()].map(b => b.dataset.infoAktion));
const gewaehlt = () => page.evaluate(() => [...document.querySelectorAll("[data-multi-nr]")].map(b => b.dataset.slotId).join(","));
const kontext = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(300);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_alte_ansicht", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name) => ({ id, name, sprache:"fr", spalten: sp, naechste_id: 41,
    vokabeln: Array.from({length:40},(_, i) => ({ id: i+1, E1: { wert: "mot"+i, falsch: [] }, D1: { wert: "Wort"+i, falsch: [] } })) });
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify(liste("l_a", "Unité 1")));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify(liste("l_b", "Unité 2")));
  localStorage.setItem("vokabel_liste_l_c", JSON.stringify(liste("l_c", "Unité 3")));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unité 1", sprache:"fr", platz:{z:0,s:0} },
    { id:"l_b", name:"Unité 2", sprache:"fr", platz:{z:1,s:0} }, { id:"l_c", name:"Unité 3", sprache:"fr", platz:{z:3,s:0} }]));
  const k = (von, bis) => ({ listenIds:["l_a"], vokabelAuswahl: Array.from({length: bis - von + 1}, (_, i) => `l_a__${von + i}`), bereichTyp:"bereich", quizBereichTyp:"bereich",
    quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert: [1, 2, 3, 4].map(i =>
    ({ id:"s"+i, name:"Teil "+i, timestamp:i, konfiguration:k(i * 10 - 9, i * 10), sessionFortschritt:null, platz:{z:i - 1,s:0} })) }));
});
await page.reload(); await sleep(700); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz

// ── Tafel verdeckt die gedrückte Kachel nicht (kleiner Bildschirm, unterste Kachel) ──
await page.setViewport({ width: 390, height: 520, hasTouch: true, isMobile: true }); await sleep(300);
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
await kontext(kachel("s4")); await sleep(600);
const tafelLage = await page.evaluate(() => { const k = document.querySelector('[data-slot-id="s4"]').getBoundingClientRect(), t = document.querySelector("[data-auswahl-tafel]").getBoundingClientRect(); return { k: Math.round(k.bottom), t: Math.round(t.top), pad: document.body.style.paddingBottom }; });
ok(tafelLage.k <= tafelLage.t, `unterste Kachel über die Tafel gescrollt (Kachel unten ${tafelLage.k}, Tafel oben ${tafelLage.t})`);
await tafelZu();
ok(await page.evaluate(() => document.body.style.paddingBottom === ""), "Tafel zu: Platz unten wieder weg");
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true }); await sleep(300);
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);

// ── Auswahl-Tafel ──
await kontext(kachel("s1"));
ok((await tafel())?.startsWith("Teil 1"), `Lang-Druck: Auswahl-Tafel unten mit „Teil 1“ (${await tafel()})`);
ok(await page.evaluate(() => document.body.style.paddingBottom === "0px"), `340: alles passt über die Tafel – unten kein zusätzlicher Platz (${await page.evaluate(() => document.body.style.paddingBottom)})`);
ok((await menue()).includes("✎ Umbenennen") && !(await menue()).includes("☑ Auswählen"), "ein Quiz: ihr Menü (ohne „☑ Auswählen“ – sie ist schon ausgewählt)");
ok(await gewaehlt() === "s1", "Teil 1 ist ausgewählt");
await kontext(kachel("s2"));
ok(/^2 Quiz ausgewählt/.test(await tafel() || ""), `Lang-Druck auf Teil 2: „2 Quiz ausgewählt“ (${await tafel()})`);
ok(!(await page.$("[data-kopf-anzahl]")) && !(await page.$("[data-kopf-filter]")), "351: Auswahl – kein Bereichsknopf und keine Filter im Kopf");
ok(await gewaehlt() === "s1,s2", "Teil 1 + 2 ausgewählt");
await kontext(kachel("s2"));
ok(await gewaehlt() === "s1" && (await tafel())?.startsWith("Teil 1"), "nochmal lang drücken nimmt heraus");
// 299: ein Tab bei offener Auswahl-Tafel wechselt und übernimmt die Auswahl (punkte299) – hier nicht mehr „bewirkt nichts“
await tafelZu();
ok(!(await tafel()) && await gewaehlt() === "", "241: Wechsel Quiz/Listen beendet die Auswahl");
// 234: antippen in der Auswahl – sie beginnt neu mit dieser Kachel
await kontext(kachel("s1")); await kontext(kachel("s2"));
await page.click(kachel("s3")); await sleep(300);
ok(await gewaehlt() === "s3" && await page.$('[data-slot-laden="gespeichert:s3"]'), `antippen: Auswahl beginnt neu mit Teil 3 (${await gewaehlt()})`);
await tafelZu();

// ── 167: kein Einsammeln von einer freien Stelle mehr – stattdessen „↔ Von–Bis“ (spaltenweise) ──
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
const a1 = await mitte(kachel("s1")), a3 = await mitte(kachel("s3"));
const frei = { x: a1.x + a1.w + 6, y: a1.y };
await finger("touchStart", frei.x, frei.y); await sleep(700);
for (let i = 1; i <= 8; i++) { await finger("touchMove", a1.x, a1.y + (a3.y - a1.y) * i / 8); await sleep(40); }
await finger("touchEnd"); await sleep(400);
ok(await gewaehlt() === "", `von freier Stelle ziehen: nichts ausgewählt (${await gewaehlt()})`);
await kontext(kachel("s1"));
await page.evaluate(() => [...__aktionen()].find(b => b.dataset.infoAktion === "↔ Von–Bis")?.click()); await sleep(300);
await kontext(kachel("s3"));
ok(await gewaehlt() === "s1,s2,s3", `Von–Bis: Teil 1 bis 3 ausgewählt (${await gewaehlt()})`);
ok(/^3 Quiz ausgewählt/.test(await tafel() || ""), `danach Auswahl-Tafel „3 ausgewählt“ (${await tafel()})`);
await tafelZu();

// ── Haltestufen auf einer Kachel ──
// sofort wischen: nichts (Seite scrollt)
let h = await mitte(kachel("s1"));
await finger("touchStart", h.x, h.y); await sleep(80);
for (let i = 1; i <= 4; i++) { await finger("touchMove", h.x, h.y + i * 15); await sleep(30); }
await finger("touchEnd"); await sleep(400);
ok(!(await tafel()) && await gewaehlt() === "" && !(await page.$("[data-wahl-fertig]")) && !(await page.$("[data-slot-fertig]")), "sofort gewischt: weder verschoben noch ausgewählt");
// 234: kurz halten und über weitere Kacheln fahren: einsammeln
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
h = await mitte(kachel("s1")); const h3 = await mitte(kachel("s3"));
await finger("touchStart", h.x, h.y); await sleep(350);
ok(await page.$(`${kachel("s1")}.kachel-gewaehlt`) && !(await page.$("[data-angehoben]")), "nach 0,25 s: Kachel eingefärbt (noch nicht angehoben)");
for (let i = 1; i <= 8; i++) { await finger("touchMove", h.x, h.y + (h3.y - h.y) * i / 8); await sleep(40); }
await finger("touchEnd"); await sleep(400);
ok(await gewaehlt() === "s1,s2,s3", `kurz halten + fahren: Teil 1–3 ausgewählt (${await gewaehlt()})`);
ok(/^3 Quiz ausgewählt/.test(await tafel() || ""), "danach Auswahl-Tafel „3 ausgewählt“");
ok(!(await page.$("[data-slot-fertig]")) || await page.$("[data-wahl-fertig]"), "kein Verschieben-Modus");
await tafelZu();
// kurz halten, loslassen: Tafel mit dem Menü der Kachel
await finger("touchStart", h.x, h.y); await sleep(450); await finger("touchEnd"); await sleep(400);
ok((await tafel())?.startsWith("Teil 1") && await gewaehlt() === "s1", `kurz halten + loslassen: Tafel „Teil 1“, nur Teil 1 ausgewählt (${await gewaehlt()})`);
ok(await page.evaluate(() => !document.querySelector("[data-slot-kopf-name]") || document.querySelector("[data-slot-kopf-name]").textContent.trim() !== "Teil 1"), "kurz halten lädt das Quiz nicht");
await tafelZu();
// 236: lang halten ohne Bewegung: angehoben, beim Loslassen ausgewählt (wie kurz halten)
await finger("touchStart", h.x, h.y); await sleep(1250);
ok(await page.$(`[data-angehoben][data-slot-id="s1"]`), "nach 1,0 s: Kachel angehoben (bereit zum Verschieben)");
await finger("touchEnd"); await sleep(400);
ok(await gewaehlt() === "s1" && (await tafel())?.startsWith("Teil 1"), `236: lang halten + loslassen: Teil 1 ausgewählt (${await gewaehlt()})`);
await tafelZu();

// ausgewählte Kachel lang halten und ziehen: die ganze Auswahl wandert (Teil 1 + 2 in die freie rechte Spalte)
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
h = await mitte(kachel("s1")); const h2 = await mitte(kachel("s2"));
await finger("touchStart", h.x, h.y); await sleep(450);
for (let i = 1; i <= 4; i++) { await finger("touchMove", h.x, h.y + (h2.y - h.y) * i / 4); await sleep(40); }
await finger("touchEnd"); await sleep(400);
ok(await gewaehlt() === "s1,s2", `Teil 1 + 2 ausgewählt (${await gewaehlt()})`);
h = await mitte(kachel("s1"));   // der Auswahl-Hinweis verschiebt das Raster
await finger("touchStart", h.x, h.y); await sleep(1450);
ok(await page.$(`[data-angehoben][data-slot-id="s1"]`), "ausgewählte Kachel lang gehalten: bleibt angehoben (kein Einsammeln)");
await finger("touchMove", h.x + 30, h.y); await sleep(250);   // Ziehen beginnt
const randX = await page.evaluate(() => document.querySelector(".slot-raster[data-raster-spalten-anz]:not([data-quiz-listen-raster])").getBoundingClientRect().right);
await finger("touchMove", randX - 4, h.y); await sleep(250);   // 231: erst am rechten Rand kommt eine freie Spalte dazu
const zeile = (await slots()).gespeichert.find(x => x.id === "s1").platz.z;
const rechts = await mitte(`[data-raster-zelle="${zeile}|1"]`);
for (let i = 1; i <= 8; i++) { await finger("touchMove", h.x + (rechts.x - h.x) * i / 8, h.y + (rechts.y - h.y) * i / 8); await sleep(40); }
await finger("touchEnd"); await sleep(400);
let d = await slots();
ok(["s1", "s2"].every(id => d.gespeichert.find(x => x.id === id).platz.s === 1), `ganze Auswahl verschoben (Teil 1: ${JSON.stringify(d.gespeichert.find(x => x.id === "s1").platz)}, Teil 2: ${JSON.stringify(d.gespeichert.find(x => x.id === "s2").platz)})`);
ok(await gewaehlt() === "s1,s2" && !(await page.$("[data-slot-fertig]")), `238: danach bleibt die Auswahl, kein Verschieben-Modus (${await gewaehlt()})`);
await tafelZu();
// zurück in die linke Spalte (für die folgenden Schritte)
await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("vokabel_slots")); d.gespeichert.forEach(x => { if (x.id === "s1") x.platz = { z: 0, s: 0 }; if (x.id === "s2") x.platz = { z: 1, s: 0 }; }); localStorage.setItem("vokabel_slots", JSON.stringify(d)); });
await page.reload(); await sleep(600);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } });   // 289
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400); await page.evaluate(() => { const u = document.querySelector("[data-auswahl-umschalter]"); if (u && u.dataset.auswahlUmschalter === "listen") { u.click(); u.click(); } }); await sleep(400);   // 384: angetippt = geladen – Auswahl auf, Quiz zeigen
await page.waitForSelector(kachel("s3")); await sleep(1200);

// ── Ziehen + verweilen: Gruppe ──
// schnell loslassen tauscht (keine Gruppe)
const ziehe = async (von, nach, warten) => {
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
  const p = await mitte(von);
  await finger("touchStart", p.x, p.y); await sleep(1200);   // 234: lang halten: angehoben
  await finger("touchMove", p.x + 12, p.y + 12); await sleep(300);   // Ziehen beginnt (Verschieben-Modus: Raster kann sich verschieben)
  const q = await mitte(nach);
  for (let i = 1; i <= 8; i++) { await finger("touchMove", p.x + (q.x - p.x) * i / 8, p.y + (q.y - p.y) * i / 8); await sleep(40); }
  if (warten) await sleep(warten);
  const ring = await page.evaluate(() => { const r = document.querySelector("[data-gruppen-ring]"); return r ? `${r.dataset.gruppenRing}:${r.querySelector("[data-ring-symbol]")?.dataset.ringSymbol}` : null; });
  await finger("touchEnd"); await sleep(400);
  return ring;
};
let ring = await ziehe(kachel("s3"), kachel("s4"), 0);
d = await slots();
ok(ring === "laeuft:einfuegen", `beim Darüberziehen läuft der Ring mit ↓ (nach unten rücken) (${ring})`);
ok(!(d.ordner || []).length && d.gespeichert.find(x => x.id === "s3").platz.z === 3, "schnell losgelassen: eingefügt (242), keine Gruppe");
const s4Platz = d.gespeichert.find(x => x.id === "s4").platz;
ok(!(await page.$("[data-slot-fertig]")), "nach dem Ablegen ist der Verschieben-Modus wieder aus");
ring = await ziehe(kachel("s3"), kachel("s4"), 2800);
d = await slots();
const g = (d.ordner || [])[0];
ok(ring === "fertig:ordner", `nach 1,2 s: Ring voll, jetzt 📁 (${ring})`);
ok(g && g.name === "Teil" && ["s3", "s4"].every(id => d.gespeichert.find(x => x.id === id).ordner === g.id), `verweilt: Gruppe „${g?.name}“ aus Teil 3 + 4`);
ok(g?.platz?.z === s4Platz.z && g?.platz?.s === s4Platz.s, `Gruppe steht am Platz der Ziel-Quiz (${JSON.stringify(g?.platz)})`);
const schatten = await page.evaluate(id => getComputedStyle(document.querySelector(`[data-ordner-id="${id}"]`)).boxShadow, g.id);
ok((schatten.match(/rgb/g) || []).length >= 4, "Gruppen-Kachel als Stapel (zwei Kartenkanten)");
await page.evaluate(() => [...document.querySelectorAll(".typ-btn.aktiv")].find(b => b.textContent.trim() === "Fertig")?.click()); await sleep(200);
// Teil 2 auf die Gruppe: verweilen → hinein
await ziehe(kachel("s2"), `[data-ordner-id="${g.id}"]`, 2800);
d = await slots();
ok(d.gespeichert.find(x => x.id === "s2").ordner === g.id, "Quiz auf der Gruppe verweilt → in der Gruppe");
await page.evaluate(() => [...document.querySelectorAll(".typ-btn.aktiv")].find(b => b.textContent.trim() === "Fertig")?.click()); await sleep(200);

// ── aus der Gruppe ziehen: die Gruppe bleibt auch mit eines Quiz bestehen ──
await page.click(`[data-ordner-id="${g.id}"]`); await sleep(300);
await ziehe(kachel("s2"), "[data-ordner-zurueck]", 0);
d = await slots();
ok(!d.gespeichert.find(x => x.id === "s2").ordner, "auf „← Alle Quiz“ gezogen: Teil 2 aus der Gruppe");
await ziehe(kachel("s3"), "[data-ordner-zurueck]", 0);
d = await slots();
ok((d.ordner || []).length === 1 && d.gespeichert.find(x => x.id === "s4").ordner === g.id && !d.gespeichert.find(x => x.id === "s3").ordner, "nur noch ein Quiz: Gruppe bleibt bestehen");
ok(await page.$("[data-ordner-zurueck]"), "Gruppe bleibt offen");
await page.click("[data-ordner-zurueck]"); await sleep(300);

// ── Listen-Raster: dieselbe Auswahl-Tafel ──
await page.evaluate(() => [...document.querySelectorAll(".typ-btn.aktiv")].find(b => b.textContent.trim() === "Fertig")?.click()); await sleep(200);
await zuListen(page);
await kontext('[data-liste-id="l_a"]');
ok((await tafelL())?.includes("Unité 1") && (await menue()).includes("📂 Liste bearbeiten"), "Listen: Lang-Druck → Tafel mit dem Listen-Menü (323: ohne Inhalt ›)");
await page.evaluate(() => document.querySelector('[data-liste-id="l_c"]').scrollIntoView({ block: "center" })); await sleep(300);   // Kachel über die Tafel scrollen
await kontext('[data-liste-id="l_c"]');
ok(/^2 ausgewählt/.test(await tafelL() || "") && (await menue()).includes("📤 Exportieren (2)"), `Listen: Lang-Druck nimmt dazu (${await tafelL()})`);
ok(await page.evaluate(() => !document.querySelector("[data-vokabel-liste], .liste-detail-header")), "Listen: öffnet die Liste nicht");
await tafelZu();
ok(!(await tafelL()) && !(await page.$("[data-wahl-nr]")), "Listen: Tafel beendet die Auswahl");
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(300);   // Unité 1 nicht unter dem feststehenden Kopf
const b1 = await mitte('[data-liste-id="l_a"]'), b3 = await mitte('[data-liste-id="l_c"]');
// Listen: Von–Bis
await kontext('[data-liste-id="l_a"]');
await page.evaluate(() => [...__aktionen()].find(b => b.dataset.infoAktion === "↔ Von–Bis")?.click()); await sleep(300);
await kontext('[data-liste-id="l_c"]');
const lw = await page.evaluate(() => [...document.querySelectorAll("[data-wahl-nr]")].map(e => e.closest("[data-liste-id]").dataset.listeId).join(","));
ok(lw === "l_a,l_b,l_c", `Listen: Von–Bis Unité 1 bis 3 (${lw})`);
ok(/^3 ausgewählt/.test(await tafelL() || ""), "Listen: danach Auswahl-Tafel „3 ausgewählt“");

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
