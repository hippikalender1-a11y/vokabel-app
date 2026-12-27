// 587 Reise: Sternbild des Tages. Das Bild (selbst gemalt oder die Überraschungs-Katze) wird zu Sternen und Linien vereinfacht;
// jeder Stern gehört zu einem oder mehreren Wörtern des Tages. Ein Stern leuchtet hell, wenn seine Wörter auf Anhieb gewusst
// wurden, und bleibt offen (gestrichelter Kreis), wenn eines beim ersten Mal falsch war – auch wenn es später nachgeholt wurde (689, Wunsch des Nutzers: Fehler
// bleiben sichtbar; schließen lässt sich die Lücke im Sternenhimmel). Schwach leuchten nur noch Sterne einer Spielstation, die nicht gut lief.
// Rein rechnend (ohne Canvas) – getestet in sterne.test.js.

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rad = d => d * Math.PI / 180;

export const MAX_STERNE = 80;
export const STUFE_K = [1, 1.5, 2.1, 2.9, 3.9];   // Größe der Sterne (Stufe 1–5; 4 und 5 nur noch in Überraschungsbildern und älteren eigenen Bildern)
export const MAL_STUFEN = 3;   // 688: so viele Größen gibt es beim Zeichnen
export const STERN_STANDARD = { sternabst: 30, kruemmung: 35 };   // Abstand auf geraden Linien (% der Bildgröße), Richtungsänderung je Stern (Grad)

// Überraschung: die Katze (Himmelskoordinaten, Bild etwa 216 × 200)
export const KATZE = {
  name: "Die Katze",
  S: [[52, 22], [148, 22], [182, 112], [100, 124], [80, 188], [120, 188], [78, 46], [122, 46], [38, 84], [162, 84], [62, 116], [138, 116], [150, 170], [178, 150], [72, 80], [128, 80]],
  L: [[0, 6], [6, 7], [7, 1], [0, 8], [8, 10], [10, 3], [3, 11], [11, 9], [9, 1], [10, 4], [11, 12], [12, 5], [4, 5], [12, 13], [13, 2], [14, 15]],
};

