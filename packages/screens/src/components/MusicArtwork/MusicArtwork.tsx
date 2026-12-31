import { useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { MusicNote as MusicNoteIcon } from "@keyline-icons/react";
import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { liquidSpring } from "@ValenceLabs/core/animations/liquidSpring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useLookedUpPicture } from "@ValenceClient/music/useLookedUpPicture";
import type { MusicArtworkProps } from "@ValenceScreens/components/MusicArtwork/MusicArtwork.types";

const CORNERS = { square: "rounded-tile", round: "rounded-full", row: "rounded-thumb" } as const;

/**
 * An album's cover or an artist's picture, square or round, with a spinner while it is on its way
 * and a quiet note standing in wherever there is none — so a grid of albums never has a hole in it,
 * nor a broken picture where a slow one is still coming.
 *
 * A picture given a name to travel as is one thing wherever it appears under that name: opening an
 * album from its tile carries the cover from the tile up into the album's header, rather than one
 * cover vanishing as another appears somewhere else. Somebody who has asked for less movement sees
 * it simply arrive. Only one picture on screen may travel under a name at a time: given two, Motion
 * treats one as having left and hides it.
 *
 * @param src - Where the picture is, or nothing where there is none. One the server finds on another
 *   site is drawn once the server has it, so the page never waits on it.
 * @param label - What it is a picture of, for anybody not looking at it.
 * @param shape - Square for an album, round for a person, or a song's small cover in a list of
 *   songs, its corners only just softened.
 * @param isLifted - Whether it stands off the page on a shadow, as a cover shown large does.
 * @param travelsAs - The name the picture travels between places as, where it should.
 * @param origin - The other server it comes from, marked in a corner, where it does.
 * @param className - Its size and anything else the caller's layout needs.
 */
const MusicArtwork = ({
  src: asked,
  label,
  shape = "square",
  isLifted = false,
  travelsAs,
  origin,
  className,
}: MusicArtworkProps) => {
  const { src, isLooking } = useLookedUpPicture(asked);
  const [hasFailed, setHasFailed] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotionConfig();
  const isShown = src !== null && hasFailed !== src;

  return (
    <motion.span
      {...(travelsAs === undefined
        ? {}
        : {
            layoutId: travelsAs,
            transition: {
              layout: prefersReducedMotion === true ? { duration: 0 } : liquidSpring,
              opacity: stillTransition,
            },
          })}
      className={cn(
        "relative flex aspect-square shrink-0 items-center justify-center overflow-hidden bg-wash text-muted",
        CORNERS[shape],
        isLifted && "shadow-[var(--shadow-raise)]",
        className,
      )}
    >
      {isShown && hasLoaded === src ? null : isLooking || isShown ? (
        <Spinner label={label} />
      ) : (
        <Icon of={MusicNoteIcon} size={20} />
      )}

      {isShown ? (
        <img
          src={src}
          alt={label}
          loading="lazy"
          draggable={false}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-150 motion-reduce:transition-none ease-[var(--ease-out)]",
            hasLoaded === src ? "opacity-100" : "opacity-0",
          )}
          onLoad={() => {
            setHasLoaded(src);
          }}
          onError={() => {
            setHasFailed(src);
          }}
        />
      ) : (
        <span className="sr-only">{label}</span>
      )}

      {origin === undefined ? null : (
        <span className="absolute bottom-1.5 start-1.5 flex">
          <Avatar
            name={origin.label}
            initials={origin.initial}
            colour={origin.colour}
            src={origin.pictureUrl ?? null}
            size="xs"
          />
        </span>
      )}
    </motion.span>
  );
};

MusicArtwork.displayName = "MusicArtwork";

export { MusicArtwork };
