/**
 * Cars on the bridge and on the road along the shore. Lagos never sleeps, so there is always somebody on the road:
 * thick and slow at rush hour, thin and quick in the small hours. Places are pixels of a painting 1920 wide.
 */

/** The top of the parapet, from the shore to the right-hand edge. */
export const DECK: readonly (readonly [x: number, y: number])[] = [
  [1196, 660], [1240, 651.5], [1280, 643.5], [1320, 632.5], [1360, 621.5], [1400, 612], [1440, 604], [1480, 596.5], [1520, 588.5], [1560, 581.5], [1600, 575], [1666, 565], [1690, 561.5], [1740, 553.5], [1784, 547], [1820, 543], [1860, 538.5], [1920, 531]
];
export function deckAt(x: number): number {
  const i = Math.max(1, Math.min(DECK.length - 1, DECK.findIndex(([at]) => at > x))), [x0, y0] = DECK[i - 1], [x1, y1] = DECK[i];
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}

/** Hour, how many of the places on the road are taken, and the speed in metres a second. */
const FLOW: readonly (readonly [hour: number, dense: number, pace: number])[] = [
  [0, .36, 14.5], [4.5, .3, 16], [6, .6, 12], [7.5, .9, 6.5], [9.5, .78, 8.5], [12, .64, 11], [15.5, .74, 9], [17.5, .93, 5.5], [20, .84, 7.5], [22, .56, 11.5], [24, .36, 14.5]
];
export function trafficAt(hour: number): { dense: number; pace: number } {
  const i = FLOW.findIndex(([h]) => h > hour), [h0, d0, p0] = FLOW[i - 1], [h1, d1, p1] = FLOW[i], t = (hour - h0) / (h1 - h0);
  return { dense: d0 + (d1 - d0) * t, pace: p0 + (p1 - p0) * t };
}

/** A car is 4.4 m long. Its lamps sit in its corners, a little in from the ends, so their light never leaves the car behind. In metres from its middle. */
export const CAR = { half: 2.2, head: 1.93, tail: 1.98, spot: .4 } as const;
/** Paint, and the part of all cars that has it. Whites, silvers and blacks lead as they do everywhere; the yellow is the Lagos danfo and taxi. */
export const PAINTS: readonly (readonly [share: number, rgb: readonly [number, number, number]])[] = [
  [.23, [.86, .87, .88]], [.15, [.60, .62, .64]], [.10, [.085, .09, .10]], [.09, [.27, .29, .31]], [.17, [.93, .62, .05]], [.11, [.62, .05, .05]], [.11, [.07, .24, .64]], [.04, [.05, .34, .22]]
];

/**
 * The painted cars stand still, so what is behind them is drawn over them and the ones that move come on top. Nigeria drives on the
 * right: on the side of the bridge we see they come towards us, to the right, with their headlamps; on the far side they show us their tail lamps.
 * uRoad: metres driven, how full the road is, headlamps, and how many pixels of the painting one pixel of the scene is. uDay: the daylight on them.
 */
