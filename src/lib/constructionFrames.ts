// Keep the animation moving while the exact scroll frame is still decoding.
export function nearestLoadedFrame<T>(frames: readonly (T | null)[], requested: number): number | null {
  for (let distance = 0; distance < frames.length; distance++) {
    const before = requested - distance;
    const after = requested + distance;
    if (before >= 0 && frames[before] != null) return before;
    if (after < frames.length && frames[after] != null) return after;
  }
  return null;
}