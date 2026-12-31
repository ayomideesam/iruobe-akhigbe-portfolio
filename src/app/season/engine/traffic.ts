import { holidayOn, isWorkingDay } from '../holidays';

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

/** The bridge comes towards us: a metre of it grows by this much with every pixel to the right. The shore keeps its distance. */
const NEAR = .005, SHORE_METRE = 1.4;
/** The road along the shore feeds the bridge: it queues when the bridge does, with a few more gaps. */
const SHORE_FILL = .9;

/** Where the cables meet the road, and how far each leans for a pixel of height. The lamp posts between them stand straight. */
export const CABLES: readonly (readonly [x: number, lean: number])[] = [
  [1465, .64], [1496.5, .6], [1530, .55], [1562, .5], [1593, .46], [1625.5, .4], [1823, -.36], [1855.5, -.46], [1899, -.79], [1929.5, -.72]
];

export interface Side { dense: number; pace: number; }
/** Hour, then how many of the places on the road are taken and the speed in metres a second: to Ikoyi, and to Lekki. */
export type Row = readonly [hour: number, inDense: number, inPace: number, outDense: number, outPace: number];
/**
 * How a day in Lagos usually goes, not a measurement. The rush is 6:30 to 9:30 and 16:30 to 20:00, the hours Lagos State itself uses.
 * Work lies on the Ikoyi side, so it goes in by morning and out by evening. Drivers in Lagos call Monday morning and Friday evening
 * the worst. A morning runs to noon and an evening from there, so a day between two holidays gets the heavy half of both.
 */
const MORNING: Record<'usual' | 'first', readonly Row[]> = {
  usual: [[0, .15, 15, .19, 15], [3, .09, 16, .09, 16], [5.5, .3, 13.5, .17, 15], [6.5, .76, 7, .32, 12], [8, .97, 4.5, .38, 11], [9.5, .72, 7.5, .38, 11], [12, .42, 11, .42, 11]],
  /** Back after days off: everybody leaves earlier, and it takes longer to clear. */
  first: [[0, .15, 15, .16, 15], [3, .1, 16, .09, 16], [5, .3, 13.5, .17, 15], [6, .76, 7, .32, 12], [7, .97, 4.5, .4, 11], [8.5, .99, 4.2, .42, 11], [10.5, .74, 7.5, .42, 11], [12, .46, 10.5, .42, 11]]
};
const EVENING: Record<'usual' | 'last', readonly Row[]> = {
  usual: [[15.5, .42, 11, .55, 9], [16.5, .44, 10, .8, 6.5], [18, .42, 10.5, .97, 4.5], [20, .38, 11, .74, 7.5], [22, .3, 13, .36, 12.5]],
  /** The day before days off: people leave early, and others drive in for the night out. */
  last: [[14, .46, 10.5, .6, 9], [15.5, .5, 9.5, .86, 6], [17, .52, 9.5, .99, 4.2], [19.5, .58, 9, .95, 4.8], [21.5, .52, 9.8, .66, 8.4], [23, .4, 12, .46, 11]]
};
const OFF: Record<'saturday' | 'sunday' | 'holiday', readonly Row[]> = {
  /** Late home from Friday, then markets, weddings and parties from noon: slow, but it never stands. */
  saturday: [[0, .32, 13, .38, 12.5], [3, .14, 15.5, .17, 15.5], [7, .18, 15, .16, 15], [10, .36, 12, .34, 12], [13, .5, 10, .5, 10], [16, .6, 8.6, .58, 9], [19, .62, 8.2, .6, 8.6], [22, .48, 10.5, .5, 10]],
  /** To church and back, and in the evening home from the beaches, which lie beyond Lekki. */
  sunday: [[0, .34, 13, .36, 12.5], [3, .14, 15.5, .16, 15.5], [6, .1, 16, .1, 16], [8, .34, 12.5, .3, 13], [10.5, .22, 14, .22, 14], [13, .44, 11, .42, 11], [15, .36, 12, .44, 11], [18, .56, 9.1, .36, 12], [20, .38, 12, .28, 13], [22, .2, 14.5, .2, 14.5]],
  /** A late start, then visits. */
  holiday: [[0, .22, 14, .24, 14], [3, .1, 16, .1, 16], [9, .14, 15.5, .14, 15.5], [12, .3, 13, .3, 13], [16, .44, 11, .48, 10.5], [19, .46, 10.6, .44, 11], [22, .3, 13, .3, 13]]
};
const beside = (day: string, by: number): string => new Date(Date.parse(day) + by * 864e5).toISOString().slice(0, 10);
function rowsOf(day: string): readonly Row[] {
  if (holidayOn(day)) return OFF.holiday;
  const week = new Date(day).getUTCDay();
  if (week === 0) return OFF.sunday;
  if (week === 6) return OFF.saturday;
  return [...MORNING[isWorkingDay(beside(day, -1)) ? 'usual' : 'first'], ...EVENING[isWorkingDay(beside(day, 1)) ? 'usual' : 'last']];
}
/** The traffic of a date. Midnight already belongs to the day after, so one night runs into the next. */
export function dayPlan(day: string): readonly Row[] {
  const [, ...dawn] = rowsOf(beside(day, 1))[0];
  return [...rowsOf(day), [24, ...dawn]];
}
const USUAL: readonly Row[] = [...MORNING.usual, ...EVENING.usual, [24, .15, 15, .19, 15]];
export function trafficAt(hour: number, plan: readonly Row[] = USUAL): { ikoyi: Side; lekki: Side } {
  const i = Math.max(1, plan.findIndex(([h]) => h > hour)), a = plan[i - 1], b = plan[i], t = (hour - a[0]) / (b[0] - a[0]), at = (n: number) => a[n] + (b[n] - a[n]) * t;
  return { ikoyi: { dense: at(1), pace: at(2) }, lekki: { dense: at(3), pace: at(4) } };
}

