import {
  FishingSpot, Luck, NET_IN, NET_OUT, ROW, STROKE_PAIR, castAt, later, packing, paddling, patience, placeOf, poured, rowTime, rowed, rowing, sooner, throwsAt, turning, waving
} from './fishers';
import { Landing, Piece, ashoreAt, shoreAt } from './shore';

/** Two boats meet on the water. */
export type Greeter = 'canoe' | 'fishers';
/** What a day brings: every cast at each of the three places, and who is the first to greet. */
export interface Plan { casts: readonly (readonly Luck[])[]; first: Greeter }

/**
 * Six, seven or eight casts, o for fish and x for nothing. Three good ones fill the basket and two more the bowl, and they do not go home
 * before both are full. The first place seldom has any.
 */
const DAYS = ['x ooo oo', 'xo oxo oo', 'x oxo oxoo', 'x xoo ooo', 'xxo oo xoo', 'x oo oxoo', 'xo oo oxo'] as const;
export const FULL = 5, BASKETFUL = 3;
/** The casts of a day, shared out over as many places as this screen has: what has no place of its own is cast at the next one. */
export function planOf(day: number, places = 3): Plan {
  const kinds = DAYS.length, casts = DAYS[((day % kinds) + kinds) % kinds].split(' ').map(s => [...s].map((c): Luck => c === 'o' ? 'fish' : 'none'));
  while (casts.length > Math.max(1, places)) casts.splice(0, 2, [...casts[0], ...casts[1]]);
  return { casts, first: Math.floor(day / 2) % 2 ? 'canoe' : 'fishers' };
}
/** How full the basket is after so many good casts, from 0 to 3, and the bowl, from 0 to 2. */
export const filled = (good: number): { basket: number; bowl: number } => ({ basket: Math.min(BASKETFUL, good), bowl: Math.max(0, Math.min(FULL - BASKETFUL, good - BASKETFUL)) });

/** What they have to say, without being asked. */
export type Saying = 'catch' | 'miss' | 'again' | 'full' | 'home';

/** What the day depends on, looked up anew for every step. */
export interface Lagoon {
  spots: readonly FishingSpot[];
  land: Landing | null;
  /** The left edge of the screen in the film of the beach, and of the scene where they have no beach to come from. */
  edge: number; enter: number;
  w: number;
  /** Pixels a second at which the canoe passes. */
  pace: number;
  /** Whether it is light enough to fish, and early enough to carry the canoe down. */
  open: boolean; early: boolean;
  /** Whether the beach is free: nobody passes in front of it. */
  clear: () => boolean;
  has: (art: 'catch' | 'basket' | 'home' | 'shore' | 'climb' | 'turn' | 'wave') => boolean;
}
export interface Boat { x: number; line: number; hull: number; picture: number; flip: boolean; seen: number; basket: number; bowl: number }

type Doing = 'away' | 'beach' | 'row' | 'unpack' | 'fish' | 'pack' | 'turn' | 'home' | 'swing' | 'leave' | 'ashore';
const ease = (k: number): number => { const t = Math.max(0, Math.min(1, k)); return 1 - (1 - t) ** 3; };
/** How much slower the boat glides in the middle of a wave, how long that lasts, and what must be left of the way for one. */
const GLIDE = .6, WAVING = 4, ROOM = 9;
/** The blades go in this far into a pair of strokes. */
const BLADE = .2;
/** A pixel further out or nearer is a long way on the water, seen from so low: it takes as long as this many to the side. */
const DEPTH = 7;

/**
 * The teenagers' day, from the canoe on their heads in the morning to the canoe on their heads going home. It knows nothing about drawing:
 * it is told the time and what the lagoon looks like, and says which pictures to show where.
 */
export class FishingDay {
  /** The net meets the water, and leaves it again. They call out. */
  onNet: (what: 'in' | 'out') => void = () => undefined;
  onSay: (what: Saying) => void = () => undefined;
  /** A pair of blades goes in. */
  onStroke: () => void = () => undefined;
  /** What this cast brings up, and what the one before it did. Null until the pictures of it are here. */
  luck: { now: Luck | null; last: Luck | null } = { now: null, last: null };

