import type { Trick } from './deck';
import type { Scene } from './scene';

const REST = { transform: 'none' };
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** The slips of paper inside the crackers. */
export const JOKES = [
  'Why is Santa so fast? He lazy-loads the sleigh.',
  'What does Rudolph do on a Friday? Deer-ploys.',
  'Why did the turkey take so long? Zone.js.',
  'What do elves call a bug? A gift for January.',
  'Why did the snowman fail review? Too many side effects in the sun.',
  'What is Santa’s favourite signal? Computed: naughty or nice.'
] as const;
let joke = Math.floor(Math.random() * JOKES.length);

/** In the order they are given out, one language after another. */
export const HELLOS = {
  stars: [['Merry Christmas!', 'en'], ['Ẹ kú ọdún Kérésìmesì!', 'yo'], ['Joyeux Noël !', 'fr'], ['Barka da Kirsimeti!', 'ha']],
  fireworks: [['Happy New Year!', 'en'], ['Ẹ kú ọdún tuntun!', 'yo'], ['Bonne année !', 'fr'], ['Barka da sabuwar shekara!', 'ha']],
  notes: [['Good morning!', 'en'], ['Ẹ káàárọ̀!', 'yo'], ['Bonjour !', 'fr'], ['Ina kwana?', 'ha']]
} as const;
let hello = 0;

function confetti(s: Scene, n: number, x: number, y: number, power = 300, lean = 0, delay = 0): Promise<unknown> {
  const colours = [...s.trims.bulbs, '#ffffff'];
  return Promise.all(Array.from({ length: n }, (_, i) => s.toss(s.dot(colours[i % colours.length], rand(5, 9), x, y, i % 3 === 0), rand(-1, 1) * power * .7 + lean, rand(-1, -.35) * power, rand(900, 1400), rand(-700, 700), delay + i * 6, 620)));
}
const fade = (s: Scene, e: HTMLElement, ms = 260, delay = 0) => s.go(e, [{ opacity: 1 }, { opacity: 0 }], ms, delay);

