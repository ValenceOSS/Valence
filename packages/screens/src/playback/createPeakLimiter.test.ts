import { CEILING, createPeakLimiter } from '@ValenceScreens/playback/createPeakLimiter';

const RATE = 48_000;

const LOOKAHEAD = 240;

const sine = (hertz: number, amplitude: number, seconds: number) =>
  Float32Array.from(
    { length: Math.round(seconds * RATE) },
    (_, index) => amplitude * Math.sin((2 * Math.PI * hertz * index) / RATE),
  );

const steady = (value: number, frames: number) => new Float32Array(frames).fill(value);

const limited = (signal: Float32Array, drive: number) => {
  const limit = createPeakLimiter(RATE);
  const left = signal.slice();
  const right = signal.slice();

  for (let start = 0; start < signal.length; start += 128) {
    limit(left.subarray(start, start + 128), right.subarray(start, start + 128), drive);
  }

  return left;
};

const gainsOver = (signal: Float32Array, out: Float32Array, from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => from + index)
    .filter((frame) => Math.abs(signal[frame - LOOKAHEAD] ?? 0) > 0.1)
    .map((frame) => (out[frame] ?? 0) / (signal[frame - LOOKAHEAD] ?? 1));

describe('createPeakLimiter', () => {
  it('passes quiet sound through untouched, five milliseconds late', () => {
    const signal = sine(440, 0.5, 0.05);
    const out = limited(signal, 1);

    expect(out.slice(0, LOOKAHEAD).every((sample) => sample === 0)).toBe(true);
    expect(out[LOOKAHEAD + 100]).toBeCloseTo(signal[100] ?? 0, 6);
  });

  it('drives the sound louder by as much as it is told', () => {
    const out = limited(steady(0.2, 1024), 2);

    expect(out[1000]).toBeCloseTo(0.4, 6);
  });

  it('leaves full-scale sound untouched where nothing is boosted', () => {
    const signal = sine(1000, 1, 0.1);
    const out = limited(signal, 1);

    expect(out[LOOKAHEAD + 1000]).toBe(signal[1000]);
    expect(Math.max(...out.map(Math.abs))).toBeCloseTo(1, 6);
  });

  it('keeps sound folded past full scale from clipping where nothing is boosted', () => {
    const out = limited(sine(1000, 1.5, 0.1), 1);

    expect(Math.max(...out.map(Math.abs))).toBeLessThanOrEqual(1 + 1e-6);
  });

  it('never lets a boosted peak past the ceiling', () => {
    const out = limited(sine(1000, 0.99, 0.2), 4);

    expect(Math.max(...out.map(Math.abs))).toBeLessThanOrEqual(CEILING + 1e-6);
  });

  it('starts turning down before a sudden peak arrives, rather than clipping its front', () => {
    const signal = new Float32Array(2048).fill(0.1);

    signal.fill(0.9, 1024);

    const out = limited(signal, 2);

    expect(out[1024 + LOOKAHEAD - 1]).toBeLessThan(0.2);
    expect(out[1024 + LOOKAHEAD]).toBeLessThanOrEqual(CEILING + 1e-6);
    expect(out[1024 + LOOKAHEAD]).toBeGreaterThan(CEILING - 0.01);
  });

  it('holds one gain through loud bass, rather than pumping with every wave', () => {
    const signal = sine(40, 0.9, 0.5);
    const out = limited(signal, 3);
    const gains = gainsOver(signal, out, RATE * 0.1, RATE * 0.5);

    expect(Math.max(...gains) - Math.min(...gains)).toBeLessThan(0.001);
  });

  it('eases back up over a quarter of a second once a loud moment has passed', () => {
    const signal = new Float32Array(RATE * 2).fill(0.1);

    signal.fill(0.9, 0, RATE / 10);

    const out = limited(signal, 2);
    const justAfter = RATE / 10 + LOOKAHEAD + RATE / 20;

    expect(out[justAfter]).toBeLessThan(0.15);
    expect(out[RATE * 2 - 1]).toBeCloseTo(0.2, 2);
  });
});
