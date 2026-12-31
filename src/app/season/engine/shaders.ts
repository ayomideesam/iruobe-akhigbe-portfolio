import { MOON_GLSL } from './moon';
import { TRAFFIC_GLSL } from './traffic';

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

/**
 * The lagoon. Above the horizon it shows the painting of the hour, with drifting clouds, the sun or the moon behind the
 * skyline, and lamps that come on one by one. Below it nothing is painted: every pixel of water is a surface with waves
 * on it, which mirrors whatever stands above it and shows the colour of the water where it leans towards the viewer.
 */
export const LAGOON_FS = NOISE + MOON_GLSL + `
in vec2 vUv; out vec4 o;
uniform sampler2D uTex,uTex2,uRefl,uMask,uMoon; uniform vec2 uRes,uPic; uniform vec4 uMap; // offset x, offset y, scale, horizon (px)
uniform float uTime,uMix,uNight,uLamps,uDrift,uStir,uFine; uniform vec4 uSun,uMoonAt,uMoonTurn; uniform vec3 uSunCol; // sun and moon: x, y, radius (px), power
uniform vec3 uFloat[6]; uniform vec4 uRing[8]; // things afloat: x, waterline, half width (px). The fifth is under way, to the right
const float FAR=7., SHORE=.6268;
/** The rocks under the palms reach further down than the far shore does. */
float rocks(float x){ return x>0.?max(min(.0172-.07*x,(.150-x)*.35),0.):0.; }
/** Where a lamp can be. Sky is never one, however bright it is, and neither is the sky between the leaves of the palms. The cables of the bridge hang in the sky, so there anything goes. */
float street(vec2 uv){ if(uv.x>.7) return 1.; return (1.-step(.5,textureLod(uMask,uv,0.).r))*(uv.x<.125?smoothstep(.582,.596,uv.y):1.); }
/** One spot of the painting. uTex2 is the later one, or the one with its lamps on. */
vec3 art(vec2 uv,float lod){
  vec3 a=textureLod(uTex,uv,lod).rgb; if(uMix<=0.) return a;
  vec3 b=textureLod(uTex2,uv,lod).rgb; if(uLamps<.5) return mix(a,b,uMix);
  vec3 near=textureLod(uTex2,uv,lod+4.).rgb; float lamp=smoothstep(.035,.17,max(b.r,b.g)-max(near.r,near.g))*street(uv);
  // Windows first, floor by floor. The bridge and its cables follow from the tower outwards.
  vec2 cell=floor(uv*uPic/vec2(15.,11.)); float turn=uv.x>.795?.62+.38*min(abs(uv.x-.9)*8.,1.):h1(cell)*.75;
  float on=smoothstep(turn-.03,turn+.03,(uMix-.12)/.8);
  return mix(mix(a,b,uMix),mix(mix(a,min(near*.9,max(a,near*.55)),uMix),max(b,a*(1.-uMix)),on),lamp); // until it is lit, a lamp looks like the wall behind it
}
vec3 view(vec2 px,float lod){ vec2 uv=(px-uMap.xy)/uMap.z/uPic; float disc=1.-step(1.,lod); // moving water, which looks through a softer copy, breaks the moon up: its path is drawn there
  float up=max(-uv.y,0.); // above the painting its top edge goes on, without its stars
  uv.x+=sin(uTime*1.15+uv.x*70.)*.0011*(1.-smoothstep(.095,.125,uv.x))*smoothstep(.33,.40,uv.y)*(1.-smoothstep(.4,.6,uv.y)); // wind in the palms
  uv=vec2(uv.x,clamp(uv.y,.002,SHORE+rocks(uv.x))); lod=max(lod,up>0.?min(up*60.,6.):0.);
  vec3 c=art(uv,lod); float open=textureLod(uMask,uv,min(lod,3.)).r;
  // The clouds move, the city does not. They also keep away from the bridge: a cable is one pixel wide, and moving sky would cut it up.
  float drift=uDrift*(1.-smoothstep(.70,.75,uv.x)*smoothstep(.08,.14,uv.y));
  drift*=smoothstep(.86,1.,textureLod(uMask,uv,5.).r); // and they come to rest softly before the city and the palms
  if(drift>0.&&lod<1.&&open>.9){
    float k=fract(uTime*.011), j=fract(k+.5); vec2 p=uv-vec2((k-.5)*.02,0.), q=uv-vec2((j-.5)*.02,0.);
    float free=step(.9,textureLod(uMask,p,2.).r)*step(.9,textureLod(uMask,q,2.).r);
    if(free>0.) c=mix(c,mix(art(p,lod),art(q,lod),abs(k-.5)*2.),drift);
  }
  c*=1.-min(up*.5,.35)*uNight;
  if(uSun.w>0.){ float d=distance(px,uSun.xy)/uSun.z;
    c+=uSunCol*uSun.w*(smoothstep(1.06,.94,d)*2.4*open+(.75*exp(-d*.75)+.2/(1.+d*d*.09))*(.3+.7*open)); }
  if(uMoonAt.w>0.){ vec2 q=(px-uMoonAt.xy)/uMoonAt.z; float d=length(q); vec2 f=moonFace(q,uMoonTurn); vec4 m=texture(uMoon,f*.5+.5)*smoothstep(1.,.97,d); float part=(1.-uMoonTurn.w)*.5;
    c=mix(c,m.rgb/max(m.a,.01)*1.25,m.a*moonLit(f,uMoonTurn)*open*uMoonAt.w*disc)+vec3(.42,.52,.72)*uMoonAt.w*part*open*(1.-.7*m.a*moonLit(f,uMoonTurn))*(.34*exp(-d*.9)+.10/(1.+d*d*.12)); }
  return c; }
`+ TRAFFIC_GLSL + `
/** The slope of the water at a place on it: x along the shore, y towards the viewer. \`fine\` is how much of a wave fits in one pixel. */
vec3 slope(vec2 p,float fine){
  const vec4 W[7]=vec4[7](vec4(.18,.98,4.6,.034),vec4(-.42,.91,7.3,.040),vec4(.55,.83,11.9,.040),vec4(-.16,.99,19.,.042),vec4(.71,.70,31.,.036),vec4(-.62,.78,47.,.034),vec4(.33,.94,71.,.030));
  p+=(vec2(vn(p*.9+uTime*.07),vn(p*.9+7.3-uTime*.05))-.5)*.9;
  vec2 s=vec2(0.); float lost=0.;
  for(int i=0;i<7;i++){ vec4 w=W[i]; float keep=1.-smoothstep(.7,2.6,w.z*fine);
    s+=w.xy*w.w*keep*cos(dot(w.xy,p)*w.z+uTime*sqrt(w.z)*1.35+float(i)*2.1); lost+=w.w*(1.-keep); }
  return vec3(s*(.55+.9*vn(p*.42+vec2(uTime*.05,-uTime*.09))),lost); // gusts: some patches are rougher than others
}
void main(){
  vec2 px=vec2(vUv.x*uRes.x,(1.-vUv.y)*uRes.y); float below=px.y-uMap.w, bank=rocks((px.x-uMap.x)/uMap.z/uPic.x)*uMap.z*uPic.y; vec3 c;
  if(below<=bank){
    vec2 q=(px-uMap.xy)/uMap.z/uPic*vec2(1920.,1080.);
    vec2 here=px;
    if(q.x>1197.&&q.y>500.&&q.y<662.&&!leg(q)){ // the cars in the painting stand still: what is just above them covers them, and traffic() drives over it
      float over=deck(q.x)-q.y, tall=covered(q.x); if(over>0.&&over<tall) px+=(tall-over)*vec2((1722.-q.x)/(205.+.78*abs(1722.-q.x)),-1.)*uMap.z*uPic.y/1080.; // along the cables, which fan out from the tower, so that they run on down to the road
    }
    c=view(px,uFine);
    if(uNight>0.&&q.x>1197.&&!leg(q)){ // after dark the painting has a trail of lamps along the edge of the deck that never moves: clean parapet from below goes over it
      float under=q.y-deck(q.x); if(under>-1.&&under<TRAIL) c=mix(c,view(vec2(here.x,here.y+2.*(TRAIL-max(under,0.))*uMap.z*uPic.y/1080.),uFine),uNight*smoothstep(-1.,.3,under)*smoothstep(TRAIL,TRAIL-.8,under));
    }
    vec2 uv=(px-uMap.xy)/uMap.z/uPic; vec3 lit=textureLod(uTex2,uv,uFine).rgb, around=textureLod(uTex2,clamp(uv,.002,.998),5.).rgb;
    // Only small lamps flicker. What is a lamp is read from the painting that has them lit: a sunset sky is brighter than that whole painting.
    float warm=smoothstep(.16,.5,min(max(c.r,c.g),max(lit.r,lit.g))-max(around.r,around.g))*step(c.b,c.r+.05)*street(uv);
    c*=1.+warm*uNight*(.45+.5*sin(uTime*1.9+vn((px-uMap.xy)/uMap.z/24.)*15.));
    c=traffic(c,q);
  } else {
    float deep=max(uRes.y-uMap.w,1.), f=FAR*deep, z=f/(below+1.5); vec2 p=vec2((px.x-uRes.x*.5)/f*z,z);
    vec3 w=slope(p,z*z/f); vec2 s=w.xy*uStir; float shade=0.;
    // Far out a wave is smaller than a pixel and slope() leaves it out, but the water by the bridge is not glass:
    // what is left of those waves is a shimmer in thin lines, closer together the further away they are.
    float far=smoothstep(.07,.22,w.z);
    if(far>0.){ float row=sqrt(below+1.)*2.6, wide=15.+below*.7;
      float n=vn(vec2(px.x/wide+uTime*.32,row-uTime*.55))+vn(vec2(px.x/wide*1.7-uTime*.41+9.,row*1.45+uTime*.38))-1.;
      s+=vec2(.42,.085)*n*far*uStir; }
    for(int i=0;i<6;i++) if(uFloat[i].z>0.){ // rings and a shadow round whatever floats
      vec2 q=(px-uFloat[i].xy)*vec2(1.,3.4)/uFloat[i].z; float d=length(q);
      s+=q/max(d,.01)*sin(d*21.-uTime*3.1)*(i>3?.012:.05)*exp(-max(d-.9,0.)*2.6)*smoothstep(.5,.95,d); shade=max(shade,exp(-max(d-.72,0.)*5.));
    }
    for(int i=0;i<8;i++){ // rings from a splash or a touch: x, y, radius, strength
      vec4 r=uRing[i]; if(r.w<=0.) continue; vec2 q=(px-r.xy)*vec2(1.,3.4); float d=length(q), len=2.6+r.z*.13, e=(d-r.z)/len;
      if(abs(e)<3.4) s+=q/max(d,.5)*sin(e*2.6)*exp(-e*e*.42)*r.w;
    }
    if(uFloat[4].z>0.){ // its wake: two arms that open and fade behind it
      vec2 q=(px-uFloat[4].xy)*vec2(1.,3.4)/uFloat[4].z; float back=-q.x-.55, arm=(abs(q.y)-.1-back*.3)*4.2;
      if(back>0.) s.y+=.06*exp(-arm*arm)*exp(-back*.62)*min(back*3.,1.)*sin(back*15.-abs(q.y)*9.+uTime*3.4);
    }
    float tilt=below/f, face=clamp(tilt+s.y*1.15+.02,0.,1.), mirror=.03+.97*pow(1.-face,4.6);
    // The mirror image of the shore, pulled into long broken streaks by the waves.
    float reach=f*.17; vec3 r=vec3(0.); float spread=8.+reach*w.z*1.5, soft=1.2+min(w.z*9.,2.2);
    for(int i=0;i<4;i++){ float k=(float(i)-1.5)/2.; float up=abs((below-bank)*.94+s.y*reach+k*spread);
      r+=view(vec2(px.x+s.x*(below*1.6+14.),uMap.w+bank-min(up,uMap.w*1.2)-1.),soft); }
    r*=.25;
    vec2 uv=(px+s*vec2(26.,60.)*min(below/90.,1.)-uMap.xy)/uMap.z/uPic; uv=vec2(clamp(uv.x,.002,.998),clamp(uv.y,.65,.99));
    vec3 grain=art(uv,.6), body=art(vec2(.42,.95),8.); body=mix(body*mix(body,vec3(.32,.62,.78),.45)*1.05,body*.42,uNight);
    c=mix(body,r,mirror); c=mix(c,grain,mix(.3,.3,uNight));
    // Where a wave faces the light it flashes: a road of light under the sun or the moon, and a few sparks everywhere by day.
    float road=max(uSun.w*exp(-abs(px.x-uSun.x)/(uSun.z*1.6+below*.5)),uMoonAt.w*(1.-uMoonTurn.w)*.275*exp(-abs(px.x-uMoonAt.x)/(uMoonAt.z*.9+below*.22)));
    float spark=smoothstep(.13,.3,s.y+(vn(p*vec2(38.,90.)+uTime*1.3)-.5)*.34)*(1.-smoothstep(.25,.9,w.z));
    c+=mix(vec3(.8,.88,1.),uSunCol,step(.01,uSun.w))*spark*(road*.95+.10*(1.-uNight));
    if(uMoonAt.w>0.){ float path=exp(-abs(px.x-uMoonAt.x+s.x*40.)/(uMoonAt.z*.42+below*.2)), glint=mix(smoothstep(-.01,.15,s.y+(vn(p*vec2(9.,30.)+uTime*.8)-.5)*.16),.42,smoothstep(.25,.95,w.z));
      c+=vec3(.80,.87,1.)*uMoonAt.w*(1.-uMoonTurn.w)*.5*path*glint*.42*exp(-below/(deep*.55)); }
    vec4 still=vec4(0.); float streak=min(below*.16+6.,30.); // whatever floats, seen in the water
    for(int i=0;i<5;i++){ float k=(float(i)-2.)/2.; vec2 q=px+vec2(s.x*(below*1.5+18.),s.y*reach*.42+k*streak*.45); still+=texture(uRefl,vec2(q.x/uRes.x,1.-q.y/uRes.y)); }
    still*=.2; float fade=exp(-below/(uRes.y*.36))*mix(.62,.95,uNight);
    c=mix(c,still.rgb/max(still.a,.05),clamp(still.a,0.,1.)*fade*clamp(mirror*1.25,.35,1.));
    c+=max(still.rgb-.8,0.)*fade*uNight;
    c*=1.-shade*mix(.34,.22,uNight);
  }
  o=vec4(max(c,0.),1.);
}`;