  private doing: Doing = 'away';
  private since = 0;
  private back = 0;
  private plan: Plan;
  /** The place they are at, counted from the first one of this trip: whoever comes late begins further on. */
  private stop = 0; private skip = 0;
  private cast = 0;
  private good = 0;
  private counted = false;
  /** This cast: when their turn began, and how long they paddle before the throw. */
  private from = 0; private steps = 0;
  /** Where between the ends of their water they begin, how far they are from its middle, and how fast they go. */
  private begin = 0; private at = 0; private pace = 0;
  /** A stretch of rowing: where it began, how far it was and how long they have been at it; strokes made, and how many they make a second. */
  private way = { start: 0, length: 1, t: 0 }; private strokes = 0; private rate = 1 / STROKE_PAIR;
  private wave = { due: false, from: -1 };
  /** The boat came from the beach, or goes there: it looks smaller the closer in it is. */
  private ashore = false;
  private seen = 0; private left = 0;

  /** `day` counts the days; `random` is only for how long they wait and where exactly they lie. */
  constructor(private day: number, private readonly random: () => number = Math.random) { this.plan = planOf(day); this.begin = random(); }

  /** Another date: from the next time out it is that day's luck. */
  set date(day: number) { if (day !== this.day) { this.day = day; if (this.doing === 'away' || this.doing === 'beach') this.renew(this.places); } }
  get greets(): Greeter { return this.plan.first; }
  private places = 3;
  private renew(places: number): void { this.places = places; this.plan = planOf(this.day, places); this.begin = this.random(); this.stop = 0; this.cast = 0; this.good = 0; this.luck = { now: null, last: null }; }
  private go(doing: Doing, now: number): void { this.doing = doing; this.since = now; }

  // ─── What there is to see ───

  get state(): Doing { return this.doing; }
  get homeward(): boolean { return ['home', 'swing', 'turn', 'leave', 'ashore'].includes(this.doing) || this.doing === 'pack' && this.last; }
  /** What was in the net last, as far as a visitor has seen. */
  haul(now: number): Luck | null { return this.doing === 'fish' && now - this.from > throwsAt(this.steps) + NET_OUT ? this.luck.now : this.luck.last; }
  private get last(): boolean { return this.stop + 1 >= this.plan.casts.length; }

  private place(L: Lagoon): FishingSpot { return L.spots[Math.min(this.skip + this.stop, L.spots.length - 1)]; }
  private x(L: Lagoon): number {
    const spot = this.place(L), lie = spot.x + this.at;
    if (this.doing === 'row') return this.way.start + (spot.x + placeOf(0, spot, this.begin) - this.way.start) * rowed(this.way.t, this.way.length, L.pace * ROW);
    if (this.doing === 'home' && L.land) return this.way.start + (L.land.x - this.way.start) * rowed(this.way.t, this.way.length, L.pace * ROW);
    if ((this.doing === 'swing' || this.doing === 'ashore') && L.land) return L.land.x;
    return lie + (this.doing === 'leave' ? this.left : 0);
  }

  /** The boat with both of them in it, or null while there is none on the water. */
  boat(now: number, L: Lagoon): Boat | null {
    if (this.seen <= 0 || !L.spots.length) return null;
    const x = this.x(L), spot = this.place(L), first = L.spots[0], { land } = L, picture = this.picture(now, L);
    // Out from the beach they come nearer all the way to their first place. On the way back they draw away long before they are there.
    const k = this.ashore && land ? ease((x - land.x) / Math.max(60, this.doing === 'row' ? first.x - land.x : this.way.length * .65)) : 1;
    const { basket, bowl } = filled(this.good), good = !this.counted && this.doing === 'fish' && this.luck.now === 'fish' && poured(now - this.from, this.steps) ? filled(this.good + 1) : null;
    const lie = (this.doing === 'swing' || this.doing === 'ashore') && land ? 0 : k; // on the sand it does not drift
    return { x: x + Math.sin(now * .13) * spot.hull * .03 * lie, picture, flip: this.doing === 'home', seen: this.seen, basket: good?.basket ?? basket, bowl: good?.bowl ?? bowl,
      line: land && k < 1 ? land.water + 2 + (spot.line - land.water - 2) * k : spot.line, hull: land && k < 1 ? land.hull + (spot.hull - land.hull) * k : spot.hull };
  }