/** What happens at the spot that was pressed. */
export const PRESS_TRICKS: readonly Trick[] = [
  { id: 'cracker', days: ['stars', 'fireworks'], art: () => ['cracker-left', 'cracker-right'], play: async s => {
    const { x, y } = s.at, left = s.pic('cracker-left', 78, x + 5, y, 1, .5), right = s.pic('cracker-right', 67, x - 5, y, 0, .5);
    const pull = (e: HTMLElement, side: number) => s.go(e, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: .22 }, { transform: `translateX(${side * 3}px)`, offset: .32 }, { transform: `translateX(${-side}px)`, offset: .38 }, { transform: `translateX(${side * 4}px)`, offset: .46, easing: 'ease-out' }, { transform: `translate(${side * 58}px, -6px) rotate(${side * 16}deg)`, opacity: 1, offset: .66, easing: 'ease-in' }, { transform: `translate(${side * 86}px, 120px) rotate(${side * 80}deg)`, opacity: 0 }], 1500, 0, 'linear');
    void pull(left, -1);
    void pull(right, 1);
    void confetti(s, 16, x, y, 260, 0, 720);
    const snap = s.label('SNAP!', x, y - 62, 'boom');
    void s.go(snap, [{ transform: 'scale(.2) rotate(-14deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(-6deg)', opacity: 1, offset: .25 }, { transform: 'scale(1) rotate(-6deg)', opacity: 1, offset: .75 }, { opacity: 0, transform: 'scale(1.1) rotate(-6deg)' }], 900, 690);
    const slip = s.label(JOKES[joke++ % JOKES.length], x, y + 14, 'slip');
    await s.go(slip, [{ transform: 'translateY(-16px) scale(.3, .1) rotate(8deg)', opacity: 0 }, { transform: 'translateY(4px) scale(1.04) rotate(-2deg)', opacity: 1 }, { transform: 'rotate(-1.5deg)', opacity: 1 }], 480, 900, 'ease-out');
    await s.hold(3000);
    await fade(s, slip, 350);
  } },
  { id: 'snowball', days: ['stars'], art: () => ['snowball', 'snow-splat'], play: async s => {
    const { x, y } = s.at, side = x < s.view.w / 2 ? 1 : -1;
    const ball = s.pic('snowball', 40, x, y, .5, .5);
    await s.go(ball, [{ transform: `translate(${side * 320}px, 190px) scale(3.2)`, opacity: 0 }, { transform: `translate(${side * 190}px, 10px) scale(2.2) rotate(${side * -200}deg)`, opacity: 1, offset: .45 }, { transform: `scale(.7) rotate(${side * -400}deg)`, opacity: 1 }], 480, 0, 'linear');
    ball.style.visibility = 'hidden';
    const splat = s.pic('snow-splat', 116, x, y, .5, .5);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; void s.toss(s.dot('#f4f9ff', rand(4, 9), x, y), Math.cos(a) * rand(120, 230), Math.sin(a) * 170 - 90, 800); }
    await s.go(splat, [{ transform: 'scale(.3)' }, { transform: 'scale(1.1)' }, REST], 190, 0, 'ease-out');
    await s.hold(620);
    await s.go(splat, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(56px) scale(.9, 1.25)', opacity: 0 }], 1000, 0, 'ease-in');
  } },
  { id: 'skyrocket', days: ['fireworks'], art: () => ['skyrocket'], play: async s => {
    const { x, y } = s.at, rise = Math.min(y - 70, 330), rocket = s.pic('skyrocket', 11, x, y);
    for (let i = 0; i < 14; i++) void s.go(s.dot(i % 2 ? '#ffd76a' : '#ff8a3c', 5, x + rand(-2, 2), y - rise * i / 14 + 6), [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 0, transform: 'translateY(26px) scale(.3)' }], 520, 160 + i * 40);
    await s.go(rocket, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .18, easing: 'ease-in' }, { transform: `translateY(${-rise}px)`, opacity: 1 }], 820, 0, 'linear');
    rocket.style.visibility = 'hidden';
    await Promise.all(Array.from({ length: 30 }, (_, i) => { const a = i / 30 * Math.PI * 2, v = i % 2 ? 190 : 120, spark = s.dot([...s.trims.bulbs, '#ff7ac6', '#6ee7ff'][i % 4], 5, x, y - rise); spark.classList.add('glows'); return s.toss(spark, Math.cos(a) * v, Math.sin(a) * v, 1150, 0, 0, 150); }));
  } },
  { id: 'knock-out', days: ['stars', 'fireworks'], art: () => ['banger'], play: async s => {
    const { x, y } = s.at, banger = s.pic('banger', 15, x, y + 16);
    void s.go(s.dot('#fff3b0', 8, x + 5, y - 28), [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1 }, { transform: 'scale(.6)', opacity: 0 }], 110, 200, 'linear', 5);
    await s.go(banger, [{ transform: 'translateY(-50px) rotate(-120deg)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .3 }, { transform: 'rotate(5deg)', offset: .5 }, { transform: 'rotate(-6deg)', offset: .65 }, { transform: 'rotate(7deg)', offset: .8 }, { transform: 'scale(1.15)', opacity: 1 }], 760, 0, 'linear');
    banger.style.visibility = 'hidden';
    const words = ['Gbosa!', 'Gbosa!!', 'Gbosa!!!'];
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; void s.toss(s.dot(i % 2 ? '#d92b2b' : '#ffcf4d', rand(5, 9), x, y - 4, false), Math.cos(a) * 260, Math.sin(a) * 220 - 60, 850, rand(-600, 600)); }
    await Promise.all(words.map((w, i) => s.go(s.label(w, x + [-54, 58, 0][i], y + (y > 130 ? [-44, -66, -108] : [26, 58, 90])[i], 'boom'), [{ transform: `scale(.2) rotate(${[-20, 18, -8][i]}deg)`, opacity: 0 }, { transform: `scale(1.2) rotate(${[-10, 9, -4][i]}deg)`, opacity: 1, offset: .2 }, { transform: `rotate(${[-10, 9, -4][i]}deg)`, opacity: 1, offset: .75 }, { transform: `translateY(-12px) rotate(${[-10, 9, -4][i]}deg)`, opacity: 0 }], 950, i * 230)));
  } },
  { id: 'popper', days: ['fireworks', 'stars'], art: () => ['bit-popper'], play: async s => {
    const { x, y } = s.at, popper = s.pic('bit-popper', 50, x, y, .2, .85);
    void confetti(s, 26, x + 22, y - 26, 420, 130, 330);
    await s.go(popper, [{ transform: 'scale(.2) rotate(-40deg)', opacity: 0 }, { transform: 'scale(1) rotate(-8deg)', opacity: 1, offset: .3 }, { transform: 'scale(.86) translate(-8px, 8px)', opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], 640, 0, 'ease-out');
    await s.hold(500);
    await fade(s, popper);
    await s.hold(300);
  } },
  { id: 'champagne', days: ['fireworks'], art: () => ['bit-champagne', 'cork'], play: async s => {
    const { x, y } = s.at, bottle = s.pic('bit-champagne', 50, x, y, .3, .8), mouth = [x + 22, y - 36];
    void s.toss(s.pic('cork', 13, mouth[0], mouth[1], .5, .5), 170, -520, 1500, 900, 480);
    for (let i = 0; i < 26; i++) void s.toss(s.dot(['#fff8e0', '#ffe9a8', '#ffffff'][i % 3], rand(3, 9), mouth[0], mouth[1]), rand(10, 190), rand(-420, -190), rand(700, 1150), 0, 490 + i * 26);
    await s.go(bottle, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: 'rotate(-7deg)', offset: .28 }, { transform: 'rotate(7deg)', offset: .36 }, { transform: 'translate(-6px, 6px) rotate(-10deg)', offset: .42 }, { transform: 'rotate(4deg)', opacity: 1 }], 1250, 0, 'ease');
    await s.hold(500);
    await fade(s, bottle);
  } },
  { id: 'golden-bell', art: () => ['bit-bell'], play: async s => {
    const { x, y } = s.at, bell = s.pic('bit-bell', 44, x, y - 34, .5, 0);
    for (let i = 0; i < 4; i++) void s.go(s.make('div', x - 60, y - 66, 'wave'), [{ transform: 'scale(.25)', opacity: 0 }, { opacity: .9, offset: .15 }, { transform: 'scale(1.25)', opacity: 0 }], 900, 170 + i * 270, 'ease-out');
    await s.go(bell, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'rotate(30deg)', opacity: 1, offset: .14 }, { transform: 'rotate(-26deg)', offset: .32 }, { transform: 'rotate(20deg)', offset: .5 }, { transform: 'rotate(-13deg)', offset: .68 }, { transform: 'rotate(6deg)', offset: .84 }, { transform: 'none', opacity: 1 }], 1600, 0, 'ease-in-out');
    await fade(s, bell);
  } },
  { id: 'snow-globe', days: ['stars'], art: () => ['bit-globe'], play: async s => {
    const { x, y } = s.at, globe = s.pic('bit-globe', 62, x, y + 26);
    await s.go(globe, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260, 0, 'ease-out');
    for (let i = 0; i < 30; i++) { const a = rand(0, Math.PI * 2), far = rand(50, 130); void s.go(s.dot('#ffffff', rand(3, 7), x, y - 16), [{ opacity: 0 }, { opacity: 1, transform: `translate(${Math.cos(a) * far * .7}px, ${Math.sin(a) * far * .6 - 30}px)`, offset: .3 }, { opacity: 0, transform: `translate(${Math.cos(a) * far + rand(-14, 14)}px, ${Math.sin(a) * far * .5 + rand(30, 90)}px)` }], rand(1300, 2100), i * 18, 'ease-out'); }
    await s.go(globe, [{ transform: 'rotate(-15deg)' }, { transform: 'translateY(-5px) rotate(15deg)' }, { transform: 'rotate(-15deg)' }], 200, 0, 'ease-in-out', 4);
    await s.hold(900);
    await fade(s, globe, 400);
  } },
  { id: 'fountain', art: t => t.bits.map(b => `bit-${b.name}`), play: s => Promise.all(s.trims.bits.map((b, i, all) => s.toss(s.pic(`bit-${b.name}`, 34 * Math.min(1, b.width / b.height), s.at.x, s.at.y, .5, .5), (i - (all.length - 1) / 2) * 44, rand(-560, -400), 1450, (i % 2 ? 1 : -1) * rand(120, 420), i * 45))) },
  { id: 'fairy-ring', play: s => Promise.all([
    ...Array.from({ length: 3 }, (_, i) => { const ring = s.make('div', s.at.x - 60, s.at.y - 60, 'ring'); ring.style.borderColor = s.trims.bulbs[i % s.trims.bulbs.length]; return s.go(ring, [{ transform: 'scale(.05)', opacity: 1 }, { transform: `scale(${1.6 - i * .3})`, opacity: 0 }], 1000, i * 140, 'cubic-bezier(.1, .7, .3, 1)'); }),
    // Two rings of bulbs that open out, turn against each other and blink.
    ...Array.from({ length: 26 }, (_, i) => {
      const outer = i < 16, n = outer ? 16 : 10, far = outer ? 92 : 52, from = i / n * Math.PI * 2, turn = outer ? 1.1 : -1.1;
      const spot = (t: number, r: number) => `translate(${Math.cos(from + turn * t) * far * r}px, ${Math.sin(from + turn * t) * far * r}px)`;
      const bulb = s.dot(s.trims.bulbs[i % s.trims.bulbs.length], outer ? 9 : 7, s.at.x, s.at.y), dim = i % 2 ? .25 : 1;
      bulb.classList.add('glows');
      return s.go(bulb, [{ transform: spot(0, 0), opacity: 0 }, { transform: spot(.2, 1), opacity: 1, offset: .24, easing: 'linear' }, { transform: spot(.4, 1), opacity: dim, offset: .4, easing: 'linear' }, { transform: spot(.6, 1), opacity: 1.25 - dim, offset: .56, easing: 'linear' }, { transform: spot(.8, 1), opacity: dim, offset: .72 }, { transform: spot(1, 1.5), opacity: 0 }], 1900, 0, 'ease-out');
    })
  ]) },
  { id: 'shooting-star', art: () => ['bit-star'], play: async s => {
    const { x, y } = s.at, side = x < s.view.w / 2 ? 1 : -1, path = (t: number) => [side * 400 * t, -260 * t + 190 * t * t];
    for (let i = 0; i < 22; i++) { const [dx, dy] = path(i / 22), tail = s.dot(i % 2 ? '#ffd76a' : '#fff3cf', 7 - i % 3, x + dx, y + dy); tail.classList.add('glows'); void s.go(tail, [{ opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 0, transform: `translate(${rand(-8, 8)}px, 24px) scale(.2)` }], 850, 200 + i * 42); }
    await s.go(s.pic('bit-star', 34, x, y, .5, .5), [{ transform: 'scale(.2)', opacity: 0 }, ...Array.from({ length: 9 }, (_, i) => { const [dx, dy] = path(i / 8); return { transform: `translate(${dx}px, ${dy}px) rotate(${side * i * 50}deg) scale(${1 - i * .06})`, opacity: i === 8 ? 0 : 1, offset: .15 + i / 8 * .85 }; })], 1150, 0, 'linear');
    await s.hold(500);
  } },
  { id: 'gift', days: ['stars', 'fireworks'], art: t => ['bit-gift', ...t.bits.slice(0, 5).map(b => `bit-${b.name}`)], play: async s => {
    const { x, y } = s.at, gift = s.pic('bit-gift', 46, x, y + 22);
    await s.go(gift, [{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'scale(1.2, .75)', opacity: 1, offset: .3 }, { transform: 'none', offset: .42 }, { transform: 'rotate(-8deg)', offset: .56 }, { transform: 'rotate(8deg)', offset: .7 }, { transform: 'rotate(-6deg)', offset: .82 }, { transform: 'scale(1.35)', opacity: 1, offset: .94 }, { transform: 'scale(1.6)', opacity: 0 }], 1050, 0, 'ease-in');
    void confetti(s, 14, x, y, 300);
    await Promise.all(s.trims.bits.slice(0, 5).map((b, i) => s.toss(s.pic(`bit-${b.name}`, 32 * Math.min(1, b.width / b.height), x, y, .5, .5), (i - 2) * 85, rand(-470, -360), 1300, (i - 2) * 130)));
  } },
  { id: 'fleet', days: ['notes', 'fireworks'], art: () => ['paper-plane'], play: s => Promise.all(Array.from({ length: 6 }, (_, i) => { const a = (-150 + i * 24) * Math.PI / 180, far = 250; return s.go(s.pic('paper-plane', 20, s.at.x, s.at.y, .5, .5), [{ transform: `rotate(${a * 180 / Math.PI + 90}deg) scale(.2)`, opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${Math.cos(a) * far * .6}px, ${Math.sin(a) * far * .6}px) rotate(${a * 180 / Math.PI + 90}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(a) * far}px, ${Math.sin(a) * far * .8}px) rotate(${a * 180 / Math.PI + 90 + (i < 3 ? -40 : 40)}deg)`, opacity: 0 }], 1500, i * 60, 'ease-out'); })) },
  { id: 'approved', days: ['notes', 'fireworks'], play: async s => {
    const mark = s.label(['SHIPPED', 'MERGED', 'APPROVED', 'ON TIME'][Math.floor(Math.random() * 4)], s.at.x, s.at.y - 22, 'mark');
    await s.go(mark, [{ transform: 'rotate(-9deg) scale(2.6)', opacity: 0 }, { transform: 'rotate(-9deg) scale(.94)', opacity: 1, offset: .75 }, { transform: 'rotate(-9deg)', opacity: 1 }], 300, 0, 'ease-in');
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; void s.toss(s.dot('#d8b48a', rand(3, 6), s.at.x + Math.cos(a) * 50, s.at.y + Math.sin(a) * 16), Math.cos(a) * 90, Math.sin(a) * 40, 480, 0, 0, 60); }
    await s.hold(1100);
    await fade(s, mark, 380);
  } },
  { id: 'coffee', days: ['notes'], art: () => ['bit-coffee'], play: async s => {
    const { x, y } = s.at, cup = s.pic('bit-coffee', 38, x, y + 20);
    for (let i = 0; i < 12; i++) void s.toss(s.dot(i % 3 ? '#7a4a24' : '#a8713d', rand(4, 9), x, y - 26), rand(-150, 150), rand(-370, -220), 950, 0, 330 + i * 14);
    await s.go(cup, [{ transform: 'translateY(-70px)', opacity: 0 }, { transform: 'scale(1.15, .8)', opacity: 1, offset: .35 }, { transform: 'translateY(-14px) rotate(7deg)', offset: .55 }, { transform: 'scale(1.06, .92)', offset: .8 }, { transform: 'none', opacity: 1 }], 820, 0, 'ease-in');
    s.label('Refill?', x + 44, y - 44, 'says');
    await s.hold(1000);
    await fade(s, cup);
  } },
  { id: 'sky-lanterns', days: ['fireworks', 'stars'], art: () => ['lantern'], play: s => Promise.all(Array.from({ length: 5 }, (_, i) => s.go(s.pic('lantern', 34 - i * 3, s.at.x + (i - 2) * 26, s.at.y), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .12 }, { transform: `translate(${(i - 2) * 16 + (i % 2 ? 12 : -12)}px, -130px) rotate(${i % 2 ? 5 : -5}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${(i - 2) * 34}px, -290px) scale(.75)`, opacity: 0 }], 2900, i * 170, 'ease-out'))) },
  { id: 'greeting-bubble', play: async s => {
    const list = HELLOS[s.trims.sparks], [text, lang] = list[hello++ % list.length], bubble = s.label(text, s.at.x, s.at.y - 58, 'bubble');
    bubble.lang = lang;
    void confetti(s, 10, s.at.x, s.at.y - 40, 200, 0, 120);
    await s.go(bubble, [{ transform: 'translateY(26px) scale(.2)', opacity: 0 }, { transform: 'translateY(-5px) scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 420, 0, 'ease-out');
    await s.hold(1500);
    await s.go(bubble, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-26px)', opacity: 0 }], 380, 0, 'ease-in');
  } }
];
