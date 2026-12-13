import puppeteer from "puppeteer-core";

// 486: nach dem Übernehmen kurz hell (Bestätigen-Farbe, LEUCHT_MS), dann weich in den neuen Zustand überblenden (AUSBLEND_MS,
// Klasse .verblassen mit Übergang) – beide Oberflächen. 493: Nebula – Auswahlrahmen und Nummer in der Ordner-Farbe (Pfad-Knöpfe).
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run","--mute-audio"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rolle = r => page.evaluate(r => { const d = document.createElement("div"); d.style.color = `var(--${r})`; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }, r);

const lade = async ober => {
  await page.goto(URL);
  await page.evaluate(o => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const idx = [];
    for (const n of [1, 2]) {
      localStorage.setItem("vokabel_liste_l" + n, JSON.stringify({ id: "l" + n, name: "Unit " + n, sprache: "en", spalten: sp, naechste_id: 6, vokabeln: Array.from({ length: 5 }, (_, i) => ({ id: i + 1, E1: { wert: "w" + i, falsch: [] }, D1: { wert: "W" + i, falsch: [] } })) }));
      idx.push({ id: "l" + n, name: "Unit " + n, sprache: "en", platz: { z: n - 1, s: 0 } });
    }
    localStorage.setItem("vokabel_listen_index", JSON.stringify(idx));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", oberflaeche: o }));
  }, ober);
  await page.reload(); await sleep(900);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(600);
};

for (const ober of ["nebula", "klassisch"]) {
  await lade(ober);
  // 493: gewählte (geladene) Liste – Rahmen; Nummer erscheint bei der Mehrfachauswahl
  await page.evaluate(() => document.querySelector('[data-liste-id="l1"]')?.click()); await sleep(900);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(700);
  const ring = await page.evaluate(() => { const k = document.querySelector(".kachel-gewaehlt"); return k ? getComputedStyle(k).boxShadow : null; });
  const soll = await rolle(ober === "nebula" ? "ordner" : "bestaetigen");
  ok(ring && ring.includes(soll), `${ober}: Auswahlrahmen in der Rolle ${ober === "nebula" ? "Ordner (493)" : "Bestätigen (wie bisher)"} (${ring})`);
  const nr = await page.evaluate(() => { const d = document.createElement("span"); d.className = "auswahl-nr"; document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; });
  const sollNr = await page.evaluate(r => { const d = document.createElement("div"); d.style.backgroundColor = `var(--${r})`; document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; }, ober === "nebula" ? "ordner" : "bestaetigen");
  ok(nr === sollNr, `${ober}: Auswahl-Nummer in derselben Rolle (${nr})`);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(900);

  // 486: Reihenfolge wählen → leuchten, dann verblassen (mit Übergang), dann normal
  await page.evaluate(() => document.querySelector("[data-reihenfolge]")?.click()); await sleep(500);
  const verlauf = await page.evaluate(async () => {
    const opt = [...document.querySelectorAll(".toggle-opt")].find(b => !b.classList.contains("aktiv") && b.offsetParent);
    opt?.click();
    const out = [], t0 = performance.now();
    while (performance.now() - t0 < 1200) { const b = document.querySelector("[data-reihenfolge]");
      const k = b.classList.contains("leuchten") ? "L" : b.classList.contains("verblassen") ? "V" : "-";
      if (!out.length || out[out.length - 1].k !== k) out.push({ k, t: Math.round(performance.now() - t0), d: getComputedStyle(b).transitionDuration, sh: getComputedStyle(b).boxShadow });
      await new Promise(r => setTimeout(r, 20)); }
    return out;
  });
  const folge = verlauf.map(x => x.k).join("");
  const L = verlauf.find(x => x.k === "L"), V = verlauf.find(x => x.k === "V"), E = verlauf.slice(verlauf.indexOf(V) + 1).find(x => x.k === "-");
  ok(/^-?LV-$/.test(folge), `${ober}: erst hell, dann überblenden, dann normal (${folge})`);
  ok(L && V && E && V.t - L.t >= 90 && V.t - L.t <= 200 && E.t - V.t >= 110 && E.t - V.t <= 230, `${ober}: 496: hell ~0,125 s, Überblenden ~0,15 s (${L?.t} → ${V?.t} → ${E?.t})`);
  ok(V && /0\.15s/.test(V.d), `${ober}: beim Überblenden Übergang 0,15 s (${V?.d})`);
  ok(L && /400px inset/.test(L.sh) && !/^rgba\(0, 0, 0, 0\)/.test(L.sh), `${ober}: Leuchten als helle Fläche über dem Knopf (über Verläufen) + Schein (${L?.sh?.slice(0, 60)})`);
}

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