export const TRAFFIC_GLSL = `
uniform vec4 uRoad; uniform vec3 uDay;
const vec2 DECK[${DECK.length}]=vec2[${DECK.length}](${DECK.map(([x, y]) => `vec2(${x.toFixed(1)},${y.toFixed(1)})`).join(',')});
const float NEAR_M=.005, TRAIL=4.5; // how far down the painted lamps reach
/** Pixels in a metre along the bridge, which comes towards us. */
float metre(float x){ return 1.6+NEAR_M*(x-1196.); }
float deck(float x){ float y=DECK[0].y; for(int i=1;i<${DECK.length};i++){ vec2 a=DECK[i-1], b=DECK[i]; if(x>=a.x) y=mix(a.y,b.y,(x-a.x)/(b.x-a.x)); } return y; }
/** The leg of the tower stands before the road. */
bool leg(vec2 q){ float slant=(q.y-530.)*.13; return q.x>1674.8-slant&&q.x<1686.6-slant*.5; }
vec3 paintOf(float h){ ${PAINTS.map(([share, rgb]) => `if((h-=${share.toFixed(3)})<0.) return vec3(${rgb.map(c => c.toFixed(3)).join(',')});`).join(' ')} return vec3(.6); }
/** One lane. s and v: metres along the road and above it. go: 1 to the right, -1 to the left. px: metres in one pixel. lamps: how much of the head and tail lamps we see. */
vec3 lane(vec3 c,float s,float v,float go,float pace,float seed,float px,float fill,vec2 lamps){
  float road=s*go-uRoad.x*pace+seed*37., id=floor(road/10.), pick=h1(vec2(id,seed)), kind=h1(vec2(id+.5,seed*3.1));
  if(pick>uRoad.y*fill*(.72+.5*vn(vec2(id*.19,seed)))) return c;
  float u=fract(road/10.)*10.-5.-(kind-.5)*2.6-sin(uTime*.21+pick*40.)*.7; // nobody keeps his distance exactly
  float tall=kind>.62?1.24:1., soft=max(px*.75,.05), top=.92*tall, roof=1.46*tall, up=clamp((v-top)/(roof-top),0.,1.);
  float body=smoothstep(${CAR.half.toFixed(2)}+soft,${CAR.half.toFixed(2)}-soft,abs(u))*smoothstep(top+soft,top-soft,v);
  float cabin=smoothstep(-1.95+.35*up-soft,-1.95+.35*up+soft,u)*smoothstep(1.15-.75*up+soft,1.15-.75*up-soft,u)*smoothstep(roof+soft,roof-soft,v);
  vec3 street=uRoad.z*vec3(.43,.35,.26), paint=paintOf(h1(vec2(id*1.7,seed+9.)))*(uDay+street)+uRoad.z*vec3(.030,.021,.013), glass=vec3(.10,.125,.15)*(uDay+street*.8)+street*.10; // after dark the street lamps are on them
  c=mix(c,mix(paint,glass,smoothstep(top-soft,top+soft,v)*smoothstep(roof,roof-.3,v)),max(body,cabin));
  c+=(1.-uRoad.z)*body*smoothstep(top-.34,top,v)*vec3(.17,.19,.22); // the sky on the bonnet
  c+=(1.-uRoad.z)*cabin*(1.-body)*pow(max(sin(s*.11+pick*31.),0.),40.)*.22; // the sky passes over the glass, never as bright as a lamp
  float late=h1(vec2(id+.25,seed+4.))*.65, on=smoothstep(late,late+.35,uRoad.z); // off by day; as it gets dark one driver after another puts them on
  if(on>0.){ float wide=max(${CAR.spot.toFixed(2)},px*.9);
    vec2 h=vec2(u-${CAR.head.toFixed(2)},v-.66)/wide, t=vec2(u+${CAR.tail.toFixed(2)},v-.74)/wide; float dh=dot(h,h), dt=dot(t,t), out_=smoothstep(3.4,2.5,abs(u));
    c+=on*out_*(lamps.x*vec3(1.,.95,.82)*(1.8*exp(-dh*1.5)+.20*exp(-sqrt(dh)*1.5))+lamps.y*vec3(1.,.09,.04)*(1.1*exp(-dt*1.6)+.12*exp(-sqrt(dt)*1.5))); }
  return c;
}
/** How far up the painted cars and their lights reach, in pixels of the painting. */
float covered(float x){ return 5.2+1.35*metre(x); }
vec3 traffic(vec3 c,vec2 q){
  if(q.x>1197.&&q.y>500.&&q.y<662.&&!leg(q)){
    float m=metre(q.x), v=(deck(q.x)-q.y)/m+.32; float px=uRoad.w/m; if(v<.32-px||v>4.5) return c;
    float s=log(m/1.6)/NEAR_M, on=smoothstep(1197.,1222.,q.x)*smoothstep(.32-px*.7,.32+px*.7,v); vec3 k=c;
    k=lane(k,s,v+.2,-1.,1.13,2.,px,1.,vec2(.0,1.)); k=lane(k,s,v+.12,-1.,.94,5.,px,1.,vec2(.0,1.));
    k=lane(k,s,v,1.,1.08,1.,px,.94,vec2(1.,.12)); k=lane(k,s,v,1.,.9,4.,px,.94,vec2(1.,.12));
    return mix(c,k,on);
  }
  if(q.x>388.&&q.x<1200.&&q.y>655.&&q.y<671.2){ // the road along the shore, seen from the side
    float v=(670.4-q.y)/1.4, px=uRoad.w/1.4, on=smoothstep(388.,412.,q.x)*(1.-smoothstep(1176.,1200.,q.x)); vec3 k=c;
    k=lane(k,q.x/1.4,v-.35,-1.,1.05,7.,px,.8,vec2(.75,.6)); k=lane(k,q.x/1.4,v,1.,.92,8.,px,.8,vec2(.75,.6));
    return mix(c,k,on);
  }
  return c;
}
`;
