import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { RESUMING } from "@ValenceClient/library/groupIntoRails";
import { memo, useCallback } from "react";
import { describeAirDate } from "@ValenceCore/functions/describeAirDate";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import { ACard } from "@ValenceMobile/components/ACard/ACard";
import { ACardOrigins } from "@ValenceMobile/components/ACardOrigins/ACardOrigins";
import { APoster } from "@ValenceMobile/components/APoster/APoster";
import { ARoundArt } from "@ValenceMobile/components/ARoundArt/ARoundArt";
import { ROUND_ART_WIDTH } from "@ValenceMobile/components/ARoundArt/ROUND_ART_WIDTH";
import { theStillFor } from "@ValenceMobile/components/APoster/theStillFor";
import { showIdOf } from "@ValenceClient/library/showIdOf";
import { POSTER_WIDTH } from "@ValenceMobile/components/APoster/POSTER_WIDTH";
import { STILL_WIDTH } from "@ValenceMobile/components/APoster/STILL_WIDTH";
import { AShelf } from "@ValenceMobile/components/AShelf/AShelf";
import { Button } from "@ValenceMobile/components/Button/Button";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { isDrawnAlike } from "@ValenceMobile/components/TheLibrary/components/TheHome/components/AHomeShelf/isDrawnAlike";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { ComingUp } from "@ValenceContracts/schemas/Show";
import type { AHomeShelfProps } from "@ValenceMobile/components/TheLibrary/components/TheHome/components/AHomeShelf/AHomeShelf.types";
import { t } from "@ValenceI18n/t";

/**
 * What tells one title on a shelf from another.
 *
 * @param media - The title.
 * @returns Its id.
 */
const idOf = (media: MediaSummary): string => media.id;

/**
 * What tells one programme coming up from another.
 *
 * @param coming - The programme, and its next episode.
 * @returns The programme's id.
 */
const programmeIdOf = ({ show }: ComingUp["shows"][number]): string => show.id;

/**
 * One shelf of the home page: what is coming up, or one of its rows of titles,
 * drawn again only when what it holds changes rather than whenever the page around it does.
 *
 * Each card is drawn as it scrolls into view and again only when what it shows changes, and where
 * each title comes from is worked out once for the whole shelf.
 *
 * @param shelf - Which shelf.
 * @param upcoming - What is coming up, for the shelf of it.
 * @param progress - How far through each title somebody is.
 * @param today - Today, as a date, to say when an episode airs against.
 * @param onLookAt - Told to open a title.
 * @param onLookAtShow - Told to open a programme.
 * @param flagOf - What is new about a title, where anything is.
 * @param onDismiss - Told to take a title off continue watching, where the server can.
 * @param onHoldGenre - Told which genre a row is drawn from when its name is held down, where
 *   anything can be done with it.
 * @param drawsLarge - Whether its titles are drawn on larger cards, as a kids’ front page has them.
 */
const AHomeShelfDrawn = ({
  shelf,
  upcoming,
  progress,
  today,
  onLookAt,
  flagOf,
  onLookAtShow,
  onDismiss,
  onHoldGenre,
  drawsPosters = false,
}: AHomeShelfProps) => {
  const isRound = shelf.kind === "rail" && shelf.rail.isRound === true;
  const isPosters = drawsPosters && shelf.kind === "rail" && shelf.rail.showOf === undefined;
  const cardWidth = isRound ? ROUND_ART_WIDTH : isPosters ? POSTER_WIDTH : STILL_WIDTH;
  const isResuming = shelf.kind === "rail" && shelf.rail.id === RESUMING;
  const genre = shelf.kind === "rail" ? shelf.rail.genre : undefined;

  const drawTitle = useCallback(
    (media: MediaSummary) => {
      const known = progress.get(media.id);

      return (
        <ACard
          media={media}
          asProgramme
          isCarryingOn={isResuming}
          isStill={isResuming && !isPosters}
          watched={known === undefined ? 0 : watchedFraction(known)}
          look={isPosters ? "poster" : "art"}
          flag={flagOf(media)}
          onLookAt={onLookAt}
          onLookAtShow={onLookAtShow}
          {...(onDismiss === undefined || !isResuming ? {} : { onHold: onDismiss })}
        />
      );
    },
    [progress, isResuming, flagOf, onLookAt, onLookAtShow, onDismiss, isPosters],
  );

  const drawRound = useCallback(
    (media: MediaSummary) => {
      const title = media.seriesTitle ?? media.title;

      return (
        <Button
          tone="bare"
          label={title}
          onPress={() => {
            const showId = showIdOf(media);

            if (showId === null) {
              onLookAt(media.id);
            } else {
              onLookAtShow(media.libraryId, showId);
            }
          }}
        >
          <ARoundArt
            title={title}
            artwork={theStillFor(media)}
            logo={
              media.hasLogo ? onThisServer(artworkUrl(media.id, "logo", { size: "small" })) : null
            }
          />
        </Button>
      );
    },
    [onLookAt, onLookAtShow],
  );

  const drawComingUp = useCallback(
    ({ show, episode }: ComingUp["shows"][number]) => (
      <Button
        tone="bare"
        label={show.title}
        onPress={() => {
          onLookAtShow(show.libraryId, show.id);
        }}
      >
        <APoster
          title={show.title}
          artwork={onThisServer(artworkUrl(show.coverMediaId, "poster", { size: "small" }))}
          note={t("common.sSeasonNumberEEpisodeNumberAirDate", {
            seasonNumber: episode.seasonNumber.toString(),
            episodeNumber: episode.episodeNumber.toString(),
            airDate: describeAirDate(episode.airDate, today),
          })}
        />
      </Button>
    ),
    [onLookAtShow, today],
  );

  return shelf.kind === "comingUp" ? (
    <AShelf
      title={t("common.comingUp")}
      items={upcoming}
      keyOf={programmeIdOf}
      drawn={drawComingUp}
      cardWidth={POSTER_WIDTH}
    />
  ) : (
    <ACardOrigins>
      <AShelf
        title={shelf.rail.title}
        items={shelf.rail.items}
        keyOf={idOf}
        drawn={isRound ? drawRound : drawTitle}
        cardWidth={cardWidth}
        {...(genre === undefined || onHoldGenre === undefined
          ? {}
          : {
              titleHold: {
                label: t("common.hideGenreFromHome", { genre }),
                onHold: () => {
                  onHoldGenre(genre);
                },
              },
            })}
      />
    </ACardOrigins>
  );
};

const AHomeShelf = memo(AHomeShelfDrawn, isDrawnAlike);

AHomeShelf.displayName = "AHomeShelf";

export { AHomeShelf };
