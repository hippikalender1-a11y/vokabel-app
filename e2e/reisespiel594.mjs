import puppeteer from "puppeteer-core";
import { einstUnter, menueShim } from "./hilfen.mjs";

// 594: Spielstationen – mit „Reise: Spielstationen“ kommt je 25 Wörter des Tages eine Station (Labyrinth) zwischen die Planeten.
// Station antippen öffnet das Labyrinth (Wörter der Planeten davor), ‹ zurück lässt die Station warten, „überspringen ›“ und „Weiter“ führen
// zum nächsten Planeten (ohne die Einstellung keine Station: reisemix589/reise587); Wischen = geradeaus bis zur Ecke oder Abzweigung, eine Vokabel je Spiel; falscher Ausgang schließt sich; zählt wie eine leichte Frage, die Station hat eigene Sterne (606). Die Rakete bleibt am Ende.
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
const W = Array.from({ length: 34 }, (_, i) => [`word${i + 1} and a longer phrase`, `Wort${i + 1} und noch mehr Text`]);
const SHOT = process.env.SHOT, foto = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

await page.goto(URL);
await page.evaluate((W, heute) => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, reiseMix: true, reiseSpiele: true, arten: ["mc", "karte"] } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 35,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i >= 30 ? { fortschritt: { score: 3, letzteAbfrage: "2026-01-01T10:00:00.000Z", stufeSeit: "2026-01-01T10:00:00.000Z" } } : {}) })) }));   // 31–34: gelernt und fällig
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
  const keys = W.map((_, i) => `l_en__${i + 1}`);
  const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 40 } }],
    gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
}, W, HEUTE);
await page.reload(); await sleep(800);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);

const warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click());
ok(!!(await warteAuf(() => page.$("[data-reise-ueberraschung]"), 12000)), "Reise startet mit der Malfläche");
await page.evaluate(() => document.querySelector("[data-reise-ueberraschung]").click());
ok(!!(await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000)), "Rakete fliegt zum ersten Planeten");
const g = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")));
const S = g.abschnitte.findIndex(a => a.art === "spiel"), sp = g.abschnitte[S];
ok(g.abschnitte.filter(a => a.art === "spiel").length === 1 && S > 0 && S < g.abschnitte.length, `eine Spielstation zwischen den Planeten (${g.abschnitte.map(a => a.art === "spiel" ? "SPIEL" : a.keys.length)})`);
ok(sp?.spiel === "labyrinth" && sp.keys.length === 0 && sp.vorrat?.length > 3 && sp.vorrat.every(f => f.w.length === 3 && f.ok >= 0 && f.ok < 3 && !f.wort), "Station: Labyrinth (lange Wendungen mit Ziffern passen in kein anderes Spiel), Vorrat je mit 3 Antworten, keine eigenen Wörter");
const davor = new Set(g.abschnitte.slice(0, S).flatMap(a => a.keys));
ok(sp.vorrat.every(f => davor.has(f.key)) && sp.vorrat.length === davor.size, "die Wörter stammen von den Planeten davor");
ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise595_spiel")).at(-1)) === "labyrinth", "zuletzt gewähltes Spiel gemerkt");

// Planeten bis zur Station spielen
async function planet() {
  await page.evaluate(() => window.__reiseBuehne.antippen());
  for (let n = 0; n < 40; n++) {
    const art = await warteAuf(() => page.evaluate(() => document.querySelector("[data-mc-knopf]") ? "mc" : document.querySelector("[data-karte-verdeckt]") ? "karte" : null), 3000);
    if (!art) break;
    if (art === "mc") await page.evaluate(() => { const f = document.querySelector(".quiz-frage-box")?.textContent || "", n = (f.match(/Wort(\d+)/) || [])[1];
      const ks = [...document.querySelectorAll("[data-mc-knopf]")]; (ks.find(k => k.textContent.trim().startsWith(`word${n}`) && !k.textContent.trim().slice(`word${n}`.length).match(/^\d/)) || ks[0]).click(); });
    else { await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
      await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => b.textContent.includes("Gewusst"))?.click()); }
    await sleep(1300);
    await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /^Weiter/.test(b.textContent.trim()))?.click());
    if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
    if (await page.$("[data-reise]")) break;
  }
  await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000);
}
for (let i = 0; i < S; i++) await planet();
const r1 = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")));
ok(r1.idx === S, `nach ${S} Planeten wartet die Station (idx ${r1.idx})`);
await foto("reise594_station");
const stand = () => page.evaluate(keys => { const l = JSON.parse(localStorage.getItem("vokabel_liste_l_en")); return keys.map(k => JSON.stringify(l.vokabeln.find(v => v.id === Number(k.split("__")[1]))?.fortschritt || null)).join("|"); }, sp.vorrat.map(f => f.key));
const vorher = await stand();

