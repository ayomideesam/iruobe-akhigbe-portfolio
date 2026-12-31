/**
 * Vehicles on the bridge and on the road along the shore. The bridge is the Lekki-Ikoyi Link Bridge: saloons, SUVs, pick-ups, vans,
 * private minibuses, light trucks and power bikes may use it. Danfos, okadas, kekes and heavy trucks may not, so a danfo only
 * drives along the shore. Lagos never sleeps, so there is always somebody on the road. Places are pixels of a painting 1920 wide.
 */

/** The top of the parapet, from the shore to the right-hand edge. */
export const DECK: readonly (readonly [x: number, y: number])[] = [
  [1196, 660], [1240, 651.5], [1280, 643.5], [1320, 632.5], [1360, 621.5], [1400, 612], [1440, 604], [1480, 596.5], [1520, 588.5], [1560, 581.5], [1600, 575], [1666, 565], [1690, 561.5], [1740, 553.5], [1784, 547], [1820, 543], [1860, 538.5], [1920, 531]
];
export function deckAt(x: number): number {
  const i = Math.max(1, Math.min(DECK.length - 1, DECK.findIndex(([at]) => at > x))), [x0, y0] = DECK[i - 1], [x1, y1] = DECK[i];
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}

export interface Side { dense: number; pace: number; }
/**
 * Hour, then how many of the places on the road are taken and the speed in metres a second: to Ikoyi, and to Lekki.
 * The rush is 6:30 to 9:30 and 16:30 to 20:00, the hours Lagos State itself uses. Work lies on the Ikoyi side, so it goes in by morning and out by evening.
 */
const FLOW: readonly (readonly [hour: number, inDense: number, inPace: number, outDense: number, outPace: number])[] = [
  [0, .15, 15, .19, 15], [3, .09, 16, .09, 16], [5.5, .3, 13.5, .17, 15], [6.5, .76, 7, .32, 12], [8, .97, 4.5, .38, 11], [9.5, .72, 7.5, .38, 11], [12, .42, 11, .42, 11],
  [15.5, .42, 11, .55, 9], [16.5, .44, 10, .8, 6.5], [18, .42, 10.5, .97, 4.5], [20, .38, 11, .74, 7.5], [22, .3, 13, .36, 12.5], [24, .15, 15, .19, 15]
];
/** Weekends and the public holidays of the season: people are out, but nobody queues for work. */
export function restDay(day: string): boolean {
  const week = new Date(Date.parse(day)).getUTCDay();
  return week === 0 || week === 6 || ['12-25', '12-26', '01-01'].includes(day.slice(5));
}
export function trafficAt(hour: number, rest = false): { ikoyi: Side; lekki: Side } {
  const i = FLOW.findIndex(([h]) => h > hour), a = FLOW[i - 1], b = FLOW[i], t = (hour - a[0]) / (b[0] - a[0]), at = (n: number) => a[n] + (b[n] - a[n]) * t;
  const side = (n: number): Side => rest ? { dense: Math.min(at(n) * .8, .4), pace: Math.max(at(n + 1), 11) } : { dense: at(n), pace: at(n + 1) };
  return { ikoyi: side(1), lekki: side(3) };
}

/** A slow patch moves back through a queue: how often one passes, how long it is, and how far it holds the cars back, in metres. */
export const WAVE = { turn: .3, bend: .018 } as const;
/** Metres of road a vehicle takes in a queue. Where the road is not full, places stay empty. */
export const PLACE = 6.8;
export const swayAt = (pace: number): number => .85 * pace / WAVE.turn * Math.max(0, Math.min(1, (9 - pace) / 4));