  private picture(now: number, L: Lagoon): number {
    const t = now - this.since;
    switch (this.doing) {
      case 'row': case 'home': case 'leave': return (this.wave.from >= 0 ? waving(now - this.wave.from) : null) ?? (L.has('home') ? rowing(this.strokes) : paddling(t));
      case 'unpack': return packing(t, true) ?? 0;
      case 'pack': return packing(t) ?? rowing(0);
      case 'turn': return turning(t) ?? turning(5.99) as number;
      case 'swing': return turning(t, true) ?? rowing(0);
      case 'fish': return castAt(now - this.from, this.steps, this.luck.now, this.inBasket(L)) ?? 0;
      default: return rowing(0);
    }
  }
  private inBasket(L: Lagoon): boolean { return this.good < BASKETFUL && L.has('basket'); }

  /** The beach, from back to front, and how solid it is. Null when there is nobody on it. */
  sand(now: number, L: Lagoon): { pieces: Piece[]; alpha: number } | null {
    if (!L.land) return null;
    if (this.doing === 'beach') return { pieces: shoreAt(now - this.since, L.edge, L.has('climb')) ?? [], alpha: 1 };
    if (this.doing === 'ashore') return { pieces: ashoreAt(now - this.since, L.edge) ?? [], alpha: 1 };
    // The picture on the sand gives way to the one on the water.
    if (this.ashore && this.doing === 'row' && now - this.since < .7) { const pieces = shoreAt(this.beached - .01, L.edge, L.has('climb')); return pieces && { pieces, alpha: Math.min(1, 1.8 * (1 - (now - this.since) / .7)) }; }
    return null;
  }
  private beached = 0;

  // ─── What visitors do ───

  /** Somebody calls: they let the net go as soon as the paddle is out of the way. */
  call(now: number): void { if (this.doing === 'fish') this.steps = sooner(now - this.from, this.steps); }
  /** Whether they could greet somebody now: they row with some way to go, or wait with the net. */
  ready(now: number, L: Lagoon): boolean {
    if (this.wave.due || this.wave.from >= 0) return false;
    if (this.doing === 'row' || this.doing === 'home') return rowTime(this.way.length, L.pace * ROW) - this.way.t > ROOM;
    return this.doing === 'fish' && now - this.from < throwsAt(this.steps) - 1;
  }
  /** They greet: an arm in the air when both sit, else only a call. The throw waits for it. */
  greet(now: number, L: Lagoon): void {
    if (this.doing === 'fish') { if (now - this.from < throwsAt(this.steps)) this.steps = later(this.steps); }
    else if ((this.doing === 'row' || this.doing === 'home') && L.has('wave')) this.wave.due = true;
  }
  /** Water runs out of the net as it comes up. */
  drips(now: number): boolean { const s = now - this.from - throwsAt(this.steps); return this.doing === 'fish' && s > NET_OUT - 1.1 && s < NET_OUT + 1.4; }
  /** The wave that was asked for has begun, or there is none to wait for. */
  get greeting(): boolean { return !this.wave.due; }

  // ─── Its course ───

  /** A whole day runs past: they are simply there while it is light. */
  hurry(now: number, dt: number, L: Lagoon): void {
    if (!L.spots.length) return;
    if (this.doing !== 'fish') { this.skip = 0; this.renew(L.spots.length); this.stop = Math.max(0, L.spots.length - 2); this.ashore = false; this.wave = { due: false, from: -1 }; this.at = placeOf(0, this.place(L), this.begin); this.go('fish', now); this.turn(now, L, 0); this.seen = 0; }
    this.seen = Math.max(0, Math.min(1, this.seen + (L.open ? dt : -dt) * 1.6));
  }

