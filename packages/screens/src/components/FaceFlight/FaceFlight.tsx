import { useEffect } from "react";
import { useAnimate, useReducedMotionConfig } from "motion/react";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import type { FaceFlightProps } from "@ValenceScreens/components/FaceFlight/FaceFlight.types";

const LIFTS_BY = 18;

const LIFTS_TO = 1.06;

const LIFTS_OVER = 0.36;

const GIVES_UP_AFTER_MS = 4000;

const FADES_OVER = 0.18;

const LANDS = { type: "spring", stiffness: 190, damping: 24 } as const;

const ARRIVING = "faceArriving";

const STILL_WITHIN = 0.5;

/**
 * Whether a place has stayed where it was between two frames, so a face is not sent after one
 * still sliding into view.
 *
 * @param was - Where it was a frame ago.
 * @param is - Where it is now.
 * @returns Whether it has stopped moving.
 */
const isStill = (was: DOMRect, is: DOMRect): boolean =>
  Math.abs(was.x - is.x) < STILL_WITHIN &&
  Math.abs(was.y - is.y) < STILL_WITHIN &&
  Math.abs(was.width - is.width) < STILL_WITHIN;

/**
 * Somebody's face on its way from the way in to the face on the bar once they are in, or to their own
 * face where the account asks who is watching, as the phone carries it: lifted off the page, rounded
 * into a circle, and then sprung into that place once it has stopped moving, following it should it
 * still shift as the bar settles, where the face drawn there is shown again in the same moment.
 *
 * It waits in the air until its place has been drawn, and gives up and fades if it never is. While
 * it is in the air the page says so, and the place keeps its own face hidden, so there are never two
 * of the one face on screen.
 *
 * @param profile - Whose face.
 * @param at - Where it was on the way in.
 * @param onLanded - Told once it has landed, or given up.
 */
const FaceFlight = ({ profile, at, onLanded }: FaceFlightProps) => {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const prefersReducedMotion = useReducedMotionConfig();

  useEffect(() => {
    if (prefersReducedMotion === true) {
      onLanded();

      return undefined;
    }

    let isCancelled = false;
    const page = document.documentElement;

    page.dataset[ARRIVING] = "true";

    const fly = async () => {
      await animate(
        scope.current,
        { y: -LIFTS_BY, scale: LIFTS_TO, borderRadius: at.width / 2 },
        { duration: LIFTS_OVER, ease: [0.33, 1, 0.68, 1] },
      );

      const began = performance.now();
      let landing: DOMRect | null = null;
      let seen: DOMRect | null = null;

      while (!isCancelled && performance.now() - began < GIVES_UP_AFTER_MS) {
        const place = document.querySelector("[data-face-lands]")?.getBoundingClientRect() ?? null;

        if (place !== null && place.width > 0 && seen !== null && isStill(seen, place)) {
          landing = place;

          break;
        }

        seen = place;

        await new Promise((next) => requestAnimationFrame(next));
      }

      if (isCancelled) {
        return;
      }

      if (landing === null) {
        await animate(scope.current, { opacity: 0 }, { duration: FADES_OVER });
      } else {
        let place = landing;
        const flier = scope.current;

        await animate(0, 1, {
          ...LANDS,
          onUpdate: (gone) => {
            const now = document.querySelector("[data-face-lands]")?.getBoundingClientRect();

            if (now !== undefined && now.width > 0) {
              place = now;
            }

            const x = (place.x + place.width / 2 - (at.x + at.width / 2)) * gone;
            const y =
              -LIFTS_BY * (1 - gone) + (place.y + place.height / 2 - (at.y + at.height / 2)) * gone;
            const scale = LIFTS_TO * (1 - gone) + (place.width / at.width) * gone;

            flier.style.transform = `translate(${x.toString()}px, ${y.toString()}px) scale(${scale.toString()})`;
          },
        });
      }

      delete page.dataset[ARRIVING];
      onLanded();
    };

    void fly();

    return () => {
      isCancelled = true;
      delete page.dataset[ARRIVING];
    };
  }, [animate, at, onLanded, prefersReducedMotion, scope]);

  return (
    <div
      ref={scope}
      aria-hidden
      className="pointer-events-none fixed z-[70] overflow-hidden rounded-xl"
      style={{ left: at.x, top: at.y, width: at.width, height: at.height }}
    >
      <ProfileFace profile={profile} shape="tile" className="size-full text-5xl" />
    </div>
  );
};

FaceFlight.displayName = "FaceFlight";

export { FaceFlight };
