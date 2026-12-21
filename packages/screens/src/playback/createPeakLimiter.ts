const CEILING = 10 ** (-1 / 20);

const LOOKAHEAD_SECONDS = 0.005;

const HOLD_SECONDS = 0.02;

const RELEASE_SECONDS = 0.25;

const UNTOUCHED = 1;

type PeakLimiter = (left: Float32Array, right: Float32Array, drive: number) => void;

/**
 * Makes a lookahead peak limiter for a stereo pair, which turns the sound down smoothly ahead of
 * any peak that would pass its ceiling, holds there long enough to ride out a bass wave, then eases
 * back, keeping boosted sound under −1 dBFS and sound at its own level under full scale only.
 *
 * @param sampleRate - The sample rate the limiter runs at.
 * @returns The limiter, which works on each block in place and delays the sound by its lookahead.
 */
const createPeakLimiter = (sampleRate: number): PeakLimiter => {
  const lookahead = Math.max(1, Math.round(LOOKAHEAD_SECONDS * sampleRate));
  const window = lookahead + Math.max(1, Math.round(HOLD_SECONDS * sampleRate));
  const release = 1 - Math.exp(-1 / (RELEASE_SECONDS * sampleRate));
  const delayedLeft = new Float32Array(lookahead);
  const delayedRight = new Float32Array(lookahead);
  const lowestCapacity = window + 1;
  const lowest = new Float64Array(lowestCapacity);
  const lowestAt = new Float64Array(lowestCapacity);
  const recent = new Float64Array(lookahead + 1).fill(UNTOUCHED);
  let lowestFront = 0;
  let lowestCount = 0;
  let recentSum = recent.length;
  let gain = UNTOUCHED;
  let at = 0;

  return (left, right, drive) => {
    const ceiling = drive > UNTOUCHED ? CEILING : UNTOUCHED;

    for (let frame = 0; frame < left.length; frame += 1) {
      const inLeft = (left[frame] ?? 0) * drive;
      const inRight = (right[frame] ?? 0) * drive;
      const peak = Math.max(Math.abs(inLeft), Math.abs(inRight));
      const allowed = peak > ceiling ? ceiling / peak : UNTOUCHED;

      while (
        lowestCount > 0 &&
        (lowest[(lowestFront + lowestCount - 1) % lowestCapacity] ?? 0) >= allowed
      ) {
        lowestCount -= 1;
      }

      lowest[(lowestFront + lowestCount) % lowestCapacity] = allowed;
      lowestAt[(lowestFront + lowestCount) % lowestCapacity] = at;
      lowestCount += 1;

      if ((lowestAt[lowestFront] ?? at) <= at - window) {
        lowestFront = (lowestFront + 1) % lowestCapacity;
        lowestCount -= 1;
      }

      const held = lowest[lowestFront] ?? UNTOUCHED;
      const slot = at % recent.length;

      recentSum += held - (recent[slot] ?? UNTOUCHED);
      recent[slot] = held;

      const target = recentSum / recent.length;

      gain = target < gain ? target : gain + (target - gain) * release;

      const delayed = at % lookahead;

      left[frame] = (delayedLeft[delayed] ?? 0) * gain;
      right[frame] = (delayedRight[delayed] ?? 0) * gain;
      delayedLeft[delayed] = inLeft;
      delayedRight[delayed] = inRight;
      at += 1;
    }
  };
};

export type { PeakLimiter };

export { createPeakLimiter, CEILING };
