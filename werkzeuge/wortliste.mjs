// 599: baut src/woerter/{en,fr,de}.js aus den eigenen Wortlisten A1–B2 (Ordner wortschatz/, nur lokal): alle Wörter, die beim Spiel
// „Flagge hissen“ gelten – Vokabeln, Formen und Wörter der Beispielsätze. Aufruf im Projektordner: node werkzeuge/wortliste.mjs
// Zeile: Wort|Artikel|Bedeutung (Artikel und Bedeutung dürfen fehlen)
import fs from "node:fs"; import path from "node:path";
import { grund, sammleWoerter } from "../src/reise/wortlegen.js";

const VORNE = { en: /^(to|the|an?)\s+(.+)$/i, fr: /^(les?|la|une?|des)\s+(.+)$|^(l')(.+)$/i, de: /^(der|die|das)\s+(.+)$/i };
const teile = (t, sprache) => String(t || "").replace(/\(.*?\)/g, " ").replace(/’/g, "'").split(/[;,/]/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean).map(x => { const m = x.match(VORNE[sprache]); return m ? { art: m[1] || m[3], wort: (m[2] || m[4]).trim() } : { art: "", wort: x }; }).filter(x => /^\p{L}{2,}$/u.test(x.wort));
const stufen = ["A1", "A2", "B1", "B2"], daten = { en: { vok: [], formen: [], saetze: [] }, fr: { vok: [], formen: [], saetze: [] }, de: { vok: [], formen: [], saetze: [] } };
for (const [sprache, wurzel] of [["en", "wortschatz"], ["fr", "wortschatz/franzoesisch"]]) for (const st of stufen) for (const f of fs.readdirSync(path.join(wurzel, st))) {
  const p = path.join(wurzel, st, f), d = daten[sprache];
  if (/_saetze\.txt$/.test(f)) for (const z of fs.readFileSync(p, "utf8").split(/\r?\n/)) { const [, s, u] = z.split("//"); if (s) d.saetze.push(s); if (u) daten.de.saetze.push(u); }
  else if (f.endsWith(".json") && !/alle/.test(f)) for (const li of [].concat(JSON.parse(fs.readFileSync(p, "utf8")))) for (const v of li.vokabeln || []) {
    const de = String(v.D1?.wert || "").replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").split(";")[0].trim(), frage = de.length > 28 ? de.split(",")[0].trim() : de;
    d.vok.push(...teile(v.E1?.wert, sprache).map(x => ({ ...x, frage }))); d.formen.push({ text: v.E2?.wert, frage }, { text: v.E1?.wert }); d.saetze.push(v.i1?.wert || ""); daten.de.saetze.push(v.i2?.wert || ""); daten.de.vok.push(...teile(v.D1?.wert, "de"));
  }
}
for (const [sprache, d] of Object.entries(daten)) {
  const da = new Set(), vok = d.vok.filter(v => { const g = grund(v.wort); if (da.has(g) || g.length > 9) return false; da.add(g); return true; }), rest = sammleWoerter({ sprache, vokabeln: vok, formen: d.formen, saetze: d.saetze });
  const zeilen = [...vok, ...rest].map(v => [v.wort, v.art || "", (v.frage || "").replace(/\|/g, "/")].join("|").replace(/\|+$/, ""));
  fs.writeFileSync(`src/woerter/${sprache}.js`, `// erzeugt von werkzeuge/wortliste.mjs – nicht von Hand ändern\nexport default ${JSON.stringify(zeilen.join("\n"))};\n`); console.log(sprache, "Vokabeln", vok.length, "dazu", rest.length, "KB", Math.round(fs.statSync(`src/woerter/${sprache}.js`).size / 1024), zeilen.slice(0, 3).join("  "), rest.slice(-4).map(x => x.wort).join(" "));
}
