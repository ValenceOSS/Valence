import { useState } from "react";
import { cn } from "@ValenceUI/cn";
import { drawGrain } from "@ValenceUI/drawGrain";
import type { FilmGrainProps } from "@ValenceUI/FilmGrain.types";

/**
 * Film grain laid over whatever sits beneath it: one tile of noise, drawn once and repeated, mixed
 * into the colours below so it shows on light and vanishes on black.
 *
 * @param className - Extra classes for where the caller places it.
 */
const FilmGrain = ({ className }: FilmGrainProps) => {
  const [tile] = useState(drawGrain);

  return tile === null ? null : (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 bg-repeat opacity-[0.14] mix-blend-overlay",
        className,
      )}
      style={{ backgroundImage: `url(${tile})` }}
    />
  );
};

FilmGrain.displayName = "FilmGrain";

export { FilmGrain };
