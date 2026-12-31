import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { FilterMenu } from "@ValenceLabs/core/components/FilterMenu/FilterMenu";
import { RELEASE_TYPES } from "@ValenceContracts/schemas/MediaRequest";
import { RELEASE_TYPE_NAMES } from "@ValenceClient/requests/RELEASE_TYPE_NAMES";
import { useMayRequestMusic } from "@ValenceClient/requests/useMayRequestMusic";
import { CoverOrigin } from "@ValenceScreens/components/CoverOrigin/CoverOrigin";
import { takeOffCover } from "@ValenceScreens/music/coverFlight";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { DiscographyRelease } from "@ValenceContracts/schemas/ArtistDiscography";
import type { FilterGroup } from "@ValenceLabs/core/components/FilterMenu/FilterMenu.types";
import type { ArtistDiscographyProps } from "@ValenceScreens/components/MusicPage/components/ArtistView/components/ArtistDiscography/ArtistDiscography.types";
import { t } from "@ValenceI18n/t";

/**
 * Whether a release passes the filters chosen: in the library or missing from it, and of the types
 * chosen, where any are.
 *
 * @param release - The release.
 * @param chosen - The filters chosen.
 * @returns Whether it is shown.
 */
const isShown = (release: DiscographyRelease, chosen: ReadonlySet<string>): boolean => {
  const types = [...chosen].filter((id) => id.startsWith("type:"));

  return (
    (!chosen.has("owned") || release.albumId !== null) &&
    (!chosen.has("missing") || release.albumId === null) &&
    (types.length === 0 || types.includes(`type:${release.type ?? ""}`))
  );
};

const READ_AHEAD_AFTER_MS = 250;

/**
 * Everything an artist has put out, newest first, shown on their page from the start: those
 * in the library marked so and opening as ever, the rest dimmed and opening the page for asking for
 * them — with a button to ask straight away, for somebody who may. A missing one the pointer or
 * focus rests on for a moment is read ahead, one at a time, so its page is usually there by the
 * time it is opened, without reading every one swept past or holding up the one opened: opening
 * another, or leaving the page, stops the one being read ahead. It can be narrowed to what is in
 * the library or missing from it and to kinds of release, and starts at the albums, since an artist
 * with years of singles and live recordings would otherwise bury them.
 *
 * @param releases - Everything the artist has put out.
 */
const ArtistDiscography = ({ releases }: ArtistDiscographyProps) => {
  const cache = useQueryClient();
  const resting = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readingAhead = useRef<string | null>(null);
  const { open } = useMusicNavigation();
  const { go } = usePlace();
  const mayRequestMusic = useMayRequestMusic();
  const kinds = RELEASE_TYPES.filter((type) => releases.some((release) => release.type === type));
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(kinds.includes("album") ? ["type:album"] : []),
  );
  const shown = releases.filter((release) => isShown(release, chosen));
  const groups: FilterGroup[] = [
    {
      name: t("common.inTheLibrary"),
      isSingle: true,
      options: [
        { id: "owned", label: t("common.inYourLibrary") },
        { id: "missing", label: t("client.requests.titleStatusNames.missing") },
      ],
    },
    {
      name: t("common.kind"),
      options: kinds.map((type) => ({ id: `type:${type}`, label: RELEASE_TYPE_NAMES[type].label })),
    },
  ];

  const letGoOfReadingAhead = (exceptId: string | null = null) => {
    const reading = readingAhead.current;

    if (reading !== null && reading !== exceptId) {
      readingAhead.current = null;
      void cache.cancelQueries({ queryKey: requestsQueries.askable("album", reading).queryKey });
    }
  };

  const ask = (release: DiscographyRelease) => {
    letGoOfReadingAhead(release.id);
    go({ asking: `album:${release.id}` });
  };

  const stopResting = () => {
    if (resting.current !== null) {
      clearTimeout(resting.current);
      resting.current = null;
    }
  };

  const restOn = (release: DiscographyRelease) => {
    stopResting();
    resting.current = setTimeout(() => {
      resting.current = null;

      if (readingAhead.current !== null) {
        return;
      }

      readingAhead.current = release.id;
      void cache.prefetchQuery(requestsQueries.askable("album", release.id)).finally(() => {
        if (readingAhead.current === release.id) {
          readingAhead.current = null;
        }
      });
    }, READ_AHEAD_AFTER_MS);
  };

  useEffect(
    () => () => {
      if (resting.current !== null) {
        clearTimeout(resting.current);
      }

      if (readingAhead.current !== null) {
        void cache.cancelQueries({
          queryKey: requestsQueries.askable("album", readingAhead.current).queryKey,
        });
      }
    },
    [cache],
  );

  return (
    <MusicShelf
      heading={t("common.fullDiscography")}
      layout="grid"
      count={shown.length}
      action={
        <FilterMenu
          label={t("screens.musicPage.artistDiscography.filterTheDiscography")}
          showsWords
          filtersLabel={t("common.filters")}
          clearLabel={t("ui.filterMenu.clearFilters")}
          countLabel={(count) => t("common.countFiltersOn", { count })}
          groups={groups}
          selected={chosen}
          onChange={setChosen}
        />
      }
      tiles={shown.map((release) => {
        const { albumId } = release;
        const cover = (
          <MusicArtwork
            src={albumId === null ? release.coverUrl : albumArtworkUrl(albumId)}
            label={release.title}
            className="w-full"
          />
        );

        return {
          key: release.id,
          tile: (
            <MusicTile
              title={release.title}
              detail={[
                release.year?.toString(),
                release.type === null ? undefined : RELEASE_TYPE_NAMES[release.type].one,
              ]
                .filter((part) => part !== undefined)
                .join(" · ")}
              artwork={
                albumId === null ? (
                  <div className="opacity-55">{cover}</div>
                ) : (
                  <CoverOrigin name={`album:${albumId}`}>{cover}</CoverOrigin>
                )
              }
              {...(albumId === null ? {} : { badge: t("common.inYourLibrary") })}
              {...(albumId === null
                ? {
                    onPointingAt: () => {
                      restOn(release);
                    },
                    onPointingAway: stopResting,
                  }
                : {})}
              onOpen={() => {
                if (albumId === null) {
                  ask(release);
                } else {
                  takeOffCover(`album:${albumId}`, cover);
                  letGoOfReadingAhead();
                  open({ kind: "album", id: albumId });
                }
              }}
              {...(albumId === null && mayRequestMusic
                ? {
                    onRequest: () => {
                      ask(release);
                    },
                  }
                : {})}
            />
          ),
        };
      })}
    />
  );
};

ArtistDiscography.displayName = "ArtistDiscography";

export { ArtistDiscography };
