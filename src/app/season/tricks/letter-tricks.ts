import type { Trick } from './deck';
import type { Scene } from './scene';
import type { Trims } from '../trims';

const REST = { transform: 'none' };
const SPRING = 'cubic-bezier(.3, 1.6, .5, 1)';
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Short greetings a word can turn into. The longest that fits is chosen. */
const GREETINGS = { stars: ['Noël', 'Joyeux Noël', 'Merry Christmas'], fireworks: ['', 'Bonne année', 'Happy New Year'], notes: ['Ship', 'Bonjour', 'Good morning'] };
export const greetingFor = (word: string, { sparks, year }: Pick<Trims, 'sparks' | 'year'>): string => {
  const all = GREETINGS[sparks].map(text => text || year); // the shortest over New Year is the year itself
  return [...all].reverse().find(text => text.length <= word.length + 2) ?? all[0];
};

/** Neighbouring swaps that put a shuffled row back in order, as a bubble sort makes them. */
export function sortSwaps(order: readonly number[]): number[] {
  const row = [...order], swaps: number[] = [];
  for (let end = row.length - 1; end > 0; end--) for (let i = 0; i < end; i++) {
    if (row[i] > row[i + 1]) { [row[i], row[i + 1]] = [row[i + 1], row[i]]; swaps.push(i); }
  }
  return swaps;
}

async function engineOff(s: Scene): Promise<void> {
  const { x, y, w, h } = s.box, long = Math.max(46, h * 2.2), away = w + long + 40, letters = s.letters;
  const out = s.go(s.pic('engine', long, x + w + 4, y + h, 0, 1), [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 1, transform: `translateX(${away * .55}px)`, offset: .8 }, { opacity: 0, transform: `translateX(${away}px)` }], 1300, 0, 'ease-in');
  await Promise.all([out, ...letters.map(l => s.go(l, [REST, { transform: 'none', offset: .2 }, { opacity: 1, transform: `translateX(${away * .55}px)`, offset: .8 }, { opacity: 0, transform: `translateX(${away}px)` }], 1300, 0, 'ease-in'))]);
  void s.go(s.pic('engine', long, x + w + 4, y + h, 0, 1), [{ opacity: 0, transform: `translateX(${-away}px)` }, { opacity: 1, offset: .3 }, { opacity: 1, transform: 'none', offset: .85 }, { opacity: 0, transform: 'translateX(22px)' }], 1250, 0, 'ease-out');
  await Promise.all(letters.map(l => s.go(l, [{ opacity: 0, transform: `translateX(${-away}px)` }, { opacity: 1, offset: .3 }, { opacity: 1, transform: 'none', offset: .85 }, { opacity: 1, transform: 'none' }], 1250, 0, 'ease-out')));
}