export function zufall(saat) { let s = (Math.abs(Math.floor(saat)) % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

/**
 * Zeichnung -> Sterne und Linien. teile: [{ art: "strich", pts: [[x, y]…], k }] oder [{ art: "punkt", x, y, stufe, k }] (k = Zoom beim Zeichnen)
 * oder (592) [{ art: "netz", pkt: [[x, y]…], lin: [[a, b]…], stufe: [..] }] – ein schon vereinfachtes, von Hand bearbeitetes Bild: bleibt, wie es ist.
 * Strichenden rasten an nahe Punkte ein; entlang jeder Linie zählen Länge (1 Stern je ABST) und Krümmung (1 Stern je WINK),
 * Ecken, Enden, Abzweige und angetippte Sterne bleiben. Ergebnis { pkt, lin, stufe } oder null.
 */
export function vereinfache(liste, opt = {}) {
  const o = { ...STERN_STANDARD, ...opt };
  const P = [], wurzel = [], vonStrich = [], idx = [], kanten = [], fest = [], stufe = [], zk = [];
  liste.forEach((t, k) => {
    const z = t.k || 1;
    if (t.art === "punkt") { P.push([t.x, t.y]); zk.push(z); wurzel.push(P.length - 1); vonStrich.push(-1 - k); idx.push(0); fest.push(true); stufe.push(t.stufe || 1); return; }
    if (t.art === "netz") {   // 592: jeder Punkt fest, Linien direkt
      const b = P.length;
      (t.pkt || []).forEach(([x, y], j) => { P.push([x, y]); zk.push(z); wurzel.push(P.length - 1); vonStrich.push(-1 - k); idx.push(j); fest.push(true); stufe.push(t.stufe?.[j] || 1); });
      for (const [a, c] of t.lin || []) if (a !== c && t.pkt[a] && t.pkt[c]) kanten.push([b + a, b + c]);
      return;
    }
    const st = t.pts || [], meine = []; let letzt = null;
    st.forEach((p, j) => {
      if (letzt && Math.hypot(p[0] - letzt[0], p[1] - letzt[1]) < 4 / z && j < st.length - 1) return;
      if (letzt && Math.hypot(p[0] - letzt[0], p[1] - letzt[1]) < 1 / z) return;
      P.push([p[0], p[1]]); zk.push(z); wurzel.push(P.length - 1); vonStrich.push(k); idx.push(meine.length); fest.push(false); stufe.push(1);
      if (meine.length) kanten.push([meine[meine.length - 1], P.length - 1]); meine.push(P.length - 1); letzt = p;
    });
  });
  if (!P.length) return null;
  const finde = i => wurzel[i] === i ? i : (wurzel[i] = finde(wurzel[i]));
  const eingerastet = new Set();   // jedes Strichende rastet nur einmal ein
  for (let i = 0; i < P.length; i++) {
    if (fest[i]) continue;
    const ende = i === 0 || vonStrich[i - 1] !== vonStrich[i] || i === P.length - 1 || vonStrich[i + 1] !== vonStrich[i];
    if (!ende || eingerastet.has(finde(i))) continue;
    let best = -1, bd = 16 / zk[i];
    for (let j = 0; j < P.length; j++) {
      if (finde(j) === finde(i)) continue;
      if (vonStrich[j] === vonStrich[i] && Math.abs(idx[j] - idx[i]) < 8) continue;
      const d = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) - (fest[j] ? 6 / zk[i] : 0);
      if (d < bd) { bd = d; best = j; }
    }
    if (best >= 0) { const z = finde(best); wurzel[finde(i)] = z; eingerastet.add(z); }
  }
  const nb = P.map(() => new Set()), lebt = P.map((_, i) => finde(i) === i);
  for (const [a0, b0] of kanten) { const a = finde(a0), b = finde(b0); if (a !== b) { nb[a].add(b); nb[b].add(a); } }
  const lp = P.filter((_, i) => lebt[i]);
  const gr = Math.max(Math.max(...lp.map(q => q[0])) - Math.min(...lp.map(q => q[0])), Math.max(...lp.map(q => q[1])) - Math.min(...lp.map(q => q[1])));
  const MIN = Math.max(3, Math.min(gr * .06, gr * o.sternabst / 100 * .5));
  const flaeche = (a, i, b) => Math.abs((P[a][0] - P[i][0]) * (P[b][1] - P[i][1]) - (P[b][0] - P[i][0]) * (P[a][1] - P[i][1]));
  let zahl;
  const verschmelze = (bleibt, weg) => { for (const k of nb[weg]) { nb[k].delete(weg); if (k !== bleibt) { nb[k].add(bleibt); nb[bleibt].add(k); } } nb[weg].clear(); lebt[weg] = false; zahl--; };
  const ABST = Math.max(6, gr * o.sternabst / 100), WINK = rad(o.kruemmung), FW = 3;
  const kante = (a, b) => a < b ? a + "_" + b : b + "_" + a, halt = new Set(), besucht = new Set(), ketten = [];
  for (let i = 0; i < P.length; i++) if (lebt[i] && (fest[i] || nb[i].size !== 2)) halt.add(i);
  const lauf = (a, b) => {
    const k = [a, b]; besucht.add(kante(a, b)); let vor = a, cur = b;
    while (!halt.has(cur)) { const nx = [...nb[cur]].find(x => x !== vor); if (nx === undefined || besucht.has(kante(cur, nx))) break; besucht.add(kante(cur, nx)); k.push(nx); vor = cur; cur = nx; }
    return k;
  };
  for (const h of [...halt]) for (const n of nb[h]) if (!besucht.has(kante(h, n))) ketten.push(lauf(h, n));
  for (let i = 0; i < P.length; i++) if (lebt[i] && nb[i].size === 2 && ![...nb[i]].some(n => besucht.has(kante(i, n)))) { halt.add(i); ketten.push(lauf(i, [...nb[i]][0])); }   // geschlossene Ringe
  const winkel = (u, v) => Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
  const auswahl = f => {
    const neuK = [];
    for (const k of ketten) {
      const pt = k.map(i => P[i]), n = pt.length;
      const dreh = pt.map((_, j) => j === 0 || j === n - 1 ? 0 :
        winkel([pt[j][0] - pt[Math.max(0, j - FW)][0], pt[j][1] - pt[Math.max(0, j - FW)][1]], [pt[Math.min(n - 1, j + FW)][0] - pt[j][0], pt[Math.min(n - 1, j + FW)][1] - pt[j][1]]));
      const ecke = [0];
      for (let j = 1; j < n - 1; j++) if (dreh[j] > rad(55) && dreh.slice(Math.max(1, j - FW), Math.min(n - 1, j + FW + 1)).every(d => d <= dreh[j]) && j - ecke[ecke.length - 1] > FW) ecke.push(j);
      if (n - 1 - ecke[ecke.length - 1] <= FW && ecke.length > 1) ecke.pop();
      ecke.push(n - 1);
      const wahl = [0];
      for (let e = 0; e < ecke.length - 1; e++) {
        const s0 = ecke[e], s1 = ecke[e + 1], c = [0];
        // Richtung aus geglätteter Linie, damit Fingerzittern nicht als Krümmung zählt
        let sm = pt.slice(s0, s1 + 1);
        for (let d = 0; d < 2; d++) sm = sm.map((_, j) => { let x = 0, y = 0, n2 = 0; for (let q = Math.max(0, j - 4); q <= Math.min(sm.length - 1, j + 4); q++) { x += sm[q][0]; y += sm[q][1]; n2++; } return [x / n2, y / n2]; });
        const rich = j => { const a = sm[Math.max(0, j - s0 - FW)], b = sm[Math.min(s1 - s0, j - s0 + FW)]; return [b[0] - a[0], b[1] - a[1]]; };
        for (let j = s0 + 1; j <= s1; j++) c.push(c[c.length - 1] + f * (Math.hypot(pt[j][0] - pt[j - 1][0], pt[j][1] - pt[j - 1][1]) / ABST + winkel(rich(j - 1), rich(j)) / WINK));
        const C = c[c.length - 1], m = Math.max(0, Math.round(C) - 1); let letzt = s0;
        for (let q = 1; q <= m; q++) {
          const ziel = q * C / (m + 1); let best = -1, bd = Infinity;
          for (let j = letzt + 1; j < s1; j++) { const d = Math.abs(c[j - s0] - ziel); if (d < bd) { bd = d; best = j; } }
          if (best > letzt) { wahl.push(best); letzt = best; }
        }
        wahl.push(s1);
      }
      neuK.push(wahl.map(j => k[j]));
    }
    return neuK;
  };
  let gewaehlt = auswahl(1);
  for (let f = .8; new Set([...halt, ...gewaehlt.flat()]).size > MAX_STERNE && f > .05; f *= .8) gewaehlt = auswahl(f);
  for (let i = 0; i < P.length; i++) { nb[i].clear(); lebt[i] = false; }
  for (const h of halt) lebt[h] = true;
  for (const w of gewaehlt) { w.forEach(i => lebt[i] = true); for (let j = 1; j < w.length; j++) if (w[j] !== w[j - 1]) { nb[w[j]].add(w[j - 1]); nb[w[j - 1]].add(w[j]); } }
  zahl = lebt.filter(Boolean).length;
  // zu dicht liegende Sterne verschmelzen (notfalls bis zur Obergrenze); Ecke/Abzweig/Ende/angetippter Stern bleibt an seinem Platz
  const wert = i => fest[i] ? 1e15 : nb[i].size === 2 ? flaeche([...nb[i]][0], i, [...nb[i]][1]) : nb[i].size === 1 ? 1e9 : 1e12;
  for (;;) {
    let pa = -1, pb = -1, pd = Infinity;
    for (let i = 0; i < P.length; i++) if (lebt[i]) for (let j = i + 1; j < P.length; j++) if (lebt[j] && !(fest[i] && fest[j])) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < pd) { pd = d; pa = i; pb = j; } }
    if (pa < 0 || (pd >= MIN && zahl <= MAX_STERNE)) break;
    if (wert(pb) > wert(pa)) [pa, pb] = [pb, pa];
    verschmelze(pa, pb);
  }
  const neu = new Map(); P.forEach((p, i) => { if (lebt[i]) neu.set(i, neu.size); });
  const pkt = [...neu.keys()].map(i => P[i]), st = [...neu.keys()].map(i => stufe[i]), lin = [];
  for (const [i, a] of neu) for (const j of nb[i]) if (neu.has(j) && j > i) lin.push([a, neu.get(j)]);
  return { pkt, lin, stufe: st };
}

