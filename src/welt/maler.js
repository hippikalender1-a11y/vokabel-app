// 698 Kleine Welten, gezeichnet von der Grafikkarte (WebGL 2). Eine Zeichenfläche für alle: die große Welt läuft live, kleine werden einmal gemalt und kopiert.
// Bildraum: x rechts, y hoch, z zum Betrachter, Kugel mit Halbmesser 1. Der Boden wird mit demselben Rauschen gerechnet wie in rauschen.js, damit Landdinge an Land stehen.
import { FLUSS, PERM } from "./rauschen.js";
import { bodenNetz, glatt, netzFolge } from "./relief.js";
export const LICHT = (() => { const l = [-.5, .62, .6], k = Math.hypot(...l); return l.map(v => v / k); })();
const QU = (() => { const a = [LICHT[1], -LICHT[0], 0], l = Math.hypot(...a), u = a.map(v => v / l); return [u, [LICHT[1] * u[2] - LICHT[2] * u[1], LICHT[2] * u[0] - LICHT[0] * u[2], LICHT[0] * u[1] - LICHT[1] * u[0]]]; })();
const LI = [.1, 1.1, 0, 1.15, .28, .09, 1.13, .28].map(v => v.toFixed(3));   // 718: Nacht = Rest der eigenen Farbe, Anstieg und Grund am Boden, bei den Dingen, kleinster Wert, Kraft der Tagseite, Schlagschatten
const SCHATTEN = 1024, v3 = a => `vec3(${a.map(v => v.toFixed(6)).join()})`;
const KOPF = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
const vec3 L=${v3(LICHT)},QA=${v3(QU[0])},QB=${v3(QU[1])},NACHT=vec3(.075,.07,.335);
vec3 zuSchatten(vec3 p){return vec3(dot(p,QA)/2.2,dot(p,QB)/2.2,-dot(p,L)/2.6)*.5+.5;}`;
const LEUCHTEN = `
uniform sampler2DShadow uSch; in vec3 vS;
float hell(float b){float s=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*1.3/${SCHATTEN}.;s+=texture(uSch,vec3(vS.xy+o,vS.z-b));}return s/9.;}
vec3 misch(vec3 f,float li,float gl){vec3 d=mix(NACHT,f,${LI[0]});return mix(mix(d,min(f*${LI[6]},vec3(1)),pow(li,.85)),f,gl);}`;
const V_DING = `${KOPF}
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aF;uniform mat3 uM;uniform vec3 uT;uniform vec2 uMitte;uniform float uWeit;out vec3 vP;out vec3 vN;out vec4 vF;out vec3 vS;
void main(){vec3 p=uM*aP+uT;vP=p;vN=uM*aN;vF=aF;vS=zuSchatten(p);gl_Position=vec4((p.xy-uMitte)/uWeit,-p.z/3.,1);}`;
const F_DING = `${KOPF}${LEUCHTEN}
in vec3 vP;in vec3 vN;in vec4 vF;uniform float uFrei;out vec4 o;
void main(){vec3 n=normalize(vN);if(n.z<0.)n=-n;float di=dot(n,L),tag=uFrei>.5?1.:clamp(dot(normalize(vP),L)*${LI[3]}+${LI[4]},${LI[5]},1.),sch=vF.a>.6?1.:hell(.012);o=vec4(misch(vF.rgb,clamp(di*.62+.36,0.,1.)*tag*(.5+.5*sch),vF.a),1);}`;
const V_SCH = `${KOPF}
layout(location=0) in vec3 aP;uniform mat3 uM;uniform vec3 uT;void main(){vec3 s=zuSchatten(uM*aP+uT);gl_Position=vec4(s*2.-1.,1);}`;
const F_SCH = `${KOPF}
void main(){}`;
const V_KUGEL = `${KOPF}
layout(location=0) in vec3 aP;uniform mat3 uM;uniform vec2 uMitte;uniform float uWeit;out vec3 vW;out vec3 vP;out vec3 vS;
void main(){vW=aP;vec3 p=uM*aP;vP=p;vS=zuSchatten(p);gl_Position=vec4((p.xy-uMitte)/uWeit,-p.z/3.,1);}`;
const V_SCHK = `${KOPF}
layout(location=0) in vec4 aP;uniform mat3 uM;uniform float uBerg;void main(){vec3 s=zuSchatten(uM*(aP.xyz*(1.+aP.w*uBerg)));gl_Position=vec4(s*2.-1.,1);}`;
const F_KUGEL = `${KOPF}${LEUCHTEN}
const float FLF=${FLUSS.f.toFixed(3)};const vec3 FLV=vec3(${FLUSS.x.toFixed(2)},${FLUSS.y.toFixed(2)},${FLUSS.z.toFixed(2)});
in vec3 vW;in vec3 vP;uniform highp sampler2D uPerm;uniform vec3 uS;uniform vec3 uB[3];uniform vec3 uLuft,uWasser,uInsel,uNatur,uNetz;uniform float uSee,uArt,uStufe,uSaat,uFein,uGrob,uFluss,uLava;out vec4 o;
int P(int i){return int(texelFetch(uPerm,ivec2(i,0),0).r*255.+.5);}
float gr(int h,vec3 p){h&=15;float u=h<8?p.x:p.y,v=h<4?p.y:(h==12||h==14)?p.x:p.z;return((h&1)==1?-u:u)+((h&2)==2?-v:v);}
float ra(vec3 q){vec3 f=floor(q),p=q-f;ivec3 i=ivec3(f)&255;vec3 w=p*p*p*(p*(p*6.-15.)+10.);int A=P(i.x)+i.y,AA=P(A)+i.z,AB=P(A+1)+i.z,B=P(i.x+1)+i.y,BA=P(B)+i.z,BB=P(B+1)+i.z;
return mix(mix(mix(gr(P(AA),p),gr(P(BA),p-vec3(1,0,0)),w.x),mix(gr(P(AB),p-vec3(0,1,0)),gr(P(BB),p-vec3(1,1,0)),w.x),w.y),mix(mix(gr(P(AA+1),p-vec3(0,0,1)),gr(P(BA+1),p-vec3(1,0,1)),w.x),mix(gr(P(AB+1),p-vec3(0,1,1)),gr(P(BB+1),p-vec3(1,1,1)),w.x),w.y),w.z);}
float fbm(vec3 p,int n){float s=0.,a=.5,f=1.;for(int i=0;i<n;i++){s+=a*ra(p*f);a*=.5;f*=2.03;}return s;}
float g2(float a,float b,float v){return a<b?smoothstep(a,b,v):1.-smoothstep(b,a,v);}
void main(){vec3 w=normalize(vW),n=normalize(vP),f;float spie=0.,gl=0.;
if(uStufe<.5)f=vec3(.97,.973,1);else if(uStufe<1.5)f=mix(mix(uB[1],uB[2],.45),vec3(1),.25);else{float h=fbm((w+uS/uGrob)*1.25*uGrob,3)*1.5+.5,k=fbm(w*2.6*uFein+vec3(uSaat,0,0),2);f=mix(mix(uB[0],uB[1],g2(.3,.46,h)),uB[2],g2(.58,.72,h)*.85);f=mix(f,uB[0],(uFein>1.?.14:.3)*g2(uFein>1.?.02:.08,uFein>1.?.3:.16,k));if(uFein>1.)f=mix(f,uB[2],.12*g2(0.,.3,fbm(w*11.+vec3(0,uSaat,0),2)));
if(uArt>2.5){spie=1.;f=mix(mix(uB[0],uB[1],g2(.3,.5,h)),uB[2],g2(.52,.57,h)*.7);float l=smoothstep(.578,.584,h);f=mix(f,mix(uInsel,uNatur,g2(.63,.66,h)),l);spie=1.-l;}
else if(uArt>1.5){float b=w.y*6.5*uFein,z=floor(b),m=z+.5,c=max(3.,round(16.*uFein*sqrt(1.-min(.98,m*m/(42.25*uFein*uFein))))),l=atan(w.x,w.z)/6.28318*c+z*.5,e=min(b-z,z+1.-b),t=min(fract(l),1.-fract(l));gl=max(g2(.07,.02,e),g2(.05,.015,t))*.85;f=mix(f,uNetz,gl);if(gl<.01&&((int(z)*31+int(floor(l))*17)&7)==3)f=mix(f,uNetz,.3);spie=.5;}
else if(uArt>.5){float t=g2(uSee+.004,uSee-.05,h);f=mix(mix(f,vec3(1),.3*t),mix(uWasser,mix(uLuft,vec3(1),.25),.1+.42*(1.-g2(.35,1.,t))),g2(.12,.6,t));spie=t;}
if(uFluss>0.){float b=uFluss*(1.-smoothstep(.5,.72,h)),meer=uSee>0.?1.-smoothstep(uSee-.02,uSee+.012,h):0.;if(b>.001){float r=abs(fbm((w+uS/uGrob)*FLF*uGrob+FLV,3)),q=1.-smoothstep(b*.72,b,r),u=1.-smoothstep(b,b*1.5,r);if(uLava>.5){f=mix(f,vec3(.16,.05,.14),u*.55);f=mix(f,mix(vec3(1.,.38,.12),vec3(1.,.84,.38),1.-smoothstep(0.,b*.5,r)),q);gl=max(gl,q*.92);}else{q*=1.-meer;f=mix(mix(f,vec3(1),.3*u*(1.-q)*(1.-meer)),mix(uWasser,uLuft,.12),q);spie=max(spie,q);}}}}
bool nass=spie>.02&&(uArt<1.5||uArt>2.5);float wel=0.;if(nass){float a=ra(w*7.5*uFein+vec3(uSaat*.1,0,0));wel=ra(w*vec3(30.,62.,30.)*uFein);f*=1.+spie*(.2*a+.13*wel);}   // 714: Wasser ist nie ganz eben: große Farbflecken, feine Wellen
float di=dot(n,L),sch=di>-.1?hell(.01):1.,li=clamp(di*${LI[1]}+${LI[2]},0.,1.)*(${LI[7]}+(1.-${LI[7]})*sch);vec3 e=misch(f,li,gl);float gz=max(0.,dot(n,normalize(L+vec3(0,0,1))));if(nass){e=mix(e,vec3(1),clamp(pow(gz,11.)*spie*(.17+.3*wel),0.,.4)*sch);vec3 q=w*46.*uFein,c=fract(q)-.5;float z=fract(sin(dot(floor(q),vec3(12.9,78.2,37.7)))*4375.5);e=mix(e,vec3(1),smoothstep(.955,1.,sin(z*6.2832+gz*58.))*(1.-smoothstep(.12,.46,length(c)))*pow(gz,5.)*step(.45,z)*spie*sch*.95);}else e=mix(e,vec3(1),pow(gz,34.)*spie*.5*sch);
if(uStufe>.5)e=mix(e,uLuft,clamp(pow(1.-n.z,2.6)*.9*clamp(di*.8+.5,0.,1.),0.,1.));o=vec4(e,1);}`;
// 726 Planet mit feinem Gelände (relief.js). Küsten, Flüsse und Höhen kommen aus dem Netz, je Bildpunkt kommen nur Körnung und Felsstruktur dazu.
const V_POLY = `${KOPF}
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aD;uniform mat3 uM;uniform vec2 uMitte;uniform float uWeit,uBerg;out vec3 vP;out vec3 vS;out vec3 vN;out vec3 vW;out vec4 vD;out vec2 vG;   // vD = Rauschen, Fluss, Höhe, Bergstufe; vG = Glut, Mulde
void main(){vec3 p=uM*(aP.xyz*(1.+aP.w*uBerg));vP=p;vW=aP.xyz;vS=zuSchatten(p);vN=uM*normalize(mix(aP.xyz,aN.xyz,uBerg));vD=vec4(aD.xy,aP.w*uBerg,aD.w*uBerg);vG=vec2(aN.w,aD.z)*uBerg;gl_Position=vec4((p.xy-uMitte)/uWeit,-p.z/3.,1);}`;
const F_POLY = `${KOPF}${LEUCHTEN}
in vec3 vP;in vec3 vN;in vec3 vW;in vec4 vD;in vec2 vG;uniform highp sampler2D uPerm;uniform vec3 uFels,uGipfel,uHoch;uniform vec3 uB[3];uniform vec3 uLuft,uWasser,uInsel,uNatur,uNetz;uniform float uSee,uArt,uStufe,uFluss,uLava,uFein,uSaat;out vec4 o;
int P(int i){return int(texelFetch(uPerm,ivec2(i,0),0).r*255.+.5);}
float gr(int h,vec3 p){h&=15;float u=h<8?p.x:p.y,v=h<4?p.y:(h==12||h==14)?p.x:p.z;return((h&1)==1?-u:u)+((h&2)==2?-v:v);}
float ra(vec3 q){vec3 f=floor(q),p=q-f;ivec3 i=ivec3(f)&255;vec3 w=p*p*p*(p*(p*6.-15.)+10.);int A=P(i.x)+i.y,AA=P(A)+i.z,AB=P(A+1)+i.z,B=P(i.x+1)+i.y,BA=P(B)+i.z,BB=P(B+1)+i.z;
return mix(mix(mix(gr(P(AA),p),gr(P(BA),p-vec3(1,0,0)),w.x),mix(gr(P(AB),p-vec3(0,1,0)),gr(P(BB),p-vec3(1,1,0)),w.x),w.y),mix(mix(gr(P(AA+1),p-vec3(0,0,1)),gr(P(BA+1),p-vec3(1,0,1)),w.x),mix(gr(P(AB+1),p-vec3(0,1,1)),gr(P(BB+1),p-vec3(1,1,1)),w.x),w.y),w.z);}
float fbm(vec3 p,int n){float s=0.,a=.5,f=1.;for(int i=0;i<n;i++){s+=a*ra(p*f);a*=.5;f*=2.03;}return s;}
float kl(float g,float v){float w=fwidth(v)*.75+1e-5;return smoothstep(g-w,g+w,v);}   // scharfe, geglättete Grenze
float g2(float a,float b,float v){return a<b?smoothstep(a,b,v):1.-smoothstep(b,a,v);}
void main(){vec3 w=normalize(vW),n=normalize(vP),nb=normalize(vN),f;float spie=0.,gl=0.,nass=0.,fels=0.,schnee=0.,buckel=0.,h=vD.x;
if(uStufe<.5)f=vec3(.97,.973,1);else if(uStufe<1.5)f=mix(mix(uB[1],uB[2],.45),vec3(1),.25);else{
vec3 q=w*uFein;float gr1=ra(q*7.+uSaat),gr2=ra(q*23.),korn=ra(q*61.),steil=1.-dot(nb,n),x=vD.z/uHoch.x,s=vD.w;
f=mix(mix(uB[0],uB[1],g2(.3,.5,h+gr1*.1)),uB[2],g2(.58,.76,h+gr1*.1)*.8);f=mix(f,uB[0],.42*g2(.02,.4,gr1+gr2*.5));f=mix(f,uB[2],.22*g2(.05,.4,-gr1+gr2*.5));f*=1.+.045*korn;
if(uArt>2.5){vec3 m=mix(uB[0],uB[1],g2(.3,.54,h));float l=kl(.582,h);f=mix(mix(m,uB[2],g2(.53,.575,h)*.75),mix(uInsel,uNatur,g2(.622,.642,h+gr2*.03))*(1.+.06*korn),l);nass=spie=1.-l;}
else if(uArt>1.5){float b=w.y*6.5*uFein,z=floor(b),m=z+.5,c=max(3.,round(16.*uFein*sqrt(1.-min(.98,m*m/(42.25*uFein*uFein))))),l=atan(w.x,w.z)/6.28318*c+z*.5,e=min(b-z,z+1.-b),t=min(fract(l),1.-fract(l));gl=max(g2(.07,.02,e),g2(.05,.015,t))*.85;f=mix(f,uNetz,gl);spie=.4;}
else if(uArt>.5){float t=1.-kl(uSee,h),sa=g2(uSee+.05,uSee+.015,h+gr2*.02);f=mix(mix(f,mix(vec3(1.,.93,.76),uB[2],.35),.75*sa),mix(uWasser,mix(uLuft,vec3(1),.2),.05+.42*g2(uSee-.11,uSee,h)),t);nass=spie=t;}
if(uFluss>0.){float b=uFluss*1.05*(1.-smoothstep(.5,.72,h)),meer=uSee>0.?1.-kl(uSee,h):0.;if(b>.002){float r=abs(vD.y),qf=1.-kl(b,r),u=1.-smoothstep(b,b*1.5,r);if(uLava>.5){f=mix(f,vec3(.16,.05,.14),u*.6);f=mix(f,mix(vec3(1.,.38,.12),vec3(1.,.84,.38),1.-smoothstep(0.,b*.55,r)),qf);gl=max(gl,qf*.92);}else{qf*=1.-meer;f=mix(mix(f,vec3(1),.25*u*(1.-qf)*(1.-meer)),mix(uWasser,uLuft,.14),qf);nass=spie=max(spie,qf);}}}
if(uHoch.x>0.&&uArt!=2.){float an=g2(.03,.1,s);fels=an*g2(.085,.15,steil+gr2*.05+korn*.025+.1*g2(.25,.8,s));if(uHoch.z>.5)fels=max(fels,g2(.07,.13,steil)*g2(.1,.2,x));if(uLava>.5)fels=max(fels,an);if(uHoch.z<0.)fels=0.;
float ader=ra(vec3(q.xz*17.,vD.z*58.+q.y*5.)),sch=uHoch.z>.5?vD.z*46.+gr2*.5:vD.z*30.+gr1*1.4+gr2*.6;vec3 c=uFels*(1.+.16*ader+.1*korn);c=mix(c,mix(uB[0],uFels,.45),.34*g2(.0,.35,gr2+ader*.5));
if(uHoch.z>.5){float z=floor(sch),k=fract(sin(z*78.2)*43.7);c=mix(mix(uFels*.8,mix(uFels,uB[2],.55),k),c,.3)*(1.-.18*g2(.16,.0,fract(sch)));}
f=mix(f,c,fels);buckel=fels*(ader*.42+gr2*.5+korn*.1);
if(uHoch.y>0.){schnee=g2(uHoch.y-.05,uHoch.y+.05,s+gr2*.13+korn*.04+vG.y*-.03)*(1.-.92*g2(.3,.52,steil+ader*.07-.16*g2(uHoch.y+.1,1.,s)));f=mix(f,uGipfel*(1.+.03*korn),schnee);buckel*=1.-.8*schnee;}
spie*=1.-fels;nass*=1.-fels;
if(vG.x<0.)f=mix(f,mix(f,uB[0],.55),-vG.x);if(vG.x>0.){float a=g2(.3,.42,vG.x);f=mix(f,mix(vec3(1.,.38,.12),vec3(1.,.84,.38),g2(.5,.95,vG.x+gr2*.2)),a);gl=max(gl,a*.95);}}
buckel+=(1.-max(nass,gl))*korn*.018;
float mu=clamp(vG.y,-1.,1.)*(1.-max(nass,gl));f*=mu<0.?1.+.5*mu:1.;f=mix(f,min(f*1.16,vec3(1)),max(0.,mu));   // Mulden dunkler, Kanten heller
{vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,nb),r2=cross(nb,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(buckel)*r1+dFdy(buckel)*r2)*.016;nb=normalize(abs(d)*nb-g);}}
nb=normalize(mix(nb,n,nass));float di=dot(nb,L)*smoothstep(-.25,.2,dot(n,L)),sch=di>-.1?hell(.014):1.,li=clamp(di*${LI[1]}+${LI[2]},0.,1.)*(${LI[7]}+(1.-${LI[7]})*sch);vec3 e=misch(f,li,gl);
if(spie>.02){float g=max(0.,dot(nb,normalize(L+vec3(0,0,1))));e=mix(e,vec3(1),(pow(g,14.)*.2+pow(g,90.)*.45)*spie*sch);}
if(uStufe>.5)e=mix(e,uLuft,clamp(pow(1.-max(0.,n.z),2.6)*.8*clamp(di*.8+.5,0.,1.),0.,1.)*(1.-.6*smoothstep(.02,.09,vD.z)));o=vec4(e,1);}`;
// Lichtscheine (Fenster, Laternen) und der Ring
const V_SCHEIN = `${KOPF}
layout(location=0) in vec2 aE;layout(location=1) in vec4 aP;layout(location=2) in vec4 aF;uniform mat3 uM;uniform vec2 uMitte;uniform float uWeit,uZeit;out vec2 vE;out vec4 vF;out float vK;void main(){vec3 p=uM*aP.xyz;vE=aE;vF=aF;float nacht=clamp(.62-dot(normalize(p),L)*1.05,0.,1.),ph=floor(aF.a);vK=0.;   // 714: auf der Nachtseite leuchtet alles kräftiger; ganze Zahl in a = Takt eines Blinklichts
vF.a=fract(aF.a)*(.75+.8*nacht);if(ph>0.){float s=.5+.5*sin(uZeit*(1.1+mod(ph,5.)*.34)+ph*2.4);vF.a*=(.22+.78*nacht)*(.16+.84*s*s);vK=1.;}gl_Position=vec4((p.xy-uMitte+aE*aP.w)/uWeit,-(p.z+.12)/3.,1);}`;
const F_SCHEIN = `${KOPF}
in vec2 vE;in vec4 vF;in float vK;out vec4 o;void main(){float l=length(vE),a=max(0.,1.-l);a=mix(a,a*a*.8,vK)*vF.a;float k=vK*(1.-smoothstep(.1,.24,l))*min(1.,vF.a*1.7);o=vec4(vF.rgb*a+mix(vF.rgb,vec3(1),.55)*k,0);}`;
const V_BAHN = `${KOPF}
layout(location=0) in vec3 aP;uniform mat3 uM;uniform float uWeit;out vec3 vP;void main(){vP=aP;vec3 p=uM*aP;gl_Position=vec4(p.xy/uWeit,-p.z/3.,1);}`;
const F_BAHN = `${KOPF}
in vec3 vP;uniform vec4 uF;uniform float uRing;out vec4 o;float zz(float x){return fract(sin(x*91.7)*4375.5);}
void main(){float a=uF.a;if(uRing>.5){float r=length(vP.xz),q=floor(r*26.);a*=(.35+.65*zz(q))*smoothstep(1.28,1.34,r)*(1.-smoothstep(1.92,2.,r));if(zz(q+7.)<.18)a=0.;}o=vec4(uF.rgb*a,a);}`;

function programm(g, v, f) {
  const p = g.createProgram(); for (const [t, q] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const s = g.createShader(t); g.shaderSource(s, q); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); g.attachShader(p, s); }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name.replace("[0]", ""); u[k] = g.getUniformLocation(p, k); } return { p, u };
}
/** null, wenn das Gerät kein WebGL 2 kann */
export function baueMaler(cv = document.createElement("canvas")) {
  const g = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); if (!g) return null;
  const DING = programm(g, V_DING, F_DING), SCH = programm(g, V_SCH, F_SCH), KUGEL = programm(g, V_KUGEL, F_KUGEL), POLY = programm(g, V_POLY, F_POLY), SCHK = programm(g, V_SCHK, F_SCH), GLUT = programm(g, V_SCHEIN, F_SCHEIN), BAHN = programm(g, V_BAHN, F_BAHN);
  const feld = (daten, teile, schritt) => { const vao = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, daten, g.STATIC_DRAW); let o = 0; teile.forEach((n, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, schritt * 4, o * 4); o += n; }); g.bindVertexArray(null); return { vao, b, n: daten.length / schritt }; };
  const folgen = new Map(), netzfeld = r => { const f = feld(bodenNetz(r), [4, 4, 4], 12); if (!folgen.has(r.N)) { const i = g.createBuffer(), l = netzFolge(r.N); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, i); g.bufferData(g.ELEMENT_ARRAY_BUFFER, l, g.STATIC_DRAW); folgen.set(r.N, { i, n: l.length }); } const q = folgen.get(r.N); g.bindVertexArray(f.vao); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, q.i); g.bindVertexArray(null); return { ...f, n: q.n }; };
  const kugel = feld(glatt(40), [3], 3);   // für das Startbild; Planeten haben ihr eigenes Netz (relief.js)
  const ecken = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, ecken); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), g.STATIC_DRAW);
  const perm = g.createTexture(); g.bindTexture(g.TEXTURE_2D, perm); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, 512, 1, 0, g.RED, g.UNSIGNED_BYTE, PERM); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST);
  const st = g.createTexture(); g.bindTexture(g.TEXTURE_2D, st); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, SCHATTEN, SCHATTEN, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
  const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, st, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); g.bindFramebuffer(g.FRAMEBUFFER, null);
  const EINS = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), rgb = c => c.map(v => v / 255), NULL = [0, 0];
  return {
    cv, g,
    /** b: Bauplan aus welt.js ({ ding: Float32Array, scheine, flug: [{ daten }], … }) → was die Grafikkarte braucht */
    lade(b) {
      const w = { b, ding: feld(b.ding, [3, 3, 4], 10), boden: b.relief ? netzfeld(b.relief) : null, flug: b.flug.map(q => ({ ...q, f: feld(q.daten, [3, 3, 4], 10) })) };
      if (b.scheine.length) { const vao = g.createVertexArray(), p = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, ecken); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, p); g.bufferData(g.ARRAY_BUFFER, b.scheine, g.STATIC_DRAW); for (const [i, o] of [[1, 0], [2, 16]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, o); g.vertexAttribDivisor(i, 1); } g.bindVertexArray(null); w.schein = { vao, b: p, n: b.scheine.length / 8 }; }
      if (b.ring) { const l = []; for (let i = 0; i < 120; i++) { const [a, c] = [i, i + 1].map(k => k / 120 * 6.28319), P = (r, q) => [Math.cos(q) * r, 0, Math.sin(q) * r]; l.push(...P(1.25, a), ...P(2.02, a), ...P(2.02, c), ...P(1.25, a), ...P(2.02, c), ...P(1.25, c)); } w.ring = feld(new Float32Array(l), [3], 3); } return w;
    },
    /** einzelnes Netz (Rakete auf dem Pol): bleibt für die ganze Laufzeit */
    netz(daten) { return feld(daten, [3, 3, 4], 10); },
    wirfWeg(w) { for (const f of [w.ding, w.boden, ...w.flug.map(q => q.f), w.schein, w.ring]) if (f) { g.deleteVertexArray(f.vao); g.deleteBuffer(f.b); } },
    /** px: Kantenlänge in Bildpunkten, M: Drehung der Welt (Spalten), flugLage(q) → { M, T }, z: was zu sehen ist (sichtbar() in welt.js), dazu z.extra = [{ f: Netz, M, T }] (705: Rakete) und z.teile = [{ von, bis, M, T }] (710: jedes Ding einzeln, solange der Planet wächst), mitte: Punkt der Ansicht in der Bildmitte (700, sonst die Kugelmitte) */
    male(w, px, weit, M, flugLage, z, mitte = NULL) {
      const { b } = w, flug = w.flug.slice(0, z.flug), extra = z.extra || []; if (cv.width !== px || cv.height !== px) cv.width = cv.height = px; const lagen = flug.map(q => flugLage(q)); g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.BLEND);
      g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, SCHATTEN, SCHATTEN); g.clear(g.DEPTH_BUFFER_BIT); const berg = z.berg ?? (z.stufe >= 2 ? 1 : 0); if (w.boden && berg > 0) { g.useProgram(SCHK.p); g.uniformMatrix3fv(SCHK.u.uM, false, M); g.uniform1f(SCHK.u.uBerg, berg); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2.5, 4); g.bindVertexArray(w.boden.vao); g.drawElements(g.TRIANGLES, w.boden.n, g.UNSIGNED_INT, 0); g.disable(g.POLYGON_OFFSET_FILL); } g.useProgram(SCH.p); const dinge = u => { g.bindVertexArray(w.ding.vao); if (z.teile) for (const q of z.teile) { g.uniformMatrix3fv(u.uM, false, q.M); g.uniform3fv(u.uT, q.T); g.drawArrays(g.TRIANGLES, q.von, q.bis - q.von); } else { g.uniformMatrix3fv(u.uM, false, M); g.uniform3f(u.uT, 0, 0, 0); g.drawArrays(g.TRIANGLES, 0, z.ding); } }; dinge(SCH.u);
      flug.forEach((q, i) => { g.uniformMatrix3fv(SCH.u.uM, false, lagen[i].M); g.uniform3fv(SCH.u.uT, lagen[i].T); g.bindVertexArray(q.f.vao); g.drawArrays(g.TRIANGLES, 0, q.f.n); });
      for (const q of extra) { g.uniformMatrix3fv(SCH.u.uM, false, q.M); g.uniform3fv(SCH.u.uT, q.T); g.bindVertexArray(q.f.vao); g.drawArrays(g.TRIANGLES, 0, q.f.n); }
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, px, px); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, perm); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, st);
      g.useProgram(DING.p); g.uniform1i(DING.u.uSch, 1); g.uniform1f(DING.u.uWeit, weit); g.uniform2fv(DING.u.uMitte, mitte); g.uniform1f(DING.u.uFrei, b.nackt ? 1 : 0); dinge(DING.u);
      for (const q of extra) { g.uniformMatrix3fv(DING.u.uM, false, q.M); g.uniform3fv(DING.u.uT, q.T); g.bindVertexArray(q.f.vao); g.drawArrays(g.TRIANGLES, 0, q.f.n); }
      g.uniform1f(DING.u.uFrei, 1); flug.forEach((q, i) => { g.uniformMatrix3fv(DING.u.uM, false, lagen[i].M); g.uniform3fv(DING.u.uT, lagen[i].T); g.bindVertexArray(q.f.vao); g.drawArrays(g.TRIANGLES, 0, q.f.n); });
      if (!b.nackt) { const K = w.boden || kugel, Q = w.boden ? POLY : KUGEL, u = Q.u, P = b.P; g.useProgram(Q.p); g.uniform1i(u.uPerm, 0); g.uniform1i(u.uSch, 1); g.uniformMatrix3fv(u.uM, false, M); g.uniform1f(u.uWeit, weit); g.uniform2fv(u.uMitte, mitte); g.uniform3fv(u.uS, b.versatz); g.uniform3fv(u.uB, P.boden.flatMap(rgb)); g.uniform3fv(u.uLuft, rgb(P.luft)); g.uniform3fv(u.uWasser, rgb(P.wasser)); g.uniform3fv(u.uInsel, rgb(P.insel || P.luft)); g.uniform3fv(u.uNatur, rgb(P.natur)); g.uniform3fv(u.uNetz, rgb(P.netz || P.luft)); g.uniform1f(u.uSee, P.see || 0); g.uniform1f(u.uArt, P.insel ? 3 : P.netz ? 2 : P.see ? 1 : 0); g.uniform1f(u.uStufe, z.stufe); g.uniform1f(u.uSaat, b.saat); g.uniform1f(u.uFein, b.fein || 1); g.uniform1f(u.uGrob, b.grob || 1); g.uniform1f(u.uFluss, P.fluss || 0); g.uniform1f(u.uLava, P.lava || 0); const r = b.relief; if (r) { g.uniform1f(u.uBerg, berg); g.uniform3f(u.uHoch, r.a, r.gipfel ? r.tief : 0, r.band); g.uniform3fv(u.uFels, rgb(P.fels)); g.uniform3fv(u.uGipfel, rgb(P[r.gipfel] || P.fels)); } g.bindVertexArray(K.vao); g.enable(g.CULL_FACE); g.cullFace(g.BACK); if (w.boden) g.drawElements(g.TRIANGLES, K.n, g.UNSIGNED_INT, 0); else g.drawArrays(g.TRIANGLES, 0, K.n); g.disable(g.CULL_FACE); }   // 720: der Boden kommt zuletzt und ohne Rückseite – verdeckte Punkte kosten dann nichts
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false);
      if (w.ring) { { g.useProgram(BAHN.p); g.uniform1f(BAHN.u.uWeit, weit); g.uniform1f(BAHN.u.uRing, 1); g.uniform4f(BAHN.u.uF, ...rgb(b.ring), .85); g.uniformMatrix3fv(BAHN.u.uM, false, b.ringLage || EINS); g.bindVertexArray(w.ring.vao); g.drawArrays(g.TRIANGLES, 0, w.ring.n); } }
      if (w.schein && z.schein) { g.useProgram(GLUT.p); g.uniformMatrix3fv(GLUT.u.uM, false, M); g.uniform1f(GLUT.u.uWeit, weit); g.uniform2fv(GLUT.u.uMitte, mitte); g.uniform1f(GLUT.u.uZeit, z.zeit || 0); g.bindVertexArray(w.schein.vao); g.drawArraysInstanced(g.TRIANGLES, 0, 6, z.schein); }
      g.bindVertexArray(null);
    },
    stop() { g.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