/** A slow patch moves back through a queue: how often one passes, how long it is, and how far it holds the cars back, in metres. */
export const WAVE = { turn: .3, bend: .018 } as const;
/** Metres of road a vehicle takes in a queue. Where the road is not full, places stay empty. */
export const PLACE = 6.8;
export const swayAt = (pace: number): number => .85 * pace / WAVE.turn * Math.max(0, Math.min(1, (9 - pace) / 4));

/** The sheet: a row for each vehicle coming and one for it going, a column for each paint. A cell is 7 by 3.25 metres. */
export const SHEET = { wide: 7, tall: 3.25, paints: 8 } as const;
export type Horn = 'small' | 'car' | 'deep' | 'truck' | 'bike';
export interface Vehicle {
  name: string; horn: Horn;
  /** The part of the traffic it is on the bridge, and along the shore. */
  bridge: number; shore: number;
  tall: number;
  /** Half of what we see of its length, in metres. */
  half: number;
  /** Where its two headlamps and its two tail lamps are, from the middle of the cell and above the road. */
  head: readonly [number, number, number, number]; tail: readonly [number, number, number, number];
}
export const VEHICLES: readonly Vehicle[] = [
  { name: 'compact saloon', horn: 'small', tall: 1.46, bridge: .24, shore: .22, half: 2.05, head: [1.19, .71, 1.95, .67], tail: [1.02, .89, 1.81, .91] },
  { name: 'saloon', horn: 'car', tall: 1.45, bridge: .18, shore: .15, half: 2.13, head: [1.17, .72, 1.99, .68], tail: [.94, .88, 1.85, .88] },
  { name: 'crossover', horn: 'car', tall: 1.69, bridge: .16, shore: .10, half: 2.05, head: [1.06, .98, 1.93, .93], tail: [.82, 1.14, 1.69, 1.15] },
  { name: 'SUV', horn: 'deep', tall: 1.88, bridge: .13, shore: .07, half: 2.17, head: [1.14, 1.09, 2.01, 1.07], tail: [.71, 1.34, 1.77, 1.28] },
  { name: 'pick-up', horn: 'deep', tall: 1.82, bridge: .08, shore: .06, half: 2.28, head: [1.27, 1.07, 2.16, 1.05], tail: [.88, 1.08, 2, 1.10] },
  { name: 'family van', horn: 'car', tall: 1.74, bridge: .08, shore: .06, half: 2.15, head: [1.02, .95, 1.98, .90], tail: [.76, 1.08, 1.77, 1.08] },
  { name: 'minibus', horn: 'deep', tall: 2.29, bridge: .05, shore: .24, half: 2.32, head: [1.30, .97, 2.22, .97], tail: [.88, 1.04, 1.98, 1.11] },
  { name: 'light truck', horn: 'truck', tall: 2.85, bridge: .04, shore: .06, half: 2.6, head: [1.64, .97, 2.51, .97], tail: [1.06, .72, 1.98, .74] },
  { name: 'power bike', horn: 'bike', tall: 1.38, bridge: .04, shore: .04, half: .92, head: [.62, .78, .62, .78], tail: [.64, .85, .64, .85] }
];
/** White, silver, black, grey, wine, blue, gold, red. The red minibus is a danfo instead, yellow with its two black lines. */
export const PAINTS = [.20, .20, .17, .14, .07, .07, .11, .04] as const;
export const DANFO = { vehicle: 6, paint: 7 } as const;

