// 617: lebendiger Nebel hinter der Reise (WebGL, eigene Fläche unter der Bühne).
// Er dreht sich mit der Kamera, zieht beim Fliegen vorbei, verändert langsam seine Form und nimmt Farbe und Licht des nächsten Planeten an.
// Zur Bildmitte und hinter dem Sternbild läuft er aus. Beim Landen weicht er nach außen (aus, zo).
// Es gibt eine einzige Fläche für alle Aufrufe (das Übersetzen der Rechenvorschrift kostet Zeit); sie wird beim Start vor die Bühne gehängt.
// Geht die Grafikfläche verloren (App-Wechsel am Handy), baut sie sich selbst wieder auf; bis dahin zeichnet die Bühne einen Verlauf (zeichne -> false).
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;
uniform vec2 R,S,B,P;uniform float roll,T,weit,licht,kraft,saat,aus,zo;uniform vec3 Kr,Ku,Kf;uniform vec3 A,Bf,C,L;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return abs(fract((p.x+p.y)*p.z)*2.-1.);}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){return (n(p)*.5+n(p*2.03+7.1)*.25+n(p*4.1+3.7)*.125)/.875;}
float f5(vec3 p){return (n(p)*.5+n(p*2.03+7.1)*.25+n(p*4.1+3.7)*.125+n(p*8.3+1.9)*.0625+n(p*16.7+5.3)*.03125)/.96875;}
void main(){
  vec2 p=vec2(gl_FragCoord.x/R.x*S.x,(1.-gl_FragCoord.y/R.y)*S.y);
  vec2 q=(p-B)/430.;q.y=-q.y;float c=cos(roll),s=sin(roll);vec2 qa=q/(1.+zo);vec3 k=Kr*qa.x+Ku*qa.y+Kf;vec3 w=vec3(k.x*c-k.y*s,k.x*s+k.y*c,k.z);
  vec2 l=(P-p)/430.;l.y=-l.y;float ld=length(l);l/=max(ld,.05);l=vec2(l.x*c-l.y*s,l.x*s+l.y*c);
  vec3 d=normalize(w)*2.1+vec3(saat*5.3+20.,saat*2.7+30.,weit*.11+40.);
  vec3 v=vec3(f3(d*.95+vec3(0.,0.,T*.035)),f3(d*.95+vec3(5.2,1.3,T*.03)),f3(d+vec3(1.7,9.2,-T*.025)));
  vec3 e=d*1.05+v*2.1;float a=f5(e+vec3(T*.012,0.,0.)),b=f3(d*.8+v*1.5+vec3(11.,4.,-T*.02));
  float a2=f3(e+vec3(l*.22,0.)),a3=f3(e);float rand=clamp((a3-a2)*3.2+.35,0.,1.3);           // zur Lichtquelle gewandte Ränder leuchten
  float da=smoothstep(.40,.74,a),db=smoothstep(.44,.76,b),dc=smoothstep(.5,.8,v.x*.6+b*.5);
  float faser=.72+.55*a3;
  vec2 m=vec2((p.x/S.x-.5)*2.,(p.y/S.y-.5)*2.);float ra=length(vec2(m.x*.98,m.y*.80));                   // 0 = Bildmitte, 1 = Rand
  float rnd=smoothstep(.22+aus*.35,1.02+aus*.35,ra);vec2 sb=(p-vec2(S.x*.5,165.))/vec2(165.,135.);rnd*=1.-.82*exp(-dot(sb,sb)*.9)*(1.-aus);
  float maske=mix(.05,1.45,rnd);
  vec3 col=mix(vec3(.040,.052,.165),vec3(.048,.062,.215),p.y/S.y);
  col+=(A*da*.50*faser+Bf*db*.34+C*dc*da*.30)*kraft*maske;
  float nah=exp(-ld*ld*2.6);
  col+=L*(da*.75+db*.35+.05)*rand*nah*licht*.85*kraft*mix(.22,1.,rnd);
  col*=.80+.25*smoothstep(.2,.7,a);
  col=col/(1.+col*.45);
  col+=(h(vec3(gl_FragCoord.xy,3.))-.5)*.012;
  gl_FragColor=vec4(col,1.);}`;
const FELDER = ["R", "S", "B", "P", "roll", "T", "weit", "licht", "kraft", "saat", "aus", "zo", "Kr", "Ku", "Kf", "A", "Bf", "C", "L"], BREITEN = [260, 190, 140];   // Rechenauflösung; der Browser zieht weich auf
const rgb = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const misch = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const toene = h => [rgb(h, .62, .52), rgb((h + 42) % 360, .55, .46), rgb((h + 318) % 360, .65, .55), rgb(h, .9, .66)];

// Ruckelt es (über 26 ms je Bild im Mittel), rechnet der Nebel eine Stufe gröber – das gilt, bis die App neu geladen wird
let stufe = 0, mittel = 16, zuletzt = 0, bilder = 0;
function takt() { const j = performance.now(), d = j - zuletzt; zuletzt = j; if (d > 250) return; mittel += (d - mittel) * .04; if (++bilder > 60 && mittel > 26 && stufe < BREITEN.length - 1) { stufe++; mittel = 16; bilder = 0; } }

let flaeche = null;   // { cv, gl, U } – U = Felder der Rechenvorschrift, null solange nicht bereit
function baue() {
  const cv = document.createElement("canvas"); cv.className = "reise-nebel"; cv.setAttribute("aria-hidden", "true"); cv.dataset.reiseNebel = "";
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" }), f = { cv, gl, U: null };
  if (!gl) return f;
  const bereite = () => { try {
    const pr = gl.createProgram();
    for (const [art, quelle] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(art); gl.shaderSource(s, quelle); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return; gl.attachShader(pr, s); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const ort = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(ort); gl.vertexAttribPointer(ort, 2, gl.FLOAT, false, 0, 0);
    f.U = Object.fromEntries(FELDER.map(k => [k, gl.getUniformLocation(pr, k)]));
  } catch { f.U = null; } };
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); f.U = null; }); cv.addEventListener("webglcontextrestored", bereite); bereite();
  return f;
}

/** hängt den Nebel vor die Bühne; zeichne(o) -> true, wenn er zu sehen ist */
export function nebelStarten(buehne) {
  try { flaeche ??= baue(); } catch { flaeche = null; }
  const f = flaeche; if (f) buehne.parentNode?.insertBefore(f.cv, buehne);
  return {
    da: () => !!f?.U,
    stop() { if (f && f.cv.parentNode === buehne.parentNode) f.cv.remove(); },
    zeichne(o) {
      if (!f?.U) return false;
      takt(); const BREITE = BREITEN[stufe];
      const { cv, gl, U } = f, h = Math.max(1, Math.round(BREITE * o.H / o.W)); if (cv.width !== BREITE || cv.height !== h) { cv.width = BREITE; cv.height = h; } gl.viewport(0, 0, BREITE, h);
      const n = toene(o.h1), m = toene(o.h0).map((x, i) => misch(x, n[i], o.u));
      gl.uniform2f(U.R, BREITE, h); gl.uniform2f(U.S, o.W, o.H); gl.uniform2f(U.B, o.W / 2 + o.bx, o.HOR + o.by); gl.uniform2f(U.P, o.px, o.py);
      for (const [k, w] of [["roll", o.roll], ["T", o.ruhig ? 0 : performance.now() / 1000], ["weit", o.weit], ["licht", o.licht], ["kraft", o.kraft], ["saat", o.saat], ["aus", o.aus || 0], ["zo", o.zo || 0]]) gl.uniform1f(U[k], w);
      for (const [k, w] of [["Kr", o.R || [1, 0, 0]], ["Ku", o.U || [0, 1, 0]], ["Kf", o.f || [0, 0, 1]], ["A", m[0]], ["Bf", m[1]], ["C", m[2]], ["L", m[3]]]) gl.uniform3fv(U[k], w);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
  };
}
