import { CRAFT, Craft, FIRST_CRAFT, FIRST_LANDING, Flight, SHEET, craftAt, craftFor, craftGone, lampsAt, launch, quiet } from './aircraft';
import { Art, HORIZON, SMALL_BELOW, artFor, artUrl, fitPainting, garlandHeight, horizonAt } from './art';
import { BIRDS, FIRST_FLIGHT, Flyer, HABITS, HOVERING, Kind, flight, flyerAt, gone, kindAt, pause, startle, strikes } from './birds';
import { Buoy, BUOY_SHAPE, NARROWEST, buoyPlaces } from './buoys';
import { Hatch, TARPON, flyAt, lull, openHatch, shoo } from './hatch';
import { Area, CLOSEST, Lagoon, Leap, MULLET, leapAt, mulletAt, openRun, shoal, shoalWait, surface, wait } from './mullet';
import { FISHERS, FishingSpot, HEAP, Luck, atWork, besideThem, fishingPlaces, fishingSpot, sheetOf, turnDip } from './fishers';
import { Boat, FishingDay, Greeter, Lagoon as Surroundings, Saying } from './fishing-day';
import { CANOE, DELAY, GREET, canoeAt, canoeLength, canoePace } from './canoe';
import { GL, Picture, Program, Target, drawnPicture, loadBitmap, loadPicture } from './gl';
import { Newest, trimTree } from './ornaments';
import { Hour, LIT, besideWords, hourAt, swell } from './hours';
import { turnUniform } from './moon';
import { HEAD_START, Landing, SHORE, beachClear, landingAt, peopleAt, setsOut, shoreTime } from './shore';
import * as S from './shaders';
import { Flow, Passing, Row, swayAt, trafficAt, vehicleAt, vehicleIn } from './traffic';
import { DECK, HELI, PADS, Pad, Pose, ROOF_METRE, Visit, headingAt, landingHour, passenger, poseAt, turnOf, visitOver } from './rooftop';
import { Heard } from './water-sound';

/** `none` is the lagoon after the season: open water, and nothing hangs from the nav. */
export type Centrepiece = 'tree' | 'clock' | 'year' | 'mug' | 'none';
type RGB = readonly [number, number, number];

/** All lengths are CSS pixels inside the canvas. */
export interface StageLayout {
  w: number;
  h: number;
  dpr: number;
  /** The nav pill the bells hang from. */
  nav: { left: number; right: number; bottom: number };
  /** Largest bell that fits this screen. */
  bell: number;
  /** Where the centrepiece stands, or null on pages that only have bells. */
  slot: { x: number; y: number; w: number; h: number } | null;
  /** The text the scene must stay quiet behind. */
  text: { left: number; right: number; top: number; bottom: number } | null;
  /** Words and buttons over the water, looked up when a fish needs to know. */
  covers?: () => Area[];
  page: RGB;
}

export interface StageMood {
  /** The page is dark. Only counts where there is no lagoon: that keeps the visitor's own hour, whatever the theme. */
  dark: boolean;
  piece: Centrepiece;
  /** 4 January: no garland, blue office lanyards. */
  office: boolean;
  /** The danfo on its raft: crossing (29 Dec), parked and calling for passengers (30 Dec), or absent. */
  danfo: 'crossing' | 'parked' | 'none';
  /** The campaign is on: posters on the channel buoys, flags on the bridge. Without it the buoys are plain. */
  campaign: boolean;
  /** The two lines on the tag of the mug, or null without a mug. */
  tag: readonly [string, string] | null;
  /** The year being welcomed: the big numerals, and the card in the window of the bus. */
  year: string;
  /** How many ornaments are on the tree, or null when it is fully dressed. */
  hung: number | null;
  /** Seconds between fireworks when nobody asks for any. 0 means none. */
  fireworksEvery: number;
}

export const LETTERS = 'AKHIGBEIRUOBE';
const FIRST_NAME = 7;
/** A place in the scene. */
export interface Box { x: number; y: number; w: number; h: number }
const buoyBox = (b: Buoy): Box => ({ x: b.x - b.h * BUOY_SHAPE / 2, y: b.line - b.h * .9, w: b.h * BUOY_SHAPE, h: b.h * .9 });

/** Flagpoles on the bridge deck, in a painting 1920 wide: foot x, foot y, how fast the wind runs along the cloth, how much shorter its folds are. */
const FLAGS = [[1528, 588, 3.3, 0], [1602, 577, 4.7, 4], [1786, 549, 3.9, -3], [1840, 542, 5.4, 2]] as const, FLAG_HEIGHT = 78;

/**
 * Where each bell hangs, measured from the left of the nav. In one row a gap parts AKHIGBE from IRUOBE,
 * so it reads as two names. A phone has no width for that: the names take a row each, the lower strings
 * in the gaps of the upper.
 */
export function bellPlaces(width: number, largest: number): { x: number[]; size: number; oneRow: boolean } {
  const gap = 1.35, slots = LETTERS.length + gap, oneRow = width / slots >= 42;
  const pitch = Math.min(width / (oneRow ? slots : FIRST_NAME), largest * (oneRow ? 1.16 : 1.3));
  const start = (width - pitch * (oneRow ? slots : FIRST_NAME)) / 2;
  const x = [...LETTERS].map((_, i) => start + pitch * (i < FIRST_NAME ? i + .5 : oneRow ? i + .5 + gap : i - FIRST_NAME + 1));
  return { x, size: Math.min(largest, pitch * .86), oneRow };
}
/** Order of the ten different bells in bells.webp. */
const BELL_CELLS = 'AKHIGBERUO';

/** Where the words of the tag go in mug.webp, 760 by 666: left, top, right, bottom. And how far the tag leans, in radians. */
const TAG = [576, 482, 740, 606] as const, TAG_LEAN = .122;

/** The card in the window of the bus, in raft.webp and in raft-day.webp, 760 wide. The pictures say 2027. */
const CARD = [539.5, 195.5, 588, 220.5] as const, PRINTED = '2027';

/** How much of the drums of a raft is under water, as a fraction of its picture. */
const DRAUGHT = .2;

/** Scene resolution steps for devices that cannot keep up. The bells always stay sharp. */
const QUALITY = [1, .78, .6, .45] as const;

const GEMS: readonly RGB[] = [[.95, .16, .12], [1, .66, .2], [1, .66, .2], [.03, .5, .28], [.34, .16, .7]];
const SPARKS: readonly RGB[] = [[1, .5, .14], [1, .8, .42], [.36, .5, 1], [.2, .95, .72], [.85, .36, 1]];
const ANGULAR: RGB = [1, .05, .2];

/** Who can be called to on the water. */
export type Crew = 'canoe' | 'fishers';
interface Bell { cell: number; x: number; len: number; size: number; a: number; v: number; twist: number; tv: number; flash: number; rang: number }
interface Glyph { ch: string; was: string; at: number }
interface Bead { x: number; y: number; vx: number; vy: number; r: number; c: RGB; floor: number; /** Its own gravity, for water. */ g?: number }
interface Ring { x: number; y: number; at: number; size: number }
interface Burst { x: number; y: number; at: number; size: number; c: RGB; shield: boolean; rise: number }
interface Cell { ch: string; x: number; y: number; h: number; id: number }

const MAX_BEADS = 360, MAX_INSECTS = 24;
/** Fish smaller than this many pixels a metre are far out: a flick and a dot of spray. */
const FAR_FISH = 40;
/** Size of each lighter copy. */
const PLATE = 2 / 3, LIGHT: Record<Art, number> = {
  late: PLATE, morning: PLATE, noon: PLATE, gold: PLATE, night: PLATE, skyline: .5, cars: .5, moon: .5, tree: .72, 'tree-day': .72, 'tree-bare': .72, 'tree-bare-day': .72, raft: .72, 'raft-day': .72, float: .7,
  buoy: .55, 'buoy-plain': .55, aircraft: 1, helicopter: 1, flag: .5, canoe: .5, fishers: .6, catch: .6, home: .6, basket: .6, wave: .6, turn: 1, heap: 1, shore: 1, climb: 1, greet: .5, mullet: .7, tarpon: .7, birds: .7, bells: .72, garland: .72, digits: .5, mug: .6
};
/** Rings larger than this move the water itself; the small ones are only drawn on it. */
const DEEP_RING = .5;
interface Roof { x: number; y: number; metre: number }
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => { const t = Math.max(0, Math.min(1, k)); return 1 - (1 - t) ** 3; };
/** Grows past 1 and settles. */
const spring = (k: number) => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(9 * k);

/**
 * Draws the festive scene from painted layers: a lagoon whose water moves and reflects whatever stands
 * in it, a centrepiece per date, and thirteen bells that spell the owner's name. It knows nothing about
 * Angular. It is given a layout and a mood, is told about the pointer, and reports strikes via `onRing`.
 */
export class Stage {
  onRing: (bell: number, velocity: number) => void = () => undefined;
  /** Somebody in a boat speaks without having been asked. */
  onTalk: (who: Greeter, what: Saying | 'greet' | 'answer') => void = () => undefined;
  /** Something on the water was heard: what, where across the scene from 0 to 1, and how near from 0 to 1. */
  onSound: (what: Heard, across: number, near: number) => void = () => undefined;

  private readonly gl: GL;
  private readonly p: Record<'lagoon' | 'sprite' | 'steam' | 'bead' | 'insect' | 'lamp' | 'ring' | 'fire' | 'bright' | 'blur' | 'comp', Program>;
  private readonly art = new Map<Art, Picture>();
  private readonly loading = new Map<Art, Promise<void>>();
  private readonly abort = new AbortController();
  private readonly compiled: Promise<void>;
  private usable = false;
  private readonly empty: WebGLVertexArrayObject;
  private readonly beadVao: WebGLVertexArrayObject;
  private readonly beadBuffer: WebGLBuffer;
  private readonly beadData = new Float32Array(MAX_BEADS * 8);
  private readonly insects: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private readonly insectData = new Float32Array(MAX_INSECTS * 8);
  private readonly shell: { vao: WebGLVertexArrayObject; n: number };
  private readonly shield: { vao: WebGLVertexArrayObject; n: number };
  private targets: { main: Target; mirror: Target; b1: Target[]; b2: Target[] } | null = null;
  private readonly hdr: boolean;

  private L: StageLayout | null = null;
  private mood: StageMood = { dark: true, piece: 'tree', office: false, danfo: 'none', campaign: false, tag: null, fireworksEvery: 0, year: '', hung: null };
  private hour: Hour = hourAt(12);
  private clockHour = 12;
  private plan: readonly Row[] | undefined;
  /** Metres the traffic has driven. */
  private tooted = { seed: 0, id: 0, at: -9 };
  /** Metres driven each way, and how far a slow patch holds the cars back. */
  private readonly road = { ikoyi: 60, lekki: 60, in: 0, out: 0 };
  /** Things written for the date: the tag of the mug and the cards of the bus, with what they say. */
  private readonly written = new Map<string, { words: string; pic: Picture }>();
  /** The ornament of the day, by the picture of the tree it belongs to, and when it goes up. */
  private readonly newest = new Map<Art, { pic: Picture; box: Newest['box'] }>();
  private hungAt = 0;
  private hungFor: number | null = null;
  private craft: Flight | null = null;
  private nextCraft = -1; private lastCraft: Craft | null = null;
  /** The helicopter that calls at a roof, how much of it is to be seen, and how many have called. */
  private visit: Visit | null = null; private visitSeen = 1; private visits = 0;
  /** How far the blades have turned, in the places of their picture, and when the pilot last flashed the light. */
  private blades = 0; private winked = -9;
  /** The decks in sight, and when somebody last looked. */
  private roofs: { at: number; clear: readonly Pad[] } = { at: -9, clear: [] }; private decked = -1;
  /** The shade behind the words: 0 is dark, for light words, and 1 is light haze, for dark ones. Below 0 before the first frame. */
  private haze = -1;
  /** Where the sun stands across the window, and the part of the shade it opens on its way down: x, y, size, how much. */
  private sunX = 0;
  private sunset = [0, 0, 1, 0];
  private horizon = 0;
  private base = 0;

  private bells: Bell[] = [];
  private readonly glyphs = new Map<number, Glyph>();
  private clock = '000000'; private blur = false;
  private beads: Bead[] = [];
  private rings: Ring[] = [];
  private bursts: Burst[] = [];