/** A lane: which way it goes, how much lower it lies behind the parapet, in metres, and how quick it is. From the far side to ours. */
export interface Lane { seed: number; go: 1 | -1; low: number; quick: number; shore: boolean; }
export const LANES: readonly Lane[] = [
  { seed: 2, go: -1, low: .24, quick: 1.13, shore: false }, { seed: 5, go: -1, low: .16, quick: .94, shore: false },
  { seed: 1, go: 1, low: .09, quick: 1.08, shore: false }, { seed: 4, go: 1, low: 0, quick: .9, shore: false },
  { seed: 7, go: -1, low: -.35, quick: 1.05, shore: true }, { seed: 8, go: 1, low: 0, quick: .92, shore: true }
];

/**
 * The dice that decide who drives by. The picture is made on the graphics card and a pointer is answered here, so both throw the
 * same ones, a hair off the round numbers so that neither side has a tie to break: two short rows of 61 and 64 numbers, which only come round together after 3,904 places, or 26 kilometres.
 */
const DICE = [.108,.464,.014,.322,.406,.904,.183,.180,.595,.277,.687,.077,.660,.302,.255,.751,.936,.857,.425,.228,.734,.338,.346,.219,.454,.164,.791,.374,.737,.315,.843,.770,.882,.860,.062,.476,.525,.273,.997,.414,.568,.759,.273,.072,.803,.612,.747,.503,.068,.230,.035,.303,.630,.507,.090,.028,.627,.610,.337,.014,.028,.628,.635,.513,.501,.822,.463,.824,.380,.186,.478,.240,.025,.700,.260,.639,.588,.153,.361,.661,.231,.784,.312,.429,.668,.444,.972,.987,.710,.428,.947,.242,.574,.411,.653,.867,.742,.465,.653,.834,.860,.151,.591,.205,.358,.583,.612,.255,.293,.270,.841,.103,.252,.086,.466,.761,.139,.402,.583,.310,.872,.531,.125,.084,.962];
const at = (n: number, size: number) => (n % size + size) % size;
export const roll = (id: number, salt: number): number => (DICE[at(id + salt * 7, 61)] + DICE[61 + at(id + salt * 13, 64)] + .0005) % 1;
/** What each throw is for. The salt of a lane is its seed times ten, plus this. */
const FOR = { place: 0, group: 1, vehicle: 2, paint: 3, gap: 4, lamps: 5 } as const;

/** What the scene shows at a moment: metres driven, how full each side is, how far the slow patches hold the cars back, and the time. */
export interface Flow { ikoyi: number; lekki: number; full: readonly [ikoyi: number, lekki: number]; sway: readonly [ikoyi: number, lekki: number]; time: number; }
/** A vehicle on the road, in pixels of the painting: its middle, the top of its roof and the road under it, and how many make a metre. */
export interface Passing { seed: number; id: number; vehicle: number; danfo: boolean; x: number; top: number; base: number; half: number; metre: number; }