  step(now: number, dt: number, L: Lagoon): void {
    const t = now - this.since;
    if (!L.spots.length) return;
    if (this.doing !== 'away' && this.doing !== 'beach' && this.doing !== 'ashore' && this.seen < 1) {
      if (this.seen <= 0 && !L.open && this.doing === 'fish') { this.go('away', now); return; } // the day ran past them
      this.seen = Math.min(1, Math.max(this.seen, 1e-3) + dt * 1.5);
    }
    switch (this.doing) {
      case 'away': return this.set(now, L);
      case 'beach':
        if (!L.land) { this.go('away', now); return; }
        if (shoreAt(t, L.edge, L.has('climb'))) return;
        this.beached = t - dt; this.ashore = true; this.row(now, L, L.land.x); return;
      case 'row':
        if (!this.pull(now, dt, L)) return;
        this.at = placeOf(0, this.place(L), this.begin); this.ashore = false; this.strokes = 0;
        if (L.has('home')) this.go('unpack', now); else { this.go('fish', now); this.turn(now, L, 0); }
        return;
      case 'unpack': if (packing(t, true) === null) { this.go('fish', now); this.turn(now, L, 0); } return;
      case 'fish': return this.fish(now, dt, L);
      case 'pack': if (packing(t) === null) this.on(now, L); return;
      case 'turn': if (turning(t) === null) { this.go('home', now); this.launch(this.place(L).x + this.at, L.land?.x ?? 0, L); this.ashore = true; } return;
      case 'home':
        if (!L.land) { this.go('leave', now); this.at = this.x(L) - this.place(L).x; this.left = 0; return; } // the window was made narrower
        if (this.pull(now, dt, L)) this.go('swing', now);
        return;
      case 'swing': if (turning(t, true) === null) this.go('ashore', now); return;
      case 'ashore':
        this.seen = Math.max(0, this.seen - dt * 1.5); // the picture on the water gives way to the one on the sand
        if (!L.land || !ashoreAt(t, L.edge)) this.rest(now); return;
      case 'leave':
        this.left += L.pace * ROW * Math.min(1, .15 + t / 2.5) * dt; this.stroke(dt / STROKE_PAIR);
        if (this.x(L) > L.w + this.place(L).hull) { this.seen = 0; this.rest(now); }
    }
  }

  private rest(now: number): void { this.go('away', now); this.back = now + 40 + 30 * this.random(); this.day++; this.ashore = false; }

  /** They set out: down the beach where there is one and the morning is young, else round from beyond the edge. */
  private set(now: number, L: Lagoon): void {
    if (!L.open || now < this.back) return;
    const beach = L.land && L.early && L.has('shore');
    if (beach && !L.clear()) return;
    if (beach) { this.skip = 0; this.renew(L.spots.length); this.go('beach', now); return; }
    // Too late for the beach, or none here: they were out already, and come from behind the words. What lies before those they have seen.
    const on = L.spots.findIndex(s => s.x - s.hull * .5 > L.enter);
    this.skip = Math.max(0, on); this.renew(L.spots.length - this.skip); this.ashore = false;
    this.row(now, L, L.enter); this.seen = 1e-3;
  }

  private row(now: number, L: Lagoon, x: number): void {
    const spot = this.place(L);
    this.go('row', now); this.launch(x, spot.x + placeOf(0, spot, this.begin), L, this.ashore && L.land ? DEPTH * (spot.line - L.land.water) : 0);
  }
  /** They begin with a stroke and arrive at the end of one. */
  private launch(from: number, to: number, L: Lagoon, depth = 0): void {
    this.way = { start: from, length: Math.max(1, Math.hypot(to - from, depth)), t: 0 }; this.strokes = 0; this.wave = { due: false, from: -1 }; this.keep(L);
  }
  private keep(L: Lagoon): void { const left = rowTime(this.way.length, L.pace * ROW) - this.way.t; this.rate = Math.max(1, Math.round(left / STROKE_PAIR)) / left; }

