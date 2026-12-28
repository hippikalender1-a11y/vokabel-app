/**
 * 696 „Satz finden“ als Fließtext: welche Wörter gemeinsam unterstrichen und ausgewählt werden. Besteht die Lösung aus mehreren Wörtern hintereinander
 * („give up“), sind auch andere Nachbarwörter zusammengefasst – sonst würde die gemeinsame Linie die Lösung verraten. Sonst steht jedes Wort für sich.
 * woerter: [{ text, ziel }] (satzFindenWoerter); saat = fest je Frage. Ergebnis: Listen von Nummern in der Reihenfolge des Satzes
 */
export function satzGruppen(woerter, saat = 1) {
  const n = woerter.length, ziele = woerter.map((w, i) => w.ziel ? i : -1).filter(i => i >= 0), a = ziele[0], b = ziele[ziele.length - 1];
  if (ziele.length < 2 || b - a !== ziele.length - 1) return woerter.map((_, i) => [i]);   // einteilig oder auseinandergerissen („pick … up“)
  let s = saat; for (const c of woerter.map(w => w.text).join(" ")) s = (s * 31 + c.charCodeAt(0)) % 2147483646; const zuf = () => (s = (s + 1) * 16807 % 2147483647) / 2147483647;
  const lang = ziele.length, ende = i => /[.,;:!?…]["”“]?$/.test(woerter[i].text);
  const teile = (von, bis) => {   // von … bis − 1 in Gruppen von 1 bis lang, möglichst mit einer von gleicher Länge; nie über ein Satzzeichen hinweg
    const l = []; let i = von, gross = false;
    while (i < bis) { const rest = bis - i; let g = Math.min(rest, !gross && rest >= lang && zuf() < .75 ? lang : 1 + Math.floor(zuf() * lang)); for (let k = 0; k < g - 1; k++) if (ende(i + k)) { g = k + 1; break; } if (g === lang) gross = true; l.push(Array.from({ length: g }, (_, k) => i + k)); i += g; }
    return l;
  };
  const vor = teile(0, a), nach = teile(b + 1, n), alle = [...vor, ziele, ...nach];
  if (n - lang >= 2 && !alle.some(g => g !== ziele && g.length > 1)) {   // mindestens eine zweite gemeinsame Linie
    const i = alle.findIndex((g, k) => g !== ziele && alle[k + 1] && alle[k + 1] !== ziele && !ende(g[g.length - 1])); if (i >= 0) alle.splice(i, 2, [...alle[i], ...alle[i + 1]]);
  }
  return alle;
}
