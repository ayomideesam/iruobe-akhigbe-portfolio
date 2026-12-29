/** Where the recording repeats, in seconds. It runs past the end of the loop, so the padding an encoder adds is never heard. */
const FROM = .5, TO = 8.5;
const LEVEL = .42;

/** One recording played round and round without a gap, faded in and out. Start it from a press. */
export class SteamLoop {
  private ctx?: AudioContext;
  private gain?: GainNode;
  private source?: AudioBufferSourceNode;
  private sound?: Promise<AudioBuffer>;
  private wanted = false;

  constructor(private readonly url: string) {}

  async start(): Promise<void> {
    if (this.wanted) return;
    this.wanted = true;
    try {
      const ctx = this.ctx ??= new AudioContext();
      void ctx.resume();
      this.sound ??= fetch(this.url).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b));
      const buffer = await this.sound;
      if (!this.wanted || this.source) return; // stopped while it was loading
      const gain = this.gain = ctx.createGain(), source = this.source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = FROM;
      source.loopEnd = TO;
      gain.gain.setValueAtTime(.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(LEVEL, ctx.currentTime + 1.6);
      source.connect(gain).connect(ctx.destination);
      source.start(0, FROM);
    } catch { this.sound = undefined; this.wanted = false; } // no sound here: the train still runs
  }

  stop(): void {
    this.wanted = false;
    const { ctx, gain, source } = this;
    this.source = this.gain = undefined;
    if (!ctx || !gain || !source) return;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(.0001, ctx.currentTime, .22);
    source.stop(ctx.currentTime + 1.2);
  }

  destroy(): void {
    this.stop();
    void this.ctx?.close();
    this.ctx = undefined;
  }
}
