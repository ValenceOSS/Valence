import { cn } from "@ValenceUI/cn";
import { webpSourcesOf } from "@ValenceLanding/webpSourcesOf";
import type { DesktopShotProps } from "@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot.types";

const SRC = "/desktop/home.png";

const FRAME = "/desktop/frame.png";

const EASE =
  "motion-safe:delay-[500ms] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]";

/**
 * The Mac app on frosted glass, rising into place: the picture of its home page, or a window with whatever is passed in drawn inside it.
 *
 * @param isShown - Whether it has risen into place.
 * @param className - Where the caller places it.
 * @param children - What to draw inside the window, in place of the picture of its home page.
 */
const DesktopShot = ({ isShown, className, children }: DesktopShotProps) => {
  const fade = cn(
    "motion-safe:transition-opacity",
    EASE,
    isShown ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
  );

  return (
    <div
      className={cn(
        "relative aspect-[2560/1600] motion-safe:transition-[translate]",
        EASE,
        isShown ? "translate-y-0" : "translate-y-4 motion-reduce:translate-y-0",
        className,
      )}
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 rounded-[1.1%/1.75%] backdrop-blur-2xl backdrop-saturate-150",
          fade,
        )}
      />
      {children === undefined ? (
        <img
          src={SRC}
          srcSet={webpSourcesOf(SRC, [800, 1600, 2560])}
          sizes="(min-width: 1024px) 58vw, 92vw"
          width={2560}
          height={1600}
          alt="The Valence app on a Mac, open on its home page"
          draggable={false}
          className={cn(
            "relative block size-full select-none drop-shadow-[0_24px_48px_color-mix(in_oklab,black_45%,transparent)]",
            fade,
          )}
        />
      ) : (
        <div className={cn("relative size-full", fade)}>
          <div className="absolute inset-[4.3125%_0.586%_0.9375%_0.586%] overflow-hidden rounded-[0.95%/1.6%]">
            {children}
          </div>
          <img
            src={FRAME}
            alt=""
            width={2560}
            height={1600}
            draggable={false}
            className="pointer-events-none absolute inset-0 size-full select-none"
          />
        </div>
      )}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[1.1%/1.75%] border border-[color-mix(in_oklab,var(--color-on-scrim)_6%,transparent)]",
          fade,
        )}
      />
    </div>
  );
};

DesktopShot.displayName = "DesktopShot";

export { DesktopShot };