  private stroke(by: number): void {
    const beat = () => Math.floor((this.strokes - BLADE) * 2), before = beat();
    this.strokes += by;
    if (beat() !== before) this.onStroke();
  }

  /** One step of rowing. True when they are there. */
  private pull(now: number, dt: number, L: Lagoon): boolean {
    const { wave, way } = this, half = Math.floor(this.strokes * 2);
    if (wave.from >= 0) {
      const t = (now - wave.from) / WAVING;
      if (t < 1) { way.t += dt * (1 - GLIDE * Math.sin(Math.PI * t) ** 2); return false; }
      wave.from = -1; this.strokes = 0; this.keep(L);
    }
    way.t += dt; this.stroke(dt * this.rate);
    if (wave.due && Math.floor(this.strokes * 2) > half) { wave.due = false; wave.from = now; } // both hands are free between two strokes
    return way.t >= rowTime(way.length, L.pace * ROW);
  }

  private turn(now: number, L: Lagoon, cast: number): void {
    const spot = this.place(L);
    this.cast = cast; this.counted = false;
    this.from = now; this.steps = patience(this.random, Math.abs(placeOf(cast, spot, this.begin) - this.at) / L.pace * 1.1 + 1.5);
    this.luck = { now: L.has('catch') ? this.casts[cast] : null, last: this.luck.now ?? this.luck.last };
  }
  private get casts(): readonly Luck[] { return this.plan.casts[Math.min(this.stop, this.plan.casts.length - 1)]; }

  private fish(now: number, dt: number, L: Lagoon): void {
    const spot = this.place(L), t = now - this.from, s = t - throwsAt(this.steps);
    if (!this.luck.now && L.has('catch') && s < 0) this.luck.now = this.casts[this.cast]; // they came while the boat was already there
    // They paddle over while the net waits, and lie still for the cast.
    const want = s < 0 ? Math.max(-L.pace, Math.min(L.pace, (placeOf(this.cast, spot, this.begin) - this.at) * .9)) : 0;
    this.pace += (want - this.pace) * Math.min(1, dt * 1.4); this.at += this.pace * dt;
    if (s >= NET_IN && s - dt < NET_IN) this.onNet('in');
    if (s >= NET_OUT && s - dt < NET_OUT) this.onNet('out');
    const { now: luck } = this.luck, fell = (at: number) => luck === 'fish' ? poured(at, this.steps) : s - (t - at) > NET_OUT + 2.4;
    if (luck && fell(t) && !fell(t - dt)) this.remark(luck);
    if (castAt(t, this.steps, luck) !== null) return;
    if (luck === 'fish') { this.good++; this.counted = true; }
    if (L.open && this.cast + 1 < this.casts.length) { this.turn(now, L, this.cast + 1); return; }
    this.pace = 0;
    if (L.has('home')) this.go('pack', now); else this.on(now, L);
  }

  private remark(luck: Luck): void {
    const good = this.good + (luck === 'fish' ? 1 : 0), more = this.cast + 1 < this.casts.length;
    this.onSay(luck === 'fish' ? good >= FULL ? 'full' : 'catch' : this.good >= BASKETFUL || !more ? 'again' : 'miss');
  }

  /** Packed: to the next place, or home. */
  private on(now: number, L: Lagoon): void {
    const x = this.place(L).x + this.at;
    if (L.open && !this.last && this.skip + this.stop + 1 < L.spots.length) { this.stop++; this.row(now, L, x); return; }
    this.onSay('home'); this.stop = this.plan.casts.length - 1; this.at = x - this.place(L).x;
    if (L.land && L.has('shore') && L.has('climb') && L.has('turn')) { this.go('turn', now); return; }
    this.go('leave', now); this.left = 0; this.strokes = 0;
  }
}