/** Tricks a word plays with its own letters. */
export const LETTER_TRICKS: readonly Trick[] = [
  { id: 'bells', play: s => { s.letters.forEach(l => l.style.transformOrigin = '50% -15%'); return s.each(() => [REST, { transform: 'rotate(26deg)', offset: .14 }, { transform: 'rotate(-20deg)', offset: .32 }, { transform: 'rotate(13deg)', offset: .5 }, { transform: 'rotate(-7deg)', offset: .68 }, { transform: 'rotate(3deg)', offset: .84 }, REST], 1500, 60, 'ease-in-out'); } },
  { id: 'hop', play: s => { s.letters.forEach(l => l.style.transformOrigin = '50% 90%'); return s.each(() => [REST, { transform: 'scale(1.15, .72)', offset: .18 }, { transform: 'translateY(-85%) scale(.92, 1.12)', offset: .5 }, { transform: 'scale(1.18, .7)', offset: .78 }, REST], 620, 65); } },
  { id: 'snow', days: ['stars'], play: async s => {
    await s.each(i => [REST, { transform: `translate(${i % 2 ? 9 : -9}px, 34px) rotate(${i % 2 ? 50 : -50}deg)`, opacity: .9, offset: .5 }, { transform: `translate(${i % 2 ? -7 : 7}px, 74px) rotate(${i % 2 ? 120 : -120}deg)`, opacity: 0 }], 950, 55, 'ease-in');
    await s.each(i => [{ transform: `translate(${i % 2 ? -10 : 10}px, -60px) rotate(${i % 2 ? -90 : 90}deg)`, opacity: 0 }, { transform: `translate(${i % 2 ? 8 : -8}px, -26px) rotate(-20deg)`, opacity: 1, offset: .5 }, { opacity: 1, transform: 'none' }], 850, 50, 'ease-out');
  } },
  { id: 'baubles', play: s => Promise.all(s.letters.flatMap((l, i) => {
    const shine = s.tint(l, s.trims.bulbs[i % s.trims.bulbs.length]);
    shine.classList.add('glows');
    return [
      s.go(l, [{ transform: 'perspective(260px) rotateY(0deg)' }, { transform: 'perspective(260px) translateY(-30%) scale(1.25) rotateY(420deg)', offset: .6 }, { transform: 'perspective(260px) rotateY(720deg)' }], 1500, i * 70, 'ease-in-out'),
      s.go(shine, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], 1500, i * 70)
    ];
  })) },
  { id: 'dominoes', play: s => {
    const n = s.letters.length, all = 700 + n * 130;
    s.letters.forEach(l => l.style.transformOrigin = '100% 88%');
    return Promise.all(s.letters.map((l, i) => {
      const down = i * 60 / all, fallen = down + 190 / all, up = 1 - (i + 1) * 60 / all - 240 / all;
      return s.go(l, [REST, { ...REST, offset: down, easing: 'ease-in' }, { transform: 'rotate(44deg)', offset: fallen }, { transform: 'rotate(44deg)', offset: Math.max(fallen, up), easing: SPRING }, REST], all + 700, 0, 'linear');
    }));
  } },
  { id: 'knockout', days: ['stars', 'fireworks'], play: s => {
    const { x, w, h } = s.box;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; void s.toss(s.dot(s.trims.bulbs[i % s.trims.bulbs.length], 5, s.at.x, s.at.y), Math.cos(a) * 190, Math.sin(a) * 150 - 60, 700); }
    return Promise.all(s.letters.map(l => {
      const side = (parseFloat(l.style.left) - x) / (w || 1) - .5;
      return s.go(l, [REST, { transform: `translate(${side * 120 + rand(-14, 14)}px, ${rand(-2.6, -.6) * h}px) rotate(${rand(-160, 160)}deg)`, offset: .34, easing: 'ease-in-out' }, { transform: `translate(${side * 132}px, ${rand(-.4, .8) * h}px) rotate(${rand(-60, 60)}deg)`, offset: .6, easing: SPRING }, REST], 1650, 0, 'cubic-bezier(.1, .8, .3, 1)');
    }));
  } },
  { id: 'fairy-lights', play: s => Promise.all(s.letters.map((l, i) => {
    const lit = s.tint(l, s.trims.bulbs[i % s.trims.bulbs.length]);
    lit.classList.add('glows');
    return s.go(lit, [0, 1, .15, 1, .15, 1, 1, 0].map(opacity => ({ opacity })), 1900, (i % 2) * 190 + i * 20, 'steps(8, end)');
  })) },
  { id: 'harmattan', play: s => Promise.all(s.letters.flatMap((l, i) => [
    s.go(s.tint(l, s.set.dark ? '#bfe9ff' : '#2a8fc4'), [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 1700),
    s.go(l, [REST, { transform: `translate(${i % 2 ? 1.4 : -1.4}px, ${i % 3 - 1}px) rotate(${i % 2 ? 3 : -3}deg)` }, { transform: `translate(${i % 2 ? -1.4 : 1.4}px, 0) rotate(${i % 2 ? -3 : 3}deg)` }, REST], 110, 250, 'linear', 11)
  ])) },
  { id: 'balloons', days: ['fireworks', 'stars'], play: s => { s.letters.forEach(l => l.style.transformOrigin = '50% 100%'); return s.each((i, n) => { const lean = (i - (n - 1) / 2) * 5; return [REST, { transform: 'scale(1.5, 1.35)', offset: .2 }, { transform: `translate(${lean}px, -44px) scale(1.5, 1.4) rotate(${lean}deg)`, offset: .62 }, { transform: `translate(${lean * .4}px, -22px) scale(.7, .8)`, offset: .7 }, { transform: 'scale(1.12, .8)', offset: .86 }, REST]; }, 1900, 45, 'ease-out'); } },
  { id: 'owambe', days: ['stars', 'fireworks'], art: () => ['bit-disco'], play: s => {
    s.letters.forEach(l => l.style.transformOrigin = '50% 95%');
    void s.go(s.pic('bit-disco', 40, s.at.x, s.box.y - 8), [{ transform: 'translateY(-46px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .16 }, { transform: 'none', opacity: 1, offset: .84 }, { transform: 'translateY(-46px)', opacity: 0 }], 2300);
    for (let i = 0; i < 9; i++) void s.go(s.dot(s.trims.bulbs[i % s.trims.bulbs.length], 7, s.box.x + rand(-10, s.box.w + 10), s.box.y + rand(-8, s.box.h + 14)), [{ opacity: 0, transform: 'translateX(-20px)' }, { opacity: .75, offset: .5 }, { opacity: 0, transform: 'translateX(24px)' }], 700, 300 + i * 150);
    return Promise.all(s.letters.map((l, i) => s.go(l, i % 2 ? [{ transform: 'rotate(-14deg)' }, { transform: 'translateY(-22%)' }, { transform: 'rotate(14deg)' }, { transform: 'translateY(-22%)' }, { transform: 'rotate(-14deg)' }] : [{ transform: 'rotate(14deg)' }, { transform: 'translateY(-22%)' }, { transform: 'rotate(-14deg)' }, { transform: 'translateY(-22%)' }, { transform: 'rotate(14deg)' }], 700, 250, 'ease-in-out', 2.5)));
  } },
  { id: 'gift-swap', art: t => t.bits.map(b => `bit-${b.name}`), play: s => Promise.all(s.letters.map((l, i) => {
    const b = s.trims.bits[(i * 3) % s.trims.bits.length], x = parseFloat(l.style.left) + parseFloat(l.style.width) / 2, tall = s.box.h * .95;
    const gift = s.pic(`bit-${b.name}`, Math.min(tall * b.width / b.height, tall), x, s.at.y, .5, .5);
    return Promise.all([
      s.go(l, [REST, { transform: 'perspective(200px) rotateY(90deg)', offset: .16 }, { transform: 'perspective(200px) rotateY(90deg)', offset: .84 }, REST], 1900, i * 55, 'linear'),
      s.go(gift, [{ transform: 'perspective(200px) rotateY(-90deg)' }, { transform: 'perspective(200px) rotateY(-90deg)', offset: .16 }, { transform: 'rotateY(0deg) scale(1.15)', offset: .34 }, { transform: 'rotateY(0deg)', offset: .66 }, { transform: 'perspective(200px) rotateY(90deg)', offset: .84 }, { transform: 'perspective(200px) rotateY(90deg)' }], 1900, i * 55, 'linear')
    ]);
  })) },
  { id: 'countdown', days: ['fireworks'], play: s => Promise.all(s.letters.map((l, i) => {
    const b = { x: parseFloat(l.style.left), y: parseFloat(l.style.top), w: parseFloat(l.style.width), h: parseFloat(l.style.height) }, hole = s.window(b.x - 1, b.y, b.w + 2, b.h), reel = s.make('div', 0, 0, 'reel', hole);
    for (const c of [l.textContent!, ...'10987654321'.slice(i % 4, i % 4 + 7), l.textContent!]) {
      const cell = l.cloneNode() as HTMLElement;
      cell.textContent = c;
      Object.assign(cell.style, { position: 'static', display: 'block', left: '', top: '', width: `${b.w + 2}px`, textAlign: 'center' });
      reel.append(cell);
    }
    l.style.opacity = '0';
    return s.go(reel, [REST, { transform: `translateY(${-8 * b.h}px)` }], 1300 + i * 110, 60, 'cubic-bezier(.6, 0, .2, 1.04)');
  })) },
  { id: 'cork', days: ['fireworks'], play: async s => {
    const cork = s.letters.at(-1)!, x = parseFloat(cork.style.left) + parseFloat(cork.style.width) / 2;
    await Promise.all(s.letters.map((l, i) => s.go(l, [REST, { transform: `translateX(${i % 2 ? 1.5 : -1.5}px)` }, REST], 90, 0, 'linear', 5)));
    for (let i = 0; i < 16; i++) void s.toss(s.dot(i % 3 ? '#ffe9a8' : '#fff8e0', rand(3, 7), x, s.box.y + s.box.h * .3), rand(20, 190), rand(-330, -120), 900, 0, i * 22);
    await s.go(cork, [REST, { transform: 'translate(46px, -86px) rotate(300deg)', offset: .32, easing: 'ease-in' }, { transform: 'translate(8px, 0) rotate(690deg)', offset: .66, easing: 'ease-out' }, { transform: 'translate(3px, -20px) rotate(710deg)', offset: .8, easing: 'ease-in' }, { transform: 'rotate(720deg)' }], 1500, 0, 'ease-out');
  } },
  { id: 'bubble-sort', play: async s => {
    const n = s.letters.length, order = s.letters.map((_, i) => i).sort(() => Math.random() - .5), start = parseFloat(s.letters[0].style.left);
    const width = s.letters.map(l => parseFloat(l.style.width)), left = s.letters.map(l => parseFloat(l.style.left));
    const slot = (row: number[]) => { const at: number[] = []; let x = start; for (const i of row) { at[i] = x - left[i]; x += width[i]; } return at; };
    const swaps = sortSwaps(order), pace = Math.max(45, Math.min(130, 1500 / (swaps.length || 1)));
    let row = [...order], now = slot(row);
    await Promise.all(s.letters.map((l, i) => s.go(l, [REST, { transform: `translate(${now[i] / 2}px, ${i % 2 ? -70 : 70}%)` }, { transform: `translateX(${now[i]}px)` }], 420)));
    for (const at of swaps) {
      const was = now;
      row = [...row];
      [row[at], row[at + 1]] = [row[at + 1], row[at]];
      now = slot(row);
      await Promise.all([row[at], row[at + 1]].map((i, k) => s.go(s.letters[i], [{ transform: `translateX(${was[i]}px)` }, { transform: `translate(${(was[i] + now[i]) / 2}px, ${k ? 45 : -45}%)` }, { transform: `translateX(${now[i]}px)` }], pace, 0, 'linear')));
    }
    await Promise.all(s.letters.map((l, i) => { const ok = s.tint(l, s.set.dark ? '#5be39b' : '#12894f'); return s.go(ok, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], 620, i * 420 / n); }));
  } },
  { id: 'train', art: () => ['engine'], play: engineOff },
  { id: 'greeting', play: async s => {
    const text = greetingFor(s.text, s.trims), first = s.letters[0], card = first.cloneNode() as HTMLElement;
    card.className = 'letter';
    card.textContent = text;
    card.style.textTransform = 'none';
    card.style.width = 'auto';
    card.style.color = s.set.dark ? '#ffd76a' : '#a86400';
    first.parentElement!.append(card);
    const wide = card.offsetWidth, fit = Math.min(1, s.box.w * 1.06 / wide);
    card.style.left = `${s.at.x - wide / 2}px`;
    void s.go(card, [{ transform: `perspective(300px) scale(${fit}) rotateX(-90deg)` }, { transform: `perspective(300px) scale(${fit}) rotateX(-90deg)`, offset: .12 }, { transform: `perspective(300px) scale(${fit})`, offset: .26 }, { transform: `perspective(300px) scale(${fit})`, offset: .8 }, { transform: `perspective(300px) scale(${fit}) rotateX(90deg)`, offset: .9 }, { transform: `perspective(300px) scale(${fit}) rotateX(90deg)` }], 2300, 0, 'linear');
    await Promise.all(s.letters.map(l => s.go(l, [{ transform: 'perspective(300px) rotateX(0deg)' }, { transform: 'perspective(300px) rotateX(90deg)', offset: .12 }, { transform: 'perspective(300px) rotateX(-90deg)', offset: .13 }, { transform: 'perspective(300px) rotateX(-90deg)', offset: .89 }, { transform: 'perspective(300px) rotateX(0deg)' }], 2300, 0, 'linear')));
  } }
];