/** 592: Stern aus dem Netz nehmen; lag er mitten in einer Linie (2 Nachbarn), läuft die Linie direkt weiter */
export function ohneStern(n, i) {
  const nach = [...new Set(n.lin.filter(l => l.includes(i)).map(([a, b]) => a === i ? b : a))];
  const lin = n.lin.filter(l => !l.includes(i));
  if (nach.length === 2 && !lin.some(([a, b]) => (a === nach[0] && b === nach[1]) || (a === nach[1] && b === nach[0]))) lin.push([nach[0], nach[1]]);
  const neu = j => j > i ? j - 1 : j;
  return { ...n, pkt: n.pkt.filter((_, j) => j !== i), stufe: n.stufe.filter((_, j) => j !== i), lin: lin.map(([a, b]) => [neu(a), neu(b)]) };
}
/** 592: Stern p in die Linie a–b einfügen – die Linie läuft durch ihn */
export function sternInLinie(n, a, b, p) {
  const neu = n.pkt.length, lin = n.lin.filter(([u, v]) => !((u === a && v === b) || (u === b && v === a)));
  return { ...n, pkt: [...n.pkt, p], stufe: [...n.stufe, 1], lin: [...lin, [a, neu], [neu, b]] };
}

/** Bildschirm-Punkte -> Himmelskoordinaten (Seitenverhältnis bleibt, Bild füllt etwa die Fläche der Katze) */
export function inHimmel(pkt) {
  const xs = pkt.map(p => p[0]), ys = pkt.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sk = Math.min(130 / Math.max(1, x1 - x0), 128 / Math.max(1, y1 - y0), 3), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return pkt.map(([x, y]) => [Math.round((108 + (x - cx) * sk / .82) * 10) / 10, Math.round((105 + (y - cy) * sk / .74) * 10) / 10]);
}
/** Lage eines Sterns am Himmel der Bühne (virtuelle Breite 390) */
export const himmelPos = (s, k = 1, dy = 0, cx = 195) => [cx + (s[0] - 108) * .82 * k, 96 + dy + s[1] * .74 * k];

