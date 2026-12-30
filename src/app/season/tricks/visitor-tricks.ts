import type { Trick } from './deck';
import type { Scene } from './scene';

const REST = { transform: 'none' };
const DROP = 'cubic-bezier(.3, 1.6, .5, 1)';
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** Rises from behind the top edge, looks around and goes down again. */
function peep(s: Scene, x: number, wide: number, tall: number, act: (hole: HTMLElement) => Promise<unknown>): Promise<unknown> {
  return act(s.window(x - wide / 2, s.box.y - tall + 2, wide, tall));
}

/** Real things that come to visit a word, a link or a button. */
export const VISITOR_TRICKS: readonly Trick[] = [
  { id: 'hat', days: ['stars', 'fireworks'], art: t => [`hat-${t.hat}`], play: async s => {
    const size = clamp(s.box.h * 1.15, 22, 40), hat = s.pic(`hat-${s.trims.hat}`, s.trims.hat === 'party' ? size * .8 : size * 1.25, s.box.x + 5, s.box.y + s.box.h * .2, .5, 1);
    await s.go(hat, [{ transform: 'translateY(-90px) rotate(40deg)', opacity: 0 }, { transform: 'rotate(-16deg) scale(1.1, .85)', opacity: 1, offset: .7 }, { transform: 'rotate(-14deg)', opacity: 1 }], 620, 0, 'ease-in');
    await s.hold(1000);
    await s.go(hat, [{ transform: 'rotate(-14deg)', opacity: 1 }, { transform: 'translateY(-14px) rotate(-30deg)', opacity: 1, offset: .35 }, { transform: 'translate(-46px, -80px) rotate(-200deg)', opacity: 0 }], 620, 0, 'ease-in');
  } },
  { id: 'snow-cap', days: ['stars'], play: async s => {
    const { x, y, w } = s.box, cap = s.make('div', x - 5, y - 6, 'snow-cap');
    cap.style.width = `${w + 10}px`;
    const humps = Math.max(4, Math.round(w / 15));
    for (let i = 0; i < humps; i++) {
      const lump = s.make('i', i * (w + 10) / humps - 2, [-3, -5, -2, -4][i % 4], '', cap);
      Object.assign(lump.style, { width: `${(w + 10) / humps + 4}px`, height: `${13 + i * 7 % 6}px` });
    }
    for (let i = 0; i < 14; i++) void s.go(s.dot('#fff', 3 + i % 3, x + (i * 37 % 100) / 100 * w, y - 2), [{ transform: `translate(${i % 2 ? 12 : -12}px, -64px)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 0 }], 800, i * 55, 'linear');
    await s.go(cap, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.1)' }, { transform: 'scaleY(1)' }], 1000, 250, 'ease-out');
    await s.hold(850);
    await s.go(cap, [{ transform: 'none', opacity: 1 }, { transform: 'translate(3px, 5px) rotate(3deg)', opacity: 1, offset: .35 }, { transform: 'translate(10px, 60px) rotate(12deg)', opacity: 0 }], 700, 0, 'ease-in');
  } },
  { id: 'bow', days: ['stars', 'fireworks'], art: t => [t.sparks === 'stars' ? 'hamper-bow' : 'hamper-bow-blue'], play: async s => {
    const bow = s.pic(s.trims.sparks === 'stars' ? 'hamper-bow' : 'hamper-bow-blue', clamp(s.box.h * 1.7, 34, 58), s.box.x + s.box.w - 2, s.box.y + 4, .5, .3);
    await s.go(bow, [{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'scale(1.25) rotate(16deg)', offset: .5 }, { transform: 'scale(.92) rotate(8deg)', offset: .75 }, { transform: 'rotate(12deg)' }], 760, 0, 'ease-out');
    await s.go(bow, [{ transform: 'rotate(12deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(12deg)' }], 900);
    await s.go(bow, [{ transform: 'rotate(12deg)', opacity: 1 }, { transform: 'scale(.2) rotate(120deg)', opacity: 0 }], 380, 0, 'ease-in');
  } },
  { id: 'garland', art: t => [t.sparks === 'stars' ? 'nav-pine' : t.sparks === 'fireworks' ? 'nav-tinsel' : 'nav-cable'], play: async s => {
    const { x, y, w } = s.box, long = w + 22, hole = s.window(x - 11, y - 15, long, 24), wide = Math.max(230, long);
    const rope = s.pic(s.trims.sparks === 'stars' ? 'nav-pine' : s.trims.sparks === 'fireworks' ? 'nav-tinsel' : 'nav-cable', wide, 0, 0, 0, 0, hole);
    await Promise.all([s.go(hole, [{ transform: `translateX(${-long}px)` }, REST], 800, 0, 'ease-out'), s.go(rope, [{ transform: `translateX(${long}px)` }, REST], 800, 0, 'ease-out')]);
    const n = Math.max(3, Math.floor(w / 24));
    await Promise.all(Array.from({ length: n }, (_, i) => {
      const lamp = s.dot(s.trims.bulbs[i % s.trims.bulbs.length], 7, x + (i + .5) * w / n, y + 1);
      lamp.classList.add('glows');
      return s.go(lamp, [{ opacity: 0 }, { opacity: 1 }, { opacity: .2 }, { opacity: 1 }, { opacity: .2 }, { opacity: 1 }, { opacity: 0 }], 1500, i % 2 * 160);
    }));
    await s.go(hole, [{ opacity: 1 }, { opacity: 0 }], 300);
  } },
  { id: 'cat', art: () => ['cat-asleep', 'cat-awake'], play: s => {
    const w = clamp(s.box.h * 2.4, 54, 78), tall = w * .68;
    return peep(s, s.at.x, w, tall, async hole => {
      const asleep = s.pic('cat-asleep', w, w / 2, tall, .5, 1, hole), awake = s.pic('cat-awake', w, w / 2, tall, .5, 1, hole);
      awake.style.opacity = '0';
      await s.go(asleep, [{ transform: 'translateY(100%)' }, REST], 600, 0, 'ease-out');
      await s.hold(620);
      asleep.style.opacity = '0';
      awake.style.opacity = '1';
      s.label(s.trims.sparks === 'notes' ? `${s.trims.weekday}?` : 'Hmm?', s.at.x + w * .62, s.box.y - tall - 12, 'says');
      await s.go(awake, [{ transform: 'scale(1, 1.08)' }, REST], 300, 0, DROP);
      await s.hold(700);
      await s.go(awake, [REST, { transform: 'translateY(100%)' }], 260, 0, 'ease-in');
    });
  } },
  { id: 'reindeer', days: ['stars'], art: () => ['bit-reindeer'], play: s => {
    const w = clamp(s.box.h * 1.5, 36, 52), tall = w * 1.1;
    return peep(s, s.at.x, w * 1.7, tall, async hole => {
      const deer = s.pic('bit-reindeer', w, w * .85, tall + w * .3, .5, 1, hole);
      await s.go(deer, [{ transform: 'translateY(100%)' }, { transform: 'translateY(-4%)', offset: .7 }, REST], 460, 0, 'ease-out');
      await s.go(deer, [REST, { transform: 'rotate(-13deg)', offset: .2 }, { transform: 'rotate(-13deg)', offset: .4 }, { transform: 'rotate(13deg)', offset: .6 }, { transform: 'rotate(13deg)', offset: .82 }, REST], 1500);
      await s.go(deer, [REST, { transform: 'translateY(100%)' }], 230, 0, 'ease-in');
    });
  } },
  { id: 'gingerbread', days: ['stars'], art: () => ['bit-gingerbread'], play: s => {
    const w = clamp(s.box.h, 24, 34), run = s.box.w + 60, steps = 2 * Math.round(run / 26);
    return s.go(s.pic('bit-gingerbread', w, s.box.x - 30, s.box.y + 3), Array.from({ length: steps + 1 }, (_, i) => ({ transform: `translate(${run * i / steps}px, ${i % 2 ? -9 : 0}px) rotate(${i % 4 < 2 ? 11 : -11}deg)`, opacity: i === 0 || i === steps ? 0 : 1 })), clamp(run * 11, 1100, 2600), 0, 'linear');
  } },
  { id: 'nutcrackers', days: ['stars'], art: () => ['bit-nutcracker'], play: s => Promise.all([-1, 1].map(async side => {
    const w = clamp(s.box.h * .68, 17, 26), tall = w * 2.7, hole = s.window((side < 0 ? s.box.x : s.box.x + s.box.w) + side * (w * .8) - w, s.box.y + s.box.h - tall, w * 2, tall + 2);
    const guard = s.pic('bit-nutcracker', w, w, tall, .5, 1, hole);
    await s.go(guard, [{ transform: 'translateY(104%)' }, { transform: 'translateY(-3%)', offset: .8 }, REST], 420, side > 0 ? 140 : 0, 'ease-out');
    await s.go(guard, [REST, { transform: 'translateY(-7%)' }, REST], 230, 200, 'ease', 4);
    await s.go(guard, [REST, { transform: 'translateY(104%)' }], 320, side > 0 ? 140 : 0, 'ease-in');
  })) },
  { id: 'danfo', art: t => [`danfo-${t.bus}`], play: async s => {
    const w = clamp(s.box.h * 2.2, 50, 76), { x, y, h } = s.box, run = s.box.w + w + 24, bus = s.pic(`danfo-${s.trims.bus}`, w, x - w / 2 - 12, y + h + 3);
    const stop = run / 2;
    void s.go(s.label('Pim pim!', x - w / 2 + stop, y + h - w * .62 - 18, 'says'), [{ opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1, offset: .44 }, { opacity: 1, offset: .62 }, { opacity: 0, offset: .7 }, { opacity: 0 }], 2300, 0, 'linear');
    await s.go(bus, [{ transform: 'none', opacity: 0 }, { opacity: 1, offset: .08, easing: 'ease-out' }, { transform: `translateX(${stop}px)`, offset: .4 }, { transform: `translate(${stop}px, -2px)`, offset: .5 }, { transform: `translateX(${stop}px)`, opacity: 1, offset: .6, easing: 'ease-in' }, { opacity: 1, offset: .94 }, { transform: `translateX(${run}px)`, opacity: 0 }], 2300, 0, 'linear');
  } },
  { id: 'drone', days: ['stars', 'fireworks'], art: () => ['drone'], play: async s => {
    // One picture, cut in two along the parcel, so that what is dropped is what was carried.
    const w = 70, rise = 30, drone = s.pic('drone', w, s.at.x, s.box.y + 3), parcel = s.pic('drone', w, s.at.x, s.box.y + 3);
    drone.style.clipPath = 'polygon(evenodd, -20% -20%, 120% -20%, 120% 120%, -20% 120%, -20% -20%, 32% 54%, 76% 54%, 76% 120%, 32% 120%, 32% 54%)';
    parcel.style.clipPath = 'inset(54% 25% -4px 33%)';
    const arrive: Keyframe[] = [{ transform: 'translate(-140px, -90px) rotate(12deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: `translateY(${-rise}px)`, opacity: 1 }];
    await Promise.all([drone, parcel].map(e => s.go(e, arrive, 850, 0, 'ease-out')));
    void s.go(drone, [{ transform: `translateY(${-rise}px)`, opacity: 1 }, { transform: `translateY(${-rise - 12}px)`, opacity: 1, offset: .35 }, { transform: 'translate(160px, -110px) rotate(-12deg)', opacity: 0 }], 1000, 120, 'ease-in');
    await s.go(parcel, [{ transform: `translateY(${-rise}px)` }, { transform: 'none', offset: .45, easing: 'ease-out' }, { transform: 'translateY(-10px) rotate(7deg)', offset: .65, easing: 'ease-in' }, { transform: 'none', offset: .85 }, REST], 700, 60, 'ease-in');
    s.label('Delivered', s.at.x + 52, s.box.y - 32, 'says');
    await s.hold(950);
    await s.go(parcel, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], 260);
  } },
  { id: 'lantern', days: ['fireworks', 'stars'], art: () => ['lantern'], play: s => Promise.all([.2, .55, .85].map((k, i) => s.go(s.pic('lantern', 24 - i * 3, s.box.x + s.box.w * k, s.box.y + 6), [{ transform: 'translateY(10px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .16 }, { transform: `translate(${i % 2 ? 9 : -9}px, -58px) rotate(${i % 2 ? 5 : -5}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${i % 2 ? -5 : 8}px, -118px)`, opacity: 0 }], 2500, i * 210, 'ease-out'))) },
  { id: 'paper-plane', art: () => ['paper-plane'], play: s => {
    const a = s.box.w / 2 + 26, b = s.box.h / 2 + 20, turn = (i: number) => -Math.PI + i / 20 * Math.PI * 2.5, spot = (i: number) => [Math.cos(turn(i)) * a, Math.sin(turn(i)) * b];
    for (let i = 1; i < 20; i += 1.25) { const [x, y] = spot(i); void s.go(s.dot('var(--ac)', 3, s.at.x + x, s.at.y + y), [{ opacity: 0 }, { opacity: .85, offset: .1 }, { opacity: 0 }], 900, i / 20 * 1900 + 60); }
    return s.go(s.pic('paper-plane', 17, s.at.x, s.at.y, .5, .5), Array.from({ length: 21 }, (_, i) => {
      const [x, y] = spot(i), [nx, ny] = spot(i + .4);
      const way = Math.atan2(ny - y, nx - x) * 180 / Math.PI + 90, last = Math.atan2(spot(.4)[1] - spot(0)[1], spot(.4)[0] - spot(0)[0]) * 180 / Math.PI + 90;
      return { transform: `translate(${x}px, ${y}px) rotate(${way < last - 1 ? way + 360 : way}deg)`, opacity: i === 0 || i === 20 ? 0 : 1 };
    }), 1900, 0, 'linear');
  } },
  { id: 'highlighter', days: ['notes', 'fireworks'], art: () => ['highlighter'], play: async s => {
    const { x, y, w, h } = s.box, band = s.make('div', x - 3, y + h * .12, 'ink');
    Object.assign(band.style, { width: `${w + 6}px`, height: `${h * .78}px` });
    const pen = s.pic('highlighter', clamp(h * 1.4, 30, 46), x, y + h * .85, .08, .94);
    await Promise.all([s.go(band, [{ transform: 'scaleX(0)' }, REST], 700, 120, 'ease-in-out'), s.go(pen, [{ transform: 'translate(-8px, -20px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .15, easing: 'ease-in-out' }, { transform: `translateX(${w}px)`, opacity: 1, offset: .87 }, { transform: `translate(${w + 12}px, -26px)`, opacity: 0 }], 940, 0, 'linear')]);
    await s.hold(900);
    await s.go(band, [{ opacity: 1 }, { opacity: 0 }], 420);
  } },
  { id: 'sticky-note', days: ['notes', 'fireworks'], art: () => ['bit-note'], play: async s => {
    const card = s.make('div', s.box.x + s.box.w - 18, s.box.y - 38, 'sticky');
    s.pic('bit-note', 46, 0, 0, 0, 0, card);
    const words = s.make('b', 2, 25, '', card);
    words.textContent = ['LGTM', 'Ship it', 'Nice!', 'Approved'][Math.floor(Math.random() * 4)];
    await s.go(card, [{ transform: 'translate(40px, -50px) rotate(40deg) scale(1.5)', opacity: 0 }, { transform: 'rotate(6deg) scale(.93)', opacity: 1, offset: .7 }, { transform: 'rotate(8deg)', opacity: 1 }], 400, 0, 'ease-in');
    await s.hold(1250);
    await s.go(card, [{ transform: 'rotate(8deg)', opacity: 1 }, { transform: 'translate(12px, 70px) rotate(50deg)', opacity: 0 }], 600, 0, 'ease-in');
  } },
  { id: 'change-freeze', art: () => ['lock', 'lock-open'], play: async s => {
    // Locked for the holiday; on the first working day it opens instead.
    const back = s.trims.sparks === 'notes', w = clamp(s.box.h * .9, 20, 30), x = s.box.x + s.box.w + 2, y = s.box.y + s.box.h + 6;
    const shut = s.pic('lock', w, x, y), open = s.pic('lock-open', w * 1.2, x + w * .1, y), [first, then] = back ? [shut, open] : [open, shut];
    then.style.opacity = '0';
    await s.go(first, [{ transform: 'translateY(-70px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .7, easing: 'ease-out' }, { transform: 'translateY(-7px)', offset: .86, easing: 'ease-in' }, REST], 560, 0, 'ease-in');
    await s.hold(260);
    first.style.opacity = '0';
    then.style.opacity = '1';
    s.label(back ? 'Freeze lifted' : 'Change freeze', x, y + 4, 'says');
    await s.go(then, [{ transform: 'rotate(-13deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-5deg)' }, REST], 420);
    await s.hold(1000);
  } },
  { id: 'alarm', days: ['notes', 'fireworks'], art: () => ['bit-clock'], play: async s => {
    const clock = s.pic('bit-clock', clamp(s.box.h * 1.1, 26, 40), s.at.x, s.box.y + 2);
    await s.go(clock, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 330, 0, 'ease-in');
    s.label(s.trims.sparks === 'notes' ? 'Work resumes!' : 'It’s time!', s.at.x + 46, s.box.y - 58, 'says');
    await s.go(clock, [{ transform: 'rotate(-13deg)' }, { transform: 'translateY(-4px) rotate(13deg)' }, { transform: 'rotate(-13deg)' }], 120, 0, 'linear', 11);
    await s.go(clock, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-50px)', opacity: 0 }], 330, 0, 'ease-in');
  } },
  { id: 'danglers', art: t => t.bits.map(b => `bit-${b.name}`), play: async s => {
    const n = clamp(Math.round(s.box.w / 46), 2, 5), from = Math.floor(Math.random() * 10);
    await Promise.all(Array.from({ length: n }, async (_, i) => {
      const b = s.trims.bits[(from + i) % s.trims.bits.length], drop = 16 + (i * 13) % 17, string = s.make('div', s.box.x + (i + .5) * s.box.w / n, s.box.y + s.box.h - 2, 'string');
      string.style.height = `${drop}px`;
      s.pic(`bit-${b.name}`, 26 * Math.min(1, b.width / b.height) + 2, .5, drop - 2, .5, 0, string);
      await s.go(string, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1.12)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 420, i * 90, 'ease-out');
      await s.go(string, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${i % 2 ? 17 : -17}deg)` }, { transform: `rotate(${i % 2 ? -11 : 11}deg)` }, { transform: `rotate(${i % 2 ? 5 : -5}deg)` }, { transform: 'rotate(0deg)' }], 1500, 0, 'ease-in-out');
      await s.go(string, [{ transform: 'none', opacity: 1 }, { transform: 'scaleY(0)', opacity: 0 }], 280, i * 50, 'ease-in');
    }));
  } }
];
