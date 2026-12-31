/**
 * The sound of the lagoon, worked out here: there is no recording to download. Water is heard through the air it traps. A bubble
 * rings like a small bell, f = 3 / r for a radius r in metres (Minnaert 1933), dies away the sooner the smaller it is, and rises
 * a little in pitch as it nears the surface (van den Doel 2005, "Physically based models for liquid sounds"). Over many of those
 * lies the hiss of the broken surface.
 */
export type Heard = 'splash' | 'fish' | 'wings' | 'canoe' | 'buoy';

type Dice = () => number;
const TAU = Math.PI * 2;

/** One bubble, added to what is there. It runs on from the end to the beginning, so that a loop has no seam. */
export function bubble(out: Float32Array, rate: number, at: number, freq: number, level: number, rise: number): void {
  const r = 3 / freq, damp = .13 / r + .0072 * r ** -1.5, n = Math.min(out.length, Math.ceil(rate * 6 / damp)), from = Math.floor(at * rate);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    out[(from + i) % out.length] += level * Math.min(1, t * 900) * Math.exp(-damp * t) * Math.sin(TAU * freq * t * (1 + rise * damp * t * .5));
  }
}

/** Noise between two pitches with a swell of its own, added to what is there, wrapping round in the same way. */
export function hiss(out: Float32Array, rate: number, at: number, long: number, low: number, high: number, level: (k: number) => number, dice: Dice): void {
  const n = Math.min(out.length, Math.floor(long * rate)), from = Math.floor(at * rate), a = 1 - Math.exp(-TAU * high / rate), b = 1 - Math.exp(-TAU * low / rate);
  let top = 0, smooth = 0, under = 0;
  for (let i = 0; i < n; i++) { top += a * (dice() * 2 - 1 - top); smooth += a * (top - smooth); under += b * (smooth - under); out[(from + i) % out.length] += (smooth - under) * level(i / n); }
}

/** Brings the loudest point to `peak`. */
function even(out: Float32Array, peak: number): Float32Array {
  let most = 0;
  for (const v of out) most = Math.max(most, Math.abs(v));
  if (most) for (let i = 0; i < out.length; i++) out[i] *= peak / most;
  return out;
}
const swell = (peak: number) => (k: number) => k < peak ? Math.sin(k / peak * Math.PI / 2) ** 2 : Math.cos((k - peak) / (1 - peak) * Math.PI / 2) ** 2;
const fades = (k: number) => Math.min(1, k * 60) * (1 - k) ** 2.6;

