import { MOON_GLSL, turnUniform } from './moon';
import { GL, Picture, Program, loadPicture } from './gl';

/** Where the sun and the moon stand: x across the window (0 to 1) and height over the sea in degrees. */
export interface Heavens { sun: { x: number; alt: number }; moon: { x: number; alt: number; /** How far over it is, -90 to 90, and how far from new, in degrees. */ arc: number; turn: number } }

const COLS = 56, ROWS = 48;

/* One grid over the window. For each corner the light scattered towards the eye is summed along the line of sight:
   air scatters blue, haze scatters everything, ozone takes the green out of dusk. The colours of the day follow from that. */
const VERTEX = `
in vec2 p;
uniform vec2 view; uniform float sea; uniform vec2 sun, moon;
out vec2 uv; out vec3 air, haze; flat out vec3 sunT, moonT;
const float R0 = 6371e3, R1 = 6471e3;
const vec3 BR = vec3(5.5e-6, 13.0e-6, 22.4e-6), BO = vec3(.65e-6, 1.88e-6, .085e-6);
const float BM = 9e-6;
vec3 dir(vec2 a) { return vec3(sin(a.x) * cos(a.y), sin(a.y), cos(a.x) * cos(a.y)); }
float top(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r, q = b * b - c; return q < 0. ? -1. : -b + sqrt(q); }
vec3 dens(float h) { return vec3(exp(-h / 8e3), exp(-h / 1.2e3), max(0., 1. - abs(h - 25e3) / 15e3)); }
vec3 depth(vec3 o, vec3 d, int n) {
  float l = top(o, d, R1) / float(n); vec3 s = vec3(0.);
  for (int i = 0; i < n; i++) { vec3 q = o + d * l * (float(i) + .5); s += dens(max(0., length(q) - R0)) * l; }
  return s;
}
vec3 through(vec3 t) { return exp(-(BR * t.x + BM * 1.1 * t.y + BO * t.z)); }
void main() {
  uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.);
  vec3 o = vec3(0., R0 + 60., 0.), s = dir(sun);
  vec3 d = dir(vec2((p.x - .5) * view.x, max(.002, abs(p.y - sea) * view.y)));
  float l = top(o, d, R1) / 20.; vec3 sum = vec3(0.);
  air = vec3(0.); haze = vec3(0.);
  for (int i = 0; i < 20; i++) {
    vec3 q = o + d * l * (float(i) + .5); vec3 n = dens(length(q) - R0) * l;
    float b = dot(q, s), miss = sqrt(max(0., dot(q, q) - b * b));
    // The planet's shadow climbs through the air after sunset.
    float lit = b > 0. ? 1. : smoothstep(R0 - 14e3, R0 + 14e3, miss);
    vec3 t = through(sum + n * .5 + depth(q, s, 6)) * lit;
    air += t * n.x; haze += t * n.y; sum += n;
  }
  air *= BR; haze *= BM;
  sunT = through(depth(o, dir(vec2(sun.x, max(sun.y, .012))), 24));
  moonT = through(depth(o, dir(vec2(moon.x, max(moon.y, .03))), 24));
}`;

