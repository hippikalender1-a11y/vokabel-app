import { useEffect, useRef, useState } from "react";
import { baueMaler } from "../welt/maler.js";
import { THEMEN } from "../welt/themen.js";
import { bauplan, flugLage, lage, sichtbar } from "../welt/welt.js";
import { Rund } from "./Knoepfe.jsx";

// 698 Versuch (nur Testversion, in der Spielhalle, Direktlink #spiel=welten): Dreht sich eine kleine Welt am Handy flüssig? Mit dem Finger drehen, Wörterzahl einstellen,
// andere Welten ansehen. Unten steht gemessen, wie viele Bilder je Sekunde das Gerät schafft und wie lange der Aufbau dauert.
const NAMEN = { wiese: "Wiese", winter: "Winter", wueste: "Wüste", vulkan: "Vulkan", meer: "Meer", mond: "Mondstation", zauber: "Zauberwald", bonbon: "Bonbon", hightech: "Hightech", kolonie: "Raumkolonie", stadt: "Stadt", katzen: "Katzenland" };
const T = Object.keys(THEMEN), TON = [0, 0, 45, 90, 130, 200, -60], wuerfle = vorher => { let t; do t = T[Math.floor(Math.random() * T.length)]; while (t === vorher); return { thema: t, saat: 1 + Math.floor(Math.random() * 9999), ton: TON[Math.floor(Math.random() * TON.length)] }; };
const ZIEL = 100, radius = n => n <= 200 ? Math.max(.22, Math.pow(n / 200, .42)) : 1 + .08 * Math.min(1, (n - 200) / 400);
const WEIT = 2.15, NACHT = { background: "radial-gradient(1px 1px at 20% 12%,#fff,transparent),radial-gradient(1px 1px at 72% 8%,#cfd8ff,transparent),radial-gradient(1.5px 1.5px at 88% 31%,#fff,transparent),radial-gradient(1px 1px at 9% 44%,#fff,transparent),radial-gradient(1px 1px at 55% 66%,#cfd8ff,transparent),radial-gradient(1px 1px at 31% 82%,#fff,transparent),linear-gradient(#0a0a30,#1d1556 60%,#0d1236)", "--text-stark": "#fff", "--text": "#dfe3ff", "--text2": "#aab2ea", "--karte": "#26307e", "--haupt": "#00e5d4", "--auf-haupt": "#04203a" };