/** Small waves against a boat and a bank: never two alike, never quite silent. */
export const LAP_SECONDS = 11;
export function lapping(rate: number, dice: Dice): Float32Array {
  const work = laps(rate, dice);
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
/** The same in small pieces of work, so that a slow phone can draw in between. */
export function* laps(rate: number, dice: Dice): Generator<void, Float32Array> {
  const out = new Float32Array(Math.floor(rate * LAP_SECONDS));
  // The open water, a long way down. It is laid on in pieces that fade into each other all the way round.
  for (let i = 0; i < 12; i++) { hiss(out, rate, i * LAP_SECONDS / 12, LAP_SECONDS / 6, 90, 420, k => .5 * Math.sin(k * Math.PI) ** 2, dice); yield; }
  for (let at = 0; at < LAP_SECONDS - .4; at += .55 + dice() * .8) {
    const size = .35 + .65 * dice(), long = .7 + .6 * dice();
    hiss(out, rate, at, long, 260, 1100, k => .34 * size * swell(.35)(k), dice);
    yield;
    for (let i = 0, n = Math.round(4 + 9 * size); i < n; i++) bubble(out, rate, at + long * (.2 + .7 * dice()), 380 + 1100 * dice() ** 1.6, .16 * size * (.3 + .7 * dice()), .1 * dice());
    yield;
  }
  return even(out, .5);
}

/** A hand, or a fish, through the surface. `size` 0 to 1. */
export function splash(rate: number, size: number, dice: Dice): Float32Array {
  const out = new Float32Array(Math.floor(rate * (.55 + .75 * size)));
  hiss(out, rate, 0, .16 + .4 * size, 500, 2600 + 2200 * size, k => .75 * fades(k), dice);
  bubble(out, rate, .035, 520 - 260 * size, .5 + .3 * size, .09); // the hole closes
  for (let i = 0, n = Math.round(7 + 24 * size); i < n; i++) bubble(out, rate, .04 + (.3 + .5 * size) * dice() ** 1.5, 500 + 2300 * dice() ** 1.5, .3 * (.25 + .75 * dice()), .12 * dice());
  // The buffer ends in silence, not in the middle of a drop.
  for (let i = 0, n = Math.floor(rate * .08); i < n; i++) out[out.length - 1 - i] *= i / n;
  return even(out, .9);
}

/** Wings leaving in a hurry: soft puffs of air, each bird at its own beat. */
export function wings(rate: number, birds: number, dice: Dice): Float32Array {
  const out = new Float32Array(Math.floor(rate * 1.7));
  for (let b = 0; b < birds; b++) {
    const beat = 5.2 + 1.6 * dice(), start = b ? .45 * dice() : 0;
    for (let i = 0; start + i / beat < 1.5; i++) hiss(out, rate, start + i / beat, .09, 220, 1500, k => (.5 + .5 * dice() * .2) * Math.sin(k * Math.PI) ** 2 * Math.exp(-i / 3.2), dice);
  }
  return even(out, .8);
}

/** Something hollow that is knocked: its own few notes, then the water it moves. Wood is dry and high, a steel buoy low and longer. */
const HOLLOW: Record<'canoe' | 'buoy', readonly (readonly [freq: number, level: number, seconds: number])[]> = {
  canoe: [[176, .9, .075], [402, .6, .045], [731, .3, .026], [1190, .14, .014]],
  buoy: [[118, .9, .3], [287, .45, .22], [506, .26, .15], [842, .12, .09]]
};
export function knock(rate: number, what: 'canoe' | 'buoy', dice: Dice): Float32Array {
  const out = new Float32Array(Math.floor(rate * 1.4));
  for (const at of what === 'canoe' ? [0, .17] : [0]) for (const [freq, level, seconds] of HOLLOW[what]) for (let i = 0, n = Math.floor(rate * seconds * 7), from = Math.floor(at * rate); i < n && from + i < out.length; i++) {
    const t = i / rate;
    out[from + i] += (at ? .55 : 1) * level * Math.min(1, t * 1500) * Math.exp(-t / seconds) * Math.sin(TAU * freq * t);
  }
  hiss(out, rate, .12, .9, 260, 1000, k => .3 * swell(.3)(k), dice);
  for (let i = 0; i < 9; i++) bubble(out, rate, .2 + .75 * dice(), 420 + 900 * dice(), .13 * (.3 + .7 * dice()), .1 * dice());
  return even(out, .85);
}

/**
 * The blades of a helicopter some way off, one second of them: five blades that go round five times. Each beats the air, the one
 * that comes past us a little harder, and the engines hiss behind it. A phone cannot give the low part of the beat, so there is
 * air in it as well.
 */
export function chop(rate: number, dice: Dice): Float32Array {
  const out = new Float32Array(rate), beats = 25;
  hiss(out, rate, 0, 1, 700, 2600, () => .05, dice);
  for (let i = 0; i < beats; i++) {
    const from = Math.floor(i / beats * rate), n = Math.floor(rate * .034), hard = i % 5 ? .62 + .1 * dice() : 1;
    for (let j = 0; j < n; j++) { const t = j / rate, k = j / n; out[(from + j) % rate] += .8 * hard * Math.sin(TAU * (92 - 700 * t) * t) * Math.sin(k * Math.PI) ** 1.5; }
    hiss(out, rate, i / beats, .034, 160, 900, k => 1.5 * hard * Math.sin(k * Math.PI) ** 2, dice);
  }
  return even(out, .7);
}

/** Half the usual rate is enough for water, and quarters the work on a phone. */
const RATE = 24000;
const LEVEL: Record<Heard, number> = { splash: .34, fish: .2, wings: .2, canoe: .36, buoy: .4 };
/** Seconds the water goes on after the last touch, and takes to fade. */
export const LINGER = 25, FADE = 4;

/**
 * Plays it. The water is only heard once somebody touches the scene, and goes quiet by itself when they stop: nobody who came to
 * read is played to.
 */
export class WaterSound {
  private ctx: AudioContext | null = null;
  private bed: { gain: GainNode; source: AudioBufferSourceNode } | null = null;
  private loop: AudioBuffer | null = null;
  private readonly kept = new Map<string, AudioBuffer>();
  private until: ReturnType<typeof setTimeout> | undefined;
  private wait: ReturnType<typeof setTimeout> | undefined;
  private off = false;
  private blades: { gain: GainNode; pan: StereoPannerNode; source: AudioBufferSourceNode } | null = null;
  /** Somebody waved at the pilot. */
  private aboard = false;

  get muted(): boolean { return this.off; }
  set muted(off: boolean) { this.off = off; if (off) this.hush(.15); }
  /** Whether the water can be heard now. */
  get awake(): boolean { return !!this.bed; }

  /** Call from a press, with the audio that the press unlocked. */
  use(ctx: AudioContext | null): void { this.ctx = ctx; }

  /** Somebody is playing with the water: it is heard, and stays for a while. */
  wake(): void {
    const { ctx } = this;
    if (!ctx || this.off || ctx.state === 'closed') return;
    clearTimeout(this.until);
    this.until = setTimeout(() => this.hush(FADE), LINGER * 1000);
    if (this.bed || this.wait) return;
    // Working it out takes a moment, so the answer to the touch goes first, and then a little of it between two pictures.
    const work = laps(RATE, Math.random), more = () => {
      if (!this.loop) {
        const step = work.next();
        if (!step.done) { this.wait = setTimeout(more, 12); return; }
        this.loop = this.buffer(ctx, step.value);
      }
      this.wait = undefined;
      this.pour(ctx, this.loop);
    };
    this.wait = setTimeout(more, 180);
  }

  private pour(ctx: AudioContext, loop: AudioBuffer): void {
    if (this.off || this.bed || ctx.state === 'closed') return;
    const gain = ctx.createGain(), source = ctx.createBufferSource();
    source.buffer = loop;
    source.loop = true;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(.16, ctx.currentTime + 2.5);
    source.connect(gain).connect(ctx.destination);
    source.start();
    this.bed = { gain, source };
  }

  /** `across` 0 to 1 from left to right, `near` 0 to 1. */
  play(what: Heard, across: number, near: number): void {
    const { ctx } = this;
    if (!ctx || this.off || ctx.state === 'closed') return;
    // The first press is what lets a browser play at all, and it needs a moment to start.
    if (ctx.state !== 'running') { const at = performance.now(); void ctx.resume().then(() => { if (ctx.state === 'running' && performance.now() - at < 400) this.play(what, across, near); }).catch(() => undefined); return; }
    const source = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
    source.buffer = this.sound(ctx, what, near);
    source.playbackRate.value = .93 + Math.random() * .14; // no two the same
    gain.gain.value = LEVEL[what] * (.3 + .7 * near);
    pan.pan.value = Math.max(-1, Math.min(1, across * 2 - 1)) * .6;
    source.connect(gain).connect(pan).connect(ctx.destination);
    source.start();
  }

  /** Somebody greeted the pilot: this helicopter is heard until it has gone. */
  board(): void { this.aboard = true; }

  /** The helicopter, told once a frame: where it is, how loud, how fast its blades turn. It joins the water when somebody listens to that, or answers a greeting. True while it can be heard. */
  rotor(at: { across: number; loud: number; speed: number } | null): boolean {
    const { ctx } = this;
    if (!at) this.aboard = false;
    if (!at || this.off || !ctx || ctx.state !== 'running') { this.land(.4); return false; }
    if (!this.blades) {
      if (!this.aboard && !this.awake) return false;
      let made = this.kept.get('chop');
      if (!made) this.kept.set('chop', made = this.buffer(ctx, chop(RATE, Math.random)));
      const source = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
      source.buffer = made; source.loop = true; gain.gain.value = 0;
      source.connect(gain).connect(pan).connect(ctx.destination);
      source.start();
      this.blades = { gain, pan, source };
    }
    const { gain, pan, source } = this.blades, now = ctx.currentTime;
    gain.gain.setTargetAtTime(.13 * at.loud, now, .35);
    pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, at.across * 2 - 1)) * .7, now, .1);
    source.playbackRate.setTargetAtTime(at.speed, now, .1);
    return true;
  }
  private land(seconds: number): void {
    const { blades, ctx } = this;
    this.blades = null;
    if (!blades || !ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    blades.gain.gain.cancelScheduledValues(now);
    blades.gain.gain.setTargetAtTime(0, now, seconds / 4);
    blades.source.stop(now + seconds * 1.5);
  }

  hush(seconds: number): void {
    if (seconds < FADE) this.land(seconds); // the scene is out of sight, not just left alone
    clearTimeout(this.until); clearTimeout(this.wait);
    this.wait = undefined;
    const { bed, ctx } = this;
    this.bed = null;
    if (!bed || !ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    bed.gain.gain.cancelScheduledValues(now);
    bed.gain.gain.setTargetAtTime(0, now, seconds / 4);
    bed.source.stop(now + seconds * 1.5);
  }

  destroy(): void { this.hush(.05); this.ctx = null; }

  /** Three of each are kept and take turns. */
  private sound(ctx: AudioContext, what: Heard, near: number): AudioBuffer {
    const size = near > .66 ? 1 : near > .33 ? .6 : .25, key = `${what}${what === 'canoe' || what === 'buoy' ? '' : size}${Math.floor(Math.random() * 3)}`;
    let made = this.kept.get(key);
    if (!made) {
      made = this.buffer(ctx, what === 'splash' ? splash(RATE, size, Math.random) : what === 'fish' ? splash(RATE, size * .5, Math.random) : what === 'wings' ? wings(RATE, Math.round(1 + size * 5), Math.random) : knock(RATE, what, Math.random));
      this.kept.set(key, made);
    }
    return made;
  }

  private buffer(ctx: AudioContext, data: Float32Array): AudioBuffer {
    const b = ctx.createBuffer(1, data.length, RATE);
    b.getChannelData(0).set(data);
    return b;
  }
}
