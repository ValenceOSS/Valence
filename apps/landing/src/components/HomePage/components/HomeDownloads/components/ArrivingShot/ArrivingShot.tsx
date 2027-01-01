import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import type { ArrivingShotProps } from "@ValenceLanding/components/HomePage/components/HomeDownloads/components/ArrivingShot/ArrivingShot.types";

const RISES_BY = 40;

const AFTER_THE_WORDS = 0.08;

const ONE_AFTER_ANOTHER = 0.07;

/**
 * Brings a picture of the app up into place just behind the words beside it, once every image in it
 * is ready to draw, so it is never seen popping in part way; it only fades in for somebody who asked
 * for less movement.
 *
 * @param children - The picture.
 * @param place - Which of several side by side it is, counting from nothing; each follows the last.
 * @param className - Where the caller places it.
 */
const ArrivingShot = ({ children, place = 0, className }: ArrivingShotProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const prefersReducedMotion = useReducedMotionConfig();
  const away = prefersReducedMotion === true ? { opacity: 0 } : { opacity: 0, y: RISES_BY };

  useEffect(() => {
    let isGone = false;
    const images = [...(frame.current?.querySelectorAll("img") ?? [])];

    void Promise.allSettled(images.map(async (image) => image.decode())).then(() => {
      if (!isGone) {
        setIsReady(true);
      }
    });

    return () => {
      isGone = true;
    };
  }, []);

  return (
    <motion.div
      ref={frame}
      initial={away}
      animate={isReady ? { opacity: 1, y: 0 } : away}
      transition={{
        ...revealTransition(prefersReducedMotion, "heavy"),
        delay: AFTER_THE_WORDS + place * ONE_AFTER_ANOTHER,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

ArrivingShot.displayName = "ArrivingShot";

export { ArrivingShot };
