import puppeteer from "puppeteer-core";
import { neueEineSession, listenZu, listeWaehlen } from "./hilfen.mjs";

// Zeilen-Knöpfe im Quiz-Tab: aufgeklappt „✓ Bestätigen“ in eigener Farbe, gleiche Größe und Position, übrige Knöpfe der Zeile bleiben;
// Stufe aufklappbar; lang drücken auf „Start“: Anzahl je Runde (311)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const text = sel => page.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, " ").trim(), sel);
const farbe = sel => page.evaluate(s => getComputedStyle(document.querySelector(s)).backgroundColor, sel);
const sichtbar = sel => page.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);
const haken = sel => page.evaluate(s => getComputedStyle(document.querySelector(s), "::before").content, sel);

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const vokabeln = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, E1: { wert: `mot${i + 1}`, falsch: [] }, D1: { wert: `Wort${i + 1}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unité 1", sprache:"fr", spalten: sp, naechste_id: 7, vokabeln }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unité 1", sprache:"fr", platz:{z:0,s:0} }]));
});
await page.reload(); await sleep(700); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await neueEineSession(page);
await listeWaehlen(page, "Unité 1"); await sleep(300);
await listenZu(page);

const zu = await farbe("[data-reihenfolge]");
await page.click("[data-reihenfolge]"); await sleep(300);
const bestFarbe = await farbe("[data-reihenfolge]");
ok(await text("[data-reihenfolge]") === "Bestätigen" && bestFarbe !== zu && /✓/.test(await haken("[data-reihenfolge]")),
  `Reihenfolge offen: nur „✓ Bestätigen“ in eigener Farbe (${await text("[data-reihenfolge]")}, ${zu} → ${bestFarbe})`);
ok(await sichtbar("[data-abfragemodus]") && await sichtbar("[data-reihenfolge]"), "übrige Knöpfe der Zeile bleiben sichtbar");
ok(!(await sichtbar("[data-abfrageziel]")) && !(await sichtbar("[data-start-knopf]")), "Zeilen darunter ausgeblendet");
await page.click("[data-reihenfolge]"); await sleep(1300);   // nach dem kurzen Aufleuchten
ok(await text("[data-reihenfolge]") === "Zufällig" && await farbe("[data-reihenfolge]") === zu && await sichtbar("[data-abfragemodus]"),
  "„Bestätigen“ klappt zu: wieder der volle Text, alte Farbe, alle Knöpfe da");
await page.click("[data-abfrageziel]"); await sleep(300);
ok(await text("[data-abfrageziel]") === "Bestätigen" && await farbe("[data-abfrageziel]") === bestFarbe && await sichtbar("[data-langzeit]") && await sichtbar("[data-reihenfolge]"), `Abfrage-Ziel offen: „Bestätigen“, Langzeitgedächtnis und Zeile darüber bleiben (${await text("[data-abfrageziel]")})`);
await page.click("[data-abfrageziel]"); await sleep(300);
// 488: die Stufe steht jetzt in Einstellungen › Lernen – gleiches Verhalten: offen „Bestätigen“, Wahl übernimmt, klappt zu, Knopf leuchtet kurz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Einstellungen")).click()); await sleep(400);
await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="lernen"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(400);
const ST = '[data-einst-unter="stufe"]';
const stufeZu = await farbe(ST);
await page.click(ST); await sleep(300);
ok(/Bestätigen/.test(await text(ST)) && await page.$("[data-stufe-auswahl]"), `Einstellungen › Lernen: Stufe offen – „Bestätigen“ mit Leicht/Schwer darunter (${await text(ST)})`);
await page.click('[data-stufe-wahl="einfach"]');
// 496: kurzes Leuchten (LEUCHT_MS 125) – darauf warten statt nach fester Zeit nachzusehen
const leuchtete = await page.evaluate(async s => { const t0 = performance.now(); while (performance.now() - t0 < 700) { if (document.querySelector(s)?.classList.contains("leuchten")) return true; await new Promise(r => setTimeout(r, 10)); } return false; }, ST);
await sleep(300);
ok(await text(ST) === "Leicht" && !(await page.$("[data-stufe-auswahl]")), `andere Stufe antippen: übernommen und zu (${await text(ST)})`);
ok(leuchtete, "zugeklappt: Knopf leuchtet kurz");
await sleep(900);
ok(!(await page.evaluate(s => document.querySelector(s).classList.contains("leuchten"), ST)) && await farbe(ST) === stufeZu, "danach wieder die normale Farbe");
ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).modus) === "einfach", "Stufe Leicht gespeichert");
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Quiz")).click()); await sleep(500);
// Reihenfolge: Wahl antippen schließt
await page.click("[data-reihenfolge]"); await sleep(300);
await page.click('[data-reihenfolge-wahl="schlechteste"]'); await sleep(450);
ok(await text("[data-reihenfolge]") === "Schlechteste zuerst" && !(await page.$('[data-reihenfolge-wahl]')), `Reihenfolge „Schlechteste zuerst“ antippen: übernommen und zu (${await text("[data-reihenfolge]")})`);
// 139: aufgeklappt ist die aktuelle Wahl grün; neue Wahl bleibt 0,3 s sichtbar, dann zu
await page.click("[data-reihenfolge]"); await sleep(300);
const gruen = await page.evaluate(() => { const b = document.querySelector('[data-reihenfolge-wahl="schlechteste"]'); const d = document.createElement("div"); d.style.background = getComputedStyle(document.documentElement).getPropertyValue("--bestaetigen"); document.body.appendChild(d); const g = getComputedStyle(d).backgroundColor; d.remove(); return getComputedStyle(b).backgroundColor === g; });
ok(gruen, "139: aktuelle Wahl in der Auswahl-Farbe");
await page.evaluate(() => document.querySelector('[data-reihenfolge-wahl="listennr"]').click()); await new Promise(r => setTimeout(r, 120));
ok(await page.$('[data-reihenfolge-wahl="listennr"].aktiv'), "139: neue Wahl kurz sichtbar (noch offen)");
await new Promise(r => setTimeout(r, 400));
ok(!(await page.$("[data-reihenfolge-wahl]")) && await text("[data-reihenfolge]") === "Listenplatz", `… dann zu, Knopf „Listenplatz“ (${await text("[data-reihenfolge]")})`);
// Beschriftungen über den Knöpfen, gleich hohe Knöpfe
const labels = await page.evaluate(() => [...document.querySelectorAll(".quiz-zeile-label")].map(l => l.textContent).join("|"));
ok(/^(Zu lernen\|(Fällige|Fäll\.\/Gel\.)\|Heute\|)?\w+ – \w+\|Reihenfolge\|Wie oft\|\d+ % Langzeitgedächtnis/.test(labels), `492: ohne Raute – Beschriftungen, über „Art der Antwort“ die Sprachen Frage – Antwort (${labels})`);
const hoehe = s => page.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().height), s);
const zu1 = [await hoehe("[data-abfragemodus]"), await hoehe("[data-reihenfolge]"), await hoehe("[data-abfrageziel]"), await hoehe("[data-langzeit]")];
await page.click("[data-reihenfolge]"); await sleep(300);
const offen1 = await hoehe("[data-reihenfolge]");
ok(zu1.every(h => h === zu1[0]) && offen1 === zu1[0], `alle Knöpfe gleich hoch, Bestätigen auch (${zu1} / ${offen1})`);
await page.click("[data-reihenfolge]"); await sleep(300);
ok(!(await page.$("[data-start-fortschritt]")), "163: keine großen Kreise mehr im Quiz-Tab");

// 311: Start lang drücken → Anzahl je Runde (Alle · Je 5 … Je 50); der Knopf nennt sie („– Alle“ / „– Je 10“)
await page.evaluate(() => { const el = document.querySelector("[data-start-knopf]"); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 20, clientY: r.y + 10 })); }); await sleep(300);
const wahl = await page.evaluate(() => { const k = document.querySelector("[data-umfang-kasten]"), s = document.querySelector("[data-start-knopf]");
  return { n: [...document.querySelectorAll("[data-umfang-wahl]")].map(b => b.dataset.umfangWahl).join("|"), unter: !!k && k.getBoundingClientRect().top >= s.getBoundingClientRect().bottom, eckig: !!k && !document.querySelector("[data-info-aktion]") }; });
ok(wahl.n === "alle|5|10|15|20|25|30|40|50" && wahl.unter && wahl.eckig, `311/316: lang drücken auf „Start“: Kasten „Anzahl je Runde“ unter dem Start-Knopf (${JSON.stringify(wahl)})`);
// 322: Android meldet den langen Druck zusätzlich als Kontextmenü – der Kasten bleibt offen; „🎨 Farbe ändern“ rechts unten
await page.evaluate(() => { const el = document.querySelector("[data-start-knopf]"); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 20, clientY: r.y + 10 })); }); await sleep(300);
const k322 = await page.evaluate(() => { const k = document.querySelector("[data-umfang-kasten]"), f = document.querySelector("[data-umfang-farbe]"); if (!k || !f) return { kasten: !!k, farbe: !!f };
  const a = k.getBoundingClientRect(), b = f.getBoundingClientRect(); return { kasten: true, farbe: true, rechtsUnten: a.right - b.right < 40 && a.bottom - b.bottom < 40 }; });
ok(k322.kasten && k322.farbe && k322.rechtsUnten, `322: zweiter langer Druck lässt den Kasten offen, „🎨 Farbe ändern“ rechts unten (${JSON.stringify(k322)})`);
await page.click('[data-umfang-wahl="10"]'); await sleep(600);
const st = await page.evaluate(() => document.querySelector("[data-start-knopf] b")?.textContent);
ok(/– Je 10$/.test(st || "") && !(await page.$("[data-umfang-kasten]")), `316: gewählt – Kasten zu, Start „… – Je 10“ (${st})`);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
