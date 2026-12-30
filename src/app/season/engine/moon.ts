/** The real moon of the date: how much of it is lit, when it is up and which way its light side points. */

const RAD = Math.PI / 180, DAY = 86_400_000, J2000 = Date.UTC(2000, 0, 1, 12);
/** The hours between which the sun is up in Lagos, all year within half an hour. The moon takes the same road through the sky, only later. */
const RISE = 6.1, SET = 18.4;

/** How far the moon has gone ahead of the sun, in degrees: 0 is new, 90 the first quarter, 180 full, 270 the last quarter. Good to about a degree, which is two hours. */
export function moonTurn(now: Date): number {
  const d = (now.getTime() - J2000) / DAY, D = (297.85 + 12.19074912 * d) * RAD, sun = (357.529 + .98560028 * d) * RAD, m = (134.963 + 13.06499295 * d) * RAD;
  const turn = D / RAD + 6.289 * Math.sin(m) - 2.1 * Math.sin(sun) + 1.274 * Math.sin(2 * D - m) + .658 * Math.sin(2 * D) + .214 * Math.sin(2 * m) + .11 * Math.sin(D);
  return (turn % 360 + 360) % 360;
}

/** The part of the disc that is lit, 0 to 1. */
export const litPart = (turn: number): number => (1 - Math.cos(turn * RAD)) / 2;

/** The hour at which the sun stands where the moon does now. */
export const asSun = (hour: number, turn: number): number => ((hour - turn / 15) % 24 + 24) % 24;

/** Where the moon is on its way over: `arc` from -90 at rising through 0 at its highest to 90 at setting, `climb` its height from 0 to 1. Null while it is down, or too new to see. */
export function moonUp(hour: number, turn: number): { arc: number; climb: number } | null {
  const at = (asSun(hour, turn) - RISE) / (SET - RISE);
  return at <= 0 || at >= 1 || litPart(turn) < .008 ? null : { arc: (at - .5) * 180, climb: Math.sin(at * Math.PI) };
}

/**
 * For the shaders. uTurn: the way the moon is travelling on the screen (x, y down), +1 while it grows and -1 while it wanes, and the cosine of its turn.
 * The edge that leads is the right-hand one of the photograph, so near the equator the crescent lies on its back, as it does over Lagos.
 */
export const MOON_GLSL = `
vec2 moonFace(vec2 q,vec4 turn){ return vec2(dot(q,turn.xy),dot(q,vec2(-turn.y,turn.x))); }
float moonLit(vec2 f,vec4 turn){ float half_=sqrt(max(1.-f.y*f.y,0.)), soft=.012+.075*sqrt(max(1.-turn.w*turn.w,0.)); return smoothstep(-soft,soft,f.x*turn.z-half_*turn.w); }
`;
/** `west`: the direction of travel on the screen. */
export const turnUniform = (west: readonly [number, number], turn: number): [number, number, number, number] => [west[0], west[1], turn < 180 ? 1 : -1, Math.cos(turn * RAD)];

/** A CSS mask that leaves the lit part of a photograph of the full moon. */
export function moonMask(turn: number): string {
  const cos = Math.cos(turn * RAD), path = `M0-1A1 1 0 0 1 0 1A${Math.abs(cos).toFixed(3)} 1 0 0 ${cos > 0 ? 0 : 1} 0-1`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-1 -1 2 2'><filter id='s'><feGaussianBlur stdDeviation='.025'/></filter><path d='${path}' transform='scale(${turn < 180 ? 1 : -1},1)' filter='url(#s)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