/** The sheet: a row for each vehicle coming and one for it going, a column for each paint. A cell is 7 by 3.25 metres. */
export const SHEET = { wide: 7, tall: 3.25, paints: 8 } as const;
export interface Vehicle {
  name: string;
  /** The part of the traffic it is on the bridge, and along the shore. */
  bridge: number; shore: number;
  /** Half of what we see of its length, in metres. */
  half: number;
  /** Where its two headlamps and its two tail lamps are, from the middle of the cell and above the road. */
  head: readonly [number, number, number, number]; tail: readonly [number, number, number, number];
}
export const VEHICLES: readonly Vehicle[] = [
  { name: 'compact saloon', bridge: .24, shore: .22, half: 2.05, head: [1.19, .71, 1.95, .67], tail: [1.02, .89, 1.81, .91] },
  { name: 'saloon', bridge: .18, shore: .15, half: 2.13, head: [1.17, .72, 1.99, .68], tail: [.94, .88, 1.85, .88] },
  { name: 'crossover', bridge: .16, shore: .10, half: 2.05, head: [1.06, .98, 1.93, .93], tail: [.82, 1.14, 1.69, 1.15] },
  { name: 'SUV', bridge: .13, shore: .07, half: 2.17, head: [1.14, 1.09, 2.01, 1.07], tail: [.71, 1.34, 1.77, 1.28] },
  { name: 'pick-up', bridge: .08, shore: .06, half: 2.28, head: [1.27, 1.07, 2.16, 1.05], tail: [.88, 1.08, 2, 1.10] },
  { name: 'family van', bridge: .08, shore: .06, half: 2.15, head: [1.02, .95, 1.98, .90], tail: [.76, 1.08, 1.77, 1.08] },
  { name: 'minibus', bridge: .05, shore: .24, half: 2.32, head: [1.30, .97, 2.22, .97], tail: [.88, 1.04, 1.98, 1.11] },
  { name: 'light truck', bridge: .04, shore: .06, half: 2.6, head: [1.64, .97, 2.51, .97], tail: [1.06, .72, 1.98, .74] },
  { name: 'power bike', bridge: .04, shore: .04, half: .92, head: [.62, .78, .62, .78], tail: [.64, .85, .64, .85] }
];
/** White, silver, black, grey, wine, blue, gold, red. The red minibus is a danfo instead, yellow with its two black lines. */
export const PAINTS = [.20, .20, .17, .14, .07, .07, .11, .04] as const;
export const DANFO = { vehicle: 6, paint: 7 } as const;

/** Metres across the bright part of a lamp, small enough to sit on its glass. */
export const LAMP_SPOT = .26;
/** GLSL that turns a chance `h` into a number, each as often as its share says. */
const pickGlsl = (shares: readonly number[]): string => shares.map((share, i) => `if((h-=${share.toFixed(3)})<0.) return ${i};`).join(' ');

/**
 * The painted cars stand still, so what is behind them is drawn over them and the ones that move come on top. Nigeria drives on the
 * right: on the side of the bridge we see they come towards us, to the right, with their headlamps; on the far side they show us their tail lamps.
 * uRoad: metres driven to Ikoyi and to Lekki, headlamps, and how many pixels of the painting one pixel of the scene is.
 * uFlow: how full the road is to Ikoyi and to Lekki, and how far the slow patches hold them back. uDay: the daylight on them.
 */