const FRAGMENT = `
in vec2 uv; in vec3 air, haze; flat in vec3 sunT, moonT;
uniform vec2 view; uniform float sea, time, flare, hasMoon; uniform vec2 sun, moon; uniform vec4 turn; uniform sampler2D face;
out vec4 color;${MOON_GLSL}
const float SIZE = .078;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
float cover(vec2 p) { return smoothstep(.47, .8, fbm(p + .55 * vec2(fbm(p * .7 + 3.1), fbm(p * .7 - 5.7)))); }
/** The far shore: x is its height, y tells one building from the next. */
float block(float x, float w, float k) { float h = hash(vec2(floor(x / w), k)); return step(.25, h) * step(.06, fract(x / w)) * (.12 + .88 * h * h * h * h); }
vec2 shore(float x) {
  float g = smoothstep(.34, .78, noise(vec2(x * 3.2 + 9., 2.)));
  float tall = max(max(block(x, .0135, 4.) * .056, block(x + .3, .0082, 9.) * .040), block(x + .7, .021, 6.) * .024);
  float mast = step(.93, hash(vec2(floor(x / .0135), 4.))) * step(abs(fract(x / .0135) - .5), .045) * .016;
  return vec2(.004 + .004 * noise(vec2(x * 22., 8.)) + .002 * noise(vec2(x * 90., 3.)) + g * (tall + mast), floor(x / .0135));
}
void main() {
  float up = uv.y - sea, water = step(up, 0.), low = degrees(sun.y);
  vec2 a = vec2((uv.x - .5) * view.x, abs(up) * view.y);
  float away = 0.;
  if (water > .5) {
    away = 1. / (1. + 60. * abs(up));                    // 1 at the horizon, small at the near edge
    float z = 1. / (abs(up) + .011);                     // how far out this bit of water is
    vec2 w = vec2(a.x * z * 1.5, z * 1.25);
    float swell = noise(w * .55 + vec2(time * .10, time * .35)) - .5, chop = noise(w * vec2(1.3, 2.6) + vec2(-time * .22, time * .8)) - .5, fine = noise(w * vec2(3.1, 6.2) + vec2(time * .4, time * 1.3)) - .5;
    float n = swell * .5 + chop * .36 + fine * .26;
    a.x += (chop * .030 + fine * .022) * (1. - away);
    a.y += (abs(n) * .34 + n * .06) * (1. - .86 * away);
    a.y = abs(a.y);
  }
  float night = smoothstep(-4., -13., low), dusk = smoothstep(9., 0., low) * smoothstep(-12., -2., low);
  float ex = low > 0. ? mix(1.6, 1.12, smoothstep(0., 14., low)) : mix(1.6, 30., pow(smoothstep(0., -13., low), .8));
  vec3 d = vec3(sin(a.x) * cos(a.y), sin(a.y), cos(a.x) * cos(a.y)), s = vec3(sin(sun.x) * cos(sun.y), sin(sun.y), cos(sun.x) * cos(sun.y));
  float mu = dot(d, s), g = .76;
  float pr = .0597 * (1. + mu * mu), pm = .1194 * (1. - g * g) * (1. + mu * mu) / ((2. + g * g) * pow(1. + g * g - 2. * g * mu, 1.5));
  float day = smoothstep(3., 17., low), warm = 1. - smoothstep(5., 15., low);
  // One bounce is not enough light for a clear noon or a blue hour, so the rest is added as an even blue.
  vec3 sky = 24. * ex * (air * pr + haze * pm * mix(.34, .8, day) * mix(vec3(1.), vec3(1., .74, .46), warm * smoothstep(-1., 3., low)));
  sky += vec3(.05, .13, .27) * day * (.55 + .45 * a.y / view.y) + vec3(.045, .115, .30) * smoothstep(4., -5., low) * smoothstep(-20., -7., low) * (.6 + .9 * a.y / view.y);
  sky += night * (vec3(.028, .068, .185) + vec3(.030, .046, .080) * exp(-a.y * 6.) + vec3(.070, .042, .020) * exp(-a.y * 24.));

  sky *= mix(vec3(1.), vec3(1.06, .80, .50), smoothstep(16., 9., low) * smoothstep(-2., 5., low) * (.25 + .75 * pow(max(mu, 0.), 5.)));

  // stars
  vec2 cell = a * 95.; vec2 id = floor(cell); float pick = hash(id);
  float star = step(.955, pick) * smoothstep(.22, .0, length(fract(cell) - .3 - .4 * vec2(hash(id + 7.), hash(id + 13.)))) * (.35 + 2.6 * pow(hash(id + 3.), 6.));
  star *= mix(1., smoothstep(.97, 1., length((a - moon) / SIZE)), hasMoon); // the dark part of the moon hides them too
  sky += night * smoothstep(.02, .16, a.y) * star * (.75 + .25 * sin(time * (1. + 3. * pick) + pick * 90.)) * vec3(.85, .92, 1.);

  // clouds: a flat layer seen from below, lit by whatever is up
  vec2 c = vec2(sin(a.x), cos(a.x)) * (1. / (a.y + .10)) * .34 + vec2(time * .006, 0.);
  float body = cover(c), thick = body * smoothstep(.015, .10, a.y);
  float shade = clamp(.5 + 1.6 * (body - cover(c + vec2(sun.x - a.x, .35) * .10)), 0., 1.3);

  // the sun: a white-hot disc by day, flattened and red through the thick air at the horizon
  vec2 q = (a - sun) / (SIZE * mix(1., .66, day)); q.y *= 1. + .16 * smoothstep(5., 0., low);
  float r = length(q), px = fwidth(r) + .004, out_ = mix(smoothstep(1. + px, 1. - px, r), exp(-r * r * 1.15), day) * (1. - .8 * thick);
  float limb = 1. - .55 * (1. - sqrt(max(0., 1. - r * r))), shows = smoothstep(-4.4, -2.4, low + 2.);
  vec3 tint = sunT / max(max(sunT.r, sunT.g), .001), gold = pow(sunT, vec3(1. + 1.1 * smoothstep(19., 6., low)));
  vec3 hot = mix(tint * vec3(4.2, 2.6, 2.), vec3(40., 36., 30.) * gold, day);
  float ang = atan(q.y, q.x), spikes = pow(abs(cos(ang * 3. + .4)), 46.) + .6 * pow(abs(cos(ang * 4. + 1.1)), 70.);
  float bloom = mix(.55, 2.6, day) / (1. + pow(r * .62, 2.5)) + mix(.10, .30, day) * exp(-r * .24) + day * .55 * spikes * exp(-r * .62) * smoothstep(.8, 1.6, r);
  vec3 glow = mix(tint * vec3(1., .82, .62), gold * mix(vec3(1.), vec3(1., .72, .36), warm), day) * bloom * (1. + flare) * shows * (1. - .45 * thick);

  // the moon, a photograph, lit as it is that night
  vec2 k = (a - moon) / SIZE; float rm = length(k), rise = smoothstep(-5., 1., degrees(moon.y)) * smoothstep(2., -3.5, low);
  vec2 on_ = moonFace(vec2(k.x, -k.y), turn); float part = (1. - turn.w) * .5;
  vec4 disc = texture(face, .5 + on_ * .5) * moonLit(on_, turn) * hasMoon * smoothstep(1., .97, rm) * rise * (1. - .32 * thick);
  vec3 cool = mix(vec3(1., .74, .48), vec3(.92, .96, 1.), smoothstep(1., 13., degrees(moon.y)));
  float ring = rise * mix(.35, 1., night) * part;

  vec3 lit = mix(vec3(.55) * sky + mix(tint * .75, gold * 1.5, day) * shade * smoothstep(-6., 1., low) * (.55 + .9 * pow(max(mu, 0.), 12.)), sky * .7 + cool * ring * (.07 + .42 * shade / (1. + rm * rm * .14)), night);
  sky = mix(sky, lit, thick * .82);
  sky += hot * limb * out_ * shows + glow;
  sky = sky * (1. - disc.a * mix(.35, 1., night)) + disc.rgb * disc.rgb * cool * mix(1.5, 2.6, night);
  sky += cool * ring * (.34 / (1. + rm * rm * .34) + .17 * exp(-rm * .2)) * vec3(.72, .86, 1.12) * step(0., 1.) * (1. - .8 * disc.a);

  // the shore, blue with distance by day and lit after dark
  vec2 land = shore(a.x); float on = smoothstep(land.x + .0016, land.x - .0006, a.y) * step(a.y, .09);
  vec3 far = mix(vec3(.030, .036, .050), sky, mix(.10, .52, day) * (1. - night * .6)) * mix(1., .8, dusk);
  vec2 win = vec2(a.x / .0030, a.y / .0044); float lamp = step(.74, hash(floor(win) + land.y)) * step(.2, fract(win.x)) * step(.25, fract(win.y)) * step(a.y, land.x - .002);
  far += smoothstep(1., -6., low) * lamp * vec3(1.5, .95, .45) * (.25 + .75 * hash(floor(win) + 5.));
  sky = mix(sky, far, on);

  if (water > .5) {
    float fresnel = mix(.34, .93, pow(away, .55));
    sky = sky * fresnel + (vec3(.004, .020, .030) + vec3(.02, .075, .095) * day) * (1. - fresnel);
  }
  vec3 o = 1. - exp(-sky);
  o = mix(o, o * o * (3. - 2. * o), mix(.28, .06, night));
  color = vec4(o + (hash(gl_FragCoord.xy + fract(time)) - .5) / 200., 1.);
}`;

