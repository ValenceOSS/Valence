import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon } from "@keyline-icons/react";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { AlbumShelf } from "@ValenceScreens/components/AlbumShelf/AlbumShelf";
import { ArtistShelf } from "@ValenceScreens/components/ArtistShelf/ArtistShelf";
import { PlaylistShelf } from "@ValenceScreens/components/PlaylistShelf/PlaylistShelf";
import { TrackList } from "@ValenceScreens/components/TrackList/TrackList";
import { writeMusicView } from "@ValenceClient/music/musicView";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import { useLightTheMusic } from "@ValenceScreens/music/useLightTheMusic";
import { NotInYourLibrary } from "@ValenceScreens/components/MusicPage/components/MusicSearchView/components/NotInYourLibrary/NotInYourLibrary";
import type { MusicSearchViewProps } from "@ValenceScreens/components/MusicPage/components/MusicSearchView/MusicSearchView.types";
import { t } from "@ValenceI18n/t";

const SETTLE_MS = 250;

/**
 * Searching the music: one box, and songs, artists, albums and playlists under it as they match,
 * then the artists and albums there are to ask for beyond the library.
 *
 * What is typed goes into the address once somebody pauses, so a search can be gone back to and
 * the back button does not step through it a letter at a time. Before anything is typed, every
 * album is shown by title, which is the other way people look for a record.
 *
 * @param query - What the address says was searched for.
 */
const MusicSearchView = ({ query }: MusicSearchViewProps) => {
  const { replace } = usePlace();
  const { player } = useMusicPlayer();
  const [typed, setTyped] = useState(query);
  const asked = useQuery(musicQueries.search(query));
  const requestable = useRequestableKinds();
  const mayAskForMusic = requestable.has("artist") || requestable.has("album");
  const everything = useQuery({ ...musicQueries.albums("title"), enabled: query.trim() === "" });

  useLightTheMusic(null);

  useEffect(() => {
    if (typed === query) {
      return;
    }

    const timer = setTimeout(() => {
      replace({ listen: writeMusicView({ kind: "search", query: typed }) });
    }, SETTLE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [typed, query, replace]);

  const found = asked.data;
  const isEmpty =
    found !== undefined &&
    found.tracks.length + found.albums.length + found.artists.length + found.playlists.length === 0;

  return (
    <div className="flex flex-col gap-12 pt-2 pb-12">
      <div className={MUSIC_LANES.page}>
        <Field label={t("common.searchMusic")} hideLabel className="max-w-2xl">
          <Input
            type="search"
            size="lg"
            icon={SearchIcon}
            autoFocus
            placeholder={t("screens.musicPage.musicSearchView.whatDoYouWantToListen")}
            value={typed}
            onValueChange={setTyped}
          />
        </Field>
      </div>

      {query.trim() === "" ? (
        everything.isPending ? (
          <div className={MUSIC_LANES.page}>
            <Skeleton
              label={t("screens.musicPage.musicSearchView.readingEveryAlbum")}
              className="h-48 w-full"
            />
          </div>
        ) : (
          <AlbumShelf
            heading={t("screens.musicPage.musicSearchView.everyAlbum")}
            layout="grid"
            albums={everything.data ?? []}
          />
        )
      ) : asked.isPending ? (
        <div className={MUSIC_LANES.page}>
          <Skeleton label={t("common.searching")} className="h-48 w-full" />
        </div>
      ) : isEmpty ? (
        <>
          <EmptyState
            icon={SearchIcon}
            title={t("screens.musicPage.musicSearchView.nothingInYourLibraryMatchesQuery", {
              query,
            })}
            detail={
              mayAskForMusic
                ? t("screens.musicPage.musicSearchView.hereIsWhatThereIsToAskFor")
                : t("common.tryFewerWords")
            }
          />

          <NotInYourLibrary query={query} />
        </>
      ) : (
        <>
          {(found?.tracks ?? []).length === 0 ? null : (
            <section
              aria-label={t("common.songs2")}
              className={`flex flex-col gap-3 ${MUSIC_LANES.tracks}`}
            >
              <h2 className="px-3 text-lg font-semibold tracking-tight text-text">
                {t("common.songs2")}
              </h2>
              <TrackList
                label={t("screens.musicPage.musicSearchView.songsMatchingQuery", { query })}
                tracks={found?.tracks ?? []}
                showsArtwork
                onPlay={(index) => {
                  player.play(found?.tracks ?? [], index, {
                    source: { kind: "search", id: null, name: `“${query}”` },
                  });
                }}
              />
            </section>
          )}
          <ArtistShelf heading={t("common.artists")} artists={found?.artists ?? []} />
          <AlbumShelf heading={t("common.albums")} albums={found?.albums ?? []} />
          <PlaylistShelf heading={t("common.playlists")} playlists={found?.playlists ?? []} />

          <NotInYourLibrary query={query} />
        </>
      )}
    </div>
  );
};

MusicSearchView.displayName = "MusicSearchView";

export { MusicSearchView };
