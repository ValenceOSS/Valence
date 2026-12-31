import { useEffect, useRef, useState } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import { chartStyles } from "@ValenceLabs/graphs/components/Chart/chartStyles";
import { heightAlong } from "@ValenceLabs/graphs/components/DitherSparkline/heightAlong";
import { paintDitherArea } from "@ValenceLabs/graphs/components/DitherSparkline/paintDitherArea";
import { rgbOf } from "@ValenceLabs/graphs/components/DitherSparkline/rgbOf";
import { TONE_COLOURS } from "@ValenceLabs/graphs/components/DitherSparkline/TONE_COLOURS";
import type { DitherSparklineProps } from "@ValenceLabs/graphs/components/DitherSparkline/DitherSparkline.types";

const SQUARE_PX = 3;

const pathOf = (points: readonly number[], max: number): string =>
  points
    .map((_, at) => {
      const across = points.length <= 1 ? 0 : at / (points.length - 1);

      return `${at === 0 ? "M" : "L"}${(across * 100).toFixed(2)} ${(heightAlong(points, max, across) * 100).toFixed(2)}`;
    })
    .join(" ");

/**
 * A line of how a reading has moved lately, filling the width it is given, with the space beneath
 * it filled in small squares of its colour that crowd under the line and thin out towards the
 * bottom, the dithered texture Valence's pages open on. A second line, such as what went out beside
 * what came in, can run over it without a fill of its own. Pointing along it marks the reading
 * under the pointer with a rule and a dot.
 *
 * @param label - What the line shows, read out in place of the picture.
 * @param points - The readings, oldest first.
 * @param max - The reading that reaches the top, or the highest of them when not given.
 * @param tone - The colour of the line and its squares.
 * @param secondPoints - Readings for a second line drawn over the first.
 * @param secondTone - The colour of the second line.
 * @param className - Where the caller places and sizes it.
 */
const DitherSparkline = ({
  label,
  points,
  max,
  tone = "accent",
  secondPoints,
  secondTone = "success",
  className,
}: DitherSparklineProps) => {
  const surface = useRef<HTMLCanvasElement>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const top = max ?? Math.max(1, ...points, ...(secondPoints ?? []));

  useEffect(() => {
    const canvas = surface.current;
    const context = canvas?.getContext("2d");

    if (canvas === null || context === null || context === undefined) {
      return undefined;
    }

    const paint = () => {
      const colour = rgbOf(getComputedStyle(canvas).color);
      const across = Math.max(1, Math.ceil(canvas.clientWidth / SQUARE_PX));
      const down = Math.max(1, Math.ceil(canvas.clientHeight / SQUARE_PX));

      if (colour === null) {
        return;
      }

      canvas.width = across;
      canvas.height = down;

      const image = context.createImageData(across, down);

      paintDitherArea(image, (at) => heightAlong(points, top, at), colour);
      context.putImageData(image, 0, 0);
    };

    const watcher = new ResizeObserver(paint);

    watcher.observe(canvas);
    paint();

    return () => {
      watcher.disconnect();
    };
  }, [points, top]);

  const last = points.length - 1;
  const pointedAcross = pointed === null || last <= 0 ? null : pointed / last;

  return (
    <div
      className={cn(chartStyles({ tone }), "h-12 overflow-hidden", className)}
      data-tone={tone}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();

        setPointed(
          box.width <= 0 || last <= 0
            ? null
            : Math.round(Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1) * last),
        );
      }}
      onPointerLeave={() => {
        setPointed(null);
      }}
    >
      <canvas
        ref={surface}
        aria-hidden
        className="absolute inset-0 size-full [image-rendering:pixelated]"
      />
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label={label}
      >
        <path
          d={pathOf(points, top)}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {secondPoints === undefined || secondPoints.length < 2 ? null : (
          <path
            d={pathOf(secondPoints, top)}
            fill="none"
            style={{ stroke: TONE_COLOURS[secondTone] }}
            strokeWidth={1.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {pointedAcross === null ? null : (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-text/70"
            style={{ left: `${(pointedAcross * 100).toString()}%` }}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full border-2 border-current bg-text"
            style={{
              left: `${(pointedAcross * 100).toString()}%`,
              top: `${(heightAlong(points, top, pointedAcross) * 100).toString()}%`,
            }}
          />
        </>
      )}
    </div>
  );
};

DitherSparkline.displayName = "DitherSparkline";

export { DitherSparkline };
