// 599 Flagge hissen: welche Wörter gelten? Möglichst alle der Sprache – die eigenen Listen auf dem Gerät (Vokabeln, Formen, Beispielsätze) und dazu
// die mitgelieferte Liste A1–B2 (src/woerter, wird erst bei Bedarf geladen und liegt offline bereit).
import { ersteAlt, ohneHinweis } from "../quiz.jsx";
import { saetzeLaden } from "../saetze.js";
import { SK, lsGet } from "../speicher.js";
import { listeSprache } from "../sprache.js";
import { grund, sammleWoerter } from "../reise/wortlegen.js";
import { zerlegeWort } from "./spielstation.js";

const MITGELIEFERT = { en: () => import("../woerter/en.js"), fr: () => import("../woerter/fr.js"), de: () => import("../woerter/de.js") };
export const liesWortliste = text => String(text || "").split("\n").filter(Boolean).map(z => { const [wort, art = "", frage = ""] = z.split("|"); return { wort, art, frage }; });
const wert = (v, t) => String(v?.[t]?.wert || "").trim();

/** Aus den Listen des Geräts: { eigen: [{ wort, art, frage }], formen, saetze } in der gesuchten Sprache */
export function ausListen(listen, sprache) {
  const eigen = [], formen = [], saetze = [], fremd = sprache !== "de", hin = fremd ? ["E1", "E2", "E3"] : ["D1", "D2"], her = fremd ? "D1" : "E1", info = fremd ? "i1" : "i2";
  for (const l of listen) for (const v of l?.vokabeln || []) {
    const z = zerlegeWort(wert(v, hin[0]), sprache), frage = ohneHinweis(ersteAlt(wert(v, her))); if (z && frage) eigen.push({ ...z, frage });
    for (const t of hin) if (wert(v, t)) formen.push({ text: wert(v, t), frage: t === hin[0] && !z ? "" : frage });
    if (/beispiel|satz|sätze|example/i.test(l.spalten?.[info]?.name || "")) saetze.push(wert(v, info));
  }
  return { eigen, formen, saetze };
}
/** Inhalt fürs Spiel: Wörter der Planeten davor zuerst (auf ihnen falsch beantwortete besonders), dann alle eigenen; gelten darf alles */
export async function flaggeInhalt(vorrat, erst = {}) {
  const sprache = vorrat.find(e => e.wort)?.sprache || "en", index = (lsGet(SK.listenIndex, []) || []).filter(l => sprache === "de" || listeSprache(l) === sprache);
  const a = ausListen(index.map(l => lsGet(SK.liste(l.id))), sprache), db = await Promise.all(index.map(l => saetzeLaden(l.id)));
  for (const x of db) for (const l of Object.values(x)) for (const s of l || []) { const t = sprache === "de" ? s.u : s.s; if (t) a.saetze.push(t); }
  let liste = []; try { liste = liesWortliste((await MITGELIEFERT[sprache]?.())?.default); } catch { /* ohne Netz und noch nicht geladen: dann nur die eigenen */ }
  const tag = vorrat.filter(e => e.wort).map(e => ({ key: e.key, wort: e.wort, art: e.art, frage: e.f, bedarf: true, not: erst[e.key] === "falsch" || erst[e.key] === "nachgeholt" })), da = new Set(tag.map(v => grund(v.wort)));
  const eigen = a.eigen.filter(v => { const g = grund(v.wort); if (da.has(g)) return false; da.add(g); return true; }), vokabeln = [...tag, ...eigen];
  if (vokabeln.length < 40) vokabeln.push(...liste.filter(v => v.frage && !da.has(grund(v.wort))).slice(0, 400));   // sehr kleine Listen: sonst gäbe es zu wenig zu legen
  return { vokabeln, erlaubt: [...sammleWoerter({ sprache, vokabeln, formen: a.formen, saetze: a.saetze }), ...liste] };
}
