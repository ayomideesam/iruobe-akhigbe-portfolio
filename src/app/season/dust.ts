import type { Trims } from './trims';

/**
 * Finger-drawn capitals, so the words look written in the dust and not typeset. Each stroke is a run of
 * points on a grid 4 wide and 6 tall: '0006' goes from (0,0) to (0,6).
 */
const GLYPHS: Record<string, string> = {
  A: '062046 1434', B: '0006 003041423303 033344453606', C: '4130100105163645', D: '0006 003041453606', E: '40000646 0333',
  F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '2026', J: '3035261605', K: '0006 400346', L: '000646',
  M: '0600244046', N: '06004640', O: '103041453616050110', P: '0006 003041423303', R: '0006 003041423303 2346', S: '4130100112334445361605',
  T: '0040 2026', U: '000516364540', V: '002640', W: '0016233640', X: '0046 4006', Y: '0023 402326', Z: '00400646',
  '0': '103041453616050110', '1': '112026', '2': '01103041420646', '3': '01103041423323 23334445361605', '4': '300444 3036', '5': '400003334445361605', '6': '413010010516364544331304', '7': '004016', '8': '334241301001021333444536160504 0413', '9': '423313020110304146'
};

/** `YEAR` and `WEEKDAY` stand for those of the day. */
const LINES: Record<Trims['sparks'], readonly string[]> = {
  stars: ['WIPE ME', 'MERRY\nXMAS', 'DETTY\nDECEMBER', 'HO HO HO', 'NO DEPLOYS\nTILL JAN', 'ALSO\nWIPE ME', 'HARMATTAN\nWAS HERE',
    'ME TOO', 'JOLLOF\nLOADING', 'KEEP\nWIPING', 'SMALL\nCHOPS', 'STILL\nDUSTY', 'JINGLE\nBELLS', 'NO LIGHT\nNO WAHALA'],
  fireworks: ['WIPE ME', 'HAPPY\nNEW YEAR', 'WE MOVE', 'YEAR', 'NEW YEAR\nCLEAN CODE', 'NO CARRY\nLAST', 'HARMATTAN\nWAS HERE',
    'ME TOO', 'CLEAN\nSLATE', 'NEW YEAR\nNEW BUGS', 'KEEP\nWIPING', 'BIG YEAR', 'STILL\nDUSTY', 'DAY ONE'],
  notes: ['WIPE ME', 'BACK TO\nWORK', 'COFFEE\nFIRST', 'WE MOVE', 'STANDUP\nAT NINE', 'CLEAN\nDESK', 'HARMATTAN\nWAS HERE',
    'ME TOO', 'INBOX\nZERO', 'KEEP\nWIPING', 'WEEKDAY\nAGAIN', 'STILL\nDUSTY', 'GIT PULL', 'FIRST\nCOMMIT']
};

export const dustLines = ({ sparks, year, weekday }: Pick<Trims, 'sparks' | 'year' | 'weekday'>): string[] =>
  LINES[sparks].map(line => line === 'YEAR' ? year : line.replace('WEEKDAY', weekday.toUpperCase()));

export type Point = readonly [x: number, y: number];

/** The strokes of some words, centred in a box and as large as fits, in the order a finger writes them. */
export function handwriting(words: string, w: number, h: number): { strokes: Point[][]; size: number } {
  const lines = words.split('\n'), longest = Math.max(...lines.map(l => l.length));
  // A letter takes 5.4 units across and a line 8.4 down. One unit is `size` pixels.
  const size = Math.min(w * .82 / (longest * 5.4), h * .7 / (lines.length * 8.4)), strokes: Point[][] = [];
  lines.forEach((line, row) => {
    const left = w / 2 - (line.length * 5.4 - 1.4) * size / 2, top = h / 2 + (row - lines.length / 2) * 8.4 * size + 1.2 * size;
    [...line].forEach((letter, i) => {
      // The same small wobble every time, so a letter never sits perfectly straight.
      const lean = Math.sin(i * 2.7 + row * 1.9) * .09, lift = Math.sin(i * 1.7 + row) * .45;
      for (const run of (GLYPHS[letter] ?? '').split(' ').filter(Boolean)) {
        strokes.push(smooth((run.match(/\d\d/g) ?? []).map(p => {
          const x = +p[0], y = +p[1] + lift;
          return [left + (i * 5.4 + x - (y - 3) * lean) * size, top + (y + x * lean) * size] as const;
        })));
      }
    });
  });
  return { strokes, size };
}

/** Rounds the corners the way a moving finger does. */
function smooth(points: readonly Point[]): Point[] {
  if (points.length < 3) return [...points];
  const out: Point[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1], [x, y] = points[i], [nx, ny] = points[i + 1];
    const from = i === 1 ? .4 : .5, to = i === points.length - 2 ? .6 : .5;
    const a = [px + (x - px) * (1 - from * .5), py + (y - py) * (1 - from * .5)], b = [x + (nx - x) * to * .5, y + (ny - y) * to * .5];
    for (let t = 0; t <= 1; t += .25) out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * x + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * y + t * t * b[1]]);
  }
  return [...out, points[points.length - 1]];
}

export const missingLetters = (words: string): string[] => [...words].filter(c => c.trim() && !GLYPHS[c]);

const COLS = 16, ROWS = 10;
/** The share that counts as clean. The visitor does all the wiping; only crumbs too small to chase are forgiven. */
export const SPOTLESS = .97;
export const wipeCells = (): Uint8Array => new Uint8Array(COLS * ROWS);

/** Marks what a wipe at (x, y), both from 0 to 1, has cleaned. Returns the clean share of the whole. */
export function wiped(cells: Uint8Array, x: number, y: number, rx: number, ry: number): number {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if ((((c + .5) / COLS - x) / rx) ** 2 + (((r + .5) / ROWS - y) / ry) ** 2 < 1) cells[r * COLS + c] = 1;
  }
  return cells.reduce((a, b) => a + b, 0) / cells.length;
}