export function Weltenprobe({ onZu }) {
  const [w, setW] = useState({ thema: "wiese", saat: 12, ton: 0 }), [n, setN] = useState(160), [gross, setGross] = useState(true), [an, setAn] = useState(true), [mess, setMess] = useState(null), [kaputt, setKaputt] = useState(""), [bau, setBau] = useState(0);
  const cvRef = useRef(null), kleinRef = useRef(null), S = useRef({ dreh: 0, dran: null, schwung: 0 }), einst = useRef(null); einst.current = { n, an };
  useEffect(() => {
    let m; try { m = baueMaler(cvRef.current); } catch (e) { setKaputt(String(e.message || e).slice(0, 300)); return; } if (!m) { setKaputt("Dieses Gerät kann WebGL 2 nicht."); return; }
    const s = S.current; s.m = m; let id, vor = 0, t = 0, zeiten = [], seit = performance.now();
    const takt = jetzt => { id = requestAnimationFrame(takt); const dt = Math.min(.1, (jetzt - vor) / 1000 || 0); vor = jetzt; if (!s.welt) return; const { an, n } = einst.current; if (an) t += dt; if (!s.dran) { s.dreh += (an ? .25 : 0) * dt + s.schwung * dt; s.schwung *= Math.pow(.05, dt); }
      const px = Math.round(cvRef.current.clientWidth * Math.min(2, devicePixelRatio || 1)); m.male(s.welt, px, WEIT, lage(s.dreh), q => flugLage(q, t), sichtbar(s.welt.b, n, n - ZIEL)); zeiten.push(dt * 1000);
      if (jetzt - seit > 1000) { const l = [...zeiten].sort((a, b) => a - b); setMess({ fps: Math.round(zeiten.length / ((jetzt - seit) / 1000)), lang: Math.round(l[Math.floor(l.length * .95)] || 0), px }); zeiten = []; seit = jetzt; } };
    id = requestAnimationFrame(takt); window.__welten = { zustand: () => ({ dreh: s.dreh, dreiecke: s.welt?.b.dreiecke, thema: s.w?.thema }) };
    return () => { cancelAnimationFrame(id); m.stop(); s.m = s.welt = null; delete window.__welten; };
  }, []);
  useEffect(() => {
    const s = S.current; if (!s.m) return; const t0 = performance.now(), b = bauplan(w); if (s.welt) s.m.wirfWeg(s.welt); s.welt = s.m.lade(b); s.dreh = b.start; s.schwung = 0; s.w = w; setBau(Math.round(performance.now() - t0));
  }, [w]);
  // Reihe kleiner Welten: jede einmal gemalt (so stünden die vergangenen Tage da)
  useEffect(() => {
    const s = S.current, z = kleinRef.current; if (!s.m || !z) return; [...z.children].forEach((c, i) => { const k = [24, 60, 100, 180, 320][i], b = bauplan({ ...wuerfle(), ring: k > 300 }), g = s.m.lade(b), d = Math.min(3, devicePixelRatio || 1), px = Math.round(66 * d); s.m.male(g, px, WEIT / radius(k), lage(b.start), f => flugLage(f, 0), sichtbar(b, k, k - ZIEL)); c.width = c.height = px; c.getContext("2d").drawImage(s.m.cv, 0, 0); s.m.wirfWeg(g); });
  }, []);
  const zeig = { onPointerDown: e => { e.currentTarget.setPointerCapture(e.pointerId); S.current.dran = { x: e.clientX, t: e.timeStamp }; S.current.schwung = 0; }, onPointerMove: e => { const s = S.current; if (!s.dran) return; const dx = e.clientX - s.dran.x, dt = Math.max(1, e.timeStamp - s.dran.t) / 1000, k = 2.2 / (e.currentTarget.clientWidth / 2 / WEIT * 2); s.dreh += dx * k; s.schwung = s.schwung * .6 + dx * k / dt * .4; s.dran = { x: e.clientX, t: e.timeStamp }; }, onPointerUp: () => { S.current.dran = null; }, onPointerCancel: () => { S.current.dran = null; } };
  const knopf = { minHeight: 46, borderRadius: 23, border: "none", padding: "0 18px", background: "var(--karte)", color: "#fff", font: "700 15px system-ui,sans-serif", flex: 1 }, r = gross ? 1 : .44 * radius(n) + .06;
  return (
    <div className="reise halle" data-weltenprobe={w.thema} style={NACHT}>
      <header><Rund art="zurueck" onClick={onZu} aria-label="Zurück"/><div><h1>Kleine Welten</h1><small>Probe: mit dem Finger drehen</small></div></header>
      {kaputt ? <p data-welt-fehler>{kaputt}</p> : null}
      <div style={{ display: "grid", placeItems: "center", height: "min(92vw,400px)" }}><canvas ref={cvRef} data-welt {...zeig} style={{ width: `min(${Math.round(92 * r)}vw,${Math.round(400 * r)}px)`, aspectRatio: "1", touchAction: "none", borderRadius: "50%", background: "radial-gradient(circle,rgba(150,190,255,.30) 30%,rgba(150,190,255,0) 68%)" }}/></div>
      <div style={{ textAlign: "center", fontWeight: 800, fontSize: 19, color: "var(--text-stark)" }}>{NAMEN[w.thema]}{w.ton ? ", andere Farben" : ""} · {n} Wörter</div>
      <input type="range" min="5" max="320" step="5" value={n} onChange={e => setN(+e.target.value)} aria-label="Wörter" data-welt-n style={{ width: "100%", margin: "14px 0", accentColor: "var(--haupt)" }}/>
      <div style={{ display: "flex", gap: 10 }}>
        <button style={{ ...knopf, background: "var(--haupt)", color: "var(--auf-haupt)" }} data-welt-neu onClick={() => setW(x => wuerfle(x.thema))}>Andere Welt</button>
        <button style={knopf} data-welt-an onClick={() => setAn(x => !x)}>{an ? "Anhalten" : "Drehen"}</button>
        <button style={knopf} data-welt-gross onClick={() => setGross(x => !x)}>{gross ? "Wie im Startbild" : "Groß"}</button>
      </div>
      <div ref={kleinRef} style={{ display: "flex", justifyContent: "space-between", margin: "16px 0 6px" }}>{[0, 1, 2, 3, 4].map(i => <canvas key={i} style={{ width: 66, height: 66 }}/>)}</div>
      <p data-welt-mess={mess?.fps ?? ""} style={{ textAlign: "center", fontWeight: 700, color: "var(--text-stark)", margin: "8px 0" }}>{mess ? <>{mess.fps} Bilder je Sekunde<br/><small>langsame {mess.lang} ms · Aufbau {bau} ms · {mess.px} Punkte</small></> : "misst …"}</p>
    </div>
  );
}