const pickOf = (h: number, shares: readonly number[]): number => { let left = h; const i = shares.findIndex(share => (left -= share) < 0); return i < 0 ? 0 : i; };
/** Kept in step with `lane` below. */
function sideOf(lane: Lane, flow: Flow): { gone: number; fill: number; sway: number } {
  const i = lane.go < 0 ? 0 : 1, fill = flow.full[i] * (lane.shore ? SHORE_FILL : i ? .94 : 1);
  return { gone: (i ? flow.lekki : flow.ikoyi) * lane.quick, fill, sway: flow.sway[i] };
}
const metreAt = (x: number) => 1.6 + NEAR * (x - 1196);
/** Along the bridge, or the shore, in metres, and back. */
const along = (x: number, shore: boolean) => shore ? x / SHORE_METRE : Math.log(metreAt(x) / 1.6) / NEAR;
const across = (s: number, shore: boolean) => shore ? s * SHORE_METRE : 1196 + 1.6 * (Math.exp(s * NEAR) - 1) / NEAR;

/** The vehicle in one place of a lane, or null while that place is empty or out of sight. */
export function vehicleIn(seed: number, id: number, flow: Flow): Passing | null {
  const lane = LANES.find(l => l.seed === seed) as Lane, { gone, fill, sway } = sideOf(lane, flow), salt = seed * 10, g = id * .19, i = Math.floor(g), f = g - i;
  const group = roll(i, salt + FOR.group) + (roll(i + 1, salt + FOR.group) - roll(i, salt + FOR.group)) * f * f * (3 - 2 * f);
  if (roll(id, salt + FOR.place) > fill * (.72 + .5 * group + (1.05 - .72 - .5 * group) * fill ** 3)) return null;
  const vehicle = pickOf(roll(id, salt + FOR.vehicle), VEHICLES.map(v => lane.shore ? v.shore : v.bridge)), { half, tall } = VEHICLES[vehicle];
  const to = (id + .5) * PLACE + gone - seed * 37, turn = (x: number) => flow.time * WAVE.turn + x * WAVE.bend + seed * 2.1;
  let x = to;
  for (let n = 0; n < 9; n++) x = to - sway * Math.cos(turn(x));
  const room = Math.max(PLACE / 2 / (1 + sway * WAVE.bend) - half - .12, 0), s = (x + (roll(id, salt + FOR.gap) - .5) * 2 * room) * lane.go, px = across(s, lane.shore);
  if (lane.shore ? px < 400 || px > 1188 : px < 1210 || px > 1920) return null;
  const metre = lane.shore ? SHORE_METRE : metreAt(px), base = lane.shore ? 670.4 + lane.low * metre : deckAt(px) + (lane.low + .32) * metre;
  return { seed, id, vehicle, danfo: lane.shore && vehicle === DANFO.vehicle, x: px, top: base - tall * metre, base, half: half * metre, metre };
}
/** How the horn looks on the page. A danfo has a conductor, and he calls where they are going. */
const HORN_SAYS: Record<Horn, string> = { small: 'Pim pim!', car: 'Peem peem!', deep: 'Paam paam!', truck: 'Pooooom!', bike: 'Pip pip!' };
export const hornOf = (car: Passing): string => car.danfo ? 'Obalende! CMS!' : HORN_SAYS[VEHICLES[car.vehicle].horn];

/** The vehicle at a point of the painting, the nearest lane first, with so many pixels to spare round it. */
export function vehicleAt(x: number, y: number, flow: Flow, spare = 0): Passing | null {
  let best: Passing | null = null, off = Infinity;
  for (const lane of [...LANES].reverse()) {
    const { gone } = sideOf(lane, flow), s = along(Math.max(lane.shore ? 0 : 1196, x), lane.shore), id = Math.floor((s * lane.go - gone + lane.seed * 37) / PLACE), reach = 3 + Math.ceil(spare / 8);
    for (let n = id - reach; n <= id + reach; n++) {
      const v = vehicleIn(lane.seed, n, flow);
      if (!v || y < v.top - spare || y > v.base + spare) continue;
      const beside = Math.max(0, Math.abs(x - v.x) - v.half);
      if (beside <= spare && beside < off) { best = v; off = beside; }
    }
    if (off === 0) break;
  }
  return best;
}

