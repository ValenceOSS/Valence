import { cn } from "@ValenceUI/cn";
import type { PhoneShotProps } from "@ValenceLanding/components/HomePage/components/PhoneShot/PhoneShot.types";

const FRAME = "/devices/iphone-silver.png";

const SHADOW = "drop-shadow-[0_24px_48px_color-mix(in_oklab,black_45%,transparent)]";

const EASE =
  "motion-safe:delay-[700ms] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]";

/**
 * The phone app in a silver iPhone, rising into place a moment after the Mac app.
 *
 * @param isShown - Whether it has risen into place.
 * @param screen - The picture of the phone's screen, or of the whole phone where it is not framed.
 * @param isFramed - Whether the picture is drawn inside the iPhone, rather than being a phone already.
 * @param className - Where the caller places it.
 */
const PhoneShot = ({ isShown, screen, isFramed = true, className }: PhoneShotProps) => (
  <div
    aria-hidden
    className={cn(
      "relative motion-safe:transition-[opacity,translate]",
      isFramed ? "aspect-[448/916]" : "aspect-[1034/2181]",
      EASE,
      isShown
        ? "translate-y-0 opacity-100"
        : "translate-y-6 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100",
      className,
    )}
  >
    {isFramed ? (
      <>
        <img
          src={screen}
          alt=""
          draggable={false}
          className="absolute start-[5.357%] top-[2.293%] h-[95.414%] w-[89.732%] rounded-[11%/5.2%] object-cover select-none"
        />
        <img
          src={FRAME}
          alt=""
          width={448}
          height={916}
          draggable={false}
          className={cn("pointer-events-none absolute inset-0 size-full select-none", SHADOW)}
        />
      </>
    ) : (
      <div className={cn("absolute inset-0", SHADOW)}>
        <img
          src={screen}
          alt=""
          width={1034}
          height={2181}
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full select-none [clip-path:inset(0.6%_round_18%/8.6%)]"
        />
        <div className="pointer-events-none absolute inset-[0.6%] rounded-[18%/8.6%] border border-[color-mix(in_oklab,var(--color-on-scrim)_6%,transparent)]" />
      </div>
    )}
  </div>
);

PhoneShot.displayName = "PhoneShot";

export { PhoneShot };