// 605: Anleitung über der Station, sobald sie zu sehen ist
ok(!!(await warteAuf(() => page.$('[data-reise-anleitung="labyrinth"]'), 3000)), "Kurzanleitung über der Spielstation"); await sleep(1600); await foto("reise605_anleitung");
// 608: freier Text im Himmel – ohne Fläche dahinter, zwischen Kopf und Horizont, Tippen geht hindurch
const an = await page.evaluate(() => { const e = document.querySelector("[data-reise-anleitung]"), r = { top: e.firstElementChild.getBoundingClientRect().top, bottom: e.lastElementChild.getBoundingClientRect().bottom }, s = getComputedStyle(e), c = document.querySelector("[data-reise] canvas").getBoundingClientRect(); return { oben: r.top, unten: r.bottom, hor: c.top + window.__reiseBuehne.ort().hor, bg: s.backgroundColor, bild: s.backgroundImage, pe: s.pointerEvents }; });
ok(an.oben > 44 && an.unten <= an.hor + 2 && an.bg === "rgba(0, 0, 0, 0)" && an.bild === "none" && an.pe === "none", `Anleitung als freier Text im Himmel (${JSON.stringify(an)})`);
// öffnen, ‹ zurück, wieder öffnen
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$('[data-reise-spiel="labyrinth"]'), 15000)), "Station antippen: das Labyrinth öffnet");
const z0 = await page.evaluate(() => window.__reiseSpiel.zustand());
ok(z0.runde === 0 && z0.runden === 1 && z0.C === 8 && z0.R === 10, `ein Labyrinth 8×10 (${z0.C}×${z0.R}, ${z0.runden} Runden)`);
await page.click("[data-reise-zurueck]");
ok(!!(await warteAuf(() => page.evaluate(() => !document.querySelector("[data-reise-spiel]") && window.__reiseBuehne?.zustand().phase === "warten"), 18000)), "‹ zurück: die Reise wartet wieder an der Station");
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$('[data-reise-spiel="labyrinth"]'), 15000)), "erneut geöffnet");
await sleep(400); await foto("reise594_labyrinth");

// Wischen (echte Maus): ein Wisch = ein Abschnitt, Halt an Abzweigung/Sackgasse/Ausgang
const wische = async (dx, dy) => { await page.mouse.move(195, 760); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(195 + dx * i / 10, 760 + dy * i / 10); await page.mouse.up(); await sleep(1300); };
let bewegt = 0, halt = true;
for (let k = 0; k < 5; k++) {   // immer in eine offene Richtung (das Labyrinth ist zufällig), möglichst nicht zurück; nicht durch einen Ausgang
  const v = await page.evaluate(() => ({ pos: window.__reiseSpiel.zustand().pos, offen: window.__reiseSpiel.offen() }));
  const o = v.offen.filter(([, dy]) => !(v.pos[0] === 0 && dy < 0)), [dx, dy] = o[k % o.length]; await wische(dx * 200, dy * 200);
  const n = await page.evaluate(() => { const z = window.__reiseSpiel.zustand(); return { pos: z.pos, fahrt: z.fahrt, grad: window.__reiseSpiel.grad(z.pos) }; });
  const weg = [n.pos[1] - v.pos[1], n.pos[0] - v.pos[0]]; if (weg.some(Boolean)) bewegt++;   // 603: nur geradeaus in die gewischte Richtung, Halt auch an Ecken
  if (n.fahrt || Math.sign(weg[0]) !== dx || Math.sign(weg[1]) !== dy) halt = false;
}
ok(bewegt === 5 && halt, `Wischen: jeder Wisch wirkt (${bewegt}/5), immer geradeaus in die gewischte Richtung`);

