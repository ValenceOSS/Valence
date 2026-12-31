import { isVideoKind } from "@ValenceContracts/functions/isVideoKind";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { byMediaId } from "@ValenceClient/playback/watchProgress";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { SegmentedRow } from "@ValenceMobile/components/SegmentedRow/SegmentedRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { Asked } from "@ValenceMobile/components/TheSearch/components/Asked/Asked";
import { Discovered } from "@ValenceMobile/components/TheSearch/components/Discovered/Discovered";
import { TheDiscoverPointer } from "@ValenceMobile/components/TheSearch/components/TheDiscoverPointer/TheDiscoverPointer";
import { TheDiscoverResults } from "@ValenceMobile/components/TheSearch/components/TheDiscoverResults/TheDiscoverResults";
import { TheResults } from "@ValenceMobile/components/TheSearch/components/TheResults/TheResults";
import { TheSearchBox } from "@ValenceMobile/components/TheSearch/components/TheSearchBox/TheSearchBox";
import { TheRecentSearches } from "@ValenceMobile/components/TheSearch/components/TheRecentSearches/TheRecentSearches";
import type { ChosenSearch } from "@ValenceMobile/components/TheSearch/components/TheSearchBox/TheSearchBox.types";
import { useRecentSearches } from "@ValenceClient/recentSearches/useRecentSearches";
import { TheBookResults } from "@ValenceMobile/components/TheSearch/components/TheBookResults/TheBookResults";
import { TheMusicResults } from "@ValenceMobile/components/TheSearch/components/TheMusicResults/TheMusicResults";
import type { TheSearchProps } from "@ValenceMobile/components/TheSearch/TheSearch.types";
import { t } from "@ValenceI18n/t";

const KINDS = [
  { id: "everything", label: t("common.everything") },
  { id: "films", label: t("common.films") },
  { id: "shows", label: t("common.shows") },
] as const;

const MUSIC = { id: "music", label: t("common.music") } as const;

const BOOKS = { id: "books", label: t("common.books") } as const;

const SIDES = [
  { id: "discover", label: t("common.discover") },
  { id: "asked", label: t("common.requested") },
] as const;

/**
 * Looks through every library at once, as the web's search does, for everything or for films,
 * programmes, music or books alone — and, for somebody who may ask for things, points to what
 * Discover has of the same name that the library does not, to show in its place.
 *
 * Before anything is typed it is where somebody who may ask for things finds something new — what
 * is trending, popular and coming — and follows what has been asked for until it arrives, so that
 * looking for a film is one place whether or not the server has it.
 *
 * @param onLookAt - Told to open a title.
 * @param onLookAtShow - Told to open a programme.
 * @param onAsk - Told to open something to ask for, or null for somebody who may not.
 * @param onAlbum - Told which album to open, from what music matched.
 * @param onArtist - Told which artist to open.
 * @param onPlaylist - Told which playlist to open.
 * @param onBook - Told which book to open, from what books matched.
 * @param searchingFor - What to look for, where the field it is typed in lives in a bar above rather
 *   than here — which leaves out this page's own title and field, and draws it over the page behind.
 * @param onChooseSearch - Told which recent search was chosen, to put in the field where that lives
 *   above.
 * @param header - What goes above the results, such as room for that bar.
 * @param onScrolled - Told whether it has been scrolled from its top.
 * @param onSeeAll - Told somebody wants the whole of one of Discover's lists, or everything a search
 *   found of one kind.
 * @param side - Whether what is new or what has been asked for is shown before anything is typed,
 *   held above it so a button elsewhere can open what has been asked for.
 * @param onSide - Told which of those somebody chose.
 */