export const SPRITE_VS = PLACE + `
uniform vec4 uA; uniform vec2 uT; uniform vec4 uBox,uUv; uniform float uLean; out vec2 vUv; out vec2 vQ; out float vHigh; out vec2 vAt;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vQ=q; vUv=mix(uUv.xy,uUv.zw,q);
  vec2 l=mix(uBox.xy,uBox.zw,q); l.x+=uLean*l.y*l.y; l=uT+mat2(uA.xy,uA.zw)*l; vHigh=l.y; vAt=l; gl_Position=place(l); }`;

export const SPRITE_FS = NOISE + `
in vec2 vUv; in vec2 vQ; in float vHigh; in vec2 vAt; out vec4 o; uniform sampler2D uTex,uMask; uniform vec4 uBehind; /* the painting this thing flies behind the towers of: left, top, 1/width, 1/height */ uniform float uCut; /* the surface, for what leaps through it at an angle */ uniform float uTime,uAlpha,uGlow,uWave,uFlash,uBlue,uSheen,uKind,uSink,uRound,uCloth; uniform vec3 uGrade; uniform vec4 uLamp; // a flame on board: place in the picture, width of the picture for one unit of height, strength
void main(){
  vec2 uv=vUv; float fold=0.;
  if(uCloth>0.){ // a flag: held at the pole, freer the further from it (uSheen: how far its own wind has blown, uWave: how short its folds are)
    float loose=clamp((uv.x-.07)/.82,0.,1.), at=uv.x*(15.+uWave)-uSheen+uv.y*2.6; fold=cos(at)*loose*uCloth;
    uv+=vec2(cos(at*.5)*.012,sin(at)*.021+loose*.012)*loose*uCloth; uv.y-=max(1.-uCloth,0.)*.055*loose*loose; // in a lull the free side sinks
  }
  vec4 t=texture(uTex,uv);
  float line=1.-uSink-uRound*(1.-sqrt(max(1.-pow(vQ.x*2.-1.,2.),0.)))+(1.-uRound*10.)*(sin(vQ.x*19.+uTime*1.9)+.6*sin(vQ.x*41.-uTime*2.7))*.011*step(.001,uSink), wet=smoothstep(line+.016,line-.008,vQ.y); // the part under water
  if(uCut>0.) wet*=smoothstep(uCut+.7,uCut-.7,vHigh);
  if(uBehind.z>0.) t*=texture(uMask,(vAt-uBehind.xy)*uBehind.zw).r;
  t*=wet; vec3 halo=vec3(0.), near=vec3(0.);
  if(uLamp.w>0.){
    vec2 g=(vQ-uLamp.xy)*vec2(uLamp.z,1.); float d=length(g);
    halo=uLamp.w*(vec3(1.5,1.05,.5)*exp(-dot(g*vec2(1.25,1.),g*vec2(1.25,1.))*900.)+vec3(1.,.5,.16)*(.34*exp(-d*13.)+.05*exp(-d*4.5)))*smoothstep(.62,.3,d);
    near=vec3(1.15,.62,.25)*uLamp.w*exp(-d*2.7); // its light on whoever sits close by
  }
  if(t.a<.004){ if(halo.r<.003) discard; o=vec4(halo,0.); return; }
  vec3 c=t.rgb/t.a*(1.+.34*fold);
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
  if(uSink>0.) c*=1.-.45*smoothstep(line-.2,line,vQ.y);
  o=vec4(c*(uGrade+near),1.)*t.a*uAlpha+vec4(halo,0.);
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

/** A lamp far away: a bright point and the glow round it. */
export const LAMP_FS = `
in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord*2.-1.); if(d>1.) discard; o=vec4(vC.rgb*vC.a*(exp(-d*d*26.)*2.2+.22*pow(1.-d,3.)),0.); }`;

export const RING_FS = `
in vec2 vQ; in vec2 vUv; out vec4 o; uniform float uAlpha,uWave;
void main(){ float d=length(vQ*2.-1.); float r=exp(-pow((d-.82)*13.,2.))+.5*exp(-pow((d-.5)*13.,2.)); o=vec4(vec3(1.,.82,.6)*r*uAlpha*step(d,1.),0.); }`;

/** Lake flies, each in a square of its own. aP: x, y, width, how the wings stand. aC: colour, strength. */
export const INSECT_VS = PLACE + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform float uPx; out vec4 vC; out float vKind;
void main(){ gl_Position=place(aP.xy); gl_PointSize=max(aP.z*uPx,4.); vC=aC; vKind=aP.w; }`;
export const INSECT_FS = `
in vec4 vC; in float vKind; out vec4 o;
float spot(vec2 q,vec2 at,vec2 along,float len,float wide){ vec2 d=q-at; float a=dot(d,along)/len, b=dot(d,vec2(-along.y,along.x))/wide; return exp(-(a*a+b*b)*2.2); }
void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard;
  // A slim body with a long tail, and wings held up over it.
  float body=spot(q,vec2(0.,.12),normalize(vec2(.35,1.)),.34,.11), tail=spot(q,vec2(.2,.62),normalize(vec2(.35,1.)),.34,.05)*.6;
  float lean=mix(.16,.6,vKind); vec2 up=normalize(vec2(lean,-1.)), over=vec2(-up.x,up.y);
  float wing=spot(q,vec2(0.,.05)+up*.4,up,.46,.2)+spot(q,vec2(0.,.05)+over*.4,over,.46,.2);
  float a=clamp(body+tail+wing*.72,0.,1.)*vC.a; o=vec4(mix(vC.rgb,vC.rgb*vec3(.8,.66,.46),clamp(body*1.2,0.,1.))*a,a*.9); }`;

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
in vec2 vUv; out vec4 o; uniform sampler2D uTex,uB1,uB2; uniform vec3 uVeil; uniform vec4 uScrim,uSun; uniform vec2 uShore; uniform float uBloom,uTime,uFlash,uIn,uFade,uLine; uniform vec2 uRes;
void main(){
  vec3 c=texture(uTex,vUv).rgb+uBloom*(texture(uB1,vUv).rgb*.55+texture(uB2,vUv).rgb*.95)+uFlash;
  c=mix(c,1.-.08*exp((.92-c)/.08),step(.92,c)); // roll highlights off instead of clipping them
  float y=1.-vUv.y;
  // Calm the picture behind the text. uScrim: right edge, top, bottom (0..1), strength.
  float s=(1.-smoothstep(uScrim.x*.55,uScrim.x,vUv.x))*smoothstep(uScrim.y-.14,uScrim.y,y)*(1.-smoothstep(uScrim.z,uScrim.z+(uScrim.x>1.5?.055:.10),y));
  s*=smoothstep(mix(-.3*uShore.y,uShore.x,smoothstep(uLine-.16,uLine,y)),uShore.y,vUv.x); // the water before the words stays clear of it; across the sky it comes in too slowly to have an edge
  if(uSun.w>0.) s*=1.-uSun.w*(1.-smoothstep(1.,2.9,distance(vec2(vUv.x,y)*uRes,uSun.xy)/uSun.z)); // the shade opens for the setting sun
  float lum=max(c.r,max(c.g,c.b));
  c=mix(c,uVeil,s*uScrim.w);
  if(uVeil.r<.5) c*=mix(1.,min(1.,.2/max(lum*(1.-uScrim.w),.2)),s); // light ink: lights behind it are dimmed most, dark water hardly at all
  else c+=s*max(.74-dot(c,vec3(.3,.59,.11)),0.); // dark ink: whatever is dark behind it is lifted most
  c+=(h1(vUv*uRes+fract(uTime))-.5)*.012;
  float a=smoothstep(0.,uFade/uRes.y,vUv.y)*uIn;
  o=vec4(clamp(c,0.,1.)*a,a);
}`;