// falsche Ausgänge schließen sich (673: der erste ist frei, der zweite zählt als falsch), dann der richtige
const r0 = await page.evaluate(() => window.__reiseSpiel.zustand().richtig);
await page.evaluate(i => window.__reiseSpiel.gehe(i), (r0 + 1) % 3);
ok(!!(await warteAuf(() => page.evaluate(() => { const z = window.__reiseSpiel.zustand(); return z.zu.length === 1 && z.fehler === 1 && z.fahrt === 0 && z.pos[0] !== -1; }), 15000)), "falscher Ausgang: rot, schließt sich, Rakete zurück zur Abzweigung"); await sleep(400);
await page.evaluate(i => window.__reiseSpiel.gehe(i), (r0 + 2) % 3);
ok(!!(await warteAuf(() => page.evaluate(() => { const z = window.__reiseSpiel.zustand(); return z.zu.length === 2 && z.fahrt === 0 && z.pos[0] !== -1; }), 15000)), "zweiter falscher Ausgang ebenso"); await sleep(400);
for (const t0 = Date.now(); Date.now() - t0 < 60000;) {   // so lange zum richtigen Ausgang, bis alle Runden geschafft sind
  const z = await page.evaluate(() => window.__reiseSpiel.zustand()); if (z.ende) break;
  if (z.fahrt === 0 && z.pos[0] !== -1) await page.evaluate(() => window.__reiseSpiel.gehe(window.__reiseSpiel.zustand().richtig));
  await sleep(500);
}
const ze = await page.evaluate(() => window.__reiseSpiel.zustand());
ok(ze.ende && ze.runde === 1, "ein Labyrinth, eine Vokabel – geschafft");
await foto("reise594_geschafft");
// „Weiter“ auf dem Bildschirm (Leinwand)
const hoehe = await page.evaluate(() => document.querySelector("[data-reise-spiel] canvas").getBoundingClientRect().height);
await page.mouse.click(195, await warteAuf(() => page.evaluate(() => window.__reiseSpiel.zustand().knopf), 6000)); ok(hoehe > 0, "Schlussbild mit „Weiter“");
ok(!!(await warteAuf(() => page.evaluate(() => !document.querySelector("[data-reise-spiel]") && !!document.querySelector("[data-reise]")), 15000)), "„Weiter“: zurück in der Reise");
const r2 = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")));
ok(r2.idx === S + 1 && r2.start?.modus === "rueck", `weiter zum nächsten Planeten (idx ${r2.idx}, ${r2.start?.modus})`);
{ // 606: die Vokabel zählt (hier: zwei falsche Ausgänge -> eine Stufe zurück), die übrigen bleiben; die Sterne der Station steigen auf
  const vor = vorher.split("|"), nach = (await stand()).split("|"), anders = nach.map((x, i) => x !== vor[i] ? i : -1).filter(i => i >= 0), sc = x => JSON.parse(x)?.score ?? 0;
  ok(anders.length === 1 && sc(nach[anders[0]]) === sc(vor[anders[0]]) - 1, `zwei falsche Ausgänge: genau diese Vokabel geht eine Stufe zurück (${anders.map(i => vor[i] + " -> " + nach[i])})`);
  const eigene = r2.sterne.map((l, i) => l.includes(`spiel:${S}`) ? i : -1).filter(i => i >= 0); ok(eigene.length >= 1 && eigene.every(i => r2.unterwegs.includes(i)) && r2.erst[`spiel:${S}`] === "nachgeholt", `Sterne der Station fliegen auf (${eigene}), schwach nach dem Fehler`); }
ok(!!(await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000)), "Rakete wartet am nächsten Planeten");

// überspringen: Station zurücksetzen und neu laden
await page.evaluate(S => { const r = JSON.parse(localStorage.getItem("vokabel_reise587")); localStorage.setItem("vokabel_reise587", JSON.stringify({ ...r, idx: S, start: { modus: "warten", von: S - 1, nach: S } })); }, S);
await page.reload(); await sleep(900);
await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000);
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$('[data-reise-spiel="labyrinth"]'), 15000)), "nach Neuladen: Station wieder offen");
await page.click("[data-reise-spiel-ueberspringen]");
ok(!!(await warteAuf(() => page.evaluate(() => !document.querySelector("[data-reise-spiel]") && JSON.parse(localStorage.getItem("vokabel_reise587")).idx), 15000)) &&
  (await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")).idx)) === S + 1, "„überspringen ›“: weiter zum nächsten Planeten");

// 602: Wörter je Spiel in den Einstellungen wählen; die alte Einstellung „an“ steht auf 25
await warteAuf(() => page.$("[data-reise-zurueck]"), 15000); await page.click("[data-reise-zurueck]"); await sleep(600);
await einstUnter(page, "lernen", "lernregeln");
const wahl = () => page.evaluate(() => [...document.querySelectorAll('[data-lernregel="reiseSpiele"]')].map(b => b.dataset.lernregelWert + (b.classList.contains("aktiv") ? "*" : "")).join(","));
ok(await wahl() === "false,10,15,20,25*,30,40,50", `Wörter je Spiel wählbar (${await wahl()})`);
await page.click('[data-lernregel="reiseSpiele"][data-lernregel-wert="10"]'); await sleep(300); await foto("reise602_einstellung");
ok((await wahl()).includes("10*") && await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).lernRegeln.reiseSpiele) === 10, "auf 10 gestellt und gespeichert");

ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
