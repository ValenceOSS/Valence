import { useEffect, useRef } from "react";
import { readRootScale } from "@ValenceLabs/core/functions/readRootScale";
import { useMatchesMedia } from "@ValenceLabs/core/functions/useMatchesMedia";
import { cn } from "@ValenceLabs/core/functions/cn";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { paintDither } from "@ValenceLabs/core/components/DitherGradient/paintDither";
import type { DitherGradientProps } from "@ValenceLabs/core/components/DitherGradient/DitherGradient.types";

const SQUARE_PX = 4;

const DRAWS_EVERY_MS = 1000 / 12;

const WORD_WEIGHT = 700;

const WORD_FILLS = 0.98;

const WORD_STOPS = DITHER_STOPS.slice(1).toReversed();

type Lettering = { font: string; x: number; y: number };

/**
 * Valence's blues as a dithered gradient filling whatever holds it, dark at the top left and light
 * at the bottom right, drawn in squares large enough to see, or, given a word, cut to that word in
 * capitals set as large as the space allows and sitting at its top, running light to dark without
 * the darkest blue so every letter stands off the page. It fades in when asked to show,
 * and drifts slowly for as long as it is in sight, unless whoever is reading asked for stillness,
 * who sees it still and at once. The drift is slow enough to be drawn a dozen times a second, which
 * leaves the computer free for everything else.
 *
 * @param isShown - Whether it has faded in.
 * @param word - The word to cut the gradient to, or nothing to fill the whole space.
 * @param stops - Colours to run through in place of Valence's blues.
 * @param isFrozen - Whether it holds still rather than drifting.
 * @param isFromTop - Whether it spreads down and out from the top centre rather than corner to corner.
 * @param className - Where the caller places it.
 */
const DitherGradient = ({
  isShown,
  word,
  stops,
  isFrozen = false,
  isFromTop = false,
  className,
}: DitherGradientProps) => {
  const isStill = useMatchesMedia("(prefers-reduced-motion: reduce)") || isFrozen;
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    const context = canvas?.getContext("2d");

    if (canvas === null || context === null || context === undefined) {
      return undefined;
    }

    const squares = word === undefined ? null : document.createElement("canvas");
    const squaresContext = squares?.getContext("2d") ?? null;
    const text = word?.toLocaleUpperCase() ?? "";
    let image: ImageData | null = null;
    let lettering: Lettering | null = null;
    let frame = 0;
    let isGone = false;
    let drawnAt = 0;
    const startedAt = performance.now();

    const paint = (now: number) => {
      if (image === null) {
        return;
      }

      paintDither(
        image,
        isStill ? 0 : (now - startedAt) / 1000,
        stops ?? (squares === null ? DITHER_STOPS : WORD_STOPS),
        isFromTop,
      );

      if (squares === null || squaresContext === null || lettering === null) {
        context.putImageData(image, 0, 0);

        return;
      }

      squaresContext.putImageData(image, 0, 0);
      context.globalCompositeOperation = "copy";
      context.imageSmoothingEnabled = false;
      context.drawImage(squares, 0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = "destination-in";
      context.font = lettering.font;
      context.fillText(text, lettering.x, lettering.y);
      context.globalCompositeOperation = "source-over";
    };

    const letter = () => {
      const family = getComputedStyle(canvas).fontFamily;

      context.font = `${WORD_WEIGHT.toString()} 100px ${family}`;

      const measured = context.measureText(text);
      const wide = measured.actualBoundingBoxLeft + measured.actualBoundingBoxRight;
      const tall = measured.actualBoundingBoxAscent + measured.actualBoundingBoxDescent;

      if (wide <= 0 || tall <= 0) {
        lettering = null;

        return;
      }

      const scale = Math.min((canvas.width * WORD_FILLS) / wide, canvas.height / tall);

      lettering = {
        font: `${WORD_WEIGHT.toString()} ${(100 * scale).toString()}px ${family}`,
        x: (canvas.width - wide * scale) / 2 + measured.actualBoundingBoxLeft * scale,
        y: measured.actualBoundingBoxAscent * scale,
      };
    };

    const size = () => {
      const square = SQUARE_PX * readRootScale();
      const across = Math.max(1, Math.ceil(canvas.clientWidth / square));
      const down = Math.max(1, Math.ceil(canvas.clientHeight / square));

      if (squares === null) {
        if (image?.width === across && image.height === down) {
          return;
        }

        canvas.width = across;
        canvas.height = down;
      } else {
        const density = window.devicePixelRatio;

        canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
        squares.width = across;
        squares.height = down;
        letter();
      }

      image = context.createImageData(across, down);
      paint(performance.now());
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);

      if (now - drawnAt >= DRAWS_EVERY_MS) {
        drawnAt = now;
        paint(now);
      }
    };

    const sight = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame);

      if (!isGone && entries.at(-1)?.isIntersecting === true) {
        frame = requestAnimationFrame(draw);
      }
    });

    const watcher = new ResizeObserver(size);
    watcher.observe(canvas);
    size();

    if (squares !== null) {
      void document.fonts.ready.then(() => {
        if (!isGone) {
          size();
        }
      });
    }

    if (!isStill) {
      sight.observe(canvas);
    }

    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sight.disconnect();
    };
  }, [isFromTop, isStill, stops, word]);

  return (
    <canvas
      ref={surface}
      aria-hidden
      className={cn(
        "block size-full",
        word === undefined ? "[image-rendering:pixelated]" : "",
        isStill
          ? ""
          : "transition-opacity delay-[450ms] duration-[900ms] ease-[cubic-bezier(0.23,1,0.32,1)]",
        isShown || isStill ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
};

DitherGradient.displayName = "DitherGradient";

export { DitherGradient };
