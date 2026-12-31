import {
  Repeat as RepeatIcon,
  Repeat1 as Repeat1Icon,
  Shuffle as ShuffleIcon,
} from "@keyline-icons/react";
import {
  Pause as PauseFilledIcon,
  Play as PlayFilledIcon,
  Repeat as RepeatFilledIcon,
  Repeat1 as Repeat1FilledIcon,
  Shuffle as ShuffleFilledIcon,
  Sparkle as SparkleFilledIcon,
  SkipBack as SkipBackFilledIcon,
  SkipForward as SkipForwardFilledIcon,
} from "@keyline-icons/react/fill";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { cn } from "@ValenceLabs/core/functions/cn";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { spring } from "@ValenceLabs/core/animations/spring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { BarButton } from "@ValenceScreens/components/BarButton/BarButton";
import { useListeningParty } from "@ValenceClient/party/listeningParty";
import { listenerControls } from "@ValenceClient/party/listenerControls";
import { shuffleModeOf } from "@ValenceClient/music/shuffleModeOf";
import type { Variants } from "motion/react";
import type { MusicTransportProps } from "@ValenceScreens/components/MusicTransport/MusicTransport.types";
import { t } from "@ValenceI18n/t";

const POPPING: Variants = {
  hidden: { opacity: 0, scale: 0.5 },
  shown: { opacity: 1, scale: 1 },
  gone: { opacity: 0, scale: 0.5 },
};

const SHUFFLE_LABELS = {
  off: t("common.shuffle"),
  on: t("common.smartShuffle"),
  smart: t("common.stopShuffling"),
} as const;

const REPEAT_LABELS = {
  off: t("common.repeatEverything"),
  all: t("common.repeatThisSong"),
  one: t("common.stopRepeating"),
} as const;

/**
 * The buttons that drive the song playing and the track that shows how far through it is: shuffle,
 * back, play, forward, repeat, and the time gone and left. Shuffle goes round three settings: off,
 * shuffled, and smart shuffle, which mixes songs from the library in and marks them in the queue.
 *
 * Drawn on the player bar as a compact middle column, and in the immersive view as a quiet block
 * beneath the cover — the scrubber first with the time either side of it, the buttons spread
 * across below. Either way they behave the same. In somebody else's listening party the song and
 * where it has got to are the host's, so skipping, pausing and moving through the song are handed
 * to them — unless they have let everybody — and a listener whose browser would not start the
 * music on its own can still press play to join in. Shuffle and repeat are switched off for a
 * queue whose order means something, and for another device being controlled.
 *
 * Dragging along the track moves the handle and the time with the finger, and the song only goes
 * there when it is let go: each move to a new place in a song asks the server for it afresh, and a
 * drag that did that at every step never let the song settle anywhere.
 *
 * @param state - What the player is doing.
 * @param shown - What the bar shows as playing, which is another device's song while controlling it.
 * @param player - The player to drive.
 * @param look - On the bar, or in the immersive view.
 * @param isIdle - Whether nothing is playing, which leaves every control drawn and none of them
 *   pressable.
 */
