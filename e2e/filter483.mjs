import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 483: Nebula – Kopf und Filter in EINEM Kasten (Entwurf „C2 klein, Filter etwas schmaler“): Kopf als Feld oben, Filter klein und eingerückt;
// Zustände an (Verlauf + Leuchten) / aus (flach) / gesperrt (flach, Titel und Wert in der Symbolfarbe); „159/196“ mit kleinem Nenner;
// beim Scrollen gleiten die Filter unter den Kopf, ganz darunter schließt der Kasten unten (data-filter-eingefahren);
// Zeile Lern-Modus / Abfrageart / Reihenfolge in einer Farbe; Langzeit aus flach. Klassisch: nichts davon.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lade = async (neb, breite) => {
  await page.setViewport({ width: breite, height: 844 });
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const vok = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, E1: { wert: "word " + i, falsch: [] }, D1: { wert: "Wort " + i, falsch: [] },
      ...(i < 10 ? {} : i < 24 ? { fortschritt: { score: 1 } } : { fortschritt: { score: 4 } }) }));
    localStorage.setItem("vokabel_liste_l_u3", JSON.stringify({ id: "l_u3", name: "Englisch Unit 3", sprache: "en", spalten: sp, naechste_id: 41, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_u3", name: "Englisch Unit 3", sprache: "en", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Quiz"))?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-liste-id="l_u3"]')?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(900);
  await page.evaluate(() => { document.body.style.minHeight = "3000px"; });
};
const stil = (sel, eig, pseudo = null) => page.evaluate((s, e, p) => { const el = document.querySelector(s); return el ? getComputedStyle(el, p)[e] : null; }, sel, eig, pseudo);
const rect = sel => page.evaluate(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height } : null; }, sel);

