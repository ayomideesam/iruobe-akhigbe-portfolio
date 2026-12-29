// GLSL ES 3.00. Positions are CSS pixels with y pointing down. Colours stay in display space until
// COMPOSITE, because the artwork is already graded; only light that is added goes above 1.

const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }
`;

/** Turns pixels into clip space. uMirror > 0 flips everything about the waterline. */
const PLACE = `
uniform vec2 uRes; uniform float uMirror,uLine;
vec4 place(vec2 p){ if(uMirror>.5) p.y=2.*uLine-p.y; return vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }
`;

export const SCREEN_VS = `
out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/** The painted lagoon: lights twinkle, the water moves, and live objects are reflected in it. */
export const LAGOON_FS = NOISE + `
in vec2 vUv; out vec4 o;
uniform sampler2D uTex,uTex2,uRefl; uniform vec2 uRes,uPic; uniform vec4 uMap; // offset x, offset y, scale, horizon (px)
uniform float uTime,uMix,uNight,uCalm;
vec3 art(vec2 uv,float lod){ vec3 a=textureLod(uTex,uv,lod).rgb; return uMix<=0.?a:mix(a,textureLod(uTex2,uv,lod).rgb,uMix); }
void main(){
  vec2 px=vec2(vUv.x*uRes.x,(1.-vUv.y)*uRes.y);
  float below=px.y-uMap.w; vec2 off=vec2(0.); float swell=0.; vec4 mirror=vec4(0.);
  if(below>0.){
    // Perspective: ripples are small and slow near the horizon, broad and quick near the viewer.
    float depth=below+7., t=uTime*uCalm;
    vec2 w=vec2((px.x-uRes.x*.5)/depth*9.,140./depth*3.);
    float a=vn(w*vec2(1.1,3.)+vec2(t*.5,t*1.1)), b=vn(w*vec2(2.6,7.)+vec2(-t*.7,t*1.7));
    swell=a*.65+b*.35-.5;
    float reach=min(depth*.085,11.);
    off=vec2(swell*reach*.9,(b-.5)*reach*1.5);
    float streak=min(below*.16,26.);
    for(int i=0;i<6;i++){
      float k=(float(i)-2.5)/3.;
      vec2 q=px+vec2(off.x*2.3+(a-.5)*streak*.7,off.y*2.6+k*streak*.55);
      mirror+=texture(uRefl,vec2(q.x/uRes.x,1.-q.y/uRes.y));
    }
    mirror/=6.;
  }
  vec2 uv=(px+off-uMap.xy)/uMap.z/uPic;
  float up=max(-uv.y,0.); // sky above the painting continues from its top edge, without its stars
  vec3 c=art(vec2(uv.x,clamp(uv.y,.002,.998)),up>0.?min(up*60.,6.):0.);
  c*=1.-min(up*.5,.35)*uNight;
  float l=max(c.r,max(c.g,c.b));
  float ph=vn((px-uMap.xy)/uMap.z/24.)*15.; // smooth noise, so neighbouring pixels agree
  // Only small lamps flicker: they are much brighter than their surroundings. A sunset is not.
  vec3 around=art(clamp(uv,.002,.998),5.); float warm=smoothstep(.16,.5,l-max(around.r,around.g))*step(c.b,c.r+.05);
  if(below<=0.) c*=1.+warm*uNight*(.55+.6*sin(uTime*1.9+ph));
  else {
    c*=1.+swell*mix(.16,.75,uNight)*smoothstep(0.,60.,below);
    c+=c*warm*uNight*.7*sin(uTime*3.+ph);
    float fade=exp(-below/(uRes.y*.34));
    c=mix(c,c*.72,mirror.a*.5*fade);
    c+=mirror.rgb*mix(.42,1.05,uNight)*fade*(.72+swell*1.3);
  }
  o=vec4(max(c,0.),1.);
}`;