const TheSearch = ({
  onLookAt,
  onLookAtShow,
  onAsk,
  onAlbum,
  onArtist,
  onPlaylist,
  onBook,
  searchingFor: typedAbove,
  header,
  onChooseSearch,
  onScrolled,
  onSeeAll,
  side,
  onSide,
}: TheSearchProps) => {
  const libraries = useQuery(libraryQueries.all());
  const watched = useQuery(viewingQueries.progress());
  const [typedHere, setSearchingFor] = useState("");
  const isTypedAbove = typedAbove !== undefined;
  const searchingFor = typedAbove ?? typedHere;
  const [kind, setKind] = useState<string>("everything");
  const [discoveringFor, setDiscoveringFor] = useState<string | null>(null);
  const [chosen, setChosen] = useState<ChosenSearch | null>(null);
  const recent = useRecentSearches();

  /**
   * Remembers what was searched for, now that something it found is being opened.
   *
   * @param open - What opens it.
   * @returns The same, remembering first.
   */
  const opening =
    <Given extends string[]>(open: (...given: Given) => void) =>
    (...given: Given) => {
      recent.remember(searchingFor);
      open(...given);
    };

  const chooseSearch = (words: string) => {
    recent.remember(words);

    if (isTypedAbove) {
      onChooseSearch?.(words);
    } else {
      setChosen({ words });
    }
  };
  const howFarThrough = useMemo(() => {
    const howFar = byMediaId(watched.data ?? []);

    return (mediaId: string) => {
      const known = howFar.get(mediaId);

      return known === undefined ? 0 : watchedFraction(known);
    };
  }, [watched.data]);
  const watchable = useMemo(
    () =>
      (libraries.data ?? [])
        .filter((library) => isVideoKind(library.kind))
        .map((library) => library.id),
    [libraries.data],
  );
  const hasMusic = (libraries.data ?? []).some((library) => library.kind === "music");
  const hasBooks = (libraries.data ?? []).some((library) => library.kind === "books");

  return (
    <Screen
      scrolls
      isSeeThrough={isTypedAbove}
      {...(onScrolled === undefined ? {} : { onScrolled })}
    >
      {header}

      {isTypedAbove ? null : (
        <>
          <Words size="title">{t("common.search")}</Words>

          <TheSearchBox
            placeholder={[
              t("common.filmsProgrammesPeople"),
              ...(hasMusic ? ["music"] : []),
              ...(hasBooks ? ["books"] : []),
            ].join(", ")}
            onSettle={setSearchingFor}
            chosen={chosen}
            onSubmit={recent.remember}
          />
        </>
      )}

      {searchingFor === "" ? (
        <TheRecentSearches
          searches={recent.searches}
          onChoose={chooseSearch}
          onForget={recent.forget}
          onClear={recent.clear}
        />
      ) : null}

      {searchingFor === "" ? (
        onAsk === null ? (
          <Words tone="muted">{t("phone.theSearch.everythingInEveryLibrary")}</Words>
        ) : (
          <>
            <SegmentedRow
              label={t("common.whatToShow")}
              items={SIDES}
              value={side}
              onSelect={onSide}
            />

            {side === "asked" ? (
              <Asked onAsk={onAsk} />
            ) : (
              <Discovered onAsk={onAsk} {...(onSeeAll === undefined ? {} : { onSeeAll })} />
            )}
          </>
        )
      ) : onAsk !== null && discoveringFor === searchingFor ? (
        <TheDiscoverResults
          asked={searchingFor}
          onAsk={opening(onAsk)}
          onBack={() => {
            setDiscoveringFor(null);
          }}
          {...(onSeeAll === undefined ? {} : { onSeeAll })}
        />
      ) : (
        <>
          <SegmentedRow
            label={t("common.whatToLookFor")}
            fills
            items={[...KINDS, ...(hasMusic ? [MUSIC] : []), ...(hasBooks ? [BOOKS] : [])]}
            value={kind}
            onSelect={setKind}
          />

          {kind === "music" || kind === "books" ? null : (
            <TheResults
              asked={searchingFor}
              kind={kind === "films" || kind === "shows" ? kind : null}
              libraryIds={watchable}
              howFarThrough={howFarThrough}
              onLookAt={opening(onLookAt)}
              onLookAtShow={opening(onLookAtShow)}
            />
          )}

          {hasMusic && (kind === "everything" || kind === "music") ? (
            <TheMusicResults
              asked={searchingFor}
              isOnItsOwn={kind === "music"}
              onAlbum={opening(onAlbum)}
              onArtist={opening(onArtist)}
              onPlaylist={opening(onPlaylist)}
            />
          ) : null}

          {hasBooks && (kind === "everything" || kind === "books") ? (
            <TheBookResults
              asked={searchingFor}
              isOnItsOwn={kind === "books"}
              onBook={opening(onBook)}
            />
          ) : null}

          {onAsk === null || kind === "music" || kind === "books" ? null : (
            <TheDiscoverPointer asked={searchingFor} onDiscover={setDiscoveringFor} />
          )}
        </>
      )}
    </Screen>
  );
};

TheSearch.displayName = "TheSearch";

export { TheSearch };
