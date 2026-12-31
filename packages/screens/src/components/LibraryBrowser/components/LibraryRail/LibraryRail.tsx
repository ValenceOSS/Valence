import { memo } from "react";
import { MoreHorizontal as MoreHorizontalIcon } from "@keyline-icons/react";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { t } from "@ValenceI18n/t";
import { DrawnWhenNear } from "@ValenceLabs/core/components/DrawnWhenNear/DrawnWhenNear";
import { RoundArtCard } from "@ValenceLabs/core/components/RoundArtCard/RoundArtCard";
import { RailCard } from "@ValenceScreens/components/RailCard/RailCard";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { useHrefOf } from "@ValenceScreens/navigation/useHrefOf";
import { NOTHING_OPEN } from "@ValenceScreens/navigation/NOTHING_OPEN";
import { showIdOf } from "@ValenceClient/library/showIdOf";
import { resumeFor } from "@ValenceClient/playback/resumeFor";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import type { LibraryRailProps } from "@ValenceScreens/components/LibraryBrowser/components/LibraryRail/LibraryRail.types";
import { RESUMING } from "@ValenceClient/library/groupIntoRails";

const EAGER_CARDS = 8;

/**
 * Draws one rail of a library page, its cards drawn only while it is near the screen, and the
 * pictures of those far along it, past what a screen shows, left until they are scrolled near.
 *
 * @param props - The rail, how far through each of its titles the viewer is, and what its cards do.
 * @param props.rail - The rail.
 * @param props.isHome - Whether it is on the front page, where cards are drawn as artwork, all but a
 *   programme's own episodes, which are drawn with their names.
 * @param props.drawsPosters - Whether its titles stand upright on their posters, as a kids’ front
 *   page draws them, all but a programme's own episodes; a round rail is drawn as large round
 *   pictures whatever is asked.
 * @param props.progress - How far through each title the viewer is.
 * @param props.flagOf - What a title is flagged as, such as new.
 * @param props.onPlayFilm - Plays a title from a given point.
 * @param props.onPlayShow - Plays the programme a card stands for.
 * @param props.onInspect - Opens a title's page.
 * @param props.onOpenShow - Opens a programme's page.
 * @param props.onOpenRail - Opens the fuller page a row was drawn from, such as a genre's.
 * @param props.isKept - Whether a title is kept.
 * @param props.onToggleKept - Keeps a title, or lets it go.
 * @param props.onHide - Hides a title.
 * @param props.onDismiss - Takes a title off the rail, where its titles can be taken off.
 * @param props.onKeepGenreOffHome - Keeps the genre a row is drawn from off the home page.
 */
