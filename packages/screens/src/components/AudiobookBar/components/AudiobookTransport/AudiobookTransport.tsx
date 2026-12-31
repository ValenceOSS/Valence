import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import {
  Pause as PauseFilledIcon,
  Play as PlayFilledIcon,
  RotateCcw as RotateCcwFilledIcon,
  RotateCw as RotateCwFilledIcon,
  SkipBack as SkipBackFilledIcon,
  SkipForward as SkipForwardFilledIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { spring } from "@ValenceLabs/core/animations/spring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { BarButton } from "@ValenceScreens/components/BarButton/BarButton";
import { chapterPlaying } from "@ValenceClient/books/chapterPlaying";
import { goToChapterBeside } from "@ValenceClient/books/goToChapterBeside";
import { LISTENING_CHOICES } from "@ValenceClient/books/LISTENING_CHOICES";
import type { Variants } from "motion/react";
import type { AudiobookTransportProps } from "@ValenceScreens/components/AudiobookBar/components/AudiobookTransport/AudiobookTransport.types";
import { t } from "@ValenceI18n/t";

const POPPING: Variants = {
  hidden: { opacity: 0, scale: 0.5 },
  shown: { opacity: 1, scale: 1 },
  gone: { opacity: 0, scale: 0.5 },
};

/**
 * The buttons that drive the book playing, laid out like the music's: the chapter before, back
 * fifteen seconds, play and pause, on thirty, and the next chapter, with how far through the whole
 * book it is beneath them and the time gone and left either side.
 *
 * Dragging along the book moves the handle and the time with the finger, and the book only goes
 * there when it is let go, so a drag across a track's edge does not fetch every track on the way.
 *
 * @param state - What the player is doing.
 * @param player - The player to drive.
 */
const AudiobookTransport = ({ state, player }: AudiobookTransportProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const [scrubbedTo, setScrubbedTo] = useState<number | null>(null);
  const position = scrubbedTo ?? state.bookPositionSeconds;
  const playing = chapterPlaying(state);
  const isWaiting = state.isLoading && state.isPlaying;

  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <div className="flex items-center gap-1 sm:gap-2">
        <BarButton
          label={t("common.chapterBefore")}
          glyph={SkipBackFilledIcon}
          isDisabled={state.chapters.length === 0}
          className="hidden sm:inline-flex"
          onClick={() => {
            goToChapterBeside(player, -1);
          }}
        />

        <BarButton
          label={t("common.backBackSecondsSeconds", {
            backSeconds: LISTENING_CHOICES.backSeconds.toString(),
          })}
          glyph={RotateCcwFilledIcon}
          onClick={() => {
            player.skip(-LISTENING_CHOICES.backSeconds);
          }}
        />

        <Button
          variant="primary"
          size="sm"
          shape="pill"
          morph={false}
          tooltip={false}
          aria-label={state.isPlaying ? t("common.pause") : t("common.play")}
          className="relative size-9 px-0"
          onClick={() => {
            player.toggle();
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={isWaiting ? "loading" : state.isPlaying ? "pause" : "play"}
              variants={isStill ? fadeVariants : POPPING}
              initial="hidden"
              animate="shown"
              exit="gone"
              transition={isStill ? stillTransition : spring}
              className="flex"
            >
              {isWaiting ? (
                <Spinner size="sm" label={t("common.loading")} />
              ) : (
                <Icon of={state.isPlaying ? PauseFilledIcon : PlayFilledIcon} size={18} />
              )}
            </motion.span>
          </AnimatePresence>
        </Button>

        <BarButton
          label={t("common.onForwardSecondsSeconds", {
            forwardSeconds: LISTENING_CHOICES.forwardSeconds.toString(),
          })}
          glyph={RotateCwFilledIcon}
          onClick={() => {
            player.skip(LISTENING_CHOICES.forwardSeconds);
          }}
        />

        <BarButton
          label={t("common.nextChapter")}
          glyph={SkipForwardFilledIcon}
          isDisabled={state.chapters.length === 0 || playing >= state.chapters.length - 1}
          className="hidden sm:inline-flex"
          onClick={() => {
            goToChapterBeside(player, 1);
          }}
        />
      </div>

      <div className="flex w-full items-center gap-2">
        <span className="w-14 text-end text-xs tabular-nums text-muted">
          {formatDuration(position)}
        </span>
        <Slider
          aria-label={t("screens.audiobookBar.whereTheBookIs")}
          value={Math.min(position, state.durationSeconds)}
          max={Math.max(state.durationSeconds, 1)}
          step={1}
          valueLabel={(value) => formatDuration(value)}
          revealHandle
          slim
          className="min-w-0 flex-1"
          onValueChange={setScrubbedTo}
          onValueCommit={(value) => {
            setScrubbedTo(null);
            player.seek(value);
          }}
        />
        <span className="w-14 text-xs tabular-nums text-muted">
          -{formatDuration(Math.max(state.durationSeconds - position, 0))}
        </span>
      </div>
    </div>
  );
};

AudiobookTransport.displayName = "AudiobookTransport";

export { AudiobookTransport };
