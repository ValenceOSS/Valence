import { Pause as PauseIcon, Play as PlayIcon } from "@keyline-icons/react/fill";
import { X as XIcon } from "@keyline-icons/react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { PlayingBars } from "@ValenceScreens/components/PlayingBars/PlayingBars";
import type { MusicMiniPlayerProps } from "@ValenceScreens/components/MusicMiniPlayer/MusicMiniPlayer.types";
import { t } from "@ValenceI18n/t";

const ARRIVING = {
  hidden: { opacity: 0, y: "20%" },
  shown: { opacity: 1, y: 0 },
  gone: { opacity: 0, y: "20%" },
};

/**
 * What is playing, shrunk to a corner, for every page that is not the one music already owns.
 *
 * The full bar names every control music has; away from the music section none of that is what
 * somebody came here for, and a page that gave it the same room as the library would be a page that
 * put music ahead of whatever was actually asked for. This says only what is playing and offers only
 * the things worth reaching for without leaving — pausing, and stopping once somebody has finished
 * listening — and opens the real bar for anything more than that. Four bars beside the name say
 * whether it is still going. Stopping puts it away, which is the only way to without playing something else, and ends the listening status a profile shares.
 *
 * Sat in the corner rather than spanning the foot, so it reads as a note about something happening
 * elsewhere rather than as this page's own transport.
 *
 * @param shown - What is playing.
 * @param onOpen - Told to take somebody to the music section.
 * @param onTogglePlay - Told to pause or resume without leaving the page.
 * @param onClose - Told to stop the music and put the player away, or nothing where this listener
 *   may not, following somebody else's listening party.
 */
const MusicMiniPlayer = ({ shown, onOpen, onTogglePlay, onClose }: MusicMiniPlayerProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const arriving = revealTransition(prefersReducedMotion, "heavy");

  return (
    <AnimatePresence>
      <motion.div
        key="mini-player"
        variants={isStill ? fadeVariants : ARRIVING}
        initial="hidden"
        animate="shown"
        exit="gone"
        transition={arriving}
        className="pointer-events-none fixed bottom-4 start-4 z-40 pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="pointer-events-auto rounded-2xl bg-raised shadow-[var(--shadow-raise)] ring-1 ring-border">
          <div className="flex items-center gap-2 p-2 pe-3">
            <Button
              variant="plain"
              morph={false}
              tooltip={false}
              aria-label={t("common.openTitle", { title: shown.title })}
              className="flex h-auto min-w-0 items-center gap-2 p-0"
              onClick={onOpen}
            >
              <MusicArtwork
                src={shown.artworkUrl ?? (shown.hasArtwork ? albumArtworkUrl(shown.albumId) : null)}
                label={shown.albumTitle ?? shown.title}
                className="size-10 shrink-0"
              />

              <span className="flex min-w-0 flex-col items-start">
                <span className="max-w-36 truncate text-[0.8125rem] font-semibold text-text">
                  {shown.title}
                </span>
                <span className="max-w-36 truncate text-xs text-muted">
                  {shown.artists.map((artist) => artist.name).join(", ")}
                </span>
              </span>
            </Button>

            <PlayingBars isPlaying={shown.isPlaying} className="shrink-0" />

            <Button
              variant="ghost"
              size="sm"
              shape="pill"
              icon={shown.isPlaying ? PauseIcon : PlayIcon}
              label={shown.isPlaying ? t("common.pause") : t("common.play")}
              onClick={onTogglePlay}
            />

            {onClose === null ? null : (
              <Button
                variant="ghost"
                size="sm"
                shape="pill"
                icon={XIcon}
                label={t("screens.musicMiniPlayer.stopAndClose")}
                onClick={onClose}
              />
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

MusicMiniPlayer.displayName = "MusicMiniPlayer";

export { MusicMiniPlayer };
