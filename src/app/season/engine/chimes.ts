import type { Horn } from './traffic';

/**
 * Thirteen bells, one per letter of AKHIGBEIRUOBE, tuned G4 to E6 in C major. That range covers
 * both tunes, and both are long out of copyright: Jingle Bells (1857) and Auld Lang Syne (1788).
 */
const SCALE = [392, 440, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51];

/** [bell index, length in beats] */
export type Note = readonly [number, number];

const [G, A, , C, D, E, F, G2, A2] = SCALE.map((_, i) => i);

export const JINGLE_BELLS: readonly Note[] = [
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G2, 1], [C, 1.5], [D, .5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5], [G2, 1], [G2, 1], [F, 1], [D, 1], [C, 4]
];

export const AULD_LANG_SYNE: readonly Note[] = [
  [G, 1], [C, 1.5], [C, .5], [C, 1], [E, 1], [D, 1.5], [C, .5], [D, 1], [E, 1], [C, 1.5], [C, .5], [E, 1], [G2, 1], [A2, 3],
  [A2, 1], [G2, 1.5], [E, .5], [E, 1], [C, 1], [D, 1.5], [C, .5], [D, 1], [E, 1], [C, 1.5], [A, .5], [A, 1], [G, 1], [C, 3]
];

/** Partials of a small hand bell: frequency ratio, level, decay in seconds. */
const PARTIALS: readonly (readonly [number, number, number])[] = [
  [.5, .16, 2.6], [1, .5, 2.1], [1.19, .12, 1.4], [2, .32, 1.3], [2.74, .14, .8], [4.1, .09, .5], [5.4, .05, .3]
];

/**
 * Horns of the traffic: a car sounds two notes at once, about a third apart, a small one higher than a big one. A truck has a long
 * low blast, a bike one thin note. `beeps` are when each begins and how long it lasts, in seconds.
 */
const HORNS: Record<Horn, { notes: readonly number[]; beeps: readonly (readonly [at: number, long: number])[]; level: number }> = {
  small: { notes: [466, 587], beeps: [[0, .09], [.17, .13]], level: .034 },
  car: { notes: [415, 523], beeps: [[0, .11], [.2, .2]], level: .036 },
  deep: { notes: [349, 440], beeps: [[0, .13], [.23, .26]], level: .04 },
  truck: { notes: [185, 233, 277], beeps: [[0, .75]], level: .036 },
  bike: { notes: [622], beeps: [[0, .06], [.12, .08]], level: .034 }
};

/** Synthesised bells: no audio files. Silent until the visitor's first press, as browsers require. */
export class Chimes {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  /** Everything passes here last, so that a mute also ends what is still ringing. */
  private door: GainNode | null = null;
  private off = false;

  get muted(): boolean { return this.off; }
  set muted(off: boolean) {
    this.off = off;
    if (this.ctx && this.door) this.door.gain.setTargetAtTime(off ? 0 : 1, this.ctx.currentTime, .03);
  }

  /** What a press has unlocked, for anything else that sounds here: phones allow a page only a few of these. */
  get audio(): AudioContext | null { return this.ctx; }

  /** Call from a click or key press. */
  unlock(): void {
    if (!this.ctx) {
      let ctx: AudioContext;
      try { ctx = this.ctx = new AudioContext(); } catch { return; }
      const out = this.out = ctx.createGain(), door = this.door = ctx.createGain();
      out.gain.value = .5;
      door.gain.value = this.off ? 0 : 1;
      out.connect(door).connect(ctx.destination);
      // The echo takes longer to build than the bell itself, so it joins just after the press.
      setTimeout(() => {
        if (ctx.state === 'closed') return;
        const wet = ctx.createGain(), room = ctx.createConvolver();
        wet.gain.value = .22;
        room.buffer = this.roomTone(ctx);
        out.connect(room).connect(wet).connect(door);
      }, 120);
    }
    void this.ctx.resume();
  }

  /** A phone only lets a page sound once the finger is lifted, and needs a moment more. The first tap is still answered. */
  private soon(run: () => void): void {
    const { ctx } = this, at = performance.now();
    if (!ctx || ctx.state === 'closed') return;
    void ctx.resume().then(() => { if (ctx.state === 'running' && performance.now() - at < 400) run(); }).catch(() => undefined);
  }

  ring(bell: number, velocity: number): void {
    const { ctx, out } = this;
    if (!ctx || !out || this.muted) return;
    if (ctx.state !== 'running') { this.soon(() => this.ring(bell, velocity)); return; }
    const base = SCALE[bell] ?? 440;
    const level = Math.min(1, Math.max(.08, velocity)) * .3;
    const t = ctx.currentTime;
    for (const [ratio, gain, decay] of PARTIALS) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.value = base * ratio;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(level * gain, t + .004);
      env.gain.exponentialRampToValueAtTime(.0001, t + decay);
      osc.connect(env).connect(out);
      osc.start(t);
      osc.stop(t + decay + .05);
    }
  }

  /** Two-tone danfo horn. */
  horn(): void {
    const { ctx, out } = this;
    if (!ctx || !out || this.muted) return;
    if (ctx.state !== 'running') { this.soon(() => this.horn()); return; }
    for (const f of [349, 440]) for (const at of [0, .2]) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const t = ctx.currentTime + at;
      osc.type = 'square';
      osc.frequency.value = f;
      env.gain.setValueAtTime(.0001, t);
      env.gain.linearRampToValueAtTime(.05, t + .01);
      env.gain.setValueAtTime(.05, t + .1);
      env.gain.linearRampToValueAtTime(.0001, t + .14);
      osc.connect(env).connect(out);
      osc.start(t);
      osc.stop(t + .16);
    }
  }

  /** Somebody on the road, some way off: the air takes the edge off it. `across` 0 to 1 from left to right. */
  toot(horn: Horn, across: number): void {
    const { ctx, out } = this;
    if (!ctx || !out || this.muted) return;
    if (ctx.state !== 'running') { this.soon(() => this.toot(horn, across)); return; }
    const { notes, beeps, level } = HORNS[horn], air = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), tune = .97 + Math.random() * .06; // no two alike
    air.type = 'lowpass';
    air.frequency.value = 1900;
    pan.pan.value = Math.max(-1, Math.min(1, across * 2 - 1)) * .6;
    air.connect(pan).connect(out);
    for (const note of notes) for (const [at, long] of beeps) {
      const osc = ctx.createOscillator(), env = ctx.createGain(), t = ctx.currentTime + at;
      osc.type = 'sawtooth';
      osc.frequency.value = note * tune;
      env.gain.setValueAtTime(.0001, t);
      env.gain.linearRampToValueAtTime(level, t + .012);
      env.gain.setValueAtTime(level, t + long);
      env.gain.linearRampToValueAtTime(.0001, t + long + .05);
      osc.connect(env).connect(air);
      osc.start(t);
      osc.stop(t + long + .07);
    }
  }

  destroy(): void {
    void this.ctx?.close();
    this.ctx = this.out = null;
  }

  private roomTone(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.8;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
    return buffer;
  }
}
