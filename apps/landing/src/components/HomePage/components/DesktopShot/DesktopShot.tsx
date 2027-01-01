import { cn } from "@ValenceLabs/core/functions/cn";
import { WindowFrame } from "@ValenceLanding/components/HomePage/components/DesktopShot/components/WindowFrame/WindowFrame";
import type { DesktopShotProps } from "@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot.types";

const SOURCES = [800, 1600, 2560]
  .map((width) => `/desktop/app-${width.toString()}.avif ${width.toString()}w`)
  .join(", ");

const EASE =
  "motion-safe:delay-[500ms] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]";

/**
 * The desktop app in its window, a Mac one on frosted glass unless told otherwise, rising into place: the picture of its home page, or a window with whatever is passed in drawn inside it.
 *
 * @param isShown - Whether it has risen into place.
 * @param isMac - Whether it is a Mac window, rather than one on Windows or Linux.
 * @param className - Where the caller places it.
 * @param children - What to draw inside the window, in place of the picture of its home page.
 */
const DesktopShot = ({ isShown, isMac = true, className, children }: DesktopShotProps) => {
  const fade = cn(
    "motion-safe:transition-opacity",
    EASE,
    isShown ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
  );

  const corners = isMac ? "rounded-[1.1%/1.75%]" : "rounded-[0.625%/1%]";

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
        className={cn("absolute inset-0 backdrop-blur-2xl backdrop-saturate-150", corners, fade)}
      />
      <div className={cn("relative size-full", fade)}>
        <div
          className={cn(
            "absolute overflow-hidden",
            isMac
              ? "inset-[4.3125%_0.586%_0.9375%_0.586%] rounded-[0.711%/1.187%]"
              : "inset-x-0 bottom-0 top-[4%] rounded-[0_0_0.625%_0.625%/0_0_1.045%_1.045%]",
          )}
        >
          {children ?? (
            <picture className="contents">
              <source
                type="image/avif"
                srcSet={SOURCES}
                sizes="(min-width: 1024px) min(76rem, 88vw), 92vw"
              />
              <img
                src="/desktop/app-1600.webp"
                width={1265}
                height={758}
                alt={`The Valence app${isMac ? " on a Mac" : ""}, open on its home page`}
                draggable={false}
                className="block size-full select-none object-cover object-top"
              />
            </picture>
          )}
        </div>
        <WindowFrame isMac={isMac} />
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 border border-[color-mix(in_oklab,var(--color-white)_6%,transparent)]",
          corners,
          fade,
        )}
      />
    </div>
  );
};

DesktopShot.displayName = "DesktopShot";

export { DesktopShot };