export const SPRITE_VS = PLACE + `
uniform vec4 uA; uniform vec2 uT; uniform vec4 uBox,uUv; uniform float uLean; out vec2 vUv; out vec2 vQ;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vQ=q; vUv=mix(uUv.xy,uUv.zw,q);
  vec2 l=mix(uBox.xy,uBox.zw,q); l.x+=uLean*l.y*l.y; gl_Position=place(uT+mat2(uA.xy,uA.zw)*l); }`;

export const SPRITE_FS = NOISE + `
in vec2 vUv; in vec2 vQ; out vec4 o; uniform sampler2D uTex; uniform float uTime,uAlpha,uGlow,uWave,uFlash,uBlue,uSheen,uKind; uniform vec3 uGrade;
void main(){
  vec4 t=texture(uTex,vUv); if(t.a<.004) discard;
  vec3 c=t.rgb/t.a;
  if(uKind>.5){ // bells
    if(uBlue>0.){ float red=smoothstep(.12,.3,c.r-max(c.g,c.b)*1.45); c=mix(c,vec3(c.g*.7+c.r*.05,c.r*.34+c.g*.4,c.r*1.02+.02),red*uBlue); }
    float gold=smoothstep(.1,.35,c.r-c.b)*smoothstep(.1,.35,c.g-c.b*.8);
    float band=exp(-pow((vQ.x-.5-uSheen)*5.5+(vQ.y-.6)*1.2,2.));
    c+=c*gold*(band*.75-.12);
    c+=vec3(1.,.66,.28)*uFlash*gold*(.25+.75*c.r);
  } else {
    float l=max(c.r,max(c.g,c.b));
    float bulb=smoothstep(.72,1.,l)*smoothstep(.0,.2,c.r-c.b+.12);
    float tw=.5+.5*sin(uTime*2.3+vn(vUv*vec2(textureSize(uTex,0))/26.)*30.);
    float wave=.5+.5*sin(vQ.y*16.-uTime*7.);
    c+=c*bulb*uGlow*(.35+1.1*tw+uWave*2.2*wave);
    c+=c*uFlash;
  }
  o=vec4(c*uGrade,1.)*t.a*uAlpha;
}`;

/** Steam from the mug: noise carried upwards, thinning as it rises. */
export const STEAM_FS = NOISE + `
in vec2 vUv; in vec2 vQ; out vec4 o; uniform float uTime,uAlpha;
void main(){ float y=1.-vQ.y; vec2 p=vec2((vQ.x-.5)*2.,y);
  float sway=(vn(vec2(y*2.2-uTime*.35,3.))-.5)*1.1*y; p.x-=sway;
  float width=.2+.42*y; float body=exp(-p.x*p.x/(width*width)*2.4);
  float n=fbm(vec2(p.x*3.2,y*3.4-uTime*.62)+vec2(0.,fbm(vec2(p.x*2.,y*2.-uTime*.3))*1.2));
  float a=body*smoothstep(.34,.82,n)*smoothstep(0.,.12,y)*pow(1.-y,1.3)*uAlpha;
  a=min(a*1.5,.8); o=vec4(vec3(1.,.93,.86)*a,a*.8); }`;