/** Bild für den Tag: eigen (aus den gemalten Teilen) oder die Katze */
export function bildAus(teile, opt) {
  if (!teile?.length) return { name: KATZE.name, S: KATZE.S.map(p => [...p]), L: KATZE.L.map(l => [...l]), GR: KATZE.S.map(() => 1), eigen: false };
  const v = vereinfache(teile, opt);
  if (!v) return bildAus(null);
  return { name: "Dein Bild", S: inHimmel(v.pkt), L: v.lin, GR: v.stufe.map(k => STUFE_K[k - 1] || 1), eigen: true };
}

/**
 * Sterne auf die Wörter verteilen: die Wörter (in der Reihenfolge der Strecke) werden gleichmäßig auf die Sterne gelegt –
 * mehr Wörter als Sterne: ein Stern trägt mehrere Wörter; weniger: ein Wort trägt mehrere Sterne. Die Sterne werden
 * zufällig (fest je Tag) zugeordnet, damit sich das Bild verteilt aufbaut. Ergebnis: je Stern die Liste seiner Wörter.
 */
export function verteileSterne(keys, n, saat = 1) {
  if (!n) return [];
  const zuf = zufall(saat), ord = Array.from({ length: n }, (_, i) => [zuf(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const K = keys.length, je = Array.from({ length: n }, () => []);
  if (!K) return je;
  ord.forEach((stern, j) => {
    if (K >= n) for (let q = Math.floor(j * K / n); q < Math.floor((j + 1) * K / n); q++) je[stern].push(keys[q]);
    else je[stern].push(keys[Math.floor(j * K / n)]);
  });
  return je;
}

/** 606: Kennung einer Spielstation (Nummer des Abschnitts) – steht in den Sternen wie ein Wort und in „erst“ mit ihrem Ergebnis */
export const spielKey = i => `spiel:${i}`;
/**
 * Sterne auf Wörter und Spielstationen verteilen: je Station zwei Sterne (kleine Bilder einer, zusammen höchstens ein Drittel), der Rest wie bisher
 * auf die Wörter. stationen = Nummern der Spiel-Abschnitte
 */
export function verteileReise(keys, stationen, n, saat = 1) {
  const je = Math.min(n >= 12 ? 2 : 1, stationen.length ? Math.floor(n / 3 / stationen.length) : 0), m = je * stationen.length;
  if (!m || !keys.length) return verteileSterne(keys, n, saat);
  const zuf = zufall(saat + 17), ord = Array.from({ length: n }, (_, i) => [zuf(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), erg = Array.from({ length: n }, () => []);
  stationen.forEach((st, k) => { for (let q = 0; q < je; q++) erg[ord[k * je + q]] = [spielKey(st)]; });
  const rest = ord.slice(m).sort((a, b) => a - b); verteileSterne(keys, rest.length, saat).forEach((l, i) => { erg[rest[i]] = l; });
  return erg;
}

/** Stand eines Wortes: "hell" (auf Anhieb / im Minispiel gewusst), "schwach" (Spielstation lief nicht gut), "offen" (beim ersten Mal falsch, auch wenn nachgeholt / im Minispiel falsch), null (noch nicht entschieden) */
export function wortZustand(reise, key) {
  const e = reise?.erst?.[key];
  if (e === "richtig") return "hell";
  if (e === "nachgeholt" && String(key).startsWith("spiel:")) return "schwach";
  if (e === "nachgeholt" || e === "falsch") return "offen";
  if ((reise?.ruht || []).includes(key)) return "offen";
  const m = reise?.mini?.[key];
  if (m === true) return "hell";
  if (m === false) return "offen";
  return null;
}
/** Stand je Stern; ende = Tag vorbei (Unentschiedenes zählt als offen) */
export function sternZustaende(reise, ende = false) {
  return (reise?.sterne || []).map(keys => {
    if (!keys.length) return ende ? "hell" : null;
    const z = keys.map(k => wortZustand(reise, k) ?? (ende ? "offen" : null));
    if (z.includes(null)) return null;
    return z.includes("offen") ? "offen" : z.includes("schwach") ? "schwach" : "hell";
  });
}

/** Linienaufbau am Tagesziel: Breitensuche ab dem Stern nahe der Mitte; getrennte Teile beginnen bei ihrem mittigsten Stern */
export function linienTiefe(S, L) {
  if (!S.length) return { mitte: -1, tiefe: [] };
  const mx = S.reduce((a, s) => a + s[0], 0) / S.length, my = S.reduce((a, s) => a + s[1], 0) / S.length;
  const naechster = d => S.map((s, i) => [d[i] === Infinity ? Math.hypot(s[0] - mx, s[1] - my) : Infinity, i]).sort((a, b) => a[0] - b[0])[0];
  const d = S.map(() => Infinity), mitte = naechster(d)[1];
  let st = mitte;
  while (st >= 0) {
    d[st] = 0; const q = [st];
    while (q.length) { const a = q.shift(); for (const [u, v] of L) for (const [p, r] of [[u, v], [v, u]]) if (p === a && d[r] === Infinity) { d[r] = d[a] + 1; q.push(r); } }
    const n = naechster(d); st = n[0] === Infinity ? -1 : n[1];
  }
  return { mitte, tiefe: d };
}
export { clamp };
