/** What `inTime` rejects with, so a caller can tell "no answer yet" from "it failed". */
export class TooSlow extends Error {}

/** The same promise, except that it stops waiting after `ms`. The work itself may still finish later. */
export function inTime<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new TooSlow()), ms); });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}
