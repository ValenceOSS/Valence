import { useEffect, useRef } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import { landCover, leaveCover, useCoverFlight } from "@ValenceScreens/music/coverFlight";
import type { CoverLandingProps } from "@ValenceScreens/components/CoverLanding/CoverLanding.types";

/**
 * Where a page draws a cover that may be flying to it: the flight is told where it is, frame by
 * frame while the page settles, and the cover here stays hidden until the flight has landed, so
 * the one flying becomes the one drawn.
 *
 * @param names - The names the cover is taken under here.
 * @param isFinal - Whether the cover lands here for good, rather than waiting here while the page
 *   is read.
 * @param children - The cover, where it is known.
 * @param className - Its size and anything else the caller's layout needs.
 */
const CoverLanding = ({ names, isFinal = false, children, className }: CoverLandingProps) => {
  const place = useRef<HTMLSpanElement>(null);
  const flight = useCoverFlight();
  const isAboard = flight !== null && names.some((name) => flight.names.has(name));
  const said = names.join("\n");

  useEffect(() => {
    if (!isAboard) {
      return undefined;
    }

    const taken = said.split("\n");
    let frame = 0;

    const measure = () => {
      if (place.current !== null) {
        landCover(taken, place.current, isFinal);
      }

      frame = requestAnimationFrame(measure);
    };

    measure();

    return () => {
      cancelAnimationFrame(frame);
      leaveCover(taken);
    };
  }, [isAboard, said, isFinal]);

  return (
    <span ref={place} className={cn("block", isAboard && "invisible", className)}>
      {children}
    </span>
  );
};

CoverLanding.displayName = "CoverLanding";

export { CoverLanding };