await page.goto(URL);
for (const breite of [390, 360]) {
  await lade(true, breite);
  console.log(`  — Nebula ${breite} px`);
  // Kasten: oberer Teil am Kopf, unterer an der Filterzeile, gleiche Fläche
  const oben = await stil(".slot-kopf", "backgroundColor", "::after"), unten = await stil("[data-schalter-zeile]", "backgroundColor", "::before");
  ok(oben && oben === unten && oben !== "rgba(0, 0, 0, 0)", `ein Kasten um Kopf und Filter (gleiche Fläche oben/unten: ${oben})`);
  ok(await stil(".slot-kopf", "borderBottomColor", "::after") === "rgba(0, 0, 0, 0)" && await stil("[data-schalter-zeile]", "borderTopStyle", "::before") === "none", "in Ruhe: keine Kante zwischen Kopf und Filtern");
  // Filter schmaler als der Kopf
  const kachel = await rect(".slot-kopf-kachel"), z = await page.evaluate(() => [...document.querySelectorAll("[data-schalter]")].map(b => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, h: r.height }; }));
  ok(z.length === 3 && z[0].l - kachel.l >= 6 && kachel.r - z[2].r >= 6, `Filterzeile je Seite eingerückt (${Math.round(z[0].l - kachel.l)} / ${Math.round(kachel.r - z[2].r)} px)`);
  ok(z.every(f => f.h >= 44 && f.h <= 56) && kachel.h > z[0].h, `Filter kleiner als der Kopf (${z.map(f => Math.round(f.h)).join("/")} < ${Math.round(kachel.h)})`);
  // Titel links oben, Wert zentriert, nichts abgeschnitten
  const lay = await page.evaluate(() => [...document.querySelectorAll("[data-schalter-zeile] .quiz-zeile-zelle")].map(c => {
    const b = c.querySelector("[data-schalter]"), l = c.querySelector(".quiz-zeile-label"), w = b.querySelector(".schalter-wert");
    const rb = b.getBoundingClientRect(), rl = l.getBoundingClientRect();
    return { links: rl.left - rb.left < 14, oben: rl.top - rb.top < 10, wert: !!w, ab: (w?.scrollWidth || 0) > (w?.clientWidth || 0) + 1 || b.scrollWidth > b.clientWidth + 1, ta: getComputedStyle(l).textAlign }; }));
  ok(lay.every(x => x.links && x.oben && x.ta === "left" && x.wert && !x.ab), `Titel links oben, Wert vorhanden, nichts abgeschnitten (${JSON.stringify(lay)})`);
  ok(await page.evaluate(() => { const s = document.querySelector('[data-schalter="faellig"] .schalter-wert small'); return !!s && s.textContent.startsWith("/") && parseFloat(getComputedStyle(s).fontSize) < parseFloat(getComputedStyle(s.parentElement).fontSize); }),
    "Fäll./Gel.: Nenner („/16“) kleiner");
  // Zustände: Zu lernen an, Fäll./Gel. aus (aktivierbar), Heute gesperrt
  const zust = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-schalter]")].map(b => {
    const c = getComputedStyle(b), l = getComputedStyle(b.closest(".quiz-zeile-zelle").querySelector(".quiz-zeile-label")), s = getComputedStyle(b.querySelector("svg.nsym"));
    return [b.dataset.schalter, { an: b.classList.contains("an"), gesperrt: b.hasAttribute("data-gesperrt"), schatten: c.boxShadow, bild: c.backgroundImage, rand: c.borderTopColor, farbe: c.color, titel: l.color, sym: s.color }]; })));
  ok(zust.grund.an && zust.grund.bild.includes("gradient") && zust.grund.schatten !== "none", "an: Verlauf und Leuchten");
  ok(!zust.faellig.an && !zust.faellig.gesperrt && zust.faellig.bild === "none" && zust.faellig.schatten === "none" && zust.faellig.farbe === "rgb(255, 255, 255)", "aus (aktivierbar): flach, Schrift weiß");
  ok(zust.heute.gesperrt && zust.heute.schatten === "none" && zust.heute.rand === "rgba(0, 0, 0, 0)" && zust.heute.farbe === zust.heute.sym && zust.heute.titel === zust.heute.sym && zust.heute.sym !== "rgb(255, 255, 255)",
    `gesperrt: flach ohne Rand, Titel und Wert in der Symbolfarbe (${zust.heute.sym})`);
  // Zeile 3 einheitlich, Langzeit aus flach
  const rand = sel => stil(sel, "borderTopColor");
  ok(await rand("[data-abfragemodus]") === await rand("[data-reihenfolge]"), "Abfrageart („Karte“) in derselben Farbe wie Reihenfolge");   // 488: Lern-Modus entfällt
  ok(await stil("[data-langzeit]", "boxShadow") === "none", "Langzeit aus: flach (ohne Leuchten)");
  // Scrollen: Filter gleiten unter den Kopf, der Kasten schließt
  const ein = () => page.evaluate(() => document.querySelector("[data-slot-kopf]").dataset.filterEingefahren);
  ok(await ein() !== "ja", "oben: Kasten offen (Filter sichtbar)");
  await page.evaluate(() => window.scrollTo(0, 30)); await sleep(300);
  const k1 = await rect("[data-slot-kopf]"), f1 = await rect("[data-schalter-zeile]");
  const vorne = await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]").getBoundingClientRect(); const el = document.elementFromPoint(k.left + k.width / 2, k.bottom - 3); return !!el?.closest("[data-slot-kopf]"); });
  ok(f1.t < k1.b && f1.b > k1.b && await ein() !== "ja" && vorne, "halb gescrollt: Filter gleiten unter den Kopf (Kopf liegt vorn), Kasten noch offen");
  await page.evaluate(() => window.scrollTo(0, 250)); await sleep(400);
  ok(await ein() === "ja" && await stil(".slot-kopf", "borderBottomColor", "::after") !== "rgba(0, 0, 0, 0)", "ganz eingefahren: Kasten schließt unten (Kante sichtbar)");
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(400);
  ok(await ein() !== "ja", "zurück oben: Kasten wieder offen");
}

await lade(false, 390);
console.log("  — Klassisch");
ok(await stil(".slot-kopf", "content", "::after") === "none" && await stil("[data-schalter-zeile]", "content", "::before") === "none", "Klassisch: kein Kasten");
ok(!(await page.$(".schalter-wert")), "Klassisch: Werte unverändert (ohne Nebula-Aufbau)");

await page.evaluate(() => localStorage.clear());
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
