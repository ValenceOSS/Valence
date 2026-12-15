import { useEffect, useRef } from 'react';
import { cn } from '@ValenceUI/cn';
import type { GrainArtProps } from './GrainArt.types';

const GRAIN = 22;

type Colour = readonly [number, number, number];

const RAMP: readonly Colour[] = [
  [240, 241, 245],
  [160, 176, 246],
  [71, 108, 248],
  [59, 95, 230],
  [30, 44, 120],
  [10, 10, 10],
];

const colourAt = (along: number): Colour => {
  const scaled = Math.min(1, Math.max(0, along)) * (RAMP.length - 1);
  const lower = Math.min(RAMP.length - 2, Math.floor(scaled));
  const part = scaled - lower;
  const from = RAMP[lower] ?? [0, 0, 0];
  const to = RAMP[lower + 1] ?? from;

  return [
    from[0] + (to[0] - from[0]) * part,
    from[1] + (to[1] - from[1]) * part,
    from[2] + (to[2] - from[2]) * part,
  ];
};

/**
 * A still picture of soft light coloured through Valence's ramp from white through its blues to
 * black, under a fine grain: broad, soft washes of its blues, from pale to navy, with no lines in them, chosen and placed by the
 * seed it is given, so that the same seed always draws the same picture and different seeds draw
 * different ones.
 *
 * @param seed - What decides the layout, such as a release's version.
 * @param className - Extra classes for the caller's own layout.
 */
const GrainArt = ({ seed, className }: GrainArtProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d') ?? null;

    if (canvas === null || context === null) {
      return undefined;
    }

    const draw = () => {
      const width = Math.max(1, Math.round(canvas.clientWidth));
      const height = Math.max(1, Math.round(canvas.clientHeight));
      let state = [...seed].reduce(
        (sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619) >>> 0,
        2166136261,
      );
      const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let mixed = Math.imul(state ^ (state >>> 15), state | 1);

        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
      };

      canvas.width = width;
      canvas.height = height;

      const phase = next() * Math.PI * 2;
      const first = { x: 0.15 + next() * 0.7, y: 0.15 + next() * 0.7 };
      const angle = next() * Math.PI;
      const image = context.createImageData(width, height);
      const { data } = image;

      const lean = { x: Math.cos(angle), y: Math.sin(angle) };
      const fieldAt = (u: number, v: number): number => {
        const broad = u * lean.x + v * lean.y;
        const swell =
          0.22 * Math.sin(u * 1.4 + phase) * Math.cos(v * 1.2 + phase * 0.6) +
          0.12 * Math.sin((u + v) * 2.1 + phase * 1.4);

        return Math.min(0.8, Math.max(0.2, 0.3 + broad * 0.3 + swell * 0.8 + first.y * 0.1));
      };

      for (let y = 0; y < height; y += 1) {
        const v = y / height;

        for (let x = 0; x < width; x += 1) {
          const field = fieldAt(x / width, v);
          const [red, green, blue] = colourAt(field);
          const noise = (Math.random() - 0.5) * GRAIN;
          const at = (y * width + x) * 4;

          data[at] = red + noise;
          data[at + 1] = green + noise;
          data[at + 2] = blue + noise;
          data[at + 3] = 255;
        }
      }

      context.putImageData(image, 0, 0);
    };

    draw();
    const watcher = new ResizeObserver(draw);

    watcher.observe(canvas);

    return () => {
      watcher.disconnect();
    };
  }, [seed]);

  return <canvas ref={canvasRef} aria-hidden className={cn('block size-full', className)} />;
};

GrainArt.displayName = 'GrainArt';

export { GrainArt };
