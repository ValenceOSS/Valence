import { useEffect, useRef } from 'react';

type Stop = readonly [number, number, number];

const STOPS: readonly Stop[] = [
  [142, 160, 238],
  [74, 108, 247],
  [58, 86, 204],
  [30, 40, 92],
  [14, 16, 26],
];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const SQUARE = 4;
const STRENGTH = 0.2;

const paint = (image: ImageData, seconds: number) => {
  const { width, height, data } = image;
  const steps = STOPS.length - 1;
  for (let y = 0; y < height; y += 1) {
    const v = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x += 1) {
      const u = x / Math.max(1, width - 1);
      const wave = 0.07 * Math.sin(seconds * 0.6 + u * 3.1 + v * 2.3);
      const along = Math.min(1, Math.max(0, Math.hypot((u - 0.5) * 0.9, v) / 1.03 + wave));
      const scaled = along * steps;
      const lower = Math.min(steps - 1, Math.floor(scaled));
      const part = scaled - lower;
      const from = STOPS[lower] ?? STOPS[0] ?? [0, 0, 0];
      const to = STOPS[lower + 1] ?? from;
      const stop = part > ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16 ? to : from;
      const at = (y * width + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        const smooth = (from[c] ?? 0) + ((to[c] ?? 0) - (from[c] ?? 0)) * part;
        data[at + c] = smooth + ((stop[c] ?? 0) - smooth) * STRENGTH;
      }
      data[at + 3] = 255;
    }
  }
};

/** Valence's blues as the slowly drifting dithered gradient getvalence.app opens its pages on, spreading down from the top centre, still for anyone who asked for less motion. */
const Dither = ({ className }: { className?: string | undefined }) => {
  const surface = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = surface.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let image: ImageData | null = null;
    let frame = 0;
    const began = performance.now();
    const draw = (now: number) => {
      if (image === null) return;
      paint(image, still ? 0 : (now - began) / 1000);
      context.putImageData(image, 0, 0);
    };
    const size = () => {
      const across = Math.max(1, Math.ceil(canvas.clientWidth / SQUARE));
      const down = Math.max(1, Math.ceil(canvas.clientHeight / SQUARE));
      if (image?.width === across && image.height === down) return;
      canvas.width = across;
      canvas.height = down;
      image = context.createImageData(across, down);
      draw(performance.now());
    };
    const loop = (now: number) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    const watcher = new ResizeObserver(size);
    watcher.observe(canvas);
    size();
    if (!still) frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, []);
  return (
    <canvas
      ref={surface}
      aria-hidden="true"
      className={['site-dither', className].filter(Boolean).join(' ')}
    />
  );
};
Dither.displayName = 'Dither';

export { Dither };
