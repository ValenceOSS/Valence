import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MusicBackdrop } from "@ValenceScreens/components/MusicBackdrop/MusicBackdrop";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import type { MusicHeaderProps } from "@ValenceScreens/components/MusicHeader/MusicHeader.types";

const SQUARES_ON_ARTWORK = [
  "[&_:is(button,label):not([data-music-play],[data-music-play]_*)]:flex [&_:is(button,label):not([data-music-play],[data-music-play]_*)]:size-[3.25rem]",
  "[&_:is(button,label):not([data-music-play],[data-music-play]_*)]:items-center [&_:is(button,label):not([data-music-play],[data-music-play]_*)]:justify-center",
  "[&_:is(button,label):not([data-music-play],[data-music-play]_*)]:rounded-[0.875rem] [&_:is(button,label):not([data-music-play],[data-music-play]_*)]:text-[var(--on-page-control)]",
  "[&_:is(button,label):not([data-music-play],[data-music-play]_*)]:bg-[color-mix(in_oklab,var(--title-tint,var(--page-control))_var(--page-control-tint-share),var(--page-control))]",
  "[&_:is(button,label):not([data-music-play],[data-music-play]_*)]:pointer-fine:hover:bg-[var(--page-control-hover)]",
  "[&_:is(button,label):not([data-music-play],[data-music-play]_*)]:active:scale-[0.96]",
  "md:[&_[data-music-play]]:me-auto md:[&_[data-music-play]]:w-[21rem]",
].join(" ");

/**
 * The head of an album, an artist or a list of songs, as a page: a wide banner of its picture, or
 * of its artists' faces side by side in great overlapping circles, with what it is called large and
 * low on it, its cover beside, and the details beneath the name; then one wide play button and the
 * rest as squares in a row under the banner.
 *
 * @param eyebrow - What kind of thing this is.
 * @param title - What it is called.
 * @param artwork - Its cover, where one stands in front of the picture.
 * @param backdrop - The picture across the head.
 * @param backdropLook - Whether that picture is seen as it is, stands behind, or is melted into
 *   colour.
 * @param details - The line beneath the name.
 * @param actions - The buttons that play it, and what else can be done.
 * @param faces - Its artists, drawn across the banner in place of the picture.
 */
const MusicHeader = ({
  eyebrow,
  title,
  artwork,
  backdrop = null,
  backdropLook = "melted",
  details,
  actions,
  faces = [],
}: MusicHeaderProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const rises = revealVariants(prefersReducedMotion);
  const moves = revealTransition(prefersReducedMotion);
  const hasFaces = faces.length > 0;

  return (
    <header className="@container flex flex-col">
      <div className="relative isolate flex min-h-[clamp(18rem,44vh,26rem)] items-end overflow-hidden rounded-[1rem]">
        <MusicBackdrop src={backdrop} look={hasFaces ? "melted" : backdropLook} />

        {hasFaces ? (
          <div
            aria-hidden
            className="absolute inset-y-0 end-0 flex w-[78%] items-center justify-end pe-[4%]"
          >
            {faces.slice(0, 3).map((face, at) => (
              <span
                key={`${face.label}-${at.toString()}`}
                className={cn(
                  "block shrink-0 overflow-hidden rounded-full border-[0.4rem] border-[var(--frame-panel)] first:ms-0",
                  at === 1 ? "z-10 -ms-[8cqi] w-[40cqi] translate-y-[10%]" : "w-[30cqi] -ms-[8cqi]",
                )}
              >
                <MusicArtwork src={face.src} label={face.label} shape="round" className="w-full" />
              </span>
            ))}
          </div>
        ) : null}

        <div
          aria-hidden
          className="absolute inset-0 z-10 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-shade)_75%,transparent),transparent_70%)]"
        />

        <motion.div
          variants={staggerVariants}
          initial="hidden"
          animate="shown"
          className="relative z-20 flex w-full items-end gap-5 p-5 sm:gap-7 sm:p-8"
        >
          {artwork === undefined || hasFaces ? null : (
            <motion.div
              variants={rises}
              transition={moves}
              className="hidden w-40 shrink-0 shadow-[var(--shadow-raise)] sm:block lg:w-52"
            >
              {artwork}
            </motion.div>
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <motion.span
              variants={rises}
              transition={moves}
              className="text-sm font-semibold text-on-scrim"
            >
              {eyebrow}
            </motion.span>

            <motion.h2
              variants={rises}
              transition={moves}
              className="text-[clamp(2.5rem,7.5cqi,6rem)] font-extrabold leading-[0.92] tracking-[-0.04em] text-balance text-on-scrim"
            >
              {title}
            </motion.h2>

            {details === undefined ? null : (
              <motion.div
                variants={rises}
                transition={moves}
                className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-on-scrim/80 [&_*]:text-inherit"
              >
                {details}
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>

      {actions === undefined ? null : (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 px-2 pt-5 pb-6 sm:px-3",
            SQUARES_ON_ARTWORK,
          )}
        >
          {actions}
        </div>
      )}
    </header>
  );
};

MusicHeader.displayName = "MusicHeader";

export { MusicHeader };