  private time = 0; private last = 0; private pieceAt = 0; private inAt = -1;
  private lean = 0; private leanV = 0; private beat = 0; private flash = 0; private surge = 0;
  private raft = { x: -400, v: 0, hop: 0, hopV: 0 };
  private carnival = 0; private nextBurst = 3;
  private readonly ptr = { x: -1e4, y: -1e4, px: -1e4, on: false, cam: 0, trail: 0 };
  private readonly knock = [{ a: 0, v: 0 }, { a: 0, v: 0 }];
  private quality = 0; private slow = 0;
  /** When the canoe first set out. */
  private setOut = -1;
  /** How far the stroke of its crew has come, in seconds, until when they rest, and how the boat rocks. */
  private stroke = 0; private restUntil = -1;
  private readonly rock = { a: 0, v: 0 };
  /** The couple wave: asked to, which they do once the pole is up again, and since when. */
  private readonly couple = { due: false, from: -1 };
  /** The two boats greet each other: how far they have got, since when, and not again before `next`. */
  private readonly meeting = { step: 0, at: 0, next: 12 };
  /** The teenagers' day, and how their boat rocks. */
  private readonly young = new FishingDay(0);
  private readonly net = { a: 0, v: 0 };
  /** The places where they fish, and the one where they stay if nothing may move, with what those were found for. */
  private place: { key: string; spots: FishingSpot[]; only: FishingSpot | null } = { key: '', spots: [], only: null };
  private hailed: Crew = 'canoe';
  private leaps: Leap[] = [];
  private nextRun = -1;
  /** Fish far out. They come and go whatever the near ones do. */
  private shoals: Leap[] = [];
  private nextShoal = -1;
  /** After dark: flies over the water, and the fish that come up for them. */
  private hatch: Hatch | null = null;
  private nextHatch = -1;
  private flock: Flyer[] = [];
  private nextFlight = -1; private lastKind: Kind | null = null;
  /** When the hour last moved by itself, and how long it has been in a hurry: a whole day is running past. */
  private hourSet = -9; private hurry = 0;
  /** The lighter copies of the pictures, for a phone. */
  private small = false;
  private taps = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly still: boolean) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'));
    const make = (v: string, f: string) => new Program(gl, v, f);
    this.p = {
      lagoon: make(S.SCREEN_VS, S.LAGOON_FS), sprite: make(S.SPRITE_VS, S.SPRITE_FS), steam: make(S.SPRITE_VS, S.STEAM_FS),
      bead: make(S.BEAD_VS, S.BEAD_FS), insect: make(S.INSECT_VS, S.INSECT_FS), lamp: make(S.BEAD_VS, S.LAMP_FS), ring: make(S.SPRITE_VS, S.RING_FS), fire: make(S.FIRE_VS, S.GLOW_FS),
      bright: make(S.SCREEN_VS, S.BRIGHT_FS), blur: make(S.SCREEN_VS, S.BLUR_FS), comp: make(S.SCREEN_VS, S.COMPOSITE_FS)
    };
    this.compiled = this.compile();
    this.empty = gl.createVertexArray();
    const beads = this.buffer(this.beadData, [4, 4], gl.DYNAMIC_DRAW);
    this.beadVao = beads.vao;
    this.beadBuffer = beads.buffer;
    this.insects = this.buffer(this.insectData, [4, 4], gl.DYNAMIC_DRAW);
    this.shell = this.points(shellPoints());
    this.shield = this.points(shieldPoints());
    this.bells = [...LETTERS].map(ch => ({ cell: BELL_CELLS.indexOf(ch), x: 0, len: 0, size: 0, a: 0, v: 0, twist: 0, tv: 0, flash: 0, rang: -9 }));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.young.onNet = what => this.netMeets(what);
    this.young.onSay = what => { this.hailed = 'fishers'; this.onTalk('fishers', what); };
    this.young.onStroke = () => { const c = this.fishers(); if (c) for (const at of c.flip ? [.32, -.28] : [-.32, .28]) this.ripple(c.x + c.hull * at, c.line, .16); };
  }

  /** The date, counted in days: it decides what the teenagers catch and who greets first. */
  set date(day: number) { this.young.date = day; }

  // ─── Inputs ───

  setLayout(L: StageLayout): void {
    const w = Math.round(L.w * L.dpr), h = Math.round(L.h * L.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.freeTargets(); }
    this.L = L;
    if (L.slot) {
      this.base = L.slot.y + L.slot.h;
      this.horizon = horizonAt(this.base, L.slot.h);
    }
    this.fitArt(L.w < SMALL_BELOW);
    this.hangBells(L);
    this.want();
  }

  setMood(mood: StageMood): void {
    if (mood.piece !== this.mood.piece) { this.pieceAt = this.time; this.glyphs.clear(); }
    if (mood.danfo !== this.mood.danfo) this.raft.x = -1e3;
    if (mood.hung !== this.mood.hung) { this.loading.delete('tree'); this.loading.delete('tree-day'); }
    this.mood = mood;
    if (this.L) this.hangBells(this.L);
    this.want();
  }

  /** The visitor's own time of day, 0 to 24, how far the moon of that date is from new, and how the traffic of that date goes. Fetches the paintings that hour needs. */
  setHour(clock: number, turn: number, plan?: readonly Row[]): void {
    this.plan = plan;
    const { from, to } = this.hour;
    this.hurry = this.time - this.hourSet < .25 ? this.hurry + 1 : 0;
    this.hourSet = this.time;
    this.clockHour = clock;
    const moon = this.hour.moon;
    this.hour = hourAt(clock, turn);
    if (!moon !== !this.hour.moon || from !== this.hour.from || to !== this.hour.to) this.want();
  }

  /** Whether the light behind the words is bright enough for dark ones. */
  get bright(): boolean { return this.hour.bright; }

  /** HHMMSS left until midnight. A blur of numerals neither turns, flashes nor drops beads. */
  setClock(hhmmss: string, blur = false): void { this.clock = hhmmss; this.blur = blur; }

  /** Downloads whatever the current date and theme need. Rejects if a file is missing. */
  async ready(): Promise<void> {
    await Promise.all([this.compiled, ...this.needs().map(a => this.fetchArt(a))]);
  }

  /** Every light of the day, so that it can be run through without a gap. */
  async everyHour(): Promise<void> {
    const { piece, danfo } = this.mood, list: Art[] = ['late', 'morning', 'noon', 'gold', 'night', 'moon'];
    if (piece === 'tree') list.push('tree', 'tree-day');
    if (danfo !== 'none') list.push('raft', 'raft-day');
    await Promise.all(list.map(a => this.fetchArt(a)));
  }

  /** What can come later: the scene is whole without it. */
  async extras(): Promise<void> {
    if (this.L?.slot) await this.fetchArt('canoe');
    if (this.L?.slot && !this.still && !this.small && atWork(this.clockHour) && this.landing(this.L)) await Promise.all([this.fetchArt('shore'), this.fetchArt('climb')]).catch(() => undefined); // without it they row in as on a phone
    if (this.setOut < 0) this.setOut = this.time + DELAY;
    if (this.L?.slot && !this.still) await this.fetchArt('home').catch(() => undefined); // without it they stay as they are
    if (this.L?.slot) await this.fetchArt('fishers');
    if (this.L?.slot && !this.still) { await Promise.all((['catch', 'heap', 'basket'] as const).map(a => this.fetchArt(a))); if (this.landing(this.L) && !this.small) await this.fetchArt('turn'); await Promise.all([this.fetchArt('wave'), this.fetchArt('greet')]); }
    if (this.L?.slot && !this.still) { await this.fetchArt('mullet'); if (this.nextRun < 0) { this.nextRun = this.time + 4; this.nextShoal = this.time + 1.5; } }
    if (this.L?.slot && !this.still) { await this.fetchArt('tarpon'); if (this.nextHatch < 0) this.nextHatch = this.time + 1; }
    if (this.L?.slot && !this.still) { await this.fetchArt('birds'); if (this.nextFlight < 0) this.nextFlight = this.time + FIRST_FLIGHT; }
    if (this.L?.slot && !this.still) { await Promise.all([this.fetchArt('aircraft'), this.fetchArt('helicopter')]); if (this.nextCraft < 0) { this.decked = this.time; this.nextCraft = this.time + (landingHour(this.clockHour) && this.clearRoofs().length ? FIRST_LANDING : FIRST_CRAFT); } }
  }

  pointer(x: number, y: number, on: boolean): void {
    const p = this.ptr, vx = x - p.px, moved = p.on && on;
    p.on = on; p.px = x; p.x = x; p.y = y;
    if (!moved || this.still || !this.L) return;
    // Brushing past a bell sets it swinging in the direction of travel.
    if (!this.bare) this.bells.forEach((b, i) => {
      const top = this.top + b.len;
      if (y < top || y > top + b.size * 1.34) return;
      if ((x - vx - b.x) * (x - b.x) <= 0 || Math.abs(x - b.x) < b.size * .3) {
        const push = Math.max(-1, Math.min(1, vx / 26));
        b.v += push * 2.4; b.tv += push * 6;
        this.strike(i, Math.abs(push), false);
      }
    });
    if (!this.L.slot) return;
    if (this.overPiece(x, y)) this.leanV += Math.max(-1.2, Math.min(1.2, vx * .03));
    if (y > this.horizon + 14) { // a finger through the water
      p.trail += Math.abs(vx);
      if (p.trail > 70) { p.trail = 0; this.ripple(x, y, .5); }
    }
  }

  bellAt(x: number, y: number): number {
    return this.bare ? -1 : this.bells.findIndex(b => Math.abs(x - b.x) < b.size * .5 && y > this.top + b.len - 4 && y < this.top + b.len + b.size * 1.36);
  }

  overPiece(x: number, y: number): boolean {
    const s = this.L?.slot;
    if (!s || this.bare || y < s.y || y > this.base) return false;
    return Math.abs(x - s.x - s.w / 2) < Math.min(s.w, s.h * .8) / 2;
  }

  overDanfo(x: number, y: number): boolean {
    const d = this.danfo();
    return !!d && Math.abs(x - d.x) < d.w / 2 && y > d.y && y < d.y + d.w * .63;
  }

  ringBell(i: number, power = 1): void {
    const b = this.bells[i];
    if (!b) return;
    if (!this.still) { b.v += (Math.random() < .5 ? -1 : 1) * 3 * power; b.tv += (Math.random() - .5) * 12; }
    this.strike(i, power, true);
  }

  /** Open water to point at for someone who does not know it answers: clear of what floats, just below the far shore. */
  waterAt(): { x: number; y: number } | null {
    const { L } = this;
    if (!L?.slot) return null;
    const covers = L.covers?.() ?? [], hits = (x: number, y: number, boxes: readonly Box[]) => boxes.some(b => x + 70 > b.x && x - 70 < b.x + b.w && y + 2 > b.y && y - 36 < b.y + b.h), { taken } = this.water(L);
    for (let y = this.horizon + 44; y < L.h; y += 12) {
      for (let i = 0; i <= 20; i++) for (const x of [L.w * (.5 + i * .02), L.w * (.5 - i * .02)]) if (x > 74 && x < L.w - 74 && !hits(x, y, taken) && !hits(x, y, covers)) return { x, y };
    }
    const x = L.w / 2, y = this.raftBase + 14; // a small phone in the season: over the edge of the raft, as long as no words are there
    return hits(x, y, covers) ? null : { x, y };
  }

  /** Which buoy is under this point, or -1. */
  buoyAt(x: number, y: number): number {
    return this.buoys().findIndex(b => Math.abs(x - b.x) < b.h * BUOY_SHAPE / 2 && y > b.line - b.h * .9 && y < b.line + 6);
  }

  /** The campaign buoy or flag under this point, as a box in the scene. Flags are small, so a finger gets some room. */
  campaignAt(x: number, y: number, room = 4): Box | null {
    if (!this.mood.campaign) return null;
    const b = this.buoys()[this.buoyAt(x, y)];
    if (b) return buoyBox(b);
    return this.covered(x, y) ? null : this.flags().find(f => x > f.x - room && x < f.x + f.w + room && y > f.y - room && y < f.y + f.h + room) ?? null;
  }

  /** The first campaign thing a keyboard can stand on. */
  campaignBox(): Box | null {
    if (!this.mood.campaign) return null;
    const [b] = this.buoys();
    return b ? buoyBox(b) : this.flags().find(f => f.x > 0 && f.x + f.w < (this.L?.w ?? 0) && !this.covered(f.x + f.w / 2, f.y + f.h / 2)) ?? null;
  }

  /** Behind the bus or the piece on the raft. A tree is narrow at the top, so the flags beside it can still be reached. */
  private covered(x: number, y: number): boolean {
    const s = this.L?.slot;
    if (!s || this.overDanfo(x, y)) return !!s;
    const taper = this.mood.piece === 'tree' ? Math.max(.12, (y - s.y) / s.h) * .8 : .85;
    return this.overPiece(x, y) && Math.abs(x - s.x - s.w / 2) < Math.min(s.w, s.h * .8) / 2 * taper;
  }

  /** Behind what is really drawn there: the road shows between the numerals and the edge of the ground they stand on. */
  private behindPiece(x: number, y: number): boolean {
    const { L } = this, { piece } = this.mood;
    if (!L?.slot || this.overDanfo(x, y)) return !!L?.slot;
    if (this.bare) return false;
    const dock = this.dock(L), off = x - dock.x;
    if (Math.abs(off) < dock.w / 2 && y > dock.foot && y < dock.line + dock.h * DRAUGHT) return true;
    if (piece === 'tree') return this.covered(x, y);
    if (piece === 'mug') return this.overPiece(x, y) && Math.abs(off) < L.slot.w * .42;
    return this.digits(dock.tall, L.slot.w).some(c => Math.abs(off - c.x) < c.h * .37 && y > dock.foot - c.y - c.h && y < dock.foot - c.y);
  }

  /** A hand in the water. Below the scene the page goes on, and nothing there is wet. */
  splash(x: number, y: number): boolean {
    if (!this.L?.slot || y < this.horizon + 10 || y > this.L.h) return false;
    const near = Math.min(1.5, .35 + (y - this.horizon) / 150);
    this.ripple(x, y, near); setTimeout(() => this.ripple(x, y, near * .6), 190);
    this.hear('splash', x, near / 1.5);
    if (this.hatch) shoo(this.hatch, this.time, x, y);
    const boat = this.canoe(), off = boat ? Math.hypot(x - boat.x, (y - boat.line) * 3) / boat.hull : 9;
    if (boat && off < 1.6) this.rock.v += (x < boat.x ? 1 : -1) * 2.2 * (1 - off / 1.6);
    const young = this.fishers(), beside = young ? Math.hypot(x - young.x, (y - young.line) * 3) / young.hull : 9;
    if (young && beside < 1.2) this.net.v += (x < young.x ? 1 : -1) * 1.6 * (1 - beside / 1.2);
    // The first touch always startles a fish, later ones now and then.
    if (this.art.has('mullet') && !this.leaps.length && !this.still && (this.taps++ === 0 || Math.random() < .34)) {
      const line = Math.max(y, mix(this.horizon, this.raftBase, .5));
      this.leaps.push(leapAt(this.time + .45, x, line, Math.min(CLOSEST, this.metre(line)), (this.L as StageLayout).w, Math.random));
    }
    return true;
  }

  /** A push: the buoy rolls over, rights itself and sends out rings. */
  knockBuoy(i: number): void {
    const b = this.buoys()[i];
    if (!b || this.still) return;
    this.knock[i].v += 2.6;
    this.hear('buoy', b.x, Math.min(1, b.h / 200));
    this.ripple(b.x, b.line, 1.3 * b.h / 150);
  }

  private hear(what: Heard, x: number, near: number): void { this.onSound(what, x / (this.L?.w ?? 1), Math.max(0, Math.min(1, near))); }

  /** Whether there is a bird under this point, with some room round it for a finger. */
  birdAt(x: number, y: number, room = 14): boolean {
    return this.flock.some(f => { const now = flyerAt(f, this.time - f.at); return !now.hidden && Math.hypot(now.x - x, now.y - y) < Math.max(room, f.size * .7); });
  }

  /** The nearest bird takes fright, and the fright runs through the flock. */
  startle(x: number, y: number): void {
    const birds = this.flock, { length } = birds.filter(f => !f.alarm);
    this.flock = birds.map(f => {
      const t = this.time - f.at, now = flyerAt(f, t);
      return startle(f, t, Math.min(.7, Math.hypot(now.x - x, now.y - y) / f.metre / 26) + Math.random() * .07, this.skyTop, Math.random);
    });
    if (length) this.hear('wings', x, .3 + .7 * Math.min(1, length / 6));
  }

  /** The boat under this point, unless the words are over it. The teenagers lie nearer than the canoe passes. */
  boatAt(x: number, y: number, room = 6): Crew | null {
    const under = (c: { x: number; line: number; hull: number } | null, tall: number) => !!c && Math.abs(x - c.x) < c.hull / 2 + room && y < c.line + room + 4 && y > c.line - c.hull * tall - room;
    const crew = under(this.fishers() ?? this.onSand(), .42) ? 'fishers' : under(this.canoe(), CANOE.h / CANOE.hull) ? 'canoe' : null;
    return crew && !this.L?.covers?.().some(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) ? crew : null;
  }

  /** A hand on a boat: it rocks. The two in the canoe stop to look, the teenagers show what their net can do. */
  hail(crew: Crew): void {
    const c = crew === 'canoe' ? this.canoe() : this.fishers() ?? this.onSand();
    if (!c) return;
    this.hailed = crew;
    if (crew === 'canoe') this.restUntil = this.time + 2.6; else this.young.call(this.time);
    if (!this.still && (crew === 'canoe' || this.fishers())) { (crew === 'canoe' ? this.rock : this.net).v += crew === 'canoe' ? 2.4 : 1.7; this.ripple(c.x - c.hull * .3, c.line, .45); this.ripple(c.x + c.hull * .35, c.line, .4); }
    this.hear('canoe', c.x, .6);
  }

  /** Where the one who was called would be heard from: over their heads. */
  crew(): { x: number; y: number } | null {
    const c = this.hailed === 'canoe' ? this.canoe() : this.fishers() ?? this.onSand();
    return c && { x: c.x, y: c.line - c.hull * (this.hailed === 'canoe' ? .3 : .44) };
  }

  get homeward(): boolean { return this.young.homeward; }
  /** What the teenagers last had in their net, as far as a visitor has seen. */
  get haul(): Luck | null { return this.young.haul(this.time); }
  /** Whether nothing that has to be read lies here. */
  clearOf(x: number, y: number, w: number, h: number): boolean { return !this.L?.covers?.().some(b => x + w > b.x && x < b.x + b.w && y + h > b.y && y < b.y + b.h); }

  private flow(): Flow {
    const { ikoyi, lekki } = trafficAt(this.clockHour, this.plan), { road } = this;
    return { ikoyi: road.ikoyi, lekki: road.lekki, full: [ikoyi.dense, lekki.dense], sway: [road.in, road.out], time: this.still ? 4 : this.time };
  }
  private roadMap(): { x: number; y: number; k: number } | null {
    const { L } = this, show = L?.slot && this.art.has('cars') ? this.painting() : null;
    if (!L || !show) return null;
    const [x, y, scale] = this.frameOf(L, show.a);
    return { x, y, k: scale * show.a.w / 1920 };
  }

  /** The vehicle under this point, unless the words or the centrepiece are in front of it. */
  carAt(x: number, y: number, spare = 3): Passing | null {
    const map = this.roadMap();
    if (!map || this.behindPiece(x, y)) return null;
    const car = vehicleAt((x - map.x) / map.k, (y - map.y) / map.k, this.flow(), spare / map.k);
    return car && !this.L?.covers?.().some(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) ? car : null;
  }

  /** The driver sounds the horn. After dark the lamps flash with it. */
  toot(car: Passing): void { this.tooted = { seed: car.seed, id: car.id, at: this.time }; }

  /** Where the last one that sounded its horn is by now: over its roof. */
  tooting(): { x: number; y: number } | null {
    const map = this.roadMap(), { seed, id } = this.tooted, car = map && seed ? vehicleIn(seed, id, this.flow()) : null;
    return map && car ? { x: map.x + car.x * map.k, y: map.y + car.top * map.k } : null;
  }

  honk(): void { this.raft.hopV = -150; this.ripple(this.raft.x, this.raftBase, 1.6); }

  /** Knocks beads off the centrepiece. They fall into the lagoon and leave rings. */
  shake(): void {
    const s = this.L?.slot;
    if (!s || this.still) return;
    this.leanV += 9; this.beat = 1.4; this.surge = 1;
    const mug = this.mood.piece === 'mug', cx = s.x + s.w / 2;
    for (let i = 0; i < (mug ? 60 : 150) && this.beads.length < MAX_BEADS; i++) {
      const up = Math.random(), wide = mug ? .22 : .33 * (1 - up * .85), side = Math.random() * 2 - 1;
      this.beads.push({
        x: cx + side * s.h * wide, y: this.base - s.h * (mug ? .86 : .08 + up * .86),
        vx: side * (90 + 190 * Math.random()), vy: -(mug ? 330 : 120) - 330 * Math.random(), r: s.h * (.008 + .011 * Math.random()),
        c: mug ? [.26, .11, .04] : GEMS[Math.floor(Math.random() * GEMS.length)], floor: this.base + (Math.random() * .16 - .01) * s.h
      });
    }
  }

  fireworks(seconds: number): void {
    if (this.still || !this.L?.slot) return;
    this.carnival = this.time + seconds;
    this.nextBurst = this.time;
    this.flash = Math.max(this.flash, .16);
    this.beat = 1.4;
  }

  /** The danfo in canvas pixels: centre x, top y, width. */
  danfo(): { x: number; y: number; w: number; parked: boolean } | null {
    if (!this.L?.slot || this.mood.danfo === 'none' || !this.art.has(this.hour.lamps < 1 ? 'raft-day' : 'raft')) return null;
    const w = this.raftW;
    return { x: this.raft.x - this.ptr.cam * 22, y: this.raftBase - w * .633, w, parked: this.mood.danfo === 'parked' && Math.abs(this.raft.v) < 3 };
  }

  // ─── Frame ───

  /** Draws one frame. Returns true once the picture for this page is complete. */
  frame(nowMs: number): boolean {
    const L = this.L;
    if (!L || !this.usable || this.gl.isContextLost()) return false;
    const raw = this.last ? Math.max(0, nowMs - this.last) / 1000 : 1 / 60, dt = Math.min(raw, 1 / 20);
    this.last = nowMs;
    this.time += dt;
    const { gl } = this;
    const complete = !L.slot || this.needs().every(a => this.art.has(a)) || this.inAt >= 0 && !!this.painting();
    this.step(dt);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.empty);
    gl.activeTexture(gl.TEXTURE0);
    if (L.slot && complete) {
      if (this.inAt < 0) { this.inAt = this.time; this.pieceAt = this.time + .25; }
      this.adapt(raw);
      this.renderScene(L);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.renderBells(L);
    return complete;
  }

  destroy(): void {
    this.abort.abort();
    this.freeTargets();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  /** Resolves when every shader is usable, checking between frames so the page stays responsive. */
  private async compile(): Promise<void> {
    const programs = Object.values(this.p), parallel = this.gl.getExtension('KHR_parallel_shader_compile');
    for (const program of programs) {
      while (!program.done(parallel)) await new Promise(r => setTimeout(r, 30));
      program.verify();
      if (!parallel) await new Promise(r => setTimeout(r)); // one blocking compile per task at most
    }
    this.usable = true;
  }

  // ─── Artwork ───

  private needs(): Art[] { return artFor(this.mood, this.hour, !!this.L?.slot); }

  private want(): void { if (this.L) this.needs().forEach(a => void this.fetchArt(a).catch(() => undefined)); }

  private fetchArt(name: Art): Promise<void> {
    let job = this.loading.get(name);
    if (!job) {
      const { small } = this, { hung } = this.mood, tree = name === 'tree' || name === 'tree-day', light = small ? LIGHT[name] : 1;
      const coming = tree && hung ? this.trim(name, hung, light) : loadPicture(this.gl, artUrl(name, small), this.abort.signal, light).then(pic => ({ pic, today: null }));
      job = coming.then(({ pic, today }) => {
        const old = this.art.get(name);
        if (small && !this.small || tree && hung !== this.mood.hung) { [pic, today?.pic].forEach(p => p && this.gl.deleteTexture(p.texture)); return; } // the screen has opened out since, or the day has turned
        if (tree) {
          const before = this.newest.get(name);
          if (before) this.gl.deleteTexture(before.pic.texture);
          if (this.hungFor !== hung) { this.hungFor = hung; this.hungAt = this.time; }
          if (today) this.newest.set(name, today); else this.newest.delete(name);
        }
        this.art.set(name, pic);
        if (old) this.gl.deleteTexture(old.texture);
      });
      job.catch(() => { if (this.loading.get(name) === job) this.loading.delete(name); });
      this.loading.set(name, job);
    }
    return job;
  }

  /** The tree as it stood yesterday, and the ornament of the day by itself. */
  private async trim(name: 'tree' | 'tree-day', hung: number, light: number): Promise<{ pic: Picture; today: { pic: Picture; box: Newest['box'] } }> {
    const url = (art: Art) => artUrl(art, light !== 1), bare = name === 'tree' ? 'tree-bare' : 'tree-bare-day';
    const [full, plain] = await Promise.all([loadBitmap(url(name), this.abort.signal), loadBitmap(url(bare), this.abort.signal)]);
    const { tree, newest } = trimTree(full, plain, hung);
    full.close(); plain.close();
    return { pic: drawnPicture(this.gl, tree, light), today: { pic: drawnPicture(this.gl, newest.source, light), box: newest.box } };
  }

  /** A phone gets the lighter copies. A foldable that opens, or a phone on its side, trades them for the full ones. */
  private fitArt(small: boolean): void {
    if (small === this.small) return;
    const had = [...this.loading.keys()];
    if (small && had.length) return; // the full pictures are here already
    this.small = small;
    this.loading.clear();
    had.forEach(name => void this.fetchArt(name).catch(() => undefined));
  }

  // ─── Movement ───

  private adapt(dt: number): void {
    if (this.still || dt > .4 || this.time - this.inAt < 2) return;
    this.slow = dt > 1 / 24 ? // 30 fps is a power-saving cap, not a struggle
      this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 40 && this.quality < QUALITY.length - 1) { this.quality++; this.slow = 0; this.freeTargets(); }
  }

  private step(dt: number): void {
    const L = this.L as StageLayout, { ptr, raft } = this;
    const wind = .16 * Math.sin(this.time * .7) + .1 * Math.sin(this.time * 1.9);
    if (!this.still) {
      this.bells.forEach((b, i) => {
        const g = 1700 / (b.len + b.size);
        b.v += (-g * Math.sin(b.a) + wind * (.8 + .4 * Math.sin(i * 1.7)) - b.v * .8) * dt;
        b.a = Math.max(-1, Math.min(1, b.a + b.v * dt));
        b.tv += (-30 * b.twist - b.tv * 1.5) * dt; b.twist += b.tv * dt;
        b.flash *= Math.exp(-dt * 3);
      });
      ptr.cam += ((ptr.on ? (ptr.x / L.w - .5) * 2 : 0) - ptr.cam) * Math.min(1, dt * 2.4);
      this.leanV += (-70 * this.lean - 3.2 * this.leanV) * dt; this.lean += this.leanV * dt;
      this.beat *= Math.exp(-dt * 1.3); this.surge *= Math.exp(-dt * .7);
      raft.hopV += (-260 * raft.hop - 9 * raft.hopV) * dt; raft.hop += raft.hopV * dt;
      this.rock.v += (-16 * this.rock.a - 1.7 * this.rock.v) * dt; this.rock.a = Math.max(-1.4, Math.min(1.4, this.rock.a + this.rock.v * dt)); // however often it is tapped, it does not capsize
      if (this.setOut >= 0 && this.time > this.setOut && this.couple.from < 0) this.pole(dt * (this.couple.due ? 1.6 : 1) * (this.time > this.restUntil ? 1 : Math.max(0, 1 - (this.time - this.restUntil + 2.6) / .5)));
      if (L.slot) { this.fish(L, dt); this.meet(L, dt); }
      for (const k of this.knock) { k.v += (-22 * k.a - 1.5 * k.v) * dt; k.a += k.v * dt; }
      if (L.slot && this.inAt >= 0) { this.sail(L, dt); this.light(L); }
      if (L.slot) { this.swim(L, dt); this.feed(L, dt); this.fly(L, dt); this.soar(L, dt); this.drive(dt); }
      for (const b of this.beads) { b.vy += (b.g ?? 900) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > b.floor && b.vy > 0 && (!b.g || Math.random() < .12)) this.ripple(b.x, b.floor, .25 + b.r * .03); }
      this.beads = this.beads.filter(b => b.y <= b.floor || b.vy <= 0);
    } else if (this.mood.danfo !== 'none') raft.x = this.berth(L);
    this.flash *= Math.exp(-dt * 2.4);
    this.rings = this.rings.filter(r => this.time - r.at < (r.size > DEEP_RING ? 2.8 : 1.8));
    this.bursts = this.bursts.filter(b => this.time - b.at < b.rise + 2.8);
  }

  /** True when the words sit next to the scene, false when they are stacked above it. */
  private get beside(): boolean { const L = this.L; return !!L?.slot && !!L.text && L.text.right <= L.slot.x + 24; }
  private get raftW(): number { return Math.min(300, Math.max(170, (this.L?.w ?? 0) * .2)); }
  private get raftBase(): number { return this.base + (this.beside ? Math.max(26, (this.L?.slot?.h ?? 0) * .1) : 14); }
  private berth(L: StageLayout): number {
    const s = L.slot;
    return !s ? 0 : Math.min(L.w - this.raftW * .56, !this.beside ? s.x + s.w / 2 + this.raftW * .5 : s.x + s.w / 2 + s.h * .27 + this.raftW * .36);
  }

  private get buoyArt(): Art { return this.mood.campaign ? 'buoy' : 'buoy-plain'; }

  private buoys(): Buoy[] {
    const L = this.L;
    if (!L?.slot || !this.art.has(this.buoyArt)) return [];
    const dock = this.dock(L), still = dock.x + this.ptr.cam * 14, bus = this.mood.danfo === 'none' ? 0 : this.berth(L) + this.raftW / 2;
    return buoyPlaces({
      w: L.w, horizon: this.horizon, near: this.raftBase - 2, tree: dock.line, words: this.beside && L.text ? L.text.right : null, margin: L.text ? L.text.left - 20 : 0,
      left: still - dock.w / 2, right: Math.max(still + dock.w / 2, bus), shore: this.landing(L)?.right
    }).map(b => ({ ...b, x: b.x - this.ptr.cam * 22 * (b.line - this.horizon) / Math.max(1, this.raftBase - this.horizon) }));
  }

  /** Where the canoe floats: the middle of its hull, its waterline and its length. */
  private canoe(): { x: number; line: number; hull: number } | null {
    const L = this.L, show = this.painting();
    if (!L?.slot || !show || !this.art.has('canoe') || this.setOut < 0) return null;
    const near = this.raftBase - 2, depth = near - this.horizon, [x0, , k] = this.frameOf(L, show.a);
    const at = { w: L.w, horizon: this.horizon, near, buoy: this.beside ? Math.min(230, Math.max(120, L.w * .125)) : Math.min(170, Math.max(104, L.w * .29)),
      behind: [...this.buoys().map(b => b.line), ...(this.bare ? [] : [this.base - 2])], bridge: x0 + show.a.w * k * .86 };
    // Standing still, it rests in the open water beside the words, clear of the teenagers.
    const young = this.still && this.fishers(), rest = young ? besideThem(young, canoeLength(at.buoy), L.w) : L.w * (this.beside ? .6 : .72);
    const c = this.still ? canoeAt((rest + canoeLength(at.buoy) * .75) / canoePace(L.w), at) : canoeAt(this.time - this.setOut, at);
    return c && { ...c, x: c.x - this.ptr.cam * 22 * (c.line - this.horizon) / Math.max(1, depth) };
  }

  private drawCanoe(L: StageLayout, mirror: boolean, night: number): void {
    const c = this.canoe(), waves = this.couple.from >= 0, pic = this.art.get(waves ? 'greet' : 'canoe'), { tint } = this.hour;
    if (!c || !pic) return;
    const { w, h, gap, columns, middle, draught: sink, lamp } = CANOE, unit = c.hull / CANOE.hull, n = this.still ? 0 : waves ? Math.min(GREET.frames - 1, Math.floor((this.time - this.couple.from) * GREET.rate)) : Math.floor(this.stroke * CANOE.rate + 1e-6) % CANOE.frames;
    const u = (n % columns) * (w + gap * 2) + gap, v = Math.floor(n / columns) * (h + gap * 2) + gap, tall = h * unit, left = -middle * unit;
    const wave = this.still ? { lift: 0, tilt: 0 } : swell(c.x + 40, this.time), tilt = wave.tilt * .7 + this.rock.a * .085;
    const p = this.sprite(L, mirror ? 1 : 0, c.line, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v3('uGrade', tint.map(t => t * mix(1, .74, night)) as [number, number, number]).f('uSink', sink)
      .v4('uA', [Math.cos(tilt), Math.sin(tilt), -Math.sin(tilt), Math.cos(tilt)]).v2('uT', c.x, c.line + tall * sink + wave.lift * unit * .8);
    // The lantern is lit after dark. A flame is never quite steady.
    const flicker = this.still ? 1 : .9 + .07 * Math.sin(this.time * 9.1) + .05 * Math.sin(this.time * 23.7);
    p.v4('uLamp', [lamp[0], lamp[1], w / h, night * flicker]);
    this.quad(p, [left, -tall, left + w * unit, 0], [u / pic.w, v / pic.h, (u + w) / pic.w, (v + h) / pic.h]);
    p.f('uSink', 0).v4('uLamp', [0, 0, 0, 0]);
  }

  // ─── The teenagers with the net ───

  /** Their boat, or null while there is none on the water. */
  private fishers(): Boat | null {
    const L = this.L;
    if (!L?.slot || !this.art.has('fishers')) return null;
    const { only } = this.fishingPlace(L), still = this.still && only && atWork(this.clockHour) ? { ...only, picture: 0, flip: false, seen: 1, basket: 0, bowl: 0 } : null;
    const c = this.still ? still : this.young.boat(this.time, this.around(L));
    return c && { ...c, x: c.x - this.ptr.cam * 22 * (c.line - this.horizon) / Math.max(1, this.raftBase - this.horizon) };
  }

  /** The two of them on the beach, for a hand or a word: where they are and how tall that is, as if it were a boat. */
  private onSand(): { x: number; line: number; hull: number } | null {
    const L = this.L, show = L?.slot && !this.still ? this.young.sand(this.time, this.around(L)) : null, at = L && show ? this.landing(L) : null;
    return show && at && peopleAt(show.pieces, at);
  }

  /** What their day depends on. */
  private around(L: StageLayout): Surroundings {
    if (this.near?.time === this.time && this.near.L === L) return this.near.now;
    const land = this.art.has('shore') ? this.landing(L) : null, { spots } = this.art.has('fishers') ? this.fishingPlace(L) : { spots: [] }, edge = land ? this.filmEdge(land) : 0;
    const now: Surroundings = {
      spots, land, edge, enter: (this.beside && L.text ? L.text.right : 0) - (spots[0]?.hull ?? 0) * .6, w: L.w, pace: canoePace(L.w), open: atWork(this.clockHour), early: setsOut(this.clockHour), has: art => this.art.has(art),
      clear: () => {
        if (this.time >= this.setOut || !land) return !land || beachClear(this.canoe(), land, L.w);
        this.setOut = Math.max(this.setOut, this.time + shoreTime(edge, this.art.has('climb')) + HEAD_START); return true;
      }
    };
    this.near = { time: this.time, L, now };
    return now;
  }
  private near: { time: number; L: StageLayout; now: Surroundings } | null = null;

  /** The beach at the far left where they carry their canoe down to the water, if this screen has room to show it. */
  private landing(L: StageLayout): Landing | null {
    if (!L.slot || !L.text || !this.beside) return null;
    return landingAt(fitPainting(L.w, this.horizon, L.slot.x + L.slot.w / 2, true, { w: 1920, h: 1080 }), line => this.metre(line), L.text.left - 20, NARROWEST);
  }

  /** The left edge of the screen, in pixels of the film they were cut from. */
  private readonly filmEdge = (at: Landing): number => SHORE.middle - (at.x + 8) * SHORE.hull / at.hull; // and a little beyond, for the view shifts with the pointer

  private drawShore(L: StageLayout, mirror: boolean, night: number): void {
    const show = this.still ? null : this.young.sand(this.time, this.around(L)), at = show && this.landing(L);
    if (!show || !at) return;
    const unit = at.hull / SHORE.hull, grade = this.hour.tint.map(k => k * mix(1, .74, night)) as [number, number, number], { both, one, gap, scale } = SHORE;
    const put = (pic: Picture, alpha: number, u: number, v: number, w: number, h: number, left: number, right: number, top: number, bottom: number) => {
      const p = this.sprite(L, mirror ? 1 : 0, at.water, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v3('uGrade', grade).f('uAlpha', alpha * show.alpha).v4('uA', [1, 0, 0, 1]).v2('uT', at.x - this.ptr.cam * 7, at.ground);
      this.quad(p, [(left - SHORE.middle) * unit, (top - SHORE.ground) * unit, (right - SHORE.middle) * unit, (bottom - SHORE.ground) * unit], [u / pic.w, v / pic.h, (u + w) / pic.w, (v + h) / pic.h]);
      p.f('uAlpha', 1);
    };
    for (const { cell, one: alone, x, climb, flip, narrow = 1, body = 0, alpha = 1, fish } of show.pieces) {
      const pic = this.art.get(climb ? 'climb' : 'shore'), heap = fish && this.art.get('heap');
      if (!pic) continue;
      if (heap) put(heap, alpha, HEAP.w + HEAP.gap * 3, HEAP.gap, HEAP.w, HEAP.h, fish.x - 16, fish.x + 16, fish.y - 9, fish.y + 2);
      const { w, h } = alone ? one : both, u = alone ? cell * (w + gap * 2) + gap : cell % both.columns * (w + gap * 2) + gap, v = alone ? one.top : Math.floor(cell / both.columns) * (h + gap * 2) + gap;
      const top = alone ? one.y : both.y, ends = [x, x + w * scale].map(q => narrow < 1 ? body + (q - body) * narrow : q);
      put(pic, alpha, flip ? u + w : u, v, flip ? -w : w, h, ends[0], ends[1], top, top + h * scale);
    }
  }

  /** Found once for a layout, so that they do not hop about when a bus comes by. */
  private fishingPlace(L: StageLayout): { spots: FishingSpot[]; only: FishingSpot | null } {
    const { cam } = this.ptr, buoys = this.buoys(), key = [L.w, this.horizon, this.raftBase, this.mood.piece, this.mood.danfo, buoys.length].join();
    if (this.place.key !== key) {
      const dock = this.dock(L), x = dock.x + cam * 14, taken: [number, number][] = buoys.map(b => {
        const at = b.x + cam * 22 * (b.line - this.horizon) / Math.max(1, this.raftBase - this.horizon), half = b.h * BUOY_SHAPE / 2;
        return [at - half, at + half];
      });
      if (dock.w) taken.push([x - dock.w / 2, x + dock.w / 2]);
      if (this.beside && L.text) taken.push([0, L.text.right + 6]);
      if (this.mood.danfo !== 'none') taken.push([this.berth(L) - this.raftW / 2, this.berth(L) + this.raftW / 2]);
      const water = { w: L.w, horizon: this.horizon, near: this.raftBase - 2, metre: this.metre(this.raftBase), taken }, margin = this.beside && L.text ? L.text.left - 20 : null;
      const post = margin === null ? 4 : taken.slice(0, buoys.length).filter(([, b]) => b < margin).reduce((most, [, b]) => Math.max(most, b), 4);
      this.place = { key, spots: fishingPlaces(water, margin === null ? null : [post, margin]), only: fishingSpot(water) };
    }
    return this.place;
  }

  /** Their day: out in the morning, one place after another, and home before dark. */
  private fish(L: StageLayout, dt: number): void {
    const { net, young } = this, around = this.around(L);
    net.v += (-16 * net.a - 1.7 * net.v) * dt; net.a = Math.max(-1.2, Math.min(1.2, net.a + net.v * dt));
    if (this.running) young.hurry(this.time, dt, around); else young.step(this.time, dt, around);
    const c = young.drips(this.time) && Math.random() < dt * 16 ? this.fishers() : null;
    if (c) { const metre = c.hull / FISHERS.metres; this.drop(c.x + c.hull * (.29 + .03 * Math.random()), c.line + 1.5 - metre * .25 * Math.random(), { line: c.line + 1.5, metre, way: 1, along: 0 } as Leap, 0, 0); }
  }
  /** A whole day is running past: nobody could row that fast. */
  private get running(): boolean { return this.hurry > 6 && this.time - this.hourSet < .25; }

  private netMeets(what: 'in' | 'out'): void {
    const c = this.fishers();
    if (!c) return;
    const metre = c.hull / FISHERS.metres, line = c.line + 1.5, at = { line, metre, way: 1, along: 0 } as Leap;
    if (what === 'out') { this.ripple(c.x + c.hull * .3, line, .3); return; }
    // The weights along its edge break the surface all round.
    for (let i = 0; i < 26; i++) this.drop(c.x + c.hull * (.22 + .46 * (Math.random() * 2 - 1)), line, at, (Math.random() - .5) * .6, .7 + 1.1 * Math.random());
    this.ripple(c.x + c.hull * .22, line, .62); setTimeout(() => this.ripple(c.x + c.hull * .22, line, .42), 240);
    this.hear('splash', c.x, .22);
  }

  // ─── Two boats meet ───

  /** The couple work on, up to the picture from which they can wave. */
  private pole(by: number): void {
    const round = CANOE.frames / CANOE.rate, n = Math.floor(this.stroke / round);
    this.stroke += by;
    if (this.couple.due && Math.floor(this.stroke / round) > n) { this.stroke = 0; this.couple.due = false; this.couple.from = this.time; }
  }

  /** Whoever's day it is calls first, and the others answer. */
  private meet(L: StageLayout, dt: number): void {
    const { couple, meeting: m, young } = this, canoe = this.canoe(), boat = this.fishers();
    if (couple.from >= 0) { // the canoe runs out a little while nobody works it
      const k = (this.time - couple.from) * GREET.rate / GREET.frames;
      if (k < 1) this.setOut += dt * .5 * Math.sin(Math.PI * k) ** 2; else couple.from = -1;
    }
    if (!canoe || !boat || this.running) { m.step = 0; couple.due = false; return; }
    const first = young.greets, other: Greeter = first === 'canoe' ? 'fishers' : 'canoe', around = this.around(L);
    const call = (who: Greeter) => { if (who === 'fishers') young.greet(this.time, around); else couple.due = this.art.has('greet') && this.time > this.restUntil; };
    const said = (who: Greeter) => who === 'fishers' ? young.greeting : !couple.due;
    const go = (step: number) => { m.step = step; m.at = this.time; };
    if (m.step === 0) {
      if (this.time < m.next) return;
      m.next = this.time + .3;
      const dock = this.dock(L), bus = this.danfo(), behind = (c: { x: number; hull: number }, x: number, w: number) => Math.abs(c.x - x) < w / 2 + c.hull * .2;
      const seen = (c: { x: number; line: number; hull: number }) => c.x > c.hull * .3 && c.x < L.w - c.hull * .3 && !behind(c, dock.x, dock.w) && !(bus && behind(c, bus.x, bus.w)) && this.clearOf(c.x - 8, c.line - c.hull * .3, 16, c.hull * .3);
      if (Math.abs(canoe.x - boat.x) < 2.6 * (canoe.hull + boat.hull) && young.ready(this.time, around) && seen(canoe) && seen(boat)) { call(first); go(1); }
    } else if (m.step === 1 && said(first)) { this.hailed = first; this.onTalk(first, 'greet'); go(2); }
    else if (m.step === 2 && this.time > m.at + 1.2) { call(other); m.step = 3; }
    else if (m.step === 3 && this.time > m.at + 2.3 && said(other)) { this.hailed = other; this.onTalk(other, 'answer'); go(0); m.next = this.time + 50 + 40 * Math.random(); }
  }

  private drawFishers(L: StageLayout, mirror: boolean, night: number): void {
    const c = this.fishers(), { net } = this;
    if (!c) return;
    const { w, gap, columns, middle } = FISHERS, { sheet, n, h } = sheetOf(c.picture), unit = c.hull / FISHERS.hull, pic = this.art.get(sheet), heap = this.art.get('heap'), grade = this.hour.tint.map(k => k * mix(1, .74, night)) as [number, number, number];
    if (!pic) return;
    const wave = this.still ? { lift: 0, tilt: 0 } : swell(c.x - 70, this.time), tilt = wave.tilt * .7 + net.a * .07, dry = FISHERS.h * (1 - FISHERS.draught), dip = sheet === 'turn' ? turnDip(n) : 0;
    const on = (what: Picture, sink: number) => this.sprite(L, mirror ? 1 : 0, c.line + dip * unit, what).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v3('uGrade', grade).f('uSink', sink)
      .f('uAlpha', c.seen).v4('uA', [Math.cos(tilt), Math.sin(tilt), -Math.sin(tilt), Math.cos(tilt)]).v2('uT', c.x, c.line + wave.lift * unit * .8);
    // Their catch lies behind the rims of the basket and the bowl. In the pictures of the turn it is there already.
    if (heap && sheet !== 'turn') for (const [level, { x, y, wide }] of [[c.basket, HEAP.basket], [c.bowl, HEAP.bowl]] as const) {
      if (!level) continue;
      const at = (x - middle) * unit * (c.flip ? -1 : 1), half = wide / 2 * unit, foot = (y - dry) * unit, u = (level - 1) * (HEAP.w + HEAP.gap * 2) + HEAP.gap;
      this.quad(on(heap, 0), [at - half, foot - 2.5 * half * HEAP.h / HEAP.w, at + half, foot], [u / heap.w, HEAP.gap / heap.h, (u + HEAP.w) / heap.w, (HEAP.gap + HEAP.h) / heap.h]);
    }
    const u = (n % columns) * (w + gap * 2) + gap, v = Math.floor(n / columns) * (h + gap * 2) + gap, left = -(c.flip ? w - middle : middle) * unit, side = [u / pic.w, (u + w) / pic.w];
    if (c.flip) side.reverse();
    const p = on(pic, 1 - (dry + dip) / h);
    this.quad(p, [left, -dry * unit, left + w * unit, (h - dry) * unit], [side[0], v / pic.h, side[1], (v + h) / pic.h]);
    p.f('uSink', 0).f('uAlpha', 1);
  }

  // ─── Fish ───

  /** Pixels in a metre at a waterline. The canoe, 5.6 m long, gives the scale. */
  private metre(line: number): number {
    const buoy = this.beside ? Math.min(230, Math.max(120, (this.L?.w ?? 0) * .125)) : Math.min(170, Math.max(104, (this.L?.w ?? 0) * .29));
    return canoeLength(buoy) / 5.6 * 4 * (line - this.horizon) / Math.max(1, this.raftBase - this.horizon);
  }

  private swim(L: StageLayout, dt: number): void {
    if (this.nextRun > 0 && this.time > this.nextRun) {
      this.nextRun = this.time + wait(Math.random);
      if (!this.leaps.length && this.hour.lamps < .5) {
        this.leaps = openRun(this.time, this.water(L), Math.random) ?? [];
        if (!this.leaps.length) this.nextRun = this.time + 2; // the bus may have moved on by then
      }
    }
    if (this.nextShoal > 0 && this.time > this.nextShoal) {
      this.nextShoal = this.time + shoalWait(this.hour.lamps, Math.random);
      if (this.shoals.length < 8) this.shoals.push(...shoal(this.time, this.water(L), Math.random));
    }
    this.leaping([...this.leaps, ...this.shoals], dt);
    this.leaps = this.leaps.filter(l => this.time < l.at + 2);
    this.shoals = this.shoals.filter(l => this.time < l.at + 2);
  }

  /** Spray and rings where fish leave the water and come back to it. */
  private leaping(leaps: readonly Leap[], dt: number): void {
    for (const leap of leaps) {
      const [out, back] = surface(leap), t = this.time - leap.at, now = mulletAt(t, leap), then = t - dt;
      if (!now) continue;
      const far = leap.metre < FAR_FISH;
      if (then < out && t >= out) this.spray(now.x, leap, far ? 3 : 13, 1.5);
      if (then < back && t >= back) this.spray(now.x, leap, far ? 7 : 30, 2.3);
      if (!far && t > out && t < back * .6 && Math.random() < dt * 34) this.drop(now.x - leap.way * leap.metre * .2, now.y, leap, leap.way * leap.along * .5, 0); // water running off its tail
    }
  }

  // ─── After dark ───

  /** Lake flies dance over the water, and tarpon take them as they come down to it. One dance at a time. */
  private feed(L: StageLayout, dt: number): void {
    const dark = this.hour.lamps > .6;
    if (!this.hatch) {
      if (!dark || this.nextHatch < 0 || this.time < this.nextHatch) return;
      this.hatch = openHatch(this.time, this.water(L), CLOSEST, Math.random);
      if (!this.hatch) this.nextHatch = this.time + 2; // the bus or the canoe may have moved on by then
      return;
    }
    this.leaping(this.hatch.strikes.map(s => s.leap), dt);
    if (!dark) { // the light is coming: whoever has not leapt yet stays down, and the flies go
      this.hatch.strikes = this.hatch.strikes.filter(s => this.time > s.leap.at);
      this.hatch.end = Math.min(this.hatch.end, this.time + 1.4);
    }
    if (this.time > this.hatch.end && this.hatch.strikes.every(s => this.time > s.leap.at + 2)) { this.hatch = null; this.nextHatch = this.time + lull(Math.random); }
  }

  /** Lake flies, lit by the lamps of the city and of the tree. The beat of the wings is far too quick to see, so they are a shimmer. */
  private drawInsects(L: StageLayout, mirror: boolean, px: number, front: boolean): void {
    const { hatch, insectData: data, gl } = this, dim = mix(.55, 1, this.hour.lamps);
    if (!hatch || hatch.line >= this.raftBase !== front) return;
    let n = 0;
    for (let i = 0; i < hatch.flies.length && n < MAX_INSECTS; i++) {
      const fly = flyAt(hatch, i, this.time);
      if (fly && fly.seen > .01) data.set([fly.x, mirror ? 2 * hatch.line - fly.y : fly.y, Math.max(8, .075 * hatch.metre), .5 + .5 * Math.sin(this.time * 31 + i * 2.1), .98 * dim, .9 * dim, .74 * dim, fly.seen], n++ * 8);
    }
    if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.insects.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 8);
    this.p.insect.use().v2('uRes', L.w, L.h).f('uMirror', 0).f('uLine', 0).f('uPx', px);
    gl.bindVertexArray(this.insects.vao);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.bindVertexArray(this.empty);
  }

  /** The open water, and what a fish or a bird must not cross. */
  private water(L: StageLayout): Lagoon {
    const s = L.slot as NonNullable<StageLayout['slot']>, d = this.dock(L), bus = this.danfo(), taken: Area[] = [...L.covers?.() ?? []];
    if (d.w) taken.push({ x: d.x - d.w / 2, y: s.y, w: d.w, h: d.line + 6 - s.y, behind: this.raftBase });
    if (bus) taken.push({ x: bus.x - bus.w / 2, y: bus.y, w: bus.w, h: this.raftBase + 8 - bus.y, behind: this.raftBase + 4 });
    for (const b of this.buoys()) taken.push({ x: b.x - b.h * BUOY_SHAPE / 2, y: b.line - b.h, w: b.h * BUOY_SHAPE, h: b.h + 6 });
    const young = this.fishers();
    if (young) taken.push({ x: young.x - young.hull * .52, y: young.line - young.hull * .56, w: young.hull * 1.28, h: young.hull * .56 + 6, behind: young.line + 8 });
    return { w: L.w, horizon: this.horizon, near: this.raftBase, bottom: L.h - 70, metre: this.metre(this.raftBase), taken };
  }

  // ─── Birds ───

  private fly(L: StageLayout, dt: number): void {
    if (this.nextFlight < 0) return;
    const kind = kindAt(this.clockHour), running = this.hurry > 6 && this.time - this.hourSet < .25;
    // While a day runs past, every hour's animal shows up as its hour comes. Otherwise one flight after another, with empty sky in between.
    if (kind && (running ? kind !== this.lastKind : !this.flock.length && !this.visit && !this.landingDue && this.time > this.nextFlight)) {
      const sky = { w: L.w, horizon: this.horizon, top: this.skyTop, eye: (this.raftBase - this.horizon) / this.metre(this.raftBase), scale: this.beside ? Math.min(1.25, Math.max(.85, L.w / 1440)) : .8 };
      const line = mix(this.horizon, this.raftBase, .74), flock = flight(kind, this.time, sky, Math.random, running ? .22 : 0, kind === 'kingfisher' ? this.metre(line) : undefined);
      if (kind === 'kingfisher') {
        const spot = this.fishing(L, line, flock[0].y);
        if (spot && spot.x > flock[0].x + 60) flock[0].fish = spot;
      }
      this.flock = [...this.flock.slice(-12), ...flock];
    }
    this.lastKind = kind;
    for (const f of this.flock) {
      const hit = strikes(f), t = this.time - f.at;
      if (!hit || !f.fish) continue;
      const at = { line: f.fish.line, metre: f.metre, way: 1, along: .4 } as Leap;
      if (t - dt < hit[0] && t >= hit[0]) this.spray(f.fish.x, at, 12, 1.5);
      if (t - dt < hit[1] && t >= hit[1]) this.spray(f.fish.x, at, 9, 1.3);
    }
    const before = this.flock.length;
    this.flock = this.flock.filter(f => !gone(f, this.time - f.at, L.w));
    if (before && !this.flock.length) this.nextFlight = this.time + pause(Math.random);
  }

  /** The highest a bird goes: under the bells, or on a phone under the words. */
  private get skyTop(): number { return this.beside ? this.top + (this.L?.bell ?? 0) * 2 : (this.L?.slot?.y ?? 0) + 8; }

  /** Open water a kingfisher can be seen to dive into: clear of the words and of everything afloat. */
  private fishing(L: StageLayout, line: number, above: number): { x: number; line: number } | null {
    const { taken } = this.water(L), w = L.w < SMALL_BELOW ? 18 : 30;
    for (let i = 0; i < 40; i++) {
      const x = L.w * (.12 + .8 * Math.random());
      if (taken.every(b => x + w < b.x || x - w > b.x + b.w || line + 8 < b.y || above - 20 > b.y + b.h)) return { x, line };
    }
    return null;
  }

  private drawBirds(L: StageLayout, mirror: boolean, night: number): void {
    const pic = this.art.get('birds'), { tint, bright } = this.hour, { w, h, headX, headY, body, columns } = BIRDS;
    if (!pic || !this.flock.length) return;
    for (const f of this.flock) {
      if (mirror && f.kind !== 'kingfisher') continue; // the others are too high for the lagoon to show them
      const now = flyerAt(f, this.time - f.at);
      if (now.hidden || now.x < -f.size * 3) continue;
      // Against the last light they are dark shapes, with a little of the city's glow from below.
      const dim = f.kind === 'bat' ? (bright ? .7 : .62) : mix(1, .42, night), cos = Math.cos(now.angle), sin = Math.sin(now.angle), unit = f.size / body;
      const p = this.sprite(L, mirror ? 1 : 0, f.fish?.line ?? this.horizon, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).f('uCut', now.dive && f.fish ? f.fish.line : 0)
        .v3('uGrade', tint.map(c => c * dim) as [number, number, number]).v4('uA', [cos, sin, -sin, cos]).v2('uT', now.x, now.y);
      const u = now.pose * w, v = (now.hovers ? HOVERING : HABITS[f.kind].row) * h, [ax, ay] = now.dive ? [w / 2, h / 2] : [headX - body / 2, headY];
      this.quad(p, [-ax * unit, -ay * unit, (w - ax) * unit, (h - ay) * unit], [u / (columns * w), v / pic.h, (u + w) / (columns * w), (v + h) / pic.h]);
      p.f('uCut', 0);
    }
  }

  // ─── Aircraft ───

  /** One plane or helicopter at a time, with empty sky before the next, and never into a flock. */
  private soar(L: StageLayout, dt: number): void {
    const { craft, visit } = this, running = this.hurry > 6;
    if (visit) {
      this.blades += dt * 200 * poseAt(visit, this.time - visit.at).rotor;
      this.visitSeen = Math.max(0, Math.min(1, this.visitSeen + dt * (running ? -2.5 : 2.5))); // a day that runs past leaves no time to land
      if (this.visitSeen <= 0 || visitOver(visit, this.time - visit.at)) { this.visit = null; this.nextCraft = this.time + quiet(Math.random); }
      return;
    }
    if (craft) {
      this.blades += dt * 200;
      if (craftGone(craft, this.time - craft.at, L.w)) { this.craft = null; this.nextCraft = this.time + quiet(Math.random); }
      return;
    }
    if (this.nextCraft < 0 || this.time < this.nextCraft || this.flock.length || running) return;
    const lands = landingHour(this.clockHour), kind = craftFor(this.clockHour, this.lastCraft, lands), pad = lands && kind === 'helicopter' ? turnOf(this.visits, this.clearRoofs()) : null, place = pad && this.roof(pad);
    this.lastCraft = kind;
    if (pad && place) {
      const right = (L.w - place.x) / place.metre + 14, left = place.x / place.metre + 14;
      this.visits++;
      this.visitSeen = 1;
      this.visit = { pad, at: this.time, far: pad.from > 0 ? right : left, away: pad.from > 0 ? left : right };
      return;
    }
    // In the open sky between whatever hangs from the nav and the words. They go behind both where they have to.
    const above = this.bare ? this.top + 8 : Math.max(...this.bells.map(b => this.top + b.len + b.size * 1.3)), under = L.text?.top ?? above + 40;
    const y = under > above + 18 ? (above + under) / 2 : under + 37; // on a phone, in the gap under the badge
    this.craft = launch(kind, this.time, L.w, y, this.horizon, Math.random);
  }

  /** The first helicopter of a visit to the page is on its way: the birds wait for it. */
  private get landingDue(): boolean { return this.nextCraft >= 0 && !this.lastCraft && landingHour(this.clockHour) && this.clearRoofs().length > 0; }

  /** The middle of a deck on the screen, and a metre out there. */
  private roof(pad: Pad): Roof | null {
    const { L } = this, show = L?.slot ? this.painting() : null;
    if (!L || !show) return null;
    const [x, y, k] = this.frameOf(L, show.a), unit = show.a.w / 1920 * k;
    return { x: x + pad.x * unit, y: y + pad.y * unit, metre: ROOF_METRE * unit };
  }

  /** The decks that can be seen whole, with room for a helicopter over them: on a phone the words or the countdown hide them, and nobody lands behind those. */
  private clearRoofs(): readonly Pad[] {
    const { L, roofs } = this;
    if (!L || this.time < roofs.at + 1 && this.time >= roofs.at) return roofs.clear;
    const clear = PADS.filter(pad => {
      const at = this.roof(pad);
      if (!at) return false;
      const half = at.metre * 13, high = at.metre * 11;
      return at.x > half + 6 && at.x < L.w - half - 6 && this.clearOf(at.x - half, at.y - high, half * 2, high + at.metre * 4) &&
        [-1, 0, 1].every(side => [0, .5, 1].every(up => !this.behindPiece(at.x + side * half, at.y - up * high)));
    });
    this.roofs = { at: this.time, clear };
    return clear;
  }

  /** Where the helicopter is, if there is one: the middle of the machine, its length, and what it is doing. */
  private chopper(): { x: number; y: number; metre: number; pose: Pose; landing: boolean } | null {
    const { L, craft, visit } = this;
    if (!L || !this.art.has('helicopter')) return null;
    if (visit) {
      const at = this.roof(visit.pad), pose = poseAt(visit, this.time - visit.at);
      return at && { x: at.x + pose.x * at.metre, y: at.y - (pose.y + HELI.wheels) * at.metre, metre: at.metre, pose, landing: true };
    }
    if (craft?.kind !== 'helicopter') return null;
    const pose: Pose = { phase: 'leave', x: 0, y: 0, yaw: craft.way > 0 ? 0 : 1, pitch: -.05, rotor: 1, gear: 0, light: 1, wash: 0 };
    return { x: craftAt(craft, this.time - craft.at, L.w) - this.ptr.cam * 5, y: craft.y, metre: craft.size / CRAFT.helicopter.metres, pose, landing: false };
  }

  /** Whether the helicopter is under this point, with some room round it, and nothing that has to be read is over it. */
  pilotAt(x: number, y: number, room = 6): boolean {
    const at = this.chopper();
    return !!at && this.visitSeen > .5 && Math.abs(x - at.x) < at.metre * 8 + room && Math.abs(y - at.y) < at.metre * 3 + room && this.clearOf(x, y, 0, 0) && !this.behindPiece(x, y);
  }
  /** Whether the countdown, or whatever else stands on the water, is drawn over this point. */
  hidden(x: number, y: number): boolean { return this.behindPiece(x, y); }
  /** The pilot has seen you: two flashes of the landing light. */
  wink(): void { this.winked = this.time; }
  /** Where the pilot would be heard from: over the blades. */
  pilot(): { x: number; y: number } | null {
    const at = this.chopper(), { L } = this;
    return at && L && at.x > 0 && at.x < L.w ? { x: at.x, y: at.y - at.metre * 3.2 } : null;
  }
  /** What can be heard of the blades: where across the scene from 0 to 1, how loud, and how fast they turn. */
  rotor(): { across: number; loud: number; speed: number } | null {
    const at = this.chopper(), { L } = this;
    if (!at || !L) return null;
    const across = at.x / L.w, edge = Math.min(1, Math.max(0, Math.min(across, 1 - across) * 6 + .15));
    return { across, loud: edge * (at.landing ? .55 + .45 * at.pose.wash : .55) * (.4 + .6 * at.pose.rotor) * this.visitSeen, speed: at.pose.rotor };
  }

  /** What flies in the sky passes behind the towers of the painting. */
  private behindTowers(p: Program, x0: number, y0: number, w: number, h: number): void {
    const { gl } = this, mask = this.art.get('skyline');
    if (!mask) return;
    gl.activeTexture(gl.TEXTURE0 + 3); gl.bindTexture(gl.TEXTURE_2D, mask.texture); gl.activeTexture(gl.TEXTURE0);
    p.i('uMask', 3).v4('uBehind', [x0, y0, 1 / w, 1 / h]);
  }

  private drawCraft(L: StageLayout, px: number, night: number): void {
    const { craft: f } = this, pic = this.art.get('aircraft'), show = this.painting(), { tint } = this.hour;
    if (!show) return;
    const [x0, y0, k] = this.frameOf(L, show.a), sky = [x0, y0, show.a.w * k, show.a.h * k] as const, grade = tint.map(c => c * mix(1, .17, night)) as [number, number, number];
    this.drawDecks(L, grade);
    const heli = this.chopper();
    if (heli) { this.drawHelicopter(L, heli, sky, grade, px, night); return; }
    if (!f || f.kind !== 'plane' || !pic) return;
    const { w, h, body } = SHEET, unit = f.size / body, t = this.time - f.at, x = craftAt(f, t, L.w) - this.ptr.cam * 5;
    const p = this.sprite(L, 0, this.horizon, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v4('uA', [1, 0, 0, 1]).v2('uT', x, f.y).v3('uGrade', grade);
    this.behindTowers(p, ...sky);
    this.quad(p, [-w / 2 * unit, -h / 2 * unit, w / 2 * unit, h / 2 * unit], f.way > 0 ? [0, 0, 1, 1] : [1, 0, 0, 1]);
    p.v4('uBehind', [0, 0, 0, 0]);
    this.drawLamps(L, px, lampsAt(f, t, x, night)); // these show long before the machine does. By day only the landing light and the flashes can be made out.
  }

  private drawLamps(L: StageLayout, px: number, lamps: number[][]): void {
    const { gl } = this, data = this.insectData, n = lamps.length;
    lamps.forEach((lamp, i) => data.set(lamp, i * 8));
    if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.insects.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 8);
    this.p.lamp.use().v2('uRes', L.w, L.h).f('uMirror', 0).f('uLine', 0).f('uPx', px);
    gl.bindVertexArray(this.insects.vao);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.bindVertexArray(this.empty);
  }

  /** The two decks on the towers, each with its windsock. The wind blows to the right, as it does for the flags; blades overhead make the sock thrash. */
  private drawDecks(L: StageLayout, grade: [number, number, number]): void {
    const pic = this.art.get('helicopter'), { deck, sock, metre: scale, w, h } = HELI, seen = Math.min(1, (this.time - this.decked) / 1.6), clear = this.clearRoofs();
    if (!pic || this.decked < 0) return;
    PADS.forEach((pad, i) => {
      const at = clear.includes(pad) || this.visit?.pad.x === pad.x ? this.roof(pad) : null;
      if (!at) return;
      const k = at.metre / scale, now = this.time, wash = this.visit?.pad.x === pad.x ? poseAt(this.visit, now - this.visit.at).wash * this.visitSeen : 0;
      const p = this.sprite(L, 0, this.horizon, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).f('uAlpha', seen).v3('uGrade', grade).v4('uA', [1, 0, 0, 1]).v2('uT', at.x, at.y);
      this.quad(p, [-deck.mast * k, (deck.y - deck.top) * k, (deck.w - deck.mast) * k, (deck.y + deck.h - deck.top) * k], [deck.x / w, deck.y / h, (deck.x + deck.w) / w, (deck.y + deck.h) / h]);
      const gust = .72 + .16 * Math.sin(now * (.37 + i * .06) + i * 2) + .1 * Math.sin(now * (.83 - i * .11) + i);
      const angle = Math.max(0, 1 - gust) * .95 * (1 - wash) + .05 * Math.sin(now * 5.1 + i) + wash * (.34 * Math.sin(now * 17) + .16 * Math.sin(now * 29 + 1)), cos = Math.cos(angle), sin = Math.sin(angle), half = k / 2; // it is drawn twice as large as the rest
      p.v4('uA', [cos, sin, -sin, cos]).v2('uT', at.x + DECK.pole * at.metre, at.y - DECK.tall * at.metre);
      this.quad(p, [0, -sock.h / 2 * half, sock.w * half, sock.h / 2 * half], [sock.x / w, sock.y / h, (sock.x + sock.w) / w, (sock.y + sock.h) / h]);
      p.f('uAlpha', 1);
    });
  }

  private drawHelicopter(L: StageLayout, at: { x: number; y: number; metre: number; pose: Pose; landing: boolean }, sky: readonly [number, number, number, number], grade: [number, number, number], px: number, night: number): void {
    const pic = this.art.get('helicopter') as Picture, { visit } = this, { pose, metre } = at, { cell, columns, blades, disc, places, man, w, h } = HELI, k = metre / HELI.metre, seen = visit ? this.visitSeen : 1;
    const { cell: body, mirrored, way } = headingAt(pose.yaw, pose.gear), tilt = -pose.pitch * way, cos = Math.cos(tilt), sin = Math.sin(tilt);
    const p = this.sprite(L, 0, this.horizon, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v3('uGrade', grade).v4('uA', [cos, sin, -sin, cos]).v2('uT', at.x, at.y);
    if (!at.landing || Math.abs(pose.x) > 30) this.behindTowers(p, ...sky); // over its roof there is no tower in front of it
    const box = [-cell.w / 2 * k, -cell.h / 2 * k, cell.w / 2 * k, cell.h / 2 * k], draw = (i: number, alpha: number, flip: boolean) => {
      const u = i % columns * cell.w / w, v = Math.floor(i / columns) * cell.h / h, u1 = u + cell.w / w;
      p.f('uAlpha', alpha * seen);
      this.quad(p, box, flip ? [u1, v, u, v + cell.h / h] : [u, v, u1, v + cell.h / h]);
    };
    const blur = Math.max(0, Math.min(1, (pose.rotor - .66) / .3)); // at full speed the eye sees a disc, on the ground it sees the blades
    draw(body, 1, mirrored);
    draw(disc, .35 + .65 * blur, false);
    draw(blades + Math.floor(this.blades) % places, 1 - .55 * blur, false);
    p.v4('uBehind', [0, 0, 0, 0]);
    const who = visit && L.w >= 1200 ? passenger(visit, this.time - visit.at) : null, deck = who && visit ? this.roof(visit.pad) : null;
    if (who && deck && visit) {
      const s = k / 2, step = Math.floor((who.step % 1 + 1) % 1 * man.steps), u = (man.x + step * man.w) / w, u1 = u + man.w / w, v = man.y / h, shown = 1 - who.sunk;
      p.f('uAlpha', who.seen * seen).v4('uA', [1, 0, 0, 1]).v2('uT', deck.x + who.x * metre, deck.y);
      this.quad(p, [-man.w / 2 * s, -man.h * shown * s, man.w / 2 * s, 0], who.way < 0 ? [u, v, u1, v + man.h * shown / h] : [u1, v, u, v + man.h * shown / h]);
    }
    p.f('uAlpha', 1);
    if (seen < 1) return;
    // The light shines on us as the nose comes round, and twice more for somebody who waves.
    const since = this.time - this.winked, wink = since < .7 && since % .35 < .19 ? 1.1 : 0, t = this.time - (visit?.at ?? this.craft?.at ?? 0);
    this.drawLamps(L, px, lampsAt({ kind: 'helicopter', size: CRAFT.helicopter.metres * metre, y: at.y, way, tilt, ahead: pose.light, glare: wink + pose.light * .75 * (1 - Math.abs(way)) ** 2 }, t, at.x, night));
  }

  private drop(x: number, y: number, leap: Leap, vx: number, vy: number): void {
    if (this.beads.length >= MAX_BEADS) return;
    const m = leap.metre, light = mix(1, .42, this.hour.lamps);
    this.beads.push({ x, y, vx: vx * m, vy: -vy * m, r: Math.max(m < FAR_FISH ? .38 : .55, m * (.006 + .013 * Math.random() ** 2)), c: [.82 * light, .92 * light, light], floor: leap.line + (Math.random() - .3) * m * .12, g: 9.8 * m });
  }

  /** The surface breaks: drops go up and out, most of them the way the fish is going, and rings follow. */
  private spray(x: number, leap: Leap, drops: number, speed: number): void {
    for (let i = 0; i < drops; i++) {
      const side = Math.random() * 2 - 1;
      this.drop(x + side * leap.metre * .13, leap.line, leap, side * .8 + leap.way * .35, speed * (.35 + .65 * Math.random()) * (1 - .45 * Math.abs(side)));
    }
    if (leap.metre >= FAR_FISH) this.hear('fish', x, leap.metre / CLOSEST * speed / 2.3);
    const size = Math.max(leap.metre < FAR_FISH ? .22 : .8, leap.metre / 60 * speed / 2.3);
    this.ripple(x, leap.line, size);
    if (leap.metre >= FAR_FISH) setTimeout(() => this.ripple(x, leap.line, size * .65), 210); // far out, one ring is all the eye can make out
  }

  private drawFish(L: StageLayout, mirror: boolean, night: number, front: boolean): void {
    const tarpon = this.art.get('tarpon'), leaps = front ? this.leaps : [...this.shoals, ...this.leaps];
    // The night belongs to the tarpon, the fish a touch startles included.
    if (tarpon && this.hour.lamps > .5) this.drawLeaps(L, mirror, night, front, tarpon, TARPON, leaps);
    else this.drawLeaps(L, mirror, night, front, this.art.get('mullet'), MULLET, leaps);
    if (this.hatch) this.drawLeaps(L, mirror, night, front, tarpon, TARPON, this.hatch.strikes.map(s => s.leap));
  }

  private drawLeaps(L: StageLayout, mirror: boolean, night: number, front: boolean, pic: Picture | undefined, { body, metres, shine }: { body: number; metres: number; shine: RGB }, leaps: readonly Leap[]): void {
    const { tint } = this.hour, { w, h, columns } = MULLET;
    if (!pic) return;
    for (const leap of leaps) {
      const f = mulletAt(this.time - leap.at, leap);
      if (!f || leap.line >= this.raftBase !== front) continue;
      const unit = metres * leap.metre / body, u = f.pose % columns * w, v = Math.floor(f.pose / columns) * h, cos = Math.cos(f.angle), sin = Math.sin(f.angle);
      const p = this.sprite(L, mirror ? 1 : 0, leap.line, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).f('uCut', leap.line)
        .v3('uGrade', tint.map((c, i) => c * mix(1.12, shine[i], night)) as [number, number, number]).v4('uA', [cos, sin, -sin, cos]).v2('uT', f.x, f.y);
      const [a, b] = leap.way > 0 ? [u, u + w] : [u + w, u];
      this.quad(p, [-w / 2 * unit, -h / 2 * unit, w / 2 * unit, h / 2 * unit], [a / pic.w, v / pic.h, b / pic.w, (v + h) / pic.h]);
      p.f('uCut', 0);
    }
  }

  private sail(L: StageLayout, dt: number): void {
    const { raft } = this, w = this.raftW;
    if (this.mood.danfo === 'none') return;
    const start = -w * .6;
    if (raft.x < -w * 2) raft.x = start;
    const left = this.berth(L) - raft.x;
    const want = this.mood.danfo === 'parked' ? Math.max(0, Math.min(150, left * .8)) : 60;
    raft.v += (want - raft.v) * Math.min(1, dt * 1.5);
    raft.x += raft.v * dt;
    if (raft.x > L.w + w) raft.x = start;
    if (raft.v > 8 && Math.random() < dt * 2.2) this.ripple(raft.x - w * .42, this.raftBase - 3, .7);
  }

  private light(L: StageLayout): void {
    const show = this.time < this.carnival, every = this.mood.fireworksEvery;
    if (this.time < this.nextBurst || !show && !every) return;
    const s = L.slot as NonNullable<StageLayout['slot']>, shield = Math.random() < .42, sky = this.horizon - this.top;
    const narrow = !this.beside, size = Math.min(230, Math.max(92, L.w * .13)) * (.7 + Math.random() * .5);
    this.bursts.push({
      x: narrow ? L.w * (.12 + .76 * Math.random()) : s.x + s.w * (Math.random() * 1.5 - .3),
      y: narrow ? s.y + s.h * (.02 + .5 * Math.random()) : this.top + 90 + sky * (.06 + .42 * Math.random()),
      at: this.time, size, c: shield ? ANGULAR : SPARKS[Math.floor(Math.random() * SPARKS.length)], shield, rise: .85
    });
    this.nextBurst = this.time + (show ? .16 + Math.random() * .34 : every * (.6 + Math.random() * .8));
  }

  private ripple(x: number, y: number, size: number): void {
    if (this.rings.length < 60) this.rings.push({ x, y, at: this.time, size });
  }

  // ─── Bells ───

  private get bare(): boolean { return this.mood.piece === 'none'; }
  private get top(): number { return (this.L?.nav.bottom ?? 0) + (this.mood.office || this.bare ? -4 : this.garlandH * .42); }
  private get garlandH(): number { return garlandHeight(this.L?.w ?? 0); }

  private hangBells(L: StageLayout): void {
    const inset = L.w < 700 ? 0 : 10, left = L.nav.left + inset, width = L.nav.right - L.nav.left - inset * 2;
    const { x, size, oneRow } = bellPlaces(width, L.bell);
    this.bells.forEach((b, i) => {
      const lower = !oneRow && i >= FIRST_NAME;
      b.x = left + x[i];
      b.size = size;
      b.len = oneRow ? 15 + 8 * Math.sin(i * 2.1 + .6) : lower ? 14 + size * 1.16 : 10;
    });
  }

  private strike(i: number, power: number, force: boolean): void {
    const b = this.bells[i];
    if (!force && this.time - b.rang < .16) return;
    b.rang = this.time;
    b.flash = Math.min(.8, .2 + power * .5);
    this.beat = Math.max(this.beat, .7 * power);
    this.onRing(i, power);
  }

  private renderBells(L: StageLayout): void {
    const pic = this.art.get('bells'), garland = this.art.get('garland');
    if (!pic || this.bare) return;
    const { gl } = this, y0 = this.top - 8, cw = 1 / BELL_CELLS.length;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const p = this.sprite(L, 0, 0, pic).f('uKind', 1).f('uBlue', this.mood.office ? 1 : 0).v3('uGrade', [1, 1, 1]);
    // Back row first, so on a phone the lower bells hang behind the upper ones.
    const order = this.bells.map((_, i) => i).sort((a, b) => this.bells[b].len - this.bells[a].len);
    for (const i of order) {
      const b = this.bells[i], s = Math.sin(b.a), c = Math.cos(b.a), u = b.cell * cw;
      const strap = Math.max(3, b.size * .085);
      p.f('uFlash', 0).f('uSheen', 9).v4('uA', [c, -s, s, c]).v2('uT', b.x, y0);
      this.quad(p, [-strap, 0, strap, b.len + 12], [u + cw * .47, .022, u + cw * .53, .05]);
      const turn = Math.cos(b.twist * .7), tilt = b.a * 1.12, S1 = Math.sin(tilt), C1 = Math.cos(tilt);
      p.f('uFlash', b.flash).f('uSheen', Math.sin(this.time * .5 + i * .55) * .75 + b.twist * .6 + b.a);
      p.v4('uA', [C1 * turn, -S1 * turn, S1, C1]).v2('uT', b.x + s * (b.len + 8), y0 + c * (b.len + 8));
      const inset = .004;
      this.quad(p, [-b.size / 2, -2, b.size / 2, b.size * pic.h / (pic.w * cw) - 2], [u + inset * cw, 0, u + cw - inset * cw, 1]);
    }
    if (this.mood.office || !garland) return;
    // Garland: strips that follow gentle swags from edge to edge.
    const h = this.garlandH, tile = h * garland.w / garland.h, span = Math.max(150, L.w / Math.round(L.w / 210)), step = 14;
    const sag = (x: number) => 7 * Math.abs(Math.sin(Math.PI * x / span)) ** 1.3;
    const lamps = L.slot ? this.hour.lamps : this.mood.dark ? 1 : 0, g = this.sprite(L, 0, 0, garland).f('uKind', 0).f('uGlow', mix(.12, .9, lamps)).f('uWave', Math.min(1, this.beat)).f('uFlash', mix(.04, -.12, lamps)).v3('uGrade', [1, 1, 1]);
    for (let x = 0, end = 0; x < L.w; x = end) {
      const n = Math.floor(x / tile + 1e-6);
      end = Math.min(x + step, (n + 1) * tile); // a strip never reaches past its tile, or its last leaves would be smeared
      const y = sag(x), slope = (sag(end) - y) / (end - x), a = Math.max(0, x / tile - n), b = end / tile - n;
      const flip = n % 2 === 1; // mirrored every other tile, so the seams meet
      g.v4('uA', [1, slope, 0, 1]).v2('uT', x, L.nav.bottom - h * .34 + y);
      this.quad(g, [0, 0, end - x + .5, h], [flip ? 1 - a : a, 0, flip ? 1 - b : b, 1]);
    }
  }

  // ─── Scene ───

  private freeTargets(): void {
    const t = this.targets;
    if (t) [t.main, t.mirror, ...t.b1, ...t.b2].forEach(x => x.destroy());
    this.targets = null;
  }

  private renderScene(L: StageLayout): void {
    const { gl, p } = this, k = QUALITY[this.quality] * Math.min(1, 1.5 / L.dpr);
    const w = Math.max(2, Math.round(this.canvas.width * k)), h = Math.max(2, Math.round(this.canvas.height * k));
    const pair = (n: number) => [0, 1].map(() => new Target(gl, Math.max(2, w >> n), Math.max(2, h >> n), this.hdr));
    const t = this.targets ??= { main: new Target(gl, w, h, this.hdr), mirror: new Target(gl, w >> 1, h >> 1, this.hdr), b1: pair(2), b2: pair(4) };
    const night = this.hour.lamps, haze = this.hour.bright ? 1 : 0;
    this.haze = this.haze < 0 || this.still ? haze : this.haze + Math.max(-.02, Math.min(.02, haze - this.haze));

    t.mirror.bind();
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this.actors(L, true, t.mirror.w / L.w, night);

    t.main.bind();
    this.lagoon(L, t.mirror, night);
    this.actors(L, false, t.main.w / L.w, night);

    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    const pass = (to: Target, from: Target, prog: Program) => { to.bind(); gl.bindTexture(gl.TEXTURE_2D, from.texture); prog.i('uTex', 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    p.bright.use().f('uCut', mix(1.02, .72, night)).v2('uTexel', 1 / w, 1 / h);
    pass(t.b1[0], t.main, p.bright);
    p.blur.use();
    for (const [from, to] of [[t.b1, t.b1], [t.b1, t.b2]] as const) for (let n = 0; n < 2; n++) {
      p.blur.v2('uStep', 1 / to[0].w, 0); pass(to[1], (n ? to : from)[0], p.blur);
      p.blur.v2('uStep', 0, 1 / to[0].h); pass(to[0], to[1], p.blur);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const x = L.text, wide = this.beside;
    p.comp.use().i('uTex', 0).i('uB1', 1).i('uB2', 2).v3('uVeil', this.hour.veil.map((v, i) => mix(L.page[0] < .5 ? L.page[i] : [.035, .055, .11][i], v, this.haze))).f('uTime', this.still ? 0 : this.time).f('uFlash', this.flash).v2('uRes', L.w, L.h)
      .f('uBloom', mix(.12, .5 + .25 * Math.min(1, this.beat), night)).f('uIn', this.still ? 1 : ease((this.time - this.inAt) / 1.1)).f('uFade', Math.min(150, L.h * .14)).f('uLine', L.slot ? this.horizon / L.h : 0).v4('uSun', this.sunset)
      .v2('uShore', wide && x ? Math.max(.001, (x.left - 20) * .72 / L.w) : -2, wide && x ? Math.max(.002, (x.left + 50) / L.w) : -1)
      .v4('uScrim', x ? [wide ? x.right / L.w * 1.1 : 3, x.top / L.h, x.bottom / L.h, mix(.68, .62, this.haze)] : [0, 0, 0, 0]);
    [t.main, t.b1[0], t.b2[0]].forEach((b, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, b.texture); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** The paintings to draw: the later one, or the one with its lamps on, comes second. Falls back to whichever has arrived. */
  private painting(): { a: Picture; b: Picture; mix: number; lamps: boolean } | null {
    const { from, to, mix: k } = this.hour, a = this.art.get(from), b = this.art.get(to);
    if (!a || !b) { const only = a ?? b; return only ? { a: only, b: only, mix: 0, lamps: false } : null; }
    const swap = LIT[from] && !LIT[to];
    return swap ? { a: b, b: a, mix: 1 - k, lamps: true } : { a, b, mix: from === to ? 0 : k, lamps: LIT[to] && !LIT[from] };
  }

  /** Fits the painting so its horizon sits on ours and it always covers the sky. */
  private frameOf(L: StageLayout, pic: Picture): number[] {
    const slot = L.slot as NonNullable<StageLayout['slot']>, [x, y, scale] = fitPainting(L.w, this.horizon, slot.x + slot.w / 2, this.beside, pic);
    return [x - this.ptr.cam * 7, y, scale, this.horizon];
  }

  /** The cars go on. A queue forms and clears little by little, also when the day is being run through. */
  private drive(dt: number): void {
    const { ikoyi, lekki } = trafficAt(this.clockHour, this.plan), { road } = this, ease = road.ikoyi === 60 ? 1 : Math.min(1, dt * .5); // the queue is there already when the page opens
    road.ikoyi += ikoyi.pace * dt; road.lekki += lekki.pace * dt;
    road.in += ((this.hurry > 6 ? 0 : swayAt(ikoyi.pace)) - road.in) * ease; road.out += ((this.hurry > 6 ? 0 : swayAt(lekki.pace)) - road.out) * ease;
  }

  private lagoon(L: StageLayout, mirror: Target, night: number): void {
    const { gl } = this, show = this.painting();
    if (!show) return;
    const { a, b, mix: k, lamps } = show, map = this.frameOf(L, a), { sun, moon } = this.hour, skyline = this.art.get('skyline'), face = this.art.get('moon');
    const slot = L.slot as NonNullable<StageLayout['slot']>, size = Math.min(46, Math.max(26, L.w * .024)), climb = moon?.climb ?? 0, arc = (moon?.arc ?? 0) * Math.PI / 180, traffic = trafficAt(this.clockHour, this.plan), cars = this.art.get('cars'), { lamps: headlamps, tint } = this.hour;
    // The moon keeps to the gap between the words and the centrepiece, or above its shoulder on a phone.
    const moonX = this.beside && L.text ? Math.max(L.text.right + size, (L.text.right + slot.x + slot.w / 2 - slot.h * .24) / 2) : Math.min(L.w - size * 1.3, slot.x + slot.w / 2 + slot.h * .42);
    const high = this.beside ? this.top + L.bell * 1.7 + size : slot.y + size * .8, raft = this.danfo(), dock = this.dock(L);
    const across = map[0] + sun.x * a.w * map[2], sets = this.beside && L.text && sun.x < .5, disc = size * .8;
    this.sunX = sets && L.text ? besideWords(across, sun.low, L.text.left, disc) : across;
    this.sunset = sets ? [this.sunX, map[1] + sun.y * a.h * map[2], disc, sun.power * sun.low ** 4] : [0, 0, 1, 0];
    this.p.lagoon.use().i('uTex', 0).i('uTex2', 1).i('uRefl', 2).i('uMask', 3).i('uMoon', 4).i('uCars', 5).v2('uRes', L.w, L.h).v2('uPic', a.w, a.h)
      .v4('uMap', map).f('uTime', this.still ? 4 : this.time).f('uMix', k).f('uNight', night).f('uLamps', lamps ? 1 : 0).f('uDrift', this.still ? 0 : 1).f('uStir', 2.3)
      .f('uFine', Math.max(0, Math.min(.9, -Math.log2(map[2] * 2 * mirror.w / L.w / a.light) - .15))) // thin cables on a small picture: a softer copy instead of a broken line
      .v4('uSun', [this.sunX, map[1] + sun.y * a.h * map[2], size * .8, sun.power]).v3('uSunCol', [1, .86 - .3 * sun.low, .66 - .46 * sun.low])
      .v4('uMoonAt', [moonX - this.ptr.cam * 4, mix(this.horizon - size * .4, high, climb), size, face && moon ? moon.power : 0]).v4('uMoonTurn', turnUniform([-Math.cos(arc), Math.sin(arc)], moon?.turn ?? 180)) // we look north: it goes from right to left
      .v4('uFlow', cars ? [traffic.ikoyi.dense, traffic.lekki.dense, this.road.in, this.road.out] : [0, 0, 0, 0])
      .v4('uRoad', [this.road.ikoyi, this.road.lekki, headlamps, 1920 / (a.w * map[2]) * L.w / mirror.w / 2]).v3('uHail', [this.tooted.seed, this.tooted.id, this.still ? 0 : Math.max(0, 1 - (this.time - this.tooted.at) / .5)]).v3('uDay', tint.map(c => c * mix(1, .2, headlamps)) as [number, number, number])
      .v3('uFloat[0]', [dock.x, dock.line, dock.w / 2]).v3('uFloat[1]', raft ? [raft.x, this.raftBase - 3, raft.w / 2] : [0, 0, 0]);
    const buoys = this.buoys();
    const canoe = this.canoe();
    this.p.lagoon.v3('uFloat[4]', canoe ? [canoe.x, canoe.line, canoe.hull * .46] : [0, 0, 0]);
    const young = this.fishers();
    this.p.lagoon.v3('uFloat[5]', young ? [young.x, young.line, young.hull * .46 * young.seen] : [0, 0, 0]);
    for (let i = 0; i < 2; i++) this.p.lagoon.v3(`uFloat[${i + 2}]`, buoys[i] ? [buoys[i].x, buoys[i].line, buoys[i].h * BUOY_SHAPE * .5] : [0, 0, 0]);
    const deep = this.rings.filter(r => r.size > DEEP_RING).slice(-8);
    for (let i = 0; i < 8; i++) {
      const r = deep[i], k = r ? (this.time - r.at) / 2.8 : 0;
      this.p.lagoon.v4(`uRing[${i}]`, r ? [r.x, r.y, (4 + 84 * k ** .8) * r.size * (1 + (r.y - this.horizon) / 160), .3 * (1 - k) ** 1.6 * Math.min(1, k * 14)] : [0, 0, 0, 0]);
    }
    [a.texture, b.texture, mirror.texture, skyline?.texture ?? a.texture, (face ?? a).texture, (cars ?? a).texture].forEach((tex, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); });
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Everything that stands on or flies over the water. Drawn twice: upside down for the reflection. */
  private actors(L: StageLayout, mirror: boolean, px: number, night: number): void {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.drawFlags(L, mirror, night);
    gl.blendFunc(gl.ONE, gl.ONE);
    const wide = L.w >= 900;
    for (const b of this.bursts) {
      const set = b.shield ? this.shield : this.shell;
      this.p.fire.use().v2('uRes', L.w, L.h).f('uMirror', mirror ? 1 : 0).f('uLine', this.horizon).v2('uPos', b.x - this.ptr.cam * 9, b.y).f('uAge', this.time - b.at)
        .f('uSize', b.size).f('uRise', b.rise).f('uFrom', this.horizon).f('uPx', px * (b.shield ? .8 : 1)).f('uGap', b.shield ? .006 : .02).v3('uCol', night > .3 ? b.c : [b.c[0] * .8, b.c[1] * .5, b.c[2] * .6]);
      gl.bindVertexArray(set.vao);
      gl.drawArraysInstanced(gl.POINTS, 0, set.n, wide ? 14 : 9);
    }
    gl.bindVertexArray(this.empty);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (!mirror) this.drawCraft(L, px, night);
    this.drawBirds(L, mirror, night);
    this.drawShore(L, mirror, night);
    const [far, near] = [this.fishers()?.line ?? 0, this.canoe()?.line ?? 0];
    if (far < near) this.drawFishers(L, mirror, night);
    this.drawCanoe(L, mirror, night);
    if (far >= near) this.drawFishers(L, mirror, night);
    const buoys = this.buoys();
    this.drawBuoys(L, mirror, night, buoys, b => b.line < this.raftBase);
    this.drawFish(L, mirror, night, false);
    this.drawInsects(L, mirror, px, false);
    this.centrepiece(L, mirror, night);
    if (!mirror) this.drawRings(L, night);
    this.drawRaft(L, mirror);
    this.drawBuoys(L, mirror, night, buoys, b => b.line >= this.raftBase);
    this.drawFish(L, mirror, night, true);
    this.drawInsects(L, mirror, px, true);
    this.drawBeads(L, mirror, px);
  }

  /** The raft the centrepiece stands on: centre, waterline, width, height, and where the foot of the piece goes. */
  private dock(L: StageLayout): { x: number; line: number; w: number; h: number; foot: number; tall: number; lift: number; tilt: number } {
    const s = L.slot as NonNullable<StageLayout['slot']>, pic = this.art.get('float'), { piece } = this.mood, x = s.x + s.w / 2 - this.ptr.cam * 14;
    const wide = piece === 'none' ? 0 : piece === 'tree' ? s.h * .66 : piece === 'mug' ? Math.min(s.h, s.w) * .98 : Math.min(s.h * .95, s.w * 1.12), w = Math.min(wide, L.w * .94), h = pic ? w * pic.h / pic.w : 0;
    const line = this.base - 2, foot = line - h * (.68 - DRAUGHT), { lift, tilt } = this.still ? { lift: 0, tilt: 0 } : swell(x, this.time);
    return { x, line, w, h, foot, tall: s.h - (this.base - foot), lift: lift + this.lean * .12, tilt: tilt + this.lean * .0012 };
  }

  private centrepiece(L: StageLayout, mirror: boolean, night: number): void {
    if (this.bare) return;
    const s = L.slot as NonNullable<StageLayout['slot']>, { piece } = this.mood, { tint, lamps } = this.hour, dock = this.dock(L);
    const grow = this.still ? 1 : spring((this.time - this.pieceAt) / 1.3), lit = mix(.4, 1, night), float = this.art.get('float');
    const c = Math.cos(dock.tilt), n = Math.sin(dock.tilt), y = dock.line + dock.lift, turn = [c, n, -n, c], up = dock.foot - dock.line;
    if (float) {
      const p = this.sprite(L, mirror ? 1 : 0, dock.line, float).f('uKind', 0).f('uGlow', 0).f('uWave', 0).f('uFlash', 0).f('uSink', DRAUGHT).v3('uGrade', night > 0 ? tint.map((t, i) => t * mix(1, [.42, .36, .36][i], night)) : tint)
        .v4('uA', turn).v2('uT', dock.x, y);
      this.quad(p, [-dock.w / 2, dock.h * (DRAUGHT - 1), dock.w / 2, dock.h * DRAUGHT], [0, 0, 1, 1]);
      p.f('uSink', 0);
    }
    const stand = [c, n, -n * grow, c * grow], at = [dock.x - n * up, y + c * up] as const;
    if (piece === 'tree' || piece === 'mug') {
      const tree = piece === 'tree', night_ = this.art.get(piece), day = tree ? this.art.get('tree-day') : undefined, pic = night_ ?? day;
      if (!pic) return;
      const h = Math.min(dock.tall * (tree ? 1 : .78), (tree ? 1.5 : .98) * s.w * pic.h / pic.w), w = h * pic.w / pic.h;
      if (!tree) this.steam(L, mirror, dock.x - w * .1, dock.foot + dock.lift - h * .86 * grow, w * .62, h * .62);
      this.dressed(day, night_, lamps, (art, alpha, glow) => {
        const p = this.sprite(L, mirror ? 1 : 0, dock.line, art).f('uKind', 0).f('uGlow', (tree ? .9 * glow : .25 * lit)).f('uWave', glow * Math.min(1.4, this.beat)).f('uFlash', tree ? 0 : .04).f('uAlpha', alpha)
          .f('uLean', -this.lean * .035 / h * (tree ? 1 : .35)).v4('uA', stand).v2('uT', at[0] + (tree ? 0 : w * .07), at[1]).v3('uGrade', tint);
        this.quad(p, [-w / 2, -h, w / 2, h * .006], [0, 0, 1, 1]);
        const today = tree ? this.newest.get(art === night_ ? 'tree' : 'tree-day') : undefined;
        if (today) { // it goes up once the tree has risen, with a glint
          const k = this.still ? 1 : Math.max(0, Math.min(1, (this.time - Math.max(this.pieceAt + 1.7, this.hungAt + .3)) / .7)), [x0, y0, x1, y1] = today.box, tall = h * 1.006;
          this.gl.bindTexture(this.gl.TEXTURE_2D, today.pic.texture);
          if (k > 0) this.quad(p.f('uAlpha', alpha * Math.min(1, k * 2.5)).f('uFlash', .75 * (1 - k)), [(x0 - .5) * w, y0 * tall - h, (x1 - .5) * w, y1 * tall - h], [0, 0, 1, 1]);
          p.f('uFlash', 0);
        }
        const words = tree ? null : this.writing();
        if (words) { // on the tag, which hangs where it hangs in the picture
          const [x0, y0, x1, y1] = TAG.map((v, i) => i % 2 ? (v / pic.h - 1) * h * 1.006 + h * .006 : (v / pic.w - .5) * w);
          this.gl.bindTexture(this.gl.TEXTURE_2D, words.texture);
          this.quad(p.f('uGlow', 0), [x0, y0, x1, y1], [0, 0, 1, 1]);
        }
        p.f('uLean', 0).f('uAlpha', 1);
      });
      return;
    }
    const pic = this.art.get('digits');
    if (!pic) return;
    const p = this.sprite(L, mirror ? 1 : 0, dock.line, pic).f('uKind', 0).f('uGlow', .55 * lit).f('uFlash', 0).f('uWave', Math.min(1.2, this.beat)).v3('uGrade', [1, 1, 1]).f('uLean', -this.lean * .03 / s.h)
      .v4('uA', stand).v2('uT', at[0], at[1]);
    for (const cell of this.digits(dock.tall, s.w)) {
      const g = this.glyphs.get(cell.id);
      if (!g) this.glyphs.set(cell.id, { ch: cell.ch, was: cell.ch, at: -9 });
      else if (g.ch !== cell.ch && this.blur) { if (!mirror) { g.was = g.ch = cell.ch; g.at = -9; } }
      else if (g.ch !== cell.ch && !mirror) { g.was = g.ch; g.ch = cell.ch; g.at = this.time; this.spill(dock.x + cell.x, dock.foot - cell.y - cell.h * .5, cell.h); }
      const k = this.still || !g ? 1 : (this.time - g.at) / .34, first = k < .5;
      const flip = k >= 1 ? 1 : Math.max(.02, Math.abs(Math.cos(Math.PI * Math.min(1, k)))), ch = first && g ? g.was : cell.ch;
      const u = Number(ch) / 10, w = cell.h * (pic.w / 10) / pic.h;
      p.f('uFlash', k < 1 ? .35 * (1 - k) : 0);
      const mid = -cell.y - cell.h / 2, half = cell.h / 2 * flip;
      this.quad(p, [cell.x - w / 2, mid - half, cell.x + w / 2, mid + half], [u + .001, 0, u + .099, 1]);
    }
    p.f('uLean', 0);
  }

  /** The day of the year on the tag of the mug, written for the date so that it is always right. */
  private writing(): Picture | null {
    const { tag, piece } = this.mood, [x0, y0, x1, y1] = TAG;
    if (piece !== 'mug' || !tag) return null;
    return this.write('tag', tag.join(' '), x1 - x0, y1 - y0, (pen, w, h) => {
      pen.translate(w / 2, h / 2); pen.rotate(TAG_LEAN); pen.fillStyle = '#0c1a30';
      tag.forEach((line, i) => { pen.font = `800 ${h * .31}px Outfit, Arial, sans-serif`; const fit = Math.min(1, w * .84 / pen.measureText(line).width); pen.font = `800 ${h * .31 * fit}px Outfit, Arial, sans-serif`; pen.fillText(line, 0, (i - .5) * h * .37); });
    });
  }

  /** The card in the window of the bus for any year but the one in the picture, by daylight and by lamplight. */
  private card(lit: boolean): Picture | null {
    const { year } = this.mood, [x0, y0, x1, y1] = CARD;
    if (!year || year === PRINTED) return null;
    return this.write(lit ? 'card' : 'card-day', year, x1 - x0, y1 - y0, (pen, w, h) => {
      const paper = pen.createLinearGradient(0, 0, w, h);
      (lit ? ['#c6a675', '#bd9068', '#ad8a68'] : ['#e2e4e3', '#ebebea', '#dcdcdd']).forEach((colour, i) => paper.addColorStop(i / 2, colour));
      pen.fillStyle = paper; pen.beginPath(); pen.roundRect(0, 0, w, h, h * .07); pen.fill();
      pen.fillStyle = lit ? '#1a0f0a' : '#141416'; pen.font = `700 ${h * .86}px "Arial Narrow", "Roboto Condensed", Arial, sans-serif`;
      const wide = pen.measureText(year).width; pen.translate(w / 2, h * .545); pen.scale(w * .76 / wide, 1); pen.fillText(year, 0, 0);
    });
  }

  /** Something small written at three times its size, once for each thing it says. */
  private write(name: string, words: string, wide: number, high: number, paint: (pen: CanvasRenderingContext2D, w: number, h: number) => void): Picture | null {
    const had = this.written.get(name);
    if (had?.words === words) return had.pic;
    const w = Math.round(wide * 3), h = Math.round(high * 3), page = Object.assign(document.createElement('canvas'), { width: w, height: h }), pen = page.getContext('2d');
    if (!pen) return null;
    pen.textAlign = 'center'; pen.textBaseline = 'middle';
    paint(pen, w, h);
    if (had) this.gl.deleteTexture(had.pic.texture);
    const pic = drawnPicture(this.gl, page);
    this.written.set(name, { words, pic });
    return pic;
  }

  /** Draws a thing in daylight, and over it the same thing with its lamps on as they come up. */
  private dressed(day: Picture | undefined, night: Picture | undefined, lamps: number, draw: (art: Picture, alpha: number, glow: number) => void): void {
    if (day && (lamps < 1 || !night)) draw(day, 1, 0);
    if (night && (lamps > 0 || !day)) draw(night, day ? lamps : 1, lamps);
  }

  /** The numerals are stacked so the countdown itself has the outline of a Christmas tree. */
  private digits(h: number, w: number): Cell[] {
    const row = (text: string, y: number, size: number, id: number): Cell[] =>
      [...text].map((ch, i) => ({ ch, x: (i - (text.length - 1) / 2) * size * .7, y, h: size, id: id + i }));
    const fit = (size: number, n = 2) => Math.min(size, w / (n * .72 + .06));
    if (this.mood.piece === 'year') { const d = fit(h * .485), { year } = this.mood; return [...row(year.slice(2), 0, d, 0), ...row(year.slice(0, 2), d * 1.015, d, 2)]; }
    const [hh, mm, ss] = [this.clock.slice(0, 2), this.clock.slice(2, 4), this.clock.slice(4, 6)];
    if (hh + mm === '0000' && Number(ss) <= 10) { const text = String(Number(ss)); return row(text, 0, fit(h * .86, text.length), 10 + text.length); }
    const a = fit(h * .425), b = a * .75, c = a * .54;
    return [...row(ss, 0, a, 0), ...row(mm, a * 1.02, b, 2), ...row(hh, a * 1.02 + b * 1.03, c, 4)];
  }

  /** A few gold beads fall whenever a big numeral turns over. */
  private spill(x: number, y: number, h: number): void {
    if (this.still || h < 110) return;
    for (let i = 0; i < 5 && this.beads.length < MAX_BEADS; i++) {
      this.beads.push({ x: x + (Math.random() - .5) * h * .6, y: y + h * .3, vx: (Math.random() - .5) * 130, vy: -60 - Math.random() * 120, r: h * (.014 + .014 * Math.random()), c: GEMS[1], floor: this.base + Math.random() * 34 });
    }
  }

  private steam(L: StageLayout, mirror: boolean, x: number, y: number, w: number, h: number): void {
    const p = this.p.steam.use().v2('uRes', L.w, L.h).f('uMirror', mirror ? 1 : 0).f('uLine', this.base).f('uTime', this.still ? 3 : this.time).f('uAlpha', .85 + this.surge * .9)
      .f('uLean', 0).v4('uA', [1, 0, 0, 1]).v2('uT', x, y);
    const tall = h * (1 + this.surge * .5);
    this.quad(p, [-w / 2, -tall, w / 2, h * .1], [0, 0, 1, 1]);
  }

  /** Party flags on the deck of the bridge, each in a wind of its own. Places are pixels of the painting. */
  private flags(): Box[] {
    const { L } = this, pic = this.art.get('flag'), show = this.painting();
    if (!L?.slot || !pic || !show || !this.mood.campaign) return [];
    const [x0, y0, k] = this.frameOf(L, show.a), unit = show.a.w / 1920 * k, h = FLAG_HEIGHT * unit, w = h * pic.w / pic.h;
    return FLAGS.map(([x, y]) => ({ x: x0 + x * unit, y: y0 + y * unit - h, w, h }));
  }

  private drawFlags(L: StageLayout, mirror: boolean, night: number): void {
    const pic = this.art.get('flag'), show = this.painting(), { tint } = this.hour;
    if (!pic || !show || !this.mood.campaign) return;
    const [x0, y0, k] = this.frameOf(L, show.a), unit = show.a.w / 1920 * k;
    const p = this.sprite(L, mirror ? 1 : 0, this.horizon, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v4('uA', [1, 0, 0, 1])
      .v3('uGrade', tint.map(c => mix(c, Math.max(c, .5), night)) as [number, number, number]);
    const now = this.still ? 3 : this.time, high = FLAG_HEIGHT * unit, w = high * pic.w / pic.h;
    FLAGS.forEach(([x, y, speed, folds], i) => {
      // Two slow swings that never meet again make gusts and lulls, and no two flags get them together.
      const gust = .95 + .4 * Math.sin(now * (.31 + i * .083) + i * 2.4) + .25 * Math.sin(now * (.79 - i * .097) + i * 4.1);
      p.f('uCloth', gust).f('uWave', folds).f('uSheen', now * speed + i * 2.3).v2('uT', x0 + x * unit, y0 + y * unit);
      this.quad(p, [0, -high, w, 0], [0, 0, 1, 1]);
    });
    p.f('uCloth', 0).f('uSheen', 0).f('uWave', 0);
  }

  private drawBuoys(L: StageLayout, mirror: boolean, night: number, buoys: Buoy[], here: (b: Buoy) => boolean): void {
    const pic = this.art.get(this.buoyArt), { tint } = this.hour;
    if (!pic) return;
    buoys.forEach((b, i) => {
      if (!here(b)) return;
      const near = b.h / 180, wave = this.still ? { lift: 0, tilt: 0 } : swell(b.x + 90, this.time), tilt = wave.tilt * 2.6 + this.knock[i].a * .16, w = b.h * BUOY_SHAPE, sink = .11;
      const p = this.sprite(L, mirror ? 1 : 0, b.line, pic).f('uKind', 0).f('uGlow', 0).f('uFlash', 0).f('uWave', 0).v3('uGrade', tint.map(c => mix(c, Math.max(c, .5), night)) as [number, number, number]).f('uSink', sink).f('uRound', .06)
        .v4('uA', [Math.cos(tilt), Math.sin(tilt), -Math.sin(tilt), Math.cos(tilt)]).v2('uT', b.x, b.line + b.h * sink + wave.lift * near);
      this.quad(p, [-w / 2, -b.h, w / 2, 0], [0, 0, 1, 1]);
      p.f('uSink', 0).f('uRound', 0);
      // The lantern: a red mark flashes red, once every four seconds, each buoy in its own time.
      const beat = (this.time + i * 1.7) % 4, on = this.still ? 1 : Math.max(0, 1 - Math.abs(beat - .45) / .45) ** .5;
      if (night > .4 && on > 0) {
        p.f('uFlash', 5 * on).v3('uGrade', [1.3, .16, .1]);
        this.quad(p, [-w * .1, -b.h * .955, w * .1, -b.h * .895], [.4, .045, .6, .105]);
        p.f('uFlash', 0);
      }
    });
  }

  private drawRaft(L: StageLayout, mirror: boolean): void {
    const d = this.danfo(), { lamps, tint } = this.hour;
    if (!d) return;
    const line = this.raftBase - 4, wave = this.still ? { lift: 0, tilt: 0 } : swell(d.x, this.time), tilt = wave.tilt * 1.25 + this.raft.hop * .0016;
    this.dressed(this.art.get('raft-day'), this.art.get('raft'), lamps, (pic, alpha, glow) => {
      const h = d.w * pic.h / pic.w;
      const p = this.sprite(L, mirror ? 1 : 0, line, pic).f('uKind', 0).f('uGlow', .8 * glow).f('uFlash', 0).f('uWave', glow * Math.min(1, this.beat)).v3('uGrade', tint).f('uSink', .035)
        .f('uAlpha', alpha).v4('uA', [Math.cos(tilt), Math.sin(tilt), -Math.sin(tilt), Math.cos(tilt)]).v2('uT', d.x, this.raftBase + wave.lift + this.raft.hop * .4);
      this.quad(p, [-d.w / 2, -h, d.w / 2, 0], [0, 0, 1, 1]);
      const card = this.card(glow > 0);
      if (card) {
        const [x0, y0, x1, y1] = CARD.map((v, i) => i % 2 ? (v / pic.h - 1) * h : (v / pic.w - .5) * d.w);
        this.gl.bindTexture(this.gl.TEXTURE_2D, card.texture);
        this.quad(p.f('uGlow', 0).f('uSink', 0), [x0, y0, x1, y1], [0, 0, 1, 1]);
      }
      p.f('uAlpha', 1).f('uSink', 0);
    });
  }

  private drawRings(L: StageLayout, night: number): void {
    const { gl } = this;
    if (!this.rings.length) return;
    gl.blendFunc(gl.ONE, gl.ONE);
    const p = this.p.ring.use().v2('uRes', L.w, L.h).f('uMirror', 0).f('uLine', 0).f('uLean', 0).v4('uA', [1, 0, 0, 1]);
    for (const r of this.rings) {
      const k = (this.time - r.at) / 1.8, w = (8 + 74 * ease(k)) * r.size * (1 + (r.y - this.horizon) / 160), h = w * .24;
      if (r.y < this.horizon + 3 || r.size > DEEP_RING && L.slot) continue;
      p.f('uAlpha', (1 - k) ** 2 * (night > .3 ? .3 : .5) * Math.min(1, .2 + r.size)).v2('uT', r.x, r.y);
      this.quad(p, [-w, -h, w, h], [0, 0, 1, 1]);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private drawBeads(L: StageLayout, mirror: boolean, px: number): void {
    const { gl } = this, n = this.beads.length;
    if (!n) return;
    this.beads.forEach((b, i) => this.beadData.set([b.x, b.y + (mirror ? 2 * (this.base - b.floor) : 0), b.r * 2, 1, b.c[0], b.c[1], b.c[2], 1], i * 8));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.beadBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.beadData, 0, n * 8);
    this.p.bead.use().v2('uRes', L.w, L.h).f('uMirror', mirror ? 1 : 0).f('uLine', this.base).f('uPx', px);
    gl.bindVertexArray(this.beadVao);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.bindVertexArray(this.empty);
  }

  // ─── Drawing helpers ───

  private sprite(L: StageLayout, mirror: number, line: number, pic: Picture): Program {
    this.gl.bindTexture(this.gl.TEXTURE_2D, pic.texture);
    return this.p.sprite.use().i('uTex', 0).v2('uRes', L.w, L.h).f('uMirror', mirror).f('uLine', line).f('uTime', this.still ? 2 : this.time).f('uAlpha', 1).f('uLean', 0).f('uSink', 0).f('uCut', 0).f('uCloth', 0).f('uRound', 0);
  }

  private quad(p: Program, box: readonly number[], uv: readonly number[]): void {
    p.v4('uBox', box).v4('uUv', uv);
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }

  private points(data: Float32Array): { vao: WebGLVertexArrayObject; n: number } {
    return { vao: this.buffer(data, [4], this.gl.STATIC_DRAW).vao, n: data.length / 4 };
  }

  private buffer(data: Float32Array, layout: readonly number[], usage: number): { vao: WebGLVertexArrayObject; buffer: WebGLBuffer } {
    const { gl } = this, vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    const stride = layout.reduce((a, b) => a + b, 0) * 4;
    let offset = 0;
    layout.forEach((size, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset); offset += size * 4; });
    gl.bindVertexArray(null);
    return { vao, buffer };
  }
}

/** Directions for a round burst: x, y, depth, random. */
function shellPoints(): Float32Array {
  const n = 190, out: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), k = .8 + .3 * Math.random();
    out.push(Math.cos(a) * r * k, y * k, Math.sin(a) * r, Math.random());
  }
  return new Float32Array(out);
}

/** The Angular shield and its A, drawn in sparks. */
function shieldPoints(): Float32Array {
  const out: number[] = [], hull = [[0, -1], [.88, -.69], [.75, .44], [0, .94], [-.75, .44], [-.88, -.69]];
  const line = (p: number[], q: number[], n: number) => {
    for (let i = 0; i < n; i++) out.push(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, (Math.random() - .5) * .4, Math.random());
  };
  hull.forEach((p, i) => line(p, hull[(i + 1) % 6], 20));
  line([-.42, .4], [0, -.62], 20); line([0, -.62], [.42, .4], 20); line([-.24, .04], [.24, .04], 10);
  return new Float32Array(out);
}
