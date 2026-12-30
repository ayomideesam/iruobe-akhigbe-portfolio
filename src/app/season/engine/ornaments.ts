/**
 * The 23 ornaments of the beaded tree, in the order they go up: one a day from 1 December. Each is the
 * ellipses (centre and radii) that cover it in tree.webp, 501 by 1080. tree-bare.webp is the same tree with the
 * tree's own glass beads in their place, so a day is the bare tree with the first few of these copied over.
 * An ornament that hangs in front of another goes up before it.
 */
type Ellipse = readonly [x: number, y: number, rx: number, ry: number];
export const ORNAMENTS: readonly (readonly Ellipse[])[] = [
  [[108, 937, 23.5, 33.5], [114, 897, 8, 9], [171, 945, 17, 16], [171, 924, 8, 8]], /* cowrie-4 */
  [[277.5, 583, 30, 30], [275, 547, 13, 10], [274, 528, 8.5, 10]], /* red-2 */
  [[181, 294, 24.5, 24.5], [180, 268, 10, 8], [179, 257, 7, 8]], /* gold-1 */
  [[461, 838, 10, 12], [461, 858, 9, 9], [465, 882, 16, 14], [467, 898, 20, 18], [471, 913, 25, 9], [471, 926, 7, 7], [482, 877, 19, 30]], /* bell-4 */
  [[106, 697, 20, 28.5], [114, 662, 8, 9]], /* cowrie-3 */
  [[305.5, 395, 25.5, 25.5], [305, 364, 11, 9], [305, 350, 7.5, 8]], /* red-1 */
  [[343, 842, 33, 33], [342, 803, 13, 10], [342, 788, 8.5, 9]], /* gold-5 */
  [[371, 602, 19.5, 29], [367, 567, 8, 9]], /* cowrie-2 */
  [[125, 526, 28, 28], [133, 494, 11, 8], [135, 481, 8, 9]], /* gold-3 */
  [[267, 749, 9, 10], [268, 770, 16, 14], [268, 787, 20, 18], [268, 802, 27, 9], [269, 815, 8, 8]], /* bell-3 */
  [[133, 450, 25, 25], [137, 421, 11, 8], [137, 409, 7, 7]], /* purple-1 */
  [[28, 837, 29, 29], [32, 803, 11, 9], [35, 791, 7, 7]], /* purple-5 */
  [[439, 717, 26, 26], [430, 684, 12, 9], [430, 669, 7, 8]], /* gold-4 */
  [[197, 363, 20, 31], [198, 335, 8, 9]], /* cowrie-1 */
  [[172, 753, 33, 33], [176, 712, 13, 10], [176, 697, 9, 9]], /* red-3 */
  [[198, 484, 8, 9], [197, 504, 14, 14], [197, 519, 18, 17], [197, 532, 25, 8], [197, 545, 7, 7]], /* bell-2 */
  [[364, 452, 24.5, 24.5], [358, 420, 10, 8], [353, 405, 8, 9], [381, 492, 14, 19]], /* gold-2 */
  [[421, 860, 28, 28], [416, 827, 12, 9], [414, 814, 8, 9]], /* purple-4 */
  [[77, 674, 26, 26], [82, 643, 12, 8], [83, 630, 7, 7]], /* purple-3 */
  [[243, 307, 8, 9], [243, 325, 14, 14], [243, 340, 17, 16], [243, 352, 24.5, 8], [243, 365, 7, 7]], /* bell-1 */
  [[57, 900, 33, 33], [60, 864, 13, 9], [63, 848, 9, 9]], /* gold-6 */
  [[410, 645, 28.5, 28.5], [407, 610, 14, 9], [404, 597, 8, 7]], /* purple-2 */
  [[295, 250, 22, 22], [292, 226, 11, 8], [289, 211, 8, 8]] /* purple-top */
];
const WIDTH = 501;

/** The newest ornament by itself, and where it goes: left, top, right and bottom as fractions of the tree. */
export interface Newest { source: HTMLCanvasElement; box: [number, number, number, number] }

/** The tree as it stood yesterday, and what goes up today. */
export function trimTree(full: ImageBitmap, bare: ImageBitmap, hung: number): { tree: HTMLCanvasElement; newest: Newest } {
  const tree = Object.assign(document.createElement('canvas'), { width: full.width, height: full.height }), k = full.width / WIDTH;
  const pen = tree.getContext('2d') as CanvasRenderingContext2D;
  pen.drawImage(bare, 0, 0);
  ORNAMENTS.slice(0, hung - 1).forEach(shape => cut(pen, full, shape, k, 0, 0));
  const shape = ORNAMENTS[hung - 1], edge = (way: 1 | -1, at: 0 | 1) => way * Math.max(...shape.map(e => way * (e[at] + way * e[at + 2])));
  const x = Math.max(0, Math.floor(edge(-1, 0) * k) - 1), y = Math.max(0, Math.floor(edge(-1, 1) * k) - 1), right = Math.min(full.width, Math.ceil(edge(1, 0) * k) + 1), bottom = Math.min(full.height, Math.ceil(edge(1, 1) * k) + 1);
  const source = Object.assign(document.createElement('canvas'), { width: right - x, height: bottom - y });
  cut(source.getContext('2d') as CanvasRenderingContext2D, full, shape, k, x, y);
  return { tree, newest: { source, box: [x / full.width, y / full.height, right / full.width, bottom / full.height] } };
}

function cut(pen: CanvasRenderingContext2D, full: ImageBitmap, shape: readonly Ellipse[], k: number, left: number, top: number): void {
  pen.save();
  pen.translate(-left, -top);
  pen.beginPath();
  for (const [x, y, rx, ry] of shape) { pen.moveTo((x + rx) * k, y * k); pen.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, Math.PI * 2); }
  pen.clip();
  pen.drawImage(full, 0, 0);
  pen.restore();
}
