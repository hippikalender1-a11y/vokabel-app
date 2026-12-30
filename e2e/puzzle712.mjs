import puppeteer from "puppeteer-core";
import { menueShim, slotLaden } from "./hilfen.mjs";

// 712: Buchstaben gehen nicht mehr verloren, wenn sich zwei Finger überlappen (Kacheln und eigene Tastatur); die Felder des Worts sind auch leer sichtbar; ein falsches Wort
// bleibt kurz rot stehen; der letzte Buchstabe löst nicht versehentlich aus, was danach an derselben Stelle steht.
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 860, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(menueShim); page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = [["to receive", "empfangen; erhalten; bekommen"], ["to look forward to", "sich freuen auf"], ["neighbourhood", "Nachbarschaft"], ["take care of somebody", "sich kümmern"], ["well-known", "bekannt"], ["Mississippi", "Fluss"], ["international competition", "Wettbewerb"], ["see", "sehen"], ["was/were", "war"], ["to fall in love (with)", "sich verlieben"], ["to get; to receive", "bekommen"]];

const lade = async (einst, modus) => {
  await page.goto(URL);
  await page.evaluate((W, einst, modus) => {
    localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", ...einst }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Mix", sprache:"en", spalten: sp, naechste_id: 2,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Mix", sprache:"en" }]));
    const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
      quizInfoTypenSession:[], quizSpalteModus:{ E1: modus }, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g", name:"Mix", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  }, W, einst, modus);
  await page.reload(); await sleep(500);
  await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mix")).click()); await sleep(700); await slotLaden(page);
  await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
};


const SHOT = process.env.SHOT, foto = n => SHOT && page.screenshot({ path: `${SHOT}/p712_${n}.png` });
const cd = await page.createCDPSession(), touch = (type, l) => cd.send("Input.dispatchTouchEvent", { type, touchPoints: l.map(p => ({ x: p.x, y: p.y, id: p.id })) });
const einzeln = async p => { await touch("touchStart", [{ ...p, id: 1 }]); await sleep(30); await touch("touchEnd", []); await sleep(60); };
const paar = async (a, b) => { const A = { ...a, id: 1 }, B = { ...b, id: 2 }; await touch("touchStart", [A]); await sleep(40); await touch("touchStart", [A, B]); await sleep(25); await touch("touchEnd", [B]); await sleep(40); await touch("touchEnd", []); await sleep(60); };
const mitte = s => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, s), taste = z => mitte(`[data-tast="${z}"]`), feld = () => page.evaluate(() => document.querySelector("input.inp")?.value), kopf = () => page.evaluate(() => document.body.innerText.match(/\d+ \/ 11/)?.[0]);
const kacheln = () => page.evaluate(() => [...document.querySelectorAll("[data-puzzle-kachel]")].map(e => { const r = e.getBoundingClientRect(); return { z: e.innerText, frei: !e.disabled, x: r.x + r.width / 2, y: r.y + r.height / 2 }; })), gelegt = () => page.evaluate(() => [...document.querySelectorAll("[data-puzzle-wort] .puzzle-feld")].map(e => e.innerText).join("").replace(/\s/g, ""));
const lege = async wort => { for (const c of wort) await einzeln((await kacheln()).find(k => k.frei && k.z === c)); };
const loesung = () => page.evaluate(() => [...document.querySelectorAll(".quiz-frage-text")].some(e => /to receive/.test(e.innerText)));

await lade({ tastatur: "immer" }, "tippen"); for (const [a, b] of ["to", "re", "ce", "iv"]) await paar(await taste(a), await taste(b)); ok(await feld() === "toreceiv", `eigene Tastatur: zwei Daumen überlappend, kein Buchstabe fehlt (${await feld()})`);
await einzeln(await mitte("[data-tast-loeschen]")); await einzeln(await taste("v")); ok(await feld() === "toreceiv", "löschen und weiter tippen"); for (let i = 0; i < 8; i++) await einzeln(await mitte("[data-tast-loeschen]")); for (const z of ["t", "o"]) await einzeln(await taste(z)); await einzeln(await mitte("[data-tast-leer]")); for (const z of "receive") await einzeln(await taste(z)); await einzeln(await mitte("[data-tast-enter]")); await sleep(700); ok(await loesung() && await kopf() === "1 / 11", "Prüfen-Taste: Lösung bleibt stehen, nichts wird übersprungen");
await lade({ puzzleTastatur: false }, "puzzle"); { const b = await page.evaluate(() => [...document.querySelectorAll("[data-puzzle-wort] .puzzle-feld:not(.luecke-leer)")].map(e => e.getBoundingClientRect().width)); ok(b.length === 9 && b.every(x => x > 20), `Puzzle: die leeren Felder sind zu sehen (${b.map(Math.round).join(" ")})`); await foto("leer"); }
{ const k = await kacheln(); for (let i = 0; i < 6; i += 2) await paar(k[i], k[i + 1]); const g = await gelegt(); ok(g === k.slice(0, 6).map(x => x.z).join(""), `Kacheln: zwei Daumen überlappend, kein Buchstabe fehlt (${g})`); await foto("halb"); const w = g + k.slice(6).map(x => x.z).join(""); for (const x of k.slice(6)) await einzeln(x); await sleep(150);
  const rot = () => page.evaluate(() => [...document.querySelectorAll("[data-daneben]")].map(e => e.innerText).join("").replace(/\s/g, "")); ok(await rot() === w, `falsches Wort bleibt rot stehen (${await rot()})`); await foto("falsch"); await sleep(1600); ok(await rot() === "" && await gelegt() === "", "danach ist die Zeile wieder leer"); }
await lege("toreceiv"); await einzeln((await kacheln()).find(k => k.frei)); await sleep(700); ok(await loesung() && await kopf() === "1 / 11", "richtig gelegt: Lösung bleibt stehen, nichts wird übersprungen");
await lade({ puzzleTastatur: false }, "puzzle"); { let w = ""; for (let v = 0; v < 3; v++) { const k = await kacheln(); let l = k.map(x => x.z).join(""); const q = l === "toreceive" ? [...k].reverse() : k; w = q.map(x => x.z).join(""); for (const x of q) await einzeln(x); await sleep(200); } await sleep(400); const a = await page.evaluate(() => document.querySelector("[data-deine-antwort]")?.innerText.replace(/^Deine Antwort: /, "").replace(/\s/g, "")); ok(await loesung() && a === w, `nach dem dritten Versuch: unter der Lösung steht die eigene Antwort (${a})`); await foto("dritter"); }
await lade({}, "luecke"); { const b = await page.evaluate(() => [...document.querySelectorAll("[data-luecke-feld]")].map(e => e.getBoundingClientRect().width)); ok(b.length && b.every(x => x > 20), `Lücken sind zu sehen (${b.map(Math.round).join(" ")})`); await foto("luecke"); await page.type("[data-luecke-eingabe]", "x".repeat(b.length)); await sleep(150); ok(/x/.test(await page.evaluate(() => [...document.querySelectorAll("[data-daneben]")].map(e => e.innerText).join(""))), "Lücken: das falsche Wort bleibt kurz stehen"); }
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK"); await browser.close(); process.exit(fehler ? 1 : 0);