export const TRAFFIC_GLSL = `
uniform vec4 uRoad,uFlow; uniform vec3 uDay; uniform sampler2D uCars;
const vec2 DECK[${DECK.length}]=vec2[${DECK.length}](${DECK.map(([x, y]) => `vec2(${x.toFixed(1)},${y.toFixed(1)})`).join(',')});
const float NEAR_M=.005, TRAIL=4.5; // how far down the painted lamps reach
/** Pixels in a metre along the bridge, which comes towards us. */
float metre(float x){ return 1.6+NEAR_M*(x-1196.); }
float deck(float x){ float y=DECK[0].y; for(int i=1;i<${DECK.length};i++){ vec2 a=DECK[i-1], b=DECK[i]; if(x>=a.x) y=mix(a.y,b.y,(x-a.x)/(b.x-a.x)); } return y; }
/** The leg of the tower stands before the road. */
bool leg(vec2 q){ float slant=(q.y-530.)*.13; return q.x>1674.8-slant&&q.x<1686.6-slant*.5; }
const float HALF[${VEHICLES.length}]=float[${VEHICLES.length}](${VEHICLES.map(v => v.half.toFixed(2)).join(',')});
const vec4 LAMP[${VEHICLES.length * 2}]=vec4[${VEHICLES.length * 2}](${VEHICLES.flatMap(v => [v.head, v.tail]).map(l => `vec4(${l.map(n => n.toFixed(2)).join(',')})`).join(',')});
int vehicleOf(float h,bool shore){ if(shore){ ${pickGlsl(VEHICLES.map(v => v.shore))} } else { ${pickGlsl(VEHICLES.map(v => v.bridge))} } return 0; }
int paintOf(int kind,float h,bool shore){
  if(kind==${DANFO.vehicle}) return shore?${DANFO.paint}:h<.7?0:1; // no danfo on the bridge
  if(kind==7) return h<.5?0:h<.75?5:7;
  if(kind==8) return h<.3?7:h<.6?5:h<.85?2:0;
  ${pickGlsl(PAINTS)} return 0; }
/**
 * One lane. s and v: metres along the road and above it. go: 1 to the right, -1 to the left. gone: metres driven. fill: how full it is.
 * sway: how far a slow patch holds the cars back. px: metres in one pixel. The cars close up where they are slow and spread out where they are quick.
 */
vec3 lane(vec3 c,float s,float v,float go,float gone,float fill,float sway,float seed,float px,bool shore){
  float x=s*go, turn=uTime*${WAVE.turn}+x*${WAVE.bend}+seed*2.1, near=1.-sway*${WAVE.bend}*sin(turn);
  float road=x-gone+sway*cos(turn)+seed*37., id=floor(road/${PLACE}), pick=h1(vec2(id,seed));
  if(pick>fill*mix(.72+.5*vn(vec2(id*.19,seed)),1.05,fill*fill*fill)) return c; // in groups, until the road is full
  int kind=vehicleOf(h1(vec2(id+.5,seed*3.1)),shore), row=kind*2+(go<0.?1:0); float end=${PLACE / 2}/near, at=(road-(id+.5)*${PLACE})/near;
  float room=max(${PLACE / 2}/(1.+sway*${WAVE.bend})-HALF[kind]-.12,0.), u=(at-(h1(vec2(id*1.3,seed+2.))-.5)*2.*room)*go; // nobody keeps his distance exactly
  float dark=uRoad.z; vec3 street=dark*vec3(.43,.35,.26); // after dark the street lamps are on them
  if(abs(u)<3.4&&v>0.&&v<3.2){
    float fine=clamp(log2(px*float(textureSize(uCars,0).x)/${(SHEET.wide * SHEET.paints).toFixed(1)})-.35,0.,2.);
    vec4 car=textureLod(uCars,vec2((float(paintOf(kind,h1(vec2(id*1.7,seed+9.)),shore))+u/${SHEET.wide.toFixed(1)}+.5)/${SHEET.paints.toFixed(1)},(float(row)+1.-v/${SHEET.tall})/${(VEHICLES.length * 2).toFixed(1)}),fine);
    c=c*(1.-car.a)+car.rgb*(uDay+street)+car.a*dark*vec3(.022,.016,.010);
  }
  float late=h1(vec2(id+.25,seed+4.))*.65, on=smoothstep(late,late+.35,dark); // off by day; as it gets dark one driver after another puts them on
  if(on>0.){ vec4 l=LAMP[row]; float wide=max(${LAMP_SPOT.toFixed(2)},px*.8), a=length(vec2(u-l.x,v-l.y))/wide, b=kind==8?99.:length(vec2(u-l.z,v-l.w))/wide;
    float edge=smoothstep(0.,.5,end-abs(at)), spot=exp(-a*a*1.5)+.8*exp(-b*b*1.5), glow=exp(-a*1.1)+.7*exp(-b*1.1);
    float slows=sway>.5?smoothstep(.15,.7,dot(vec2(cos(turn),sin(turn)),vec2(-.77,-.64))+(pick-.5)*.3)*min(sway/6.,1.):0.; // a foot on the brake
    c+=on*edge*(go>0.?vec3(1.,.95,.82)*(1.7*spot+.20*glow):vec3(1.,.09,.04)*(mix(.7,1.9,slows)*spot+mix(.07,.24,slows)*glow)); }
  return c;
}
/** How far up the painted cars and their lights reach, in pixels of the painting. */
float covered(float x){ return 5.2+1.35*metre(x); }
vec3 traffic(vec3 c,vec2 q){
  if(q.x>1197.&&q.y>500.&&q.y<662.&&!leg(q)){
    float m=metre(q.x), v=(deck(q.x)-q.y)/m+.32; float px=uRoad.w/m; if(v<.32-px||v>4.5) return c;
    float s=log(m/1.6)/NEAR_M, on=smoothstep(1197.,1222.,q.x)*smoothstep(.32-px*.7,.32+px*.7,v); vec3 k=c;
    k=lane(k,s,v+.2,-1.,uRoad.x*1.13,uFlow.x,uFlow.z,2.,px,false); k=lane(k,s,v+.12,-1.,uRoad.x*.94,uFlow.x,uFlow.z,5.,px,false);
    k=lane(k,s,v,1.,uRoad.y*1.08,uFlow.y*.94,uFlow.w,1.,px,false); k=lane(k,s,v,1.,uRoad.y*.9,uFlow.y*.94,uFlow.w,4.,px,false);
    return mix(c,k,on);
  }
  if(q.x>388.&&q.x<1200.&&q.y>655.&&q.y<671.2){ // the road along the shore, seen from the side
    float v=(670.4-q.y)/1.4, px=uRoad.w/1.4, on=smoothstep(388.,412.,q.x)*(1.-smoothstep(1176.,1200.,q.x)); vec3 k=c;
    float full=(uFlow.x+uFlow.y)*.45;
    k=lane(k,q.x/1.4,v-.35,-1.,uRoad.x*1.05,full,0.,7.,px,true); k=lane(k,q.x/1.4,v,1.,uRoad.y*.92,full,0.,8.,px,true);
    return mix(c,k,on);
  }
  return c;
}
`;