/** Metres across the bright part of a lamp, small enough to sit on its glass. */
export const LAMP_SPOT = .26;
/** How strong a tail lamp is: burning at night, and with a foot on the brake by night and by day, when the sun leaves little of it. */
export const BRAKE = { tail: .7, night: 1.9, day: .85 } as const;
/** GLSL that turns a chance `h` into a number, each as often as its share says. */
const pickGlsl = (shares: readonly number[]): string => shares.map((share, i) => `if((h-=${share.toFixed(3)})<0.) return ${i};`).join(' ');

const num = (n: number): string => Number.isInteger(n) ? `${n}.` : String(n);
const laneGlsl = ({ seed, go, low, quick, shore }: Lane): string =>
  `k=lane(k,${shore ? `q.x/${num(SHORE_METRE)}` : 's'},v+${num(low)},${num(go)},uRoad.${go < 0 ? 'x' : 'y'}*${num(quick)},${go < 0 ? 'uFlow.x' : 'uFlow.y'}*${num(shore ? SHORE_FILL : go < 0 ? 1 : .94)},${go < 0 ? 'uFlow.z' : 'uFlow.w'},${seed},px,${shore});`;

/**
 * The painted cars stand still, so what is behind them is drawn over them and the ones that move come on top. Nigeria drives on the
 * right: on the side of the bridge we see they come towards us, to the right, with their headlamps; on the far side they show us their tail lamps.
 * uRoad: metres driven to Ikoyi and to Lekki, headlamps, and how many pixels of the painting one pixel of the scene is.
 * uFlow: how full the road is to Ikoyi and to Lekki, and how far the slow patches hold them back. uDay: the daylight on them.
 */
