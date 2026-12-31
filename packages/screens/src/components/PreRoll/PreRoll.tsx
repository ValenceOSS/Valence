import { useEffect, useRef } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { VideoSurface } from "@ValenceLabs/core/components/VideoSurface/VideoSurface";
import type { PreRollProps } from "@ValenceScreens/components/PreRoll/PreRoll.types";
import { t } from "@ValenceI18n/t";

const GIVES_UP_AFTER_MILLISECONDS = 6_000;

/**
 * A clip played around a film or episode, filling the screen, with a way to skip it unless this
 * viewer may not. It hands on when it ends, when it is skipped, and when it cannot be played at all — a clip the
 * browser refuses, or one that has not started within a few seconds — so a pre-roll can only ever
 * delay a title, never stop it.
 *
 * @param address - Where the clip is.
 * @param label - What is about to play, read out over the clip.
 * @param isSkippable - Whether a way to skip it is offered.
 * @param onDone - Told once what follows should start.
 */
const PreRoll = ({ address, label, isSkippable = true, onDone }: PreRollProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prefersReducedMotion = useReducedMotionConfig();

  useEffect(() => {
    const element = videoRef.current;

    if (element === null) {
      onDone();

      return undefined;
    }

    const givesUp = setTimeout(onDone, GIVES_UP_AFTER_MILLISECONDS);
    const started = () => {
      clearTimeout(givesUp);
    };

    element.addEventListener("playing", started);
    element.addEventListener("error", onDone);
    element.play().catch(onDone);

    return () => {
      clearTimeout(givesUp);
      element.removeEventListener("playing", started);
      element.removeEventListener("error", onDone);
    };
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion === true ? 0 : 0.3 }}
      className="relative flex h-full w-full items-center justify-center bg-shade"
    >
      <VideoSurface
        label={label}
        src={address}
        videoRef={videoRef}
        onEnded={onDone}
        className="h-full w-full object-contain"
      />

      {isSkippable ? (
        <div className="absolute end-6 bottom-6">
          <Button variant="secondary" size="sm" onClick={onDone}>
            {t("common.skip")}
          </Button>
        </div>
      ) : null}
    </motion.div>
  );
};

PreRoll.displayName = "PreRoll";

export { PreRoll };