const MusicTransport = ({
  state,
  shown,
  player,
  look = "bar",
  isIdle = false,
}: MusicTransportProps) => {
  const listening = useListeningParty();
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const isImmersive = look === "immersive";
  const { queue } = state;
  const isOrdered = queue?.isOrdered === true;
  const repeat = queue?.repeat ?? "off";
  const shuffling = shuffleModeOf(queue);
  const controls = listenerControls(listening, shown, player);
  const { isFollowing } = controls;
  const live = shown.live ?? null;
  const isLive = live !== null;
  const isSingle = isLive || shown.isEpisode === true;
  const mayPlayPause = !isIdle && controls.mayPlayPause;
  const maySeek = !isIdle && !isLive && controls.maySeek;
  const iconSize = isImmersive ? 24 : 20;
  const [scrubbedTo, setScrubbedTo] = useState<number | null>(null);
  const position = scrubbedTo ?? shown.positionSeconds;

  const seek = (value: number) => {
    setScrubbedTo(null);
    controls.seek(value);
  };

  const scrubber = (
    <Slider
      aria-label={t("screens.musicTransport.whereTheSongIs")}
      tone={isImmersive ? "overlay" : "page"}
      value={Math.min(position, shown.durationSeconds)}
      max={Math.max(shown.durationSeconds, 1)}
      step={1}
      valueLabel={(value) => formatDuration(value)}
      disabled={!maySeek}
      revealHandle
      slim={!isImmersive}
      className="min-w-0 flex-1"
      onValueChange={setScrubbedTo}
      onValueCommit={seek}
    />
  );

  const shuffle = (
    <BarButton
      label={SHUFFLE_LABELS[shuffling]}
      glyph={ShuffleIcon}
      litGlyph={ShuffleFilledIcon}
      {...(shuffling === "smart" ? { badge: SparkleFilledIcon } : {})}
      isLit={shuffling !== "off"}
      isDisabled={isIdle || isSingle || isOrdered || shown.remote !== null || isFollowing}
      className={isImmersive ? "" : "hidden md:inline-flex"}
      onClick={() => {
        player.cycleShuffle();
      }}
    />
  );

  const repeating = (
    <BarButton
      label={REPEAT_LABELS[repeat]}
      glyph={repeat === "one" ? Repeat1Icon : RepeatIcon}
      litGlyph={repeat === "one" ? Repeat1FilledIcon : RepeatFilledIcon}
      isLit={repeat !== "off"}
      isDisabled={isIdle || isSingle || isOrdered || shown.remote !== null || isFollowing}
      className={isImmersive ? "" : "hidden md:inline-flex"}
      onClick={() => {
        player.cycleRepeat();
      }}
    />
  );

  const middle = (
    <>
      <BarButton
        label={t("common.previous")}
        glyph={SkipBackFilledIcon}
        iconSize={iconSize}
        isDisabled={isIdle || isSingle || isFollowing}
        onClick={() => {
          player.previous();
        }}
      />

      <Button
        shape="pill"
        size={isImmersive ? "md" : "sm"}
        aria-label={shown.isPlaying ? t("common.pause") : t("common.play")}
        tooltip={false}
        morph={false}
        className={cn(
          "relative p-0",
          isImmersive ? "size-16 rounded-[1.25rem]" : "size-9 rounded-full",
        )}
        disabled={!mayPlayPause}
        onClick={controls.playPause}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={
              shown.isLoading && shown.isPlaying ? "loading" : shown.isPlaying ? "pause" : "play"
            }
            variants={isStill ? fadeVariants : POPPING}
            initial="hidden"
            animate="shown"
            exit="gone"
            transition={isStill ? stillTransition : spring}
            className="flex"
          >
            {shown.isLoading && shown.isPlaying ? (
              <Spinner size="sm" label={t("common.loading")} />
            ) : (
              <Icon
                of={shown.isPlaying ? PauseFilledIcon : PlayFilledIcon}
                size={isImmersive ? 30 : 18}
              />
            )}
          </motion.span>
        </AnimatePresence>
      </Button>

      <BarButton
        label={t("common.next")}
        glyph={SkipForwardFilledIcon}
        iconSize={iconSize}
        isDisabled={isIdle || isSingle || isFollowing}
        onClick={() => {
          player.next();
        }}
      />
    </>
  );

  if (isImmersive) {
    return (
      <div className="flex w-full flex-col gap-4">
        <div className={isLive ? "hidden" : "flex flex-col gap-1"}>
          {scrubber}
          <div className="flex justify-between text-xs tabular-nums text-on-scrim/60">
            <span>{formatDuration(position)}</span>
            <span>-{formatDuration(Math.max(shown.durationSeconds - position, 0))}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          {shuffle}
          <div className="flex items-center gap-4">{middle}</div>
          {repeating}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <div className="flex items-center gap-1 sm:gap-2">
        {shuffle}
        {middle}
        {repeating}
      </div>

      {isLive ? (
        <div className="flex h-5 items-center gap-2 text-xs text-muted">
          <span className="font-semibold uppercase tracking-[0.12em] text-text">
            {t("common.live")}
          </span>
          {live.how === null ? null : <span>{live.how}</span>}
        </div>
      ) : (
        <div className="flex w-full items-center gap-2">
          <span className="w-10 text-end text-xs tabular-nums text-muted">
            {formatDuration(position)}
          </span>
          {scrubber}
          <span className="w-10 text-xs tabular-nums text-muted">
            {formatDuration(shown.durationSeconds)}
          </span>
        </div>
      )}
    </div>
  );
};

MusicTransport.displayName = "MusicTransport";

export { MusicTransport };