export const TRAFFIC_GLSL = `
uniform vec4 uRoad,uFlow; uniform vec3 uDay,uHail; uniform sampler2D uCars;
const vec2 DECK[${DECK.length}]=vec2[${DECK.length}](${DECK.map(([x, y]) => `vec2(${x.toFixed(1)},${y.toFixed(1)})`).join(',')});
const float DICE[125]=float[125](${DICE.map(d => d.toFixed(3)).join(',')});
int wrap(int n,int size){ int k=n%size; return k<0?k+size:k; }
float roll(int id,int salt){ return fract(DICE[wrap(id+salt*7,61)]+DICE[61+wrap(id+salt*13,64)]+.0005); }
const float NEAR_M=${NEAR}, TRAIL=4.5; // how far down the painted lamps reach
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
vec3 lane(vec3 c,float s,float v,float go,float gone,float fill,float sway,int seed,float px,bool shore){
  float x=s*go, turn=uTime*${WAVE.turn}+x*${WAVE.bend}+float(seed)*2.1, near=1.-sway*${WAVE.bend}*sin(turn);
  float road=x-gone+sway*cos(turn)+float(seed)*37., place=floor(road/${PLACE}); int id=int(place), salt=seed*10;
  float g=place*.19, f=fract(g); int i=int(floor(g)); f=f*f*(3.-2.*f);
  if(roll(id,salt)>fill*mix(.72+.5*mix(roll(i,salt+${FOR.group}),roll(i+1,salt+${FOR.group}),f),1.05,fill*fill*fill)) return c; // in groups, until the road is full
  int kind=vehicleOf(roll(id,salt+${FOR.vehicle}),shore), row=kind*2+(go<0.?1:0); float end=${PLACE / 2}/near, at=(road-(place+.5)*${PLACE})/near;
  float room=max(${PLACE / 2}/(1.+sway*${WAVE.bend})-HALF[kind]-.12,0.), u=(at-(roll(id,salt+${FOR.gap})-.5)*2.*room)*go; // nobody keeps his distance exactly
  float dark=uRoad.z; vec3 street=dark*vec3(.43,.35,.26); // after dark the street lamps are on them
  if(abs(u)<3.4&&v>0.&&v<3.2){
    float fine=clamp(log2(px*float(textureSize(uCars,0).x)/${(SHEET.wide * SHEET.paints).toFixed(1)})-.35,0.,2.);
    vec4 car=textureLod(uCars,vec2((float(paintOf(kind,roll(id,salt+${FOR.paint}),shore))+u/${SHEET.wide.toFixed(1)}+.5)/${SHEET.paints.toFixed(1)},(float(row)+1.-v/${SHEET.tall})/${(VEHICLES.length * 2).toFixed(1)}),fine);
    c=c*(1.-car.a)+car.rgb*(uDay+street)+car.a*dark*vec3(.022,.016,.010);
  }
  float late=roll(id,salt+${FOR.lamps})*.65, on=smoothstep(late,late+.35,dark); // off by day; as it gets dark one driver after another puts them on
  float slows=go<0.&&sway>.5?smoothstep(.15,.7,dot(vec2(cos(turn),sin(turn)),vec2(-.77,-.64))+(roll(id,salt+${FOR.gap})-.5)*.3)*min(sway/6.,1.):0.; // a foot on the brake
  if(max(on,slows)>0.){ vec4 l=LAMP[row]; float wide=max(${LAMP_SPOT.toFixed(2)},px*.8), a=length(vec2(u-l.x,v-l.y))/wide, b=kind==8?99.:length(vec2(u-l.z,v-l.w))/wide;
    float edge=smoothstep(0.,.5,end-abs(at)), spot=exp(-a*a*1.5)+.8*exp(-b*b*1.5), glow=exp(-a*1.1)+.7*exp(-b*1.1);
    float flash=1.+1.6*uHail.z*step(abs(uHail.x-float(seed))+abs(uHail.y-place),.5); // it answers with its lamps as well
    c+=on*edge*flash*(go>0.?vec3(1.,.95,.82)*(1.7*spot+.20*glow):vec3(1.,.09,.04)*(mix(${BRAKE.tail},${BRAKE.night},slows)*spot+mix(.07,.24,slows)*glow));
    c=mix(c,vec3(.93,.07,.04),min(${BRAKE.day}*spot+.10*glow,.9)*slows*edge*(1.-on)); } // in daylight it colours the glass instead of lighting up the road
  return c;
}
/** How far up the painted cars and their lights reach, in pixels of the painting. */
float covered(float x){ return 5.2+1.35*metre(x); }
const vec2 CABLES[${CABLES.length}]=vec2[${CABLES.length}](${CABLES.map(([x, lean]) => `vec2(${x.toFixed(1)},${lean})`).join(',')});
/** What covers the painted cars is the row just above them, drawn down to the road. A post comes straight down, a cable along its own line: how far to the side to look for it. */
float aside(float x,float over,float tall){
  for(int i=0;i<${CABLES.length};i++){ vec2 k=CABLES[i];
    if(abs(x-k.x-k.y*over)<3.) return k.y*(tall-over); // on the cable itself
    float off=x-k.x-k.y*tall; if(abs(off)<4.) return (off<0.?-1.:1.)*(8.-2.*abs(off)); // under where it leaves the row above: the sky beside it
  }
  return 0.;
}
vec3 traffic(vec3 c,vec2 q){
  if(q.x>1197.&&q.y>500.&&q.y<662.&&!leg(q)){
    float m=metre(q.x), v=(deck(q.x)-q.y)/m+.32; float px=uRoad.w/m; if(v<.32-px||v>4.5) return c;
    float s=log(m/1.6)/NEAR_M, on=smoothstep(1197.,1222.,q.x)*smoothstep(.32-px*.7,.32+px*.7,v); vec3 k=c;
    ${LANES.filter(l => !l.shore).map(laneGlsl).join(' ')}
    return mix(c,k,on);
  }
  if(q.x>388.&&q.x<1200.&&q.y>655.&&q.y<671.2){ // the road along the shore, seen from the side
    float v=(670.4-q.y)/1.4, px=uRoad.w/1.4, on=smoothstep(388.,412.,q.x)*(1.-smoothstep(1176.,1200.,q.x)); vec3 k=c;
    ${LANES.filter(l => l.shore).map(laneGlsl).join(' ')}
    return mix(c,k,on);
  }
  return c;
}
`;
