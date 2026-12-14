import { useEffect, useRef } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { cn } from '@ValenceUI/cn';
import { paintDither } from './paintDither';
import type { DitherGradientProps } from './DitherGradient.types';

const SQUARE_PX = 4;

/**
 * Valence's blues as a dithered gradient filling whatever holds it, dark at the top left and light
 * at the bottom right, drawn in squares large enough to see. It fades in when asked to show, and
 * drifts slowly for as long as it is on the page, unless whoever is reading asked for stillness, who
 * sees it still and at once.
 *
 * @param isShown - Whether it has faded in.
 * @param className - Where the caller places it.
 */
const DitherGradient = ({ isShown, className }: DitherGradientProps) => {
  const isStill = useReducedMotionConfig() === true;
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    const context = canvas?.getContext('2d');

    if (canvas === null || context === null || context === undefined) {
      return undefined;
    }

    let image: ImageData | null = null;
    let frame = 0;
    const startedAt = performance.now();

    const paint = (now: number) => {
      if (image !== null) {
        paintDither(image, isStill ? 0 : (now - startedAt) / 1000);
        context.putImageData(image, 0, 0);
      }
    };

    const size = () => {
      const width = Math.max(1, Math.ceil(canvas.clientWidth / SQUARE_PX));
      const height = Math.max(1, Math.ceil(canvas.clientHeight / SQUARE_PX));

      if (image?.width === width && image.height === height) {
        return;
      }

      canvas.width = width;
      canvas.height = height;
      image = context.createImageData(width, height);
      paint(performance.now());
    };

    const draw = (now: number) => {
      paint(now);
      frame = requestAnimationFrame(draw);
    };

    const watcher = new ResizeObserver(size);
    watcher.observe(canvas);
    size();

    if (!isStill) {
      frame = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [isStill]);

  return (
    <canvas
      ref={surface}
      aria-hidden
      className={cn(
        'block size-full [image-rendering:pixelated]',
        isStill
          ? ''
          : 'transition-opacity delay-[450ms] duration-[900ms] ease-[cubic-bezier(0.23,1,0.32,1)]',
        isShown || isStill ? 'opacity-100' : 'opacity-0',
        className,
      )}
    />
  );
};

DitherGradient.displayName = 'DitherGradient';

export { DitherGradient };
