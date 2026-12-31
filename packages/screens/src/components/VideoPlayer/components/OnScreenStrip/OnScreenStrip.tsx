import { motion, useReducedMotionConfig } from "motion/react";
import { OnScreenPerson } from "@ValenceScreens/components/VideoPlayer/components/OnScreenPerson/OnScreenPerson";
import { OnScreenSong } from "@ValenceScreens/components/VideoPlayer/components/OnScreenSong/OnScreenSong";
import type { OnScreenStripProps } from "@ValenceScreens/components/VideoPlayer/components/OnScreenStrip/OnScreenStrip.types";
import { t } from "@ValenceI18n/t";

const AT_MOST = 6;

const ARRIVES = { duration: 0.35, ease: [0.23, 1, 0.32, 1] } as const;

const LEAVES = { duration: 0.16, ease: [0.23, 1, 0.32, 1] } as const;

const CARD =
  "w-48 shrink-0 rounded-2xl border border-(--glass-edge) bg-(--glass-fill) text-(--player-ink) backdrop-blur-[18px] backdrop-saturate-160 [box-shadow:var(--glass-shadow)]";

/**
 * Who is in the scene a film was paused on and which song was playing, as a row of cards above the
 * controls. Pressing one does not reach the film beneath, which would play it again.
 *
 * @param now - Who and what is on at this moment.
 * @param onOpenPerson - Told whose page to open.
 * @param onOpenAlbum - Told which album to open, for a song in the music library.
 */
const OnScreenStrip = ({ now, onOpenPerson, onOpenAlbum }: OnScreenStripProps) => {
  const prefersReducedMotion = useReducedMotionConfig() === true;
  const away = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, transform: "translateY(12px)" };

  return (
    <motion.ul
      aria-label={t("common.whosOnScreen")}
      initial={away}
      animate={{ opacity: 1, transform: "translateY(0px)", transition: ARRIVES }}
      exit={{ ...away, transition: LEAVES }}
      onPointerUp={(event) => {
        event.stopPropagation();
      }}
      onClick={(event) => {
        event.stopPropagation();
      }}
      className="flex max-w-full gap-2 self-start overflow-x-auto [scrollbar-width:none]"
    >
      {now.song === null ? null : (
        <li className={CARD}>
          <OnScreenSong song={now.song} onOpenAlbum={onOpenAlbum} />
        </li>
      )}

      {now.people.slice(0, AT_MOST).map((person) => (
        <li key={person.personId} className={CARD}>
          <OnScreenPerson person={person} onOpen={onOpenPerson} />
        </li>
      ))}
    </motion.ul>
  );
};

OnScreenStrip.displayName = "OnScreenStrip";

export { OnScreenStrip };
