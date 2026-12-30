/**
 * How much of the drifting letters shows, 0 to 1. The hero on the lagoon has none, from its first frame on: the bells already spell the name there.
 * They take over as it scrolls away. `scene`: the lagoon is there or on its way. `scrolled`: in windows.
 */
export function lettersShown({ home, scene, scrolled }: { home: boolean; scene: boolean; scrolled: number }): number {
  if (!home || !scene) return 1;
  const k = Math.max(0, Math.min(1, scrolled * 1.6 - .6));
  return k * k * (3 - 2 * k);
}