/** Glass beads knocked off the sculpture, and the rings they leave on the water. */
export const BEAD_VS = PLACE + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform float uPx; out vec4 vC;
void main(){ gl_Position=place(aP.xy); gl_PointSize=max(aP.z*uPx,1.); vC=vec4(aC.rgb,aP.w); }`;
export const BEAD_FS = `
in vec4 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard;
  float edge=smoothstep(1.,.75,d); vec3 n=vec3(q.x,-q.y,sqrt(1.-d)); vec3 l=normalize(vec3(-.5,.75,.6));
  float dif=max(dot(n,l),0.), sp=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),26.);
  vec3 c=vC.rgb*(.22+dif*1.05)+vec3(1.,.94,.82)*sp*1.7+vC.rgb*pow(1.-n.z,3.)*.7; o=vec4(c,1.)*edge*vC.a; }`;

export const RING_FS = `
in vec2 vQ; in vec2 vUv; out vec4 o; uniform float uAlpha,uWave;
void main(){ float d=length(vQ*2.-1.); float r=exp(-pow((d-.82)*13.,2.))+.5*exp(-pow((d-.5)*13.,2.)); o=vec4(vec3(1.,.82,.6)*r*uAlpha*step(d,1.),0.); }`;

/** One burst. Each point leaves a trail, drawn as nine instances further back in time. */
export const FIRE_VS = PLACE + `
layout(location=0) in vec4 aD; uniform vec2 uPos; uniform float uAge,uSize,uRise,uFrom,uPx,uGap; uniform vec3 uCol; out vec3 vC;
void main(){
  float i=float(gl_InstanceID), t=max(uAge-i*uGap,0.), fade; vec2 p;
  if(t<uRise){ float k=1.-t/uRise; p=vec2(uPos.x+sin(t*17.)*2.,uPos.y+(uFrom-uPos.y)*k*k); fade=step(aD.w,.05)*.9*(1.-i/14.); }
  else { float s=t-uRise; p=uPos+aD.xy*uSize*(1.-exp(-3.1*s))*(1.+aD.z*.12)+vec2(0.,uSize*.13*s*s);
    fade=exp(-s*1.35)*smoothstep(2.8,1.5,s)*(.6+.4*sin(s*34.*aD.w+aD.w*50.)); }
  gl_Position=place(p); float tail=1.-i/14.; gl_PointSize=max(uSize*.040*(.25+.75*tail)*uPx,1.6);
  vC=mix(uCol,vec3(1.,.95,.86),.55*tail*aD.w)*fade*tail*tail*2.1*step(i*uGap,uAge); }`;
export const GLOW_FS = `
in vec3 vC; out vec4 o; void main(){ float d=length(gl_PointCoord*2.-1.); if(d>1.) discard; o=vec4(vC*(exp(-d*d*7.)*1.4+.25*pow(1.-d,2.)),0.); }`;

export const BRIGHT_FS = `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uCut; uniform vec2 uTexel;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 k=vec2(i&1,i>>1)*2.-1.; c+=min(texture(uTex,vUv+k*uTexel).rgb,vec3(6.)); } c*=.25;
  float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(uCut,uCut*1.7,l),1.); }`;
export const BLUR_FS = `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uStep;
void main(){ vec3 c=texture(uTex,vUv).rgb*.227; c+=(texture(uTex,vUv+uStep*1.385).rgb+texture(uTex,vUv-uStep*1.385).rgb)*.316;
  c+=(texture(uTex,vUv+uStep*3.231).rgb+texture(uTex,vUv-uStep*3.231).rgb)*.0703; o=vec4(c,1.); }`;

export const COMPOSITE_FS = NOISE + `
in vec2 vUv; out vec4 o; uniform sampler2D uTex,uB1,uB2; uniform vec3 uPage; uniform vec4 uScrim; uniform float uBloom,uTime,uFlash,uIn,uFade; uniform vec2 uRes;
void main(){
  vec3 c=texture(uTex,vUv).rgb+uBloom*(texture(uB1,vUv).rgb*.55+texture(uB2,vUv).rgb*.95)+uFlash;
  c=mix(c,1.-.08*exp((.92-c)/.08),step(.92,c)); // roll highlights off instead of clipping them
  float y=1.-vUv.y;
  // Calm the picture behind the text. uScrim: right edge, top, bottom (0..1), strength.
  float s=(1.-smoothstep(uScrim.x*.55,uScrim.x,vUv.x))*smoothstep(uScrim.y-.14,uScrim.y,y)*(1.-smoothstep(uScrim.z,uScrim.z+.10,y));
  // Lights behind words are dimmed most, dark water hardly at all.
  float lum=max(c.r,max(c.g,c.b));
  c=mix(c,uPage,s*uScrim.w); if(uPage.r<.5) c*=mix(1.,min(1.,.24/max(lum*(1.-uScrim.w),.24)),s);
  c+=(h1(vUv*uRes+fract(uTime))-.5)*.012;
  float a=smoothstep(0.,uFade/uRes.y,vUv.y)*uIn;
  o=vec4(clamp(c,0.,1.)*a,a);
}`;