const LibraryRailFace = ({
  rail,
  isHome,
  drawsPosters = false,
  progress,
  flagOf,
  onPlayFilm,
  onPlayShow,
  onInspect,
  onOpenShow,
  onOpenRail,
  isKept,
  onToggleKept,
  onHide,
  onDismiss,
  onKeepGenreOffHome,
}: LibraryRailProps) => {
  const { showOf, opens, standsForShows = false, genre, isRound = false } = rail;
  const isPosters = drawsPosters && showOf === undefined;
  const hrefOf = useHrefOf();
  const leadsTo =
    showOf === undefined && opens !== undefined && onOpenRail !== undefined && hrefOf !== null
      ? hrefOf({ ...NOTHING_OPEN, section: opens.section, filters: opens.filters })
      : undefined;
  const openTitle =
    showOf !== undefined && onOpenShow !== undefined
      ? () => {
          onOpenShow(showOf);
        }
      : opens !== undefined && onOpenRail !== undefined
        ? () => {
            onOpenRail(opens);
          }
        : undefined;
  const action =
    genre === undefined || onKeepGenreOffHome === undefined ? undefined : (
      <Button
        variant="ghost"
        size="xs"
        icon={MoreHorizontalIcon}
        label={t("screens.libraryBrowser.libraryRail.titleRowOptions", { title: rail.title })}
      >
        <ButtonMenu align="end">
          <DropdownItem
            onClick={() => {
              onKeepGenreOffHome(genre);
            }}
          >
            {t("common.hideGenreFromHome", { genre })}
          </DropdownItem>
        </ButtonMenu>
      </Button>
    );

  if (isRound) {
    return (
      <DrawnWhenNear>
        {() => (
          <Rail title={rail.title} cards="wide">
            {rail.items.map((media, at) => (
              <RoundArtCard
                key={media.id}
                title={media.seriesTitle ?? media.title}
                {...(media.hasBackdrop || media.hasPoster
                  ? {
                      imageUrl: media.hasBackdrop
                        ? artworkUrl(media.id, "backdrop", { isOfTitle: true, size: "medium" })
                        : artworkUrl(media.id, "poster", { size: "medium" }),
                    }
                  : {})}
                {...(media.hasLogo
                  ? { logoUrl: artworkUrl(media.id, "logo", { size: "medium" }) }
                  : {})}
                isLazy={at >= EAGER_CARDS}
                onSelect={() => {
                  if (onOpenShow === undefined) {
                    onInspect(media);

                    return;
                  }

                  onOpenShow(media);
                }}
              />
            ))}
          </Rail>
        )}
      </DrawnWhenNear>
    );
  }

  return (
    <DrawnWhenNear>
      {() => (
        <Rail
          title={rail.title}
          cards={isPosters ? "poster" : "wide"}
          {...(openTitle === undefined ? {} : { onOpen: openTitle })}
          {...(leadsTo === undefined ? {} : { href: leadsTo })}
          {...(action === undefined ? {} : { action })}
        >
          {rail.items.map((media, at) => {
            const isShow = isHome && standsForShows && showIdOf(media) !== null;
            const isCarryingOn = rail.id === RESUMING;
            const flag = isHome ? flagOf(media) : null;
            const resume = resumeFor(progress, media.id);
            const watched = progress.get(media.id);

            return (
              <RailCard
                key={media.id}
                media={media}
                look={isHome && showOf === undefined && !isPosters ? "art" : "card"}
                {...(isPosters ? { shape: "poster" as const } : {})}
                isLazy={at >= EAGER_CARDS}
                isSeries={isShow}
                {...(flag === null ? {} : { flag })}
                {...((isShow && !isCarryingOn) || watched === undefined
                  ? {}
                  : { watchedFraction: watchedFraction(watched) })}
                {...(isShow || resume === null ? {} : { resumeSeconds: Math.floor(resume) })}
                onPlay={isShow ? onPlayShow : onPlayFilm}
                onInspect={onInspect}
                {...(onOpenShow === undefined ? {} : { onOpenShow })}
                {...(isKept === undefined ? {} : { isKept: isKept(media.id) })}
                {...(onToggleKept === undefined ? {} : { onToggleKept })}
                {...(onHide === undefined ? {} : { onHide })}
                {...(onDismiss === undefined ? {} : { onDismiss })}
              />
            );
          })}
        </Rail>
      )}
    </DrawnWhenNear>
  );
};

/**
 * Whether a rail would draw the same as it did, so it need not be drawn again: the same titles in the
 * same order, each flagged, kept and watched as before, and the same things for its cards to do.
 *
 * @param before - What the rail was drawn with.
 * @param now - What it is asked to draw with.
 * @returns Whether it would draw the same.
 */
const drawsTheSame = (before: LibraryRailProps, now: LibraryRailProps): boolean =>
  before.rail.id === now.rail.id &&
  before.rail.title === now.rail.title &&
  before.rail.showOf === now.rail.showOf &&
  before.rail.opens?.section === now.rail.opens?.section &&
  before.rail.opens?.filters === now.rail.opens?.filters &&
  before.rail.standsForShows === now.rail.standsForShows &&
  before.rail.genre === now.rail.genre &&
  before.rail.isRound === now.rail.isRound &&
  before.isHome === now.isHome &&
  before.drawsPosters === now.drawsPosters &&
  before.progress === now.progress &&
  before.onPlayFilm === now.onPlayFilm &&
  before.onPlayShow === now.onPlayShow &&
  before.onInspect === now.onInspect &&
  before.onOpenShow === now.onOpenShow &&
  before.onOpenRail === now.onOpenRail &&
  before.onToggleKept === now.onToggleKept &&
  before.onHide === now.onHide &&
  before.onDismiss === now.onDismiss &&
  before.onKeepGenreOffHome === now.onKeepGenreOffHome &&
  before.rail.items.length === now.rail.items.length &&
  now.rail.items.every(
    (media, at) =>
      before.rail.items[at] === media &&
      before.flagOf(media) === now.flagOf(media) &&
      before.isKept?.(media.id) === now.isKept?.(media.id),
  );

const LibraryRail = memo(LibraryRailFace, drawsTheSame);

LibraryRail.displayName = "LibraryRail";

export { LibraryRail };