/** The window of sky on the Home page. It throws where WebGL2 is missing, and the caller shows a plain one instead. */
export class Sky {
  /** Height of the horizon in the window and the degrees of sky above it. The page places its fallback by the same numbers. */
  static readonly SEA = .2;
  static readonly DEGREES = 28;
  private readonly gl: GL;
  private readonly program: Program;
  private readonly abort = new AbortController();
  private face?: Picture;

  constructor(private readonly canvas: HTMLCanvasElement, moon: string, onReady: () => void) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('No WebGL2');
    this.gl = gl;
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.program.verify();
    const points: number[] = [], index: number[] = [], wide = COLS + 1;
    for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) points.push(x / COLS, y / ROWS);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const i = y * wide + x; index.push(i, i + 1, i + wide, i + 1, i + wide + 1, i + wide); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(this.program.handle, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    loadPicture(gl, moon, this.abort.signal).then(face => { this.face = face; onReady(); }, () => undefined);
  }

  /** Sizes the drawing to its box, in real pixels up to a limit that a phone can fill thirty times a second. */
  resize(width: number, height: number, density: number): void {
    const scale = Math.min(density, 2, Math.sqrt(900_000 / Math.max(1, width * height)));
    this.canvas.width = Math.max(1, Math.round(width * scale));
    this.canvas.height = Math.max(1, Math.round(height * scale));
  }

  draw({ sun, moon }: Heavens, seconds: number, flare = 0): void {
    const { gl, canvas } = this, tall = Sky.DEGREES * Math.PI / 180 / (1 - Sky.SEA), wide = tall * canvas.width / canvas.height;
    const at = (b: { x: number; alt: number }): [number, number] => [(b.x - .5) * wide, b.alt * Math.PI / 180];
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (this.face) gl.bindTexture(gl.TEXTURE_2D, this.face.texture);
    this.program.use().v2('view', wide, tall).f('sea', Sky.SEA).v2('sun', ...at(sun)).v2('moon', ...at(moon)).v4('turn', turnUniform([Math.cos(moon.arc * Math.PI / 180), Math.sin(moon.arc * Math.PI / 180)], moon.turn)).f('time', seconds).f('flare', flare).f('hasMoon', this.face ? 1 : 0).i('face', 0);
    gl.drawElements(gl.TRIANGLES, COLS * ROWS * 6, gl.UNSIGNED_SHORT, 0);
  }

  destroy(): void {
    this.abort.abort();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
