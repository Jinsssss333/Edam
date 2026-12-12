export type Cycle = 8 | 12;

function ease(value: number) {
  const u = Math.max(0, Math.min(1, value));
  return u * u * (3 - 2 * u);
}

export function angleAt(seconds: number, cycle: Cycle) {
  const phase = (seconds % cycle) / cycle;
  if (phase < 0.7) return 60 - 120 * ease(phase / 0.7);
  if (phase < 0.9) return -60;
  return -60 + 120 * ease((phase - 0.9) / 0.1);
}

export function coordinates(angle: number) {
  const rad = angle * Math.PI / 180;
  return { x: Math.sin(rad), y: 0, z: -Math.cos(rad) };
}

export const atLeft = (angle: number) => angle <= -45;

// A position function in audio-clock seconds. Switching mode does not seek the clip.
export function transition(from: number, moving: boolean, elapsed: number, cycle: Cycle) {
  if (elapsed < 0) return from + ((moving ? 60 : 0) - from) * ease(1 + elapsed / 0.8);
  return moving ? angleAt(elapsed, cycle) : 0;
}
