import { isBookRequest } from '@ValenceContracts/functions/isBookRequest';
import { whySearchFailed } from '@ValenceClient/query/whySearchFailed';
import { DEFAULT_RELEASE_TYPES } from '@ValenceContracts/schemas/MediaRequest';
import { notify } from '@ValenceUI/notify';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search as SearchIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { FormField } from '@ValenceUI/FormField';
import { Icon } from '@ValenceUI/Icon';
import { SelectField } from '@ValenceUI/SelectField';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Spinner } from '@ValenceUI/Spinner';
import { NothingHere } from '@ValenceUI/NothingHere';
import { ScopedField } from '@ValenceUI/ScopedField';
import { searchCatalogue } from '@ValenceClient/admin/fetchAdmin';
import { ReleaseSearchPanel } from '@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/ReleaseSearchPanel';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import {
  askForMedia,
  findReleasesFor,
  searchMusicCatalogue,
} from '@ValenceClient/requests/fetchMediaRequests';
import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { ReleaseTypeChooser } from '@ValenceScreens/components/ReleaseTypeChooser/ReleaseTypeChooser';
import { SeasonChooser } from '@ValenceScreens/components/SeasonChooser/SeasonChooser';
import { ReleasePickTable } from '@ValenceScreens/components/AdminArea/components/ReleasePickTable/ReleasePickTable';
import { CatalogueMatchList } from '@ValenceScreens/components/AdminArea/components/CatalogueMatchList/CatalogueMatchList';
import { MusicMatchList } from '@ValenceScreens/components/AdminArea/components/MusicMatchList/MusicMatchList';
import { PosterMatchList } from '@ValenceScreens/components/AdminArea/components/PosterMatchList/PosterMatchList';
import { searchAskable } from '@ValenceClient/requests/fetchAskable';
import { askedBookIdOf } from '@ValenceClient/requests/askedBookIdOf';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import { describeMusicMatch } from '@ValenceScreens/components/AdminArea/components/MusicMatchList/describeMusicMatch';
import type { CatalogueMatch } from '@ValenceClient/admin/fetchAdmin';
import type { Release, ReleaseSearchOutcome } from '@ValenceContracts/schemas/Indexer';
import type {
  MediaRequestAsk,
  MediaRequestKind,
  MusicCatalogueHit,
  ReleaseType,
} from '@ValenceContracts/schemas/MediaRequest';
import type { AskForMediaDialogProps } from './AskForMediaDialog.types';
import { say } from '@ValenceI18n/say';

const INDEXERS = 'indexers';

const KINDS: readonly { id: MediaRequestKind; label: string; searchFor: string }[] = [
  {
    id: 'film',
    label: say('common.films'),
    searchFor: say('screens.adminArea.matchPicker.searchForAFilm'),
  },
  {
    id: 'series',
    label: say('common.series'),
    searchFor: say('screens.adminArea.matchPicker.searchForASeries'),
  },
  {
    id: 'artist',
    label: say('common.artists'),
    searchFor: say('screens.adminArea.askForMediaDialog.searchForAnArtist'),
  },
  {
    id: 'album',
    label: say('common.albums'),
    searchFor: say('screens.adminArea.searchForARecord'),
  },
  {
    id: 'book',
    label: say('screens.adminArea.askForMediaDialog.audiobooks'),
    searchFor: say('screens.adminArea.askForMediaDialog.searchForAnAudiobook'),
  },
];

type Chosen = {
  title: string;
  year: number | null;
  overview: string | null;
  tmdbId: number | null;
  musicBrainzId: string | null;
  bookId: string | null;
};

/**
 * A film or series the catalogue offered, as the thing chosen to ask for.
 *
 * @param match - What the catalogue offered.
 * @returns It chosen.
 */
const chosenFilm = (match: CatalogueMatch): Chosen => ({
  title: match.title,
  year: match.year,
  overview: match.overview,
  tmdbId: Number(match.externalId),
  musicBrainzId: null,
  bookId: null,
});

/**
 * An artist or album MusicBrainz found, as the thing chosen to ask for.
 *
 * @param match - What was found.
 * @returns It chosen.
 */
const chosenMusic = (match: MusicCatalogueHit): Chosen => ({
  title: match.title,
  year: match.kind === 'album' ? match.year : null,
  overview: describeMusicMatch(match),
  tmdbId: null,
  musicBrainzId: match.musicBrainzId,
  bookId: null,
});

/**
 * An audiobook Audible sells, or a book Open Library knows, as the thing chosen to ask for.
 *
 * @param book - What was found.
 * @returns It chosen.
 */
const chosenBook = (book: CatalogueTitle): Chosen => ({
  title: book.title,
  year: book.year,
  overview: book.overview,
  tmdbId: null,
  musicBrainzId: null,
  bookId: book.id,
});

/**
 * What a book found is shown with: who wrote it, and what it is about.
 *
 * @param book - What was found.
 * @returns The line under its title.
 */
const detailOfBook = (book: CatalogueTitle): string =>
  [book.subtitle, book.overview].filter((part) => part !== null).join(' · ') ||
  say('common.noSynopsis');

const THE_LIBRARYS = 'library';

const LATER_PICKS: Readonly<Record<MediaRequestKind, string>> = {
  film: '',
  series: say('screens.adminArea.askForMediaDialog.laterEpisodesWaitForAPick'),
  artist: say('screens.adminArea.askForMediaDialog.laterAlbumsWaitForAPick'),
  album: '',
  song: '',
  book: '',
  bookSeries: '',
};

const PICKING = [
  { id: 'best', label: say('screens.adminArea.askForMediaDialog.theBestByItsQuality') },
  { id: 'hand', label: say('screens.adminArea.askForMediaDialog.iWillPickIt') },
] as const;

/**
 * Asks for a film, a series, an artist, an album or an audiobook: the catalogue — TMDB,
 * MusicBrainz for music, or Audible and Open Library for an audiobook — is searched for it by name,
 * and once one is chosen, it says the quality wanted — a profile of
 * its own, or its library's, which also says how long a film is held before it is searched for —
 * a series which of its seasons are wanted, or every one and whatever comes later, and an artist
 * which kinds of their releases are, now and as they come out.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called when it is dismissed.
 * @param onAsked - Told the request once it is made.
 */
const AskForMediaDialog = ({ isOpen, onClose, onAsked }: AskForMediaDialogProps) => {
  const [kind, setKind] = useState<MediaRequestKind>('film');
  const [isSearchingIndexers, setIsSearchingIndexers] = useState(false);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<CatalogueMatch[] | { problem: string } | null>(null);
  const [musicMatches, setMusicMatches] = useState<
    MusicCatalogueHit[] | { problem: string } | null
  >(null);
  const [bookMatches, setBookMatches] = useState<CatalogueTitle[] | { problem: string } | null>(
    null,
  );
  const [isSearching, setIsSearching] = useState(false);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [releaseTypes, setReleaseTypes] = useState<ReleaseType[]>([...DEFAULT_RELEASE_TYPES]);
  const [seasons, setSeasons] = useState<number[] | null>(null);
  const [followsNew, setFollowsNew] = useState(true);
  const [isPickedByHand, setIsPickedByHand] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [found, setFound] = useState<{ outcome: ReleaseSearchOutcome; at: number } | null>(null);
  const [isFinding, setIsFinding] = useState(false);
  const [pickingId, setPickingId] = useState<string | null>(null);
  const profiles = useQuery({ ...requestsQueries.profiles(), enabled: isOpen });
  const isMusic = isMusicRequest(kind);
  const isBook = isBookRequest(kind);
  const qualities = [
    { id: THE_LIBRARYS, label: say('common.theLibrarysOwnProfile') },
    ...(profiles.data ?? [])
      .filter((profile) => profile.kind === (isMusic ? 'music' : 'video'))
      .map((profile) => ({ id: profile.id, label: profile.name })),
  ];
  const [problem, setProblem] = useState<string | null>(null);

  const isReady =
    chosen !== null &&
    (seasons === null || seasons.length > 0) &&
    (kind !== 'artist' || releaseTypes.length > 0);

  const look = () => {
    setIsSearching(true);
    setProblem(null);

    if (kind === 'artist' || kind === 'album') {
      const lookForMusic = async () => {
        try {
          setMusicMatches(await searchMusicCatalogue(query.trim(), kind));
        } catch (error) {
          setMusicMatches({ problem: whySearchFailed(error instanceof Error ? error : null) });
        }

        setIsSearching(false);
      };

      void lookForMusic();

      return;
    }

    if (kind === 'book') {
      const lookForBooks = async () => {
        try {
          setBookMatches(await searchAskable(query.trim(), 'book'));
        } catch (error) {
          setBookMatches({ problem: whySearchFailed(error instanceof Error ? error : null) });
        }

        setIsSearching(false);
      };

      void lookForBooks();

      return;
    }

    void searchCatalogue(query.trim(), kind === 'film' ? 'movie' : 'tv').then((found) => {
      setMatches(found);
      setIsSearching(false);
    });
  };

  const asking = (): MediaRequestAsk | null =>
    chosen === null
      ? null
      : {
          kind,
          ...(chosen.tmdbId === null ? {} : { tmdbId: chosen.tmdbId }),
          ...(chosen.musicBrainzId === null ? {} : { musicBrainzId: chosen.musicBrainzId }),
          ...(chosen.bookId === null
            ? {}
            : { ...askedBookIdOf(chosen.bookId), bookFormats: ['audiobook' as const] }),
          ...(profileId === null ? {} : { profileId }),
          isPickedByHand,
          ...(kind === 'series' ? { seasons, followsNewSeasons: followsNew } : {}),
          ...(kind === 'artist' ? { releaseTypes } : {}),
        };

  const findReleases = () => {
    const asked = asking();

    if (asked === null) {
      return;
    }

    setIsFinding(true);
    setProblem(null);

    void findReleasesFor(asked)
      .then(({ value, refusal }) => {
        if (value === null) {
          setProblem(
            refusal?.message ??
              say('screens.adminArea.askForMediaDialog.theIndexersCouldNotBeAsked'),
          );

          return;
        }

        setFound({ outcome: value, at: Date.now() });
      })
      .finally(() => {
        setIsFinding(false);
      });
  };

  const ask = (release: Release | null = null) => {
    const asked = asking();

    if (asked === null) {
      return;
    }

    setIsAsking(true);
    setPickingId(release?.id ?? null);
    setProblem(null);

    void askForMedia({ ...asked, ...(release === null ? {} : { release }) })
      .then(({ value, refusal }) => {
        if (value === null) {
          setProblem(refusal?.message ?? say('common.thatCouldNotBeRequested'));

          return;
        }

        notify.worked(say('screens.adminArea.askForMediaDialog.askedForIt'));
        onAsked(value);
        setChosen(null);
        setMatches(null);
        setMusicMatches(null);
        setBookMatches(null);
        setFound(null);
        setQuery('');
        onClose();
      })
      .finally(() => {
        setIsAsking(false);
        setPickingId(null);
      });
  };

  const close = () => {
    setIsSearchingIndexers(false);
    onClose();
  };

  return (
    <DialogCompanion
      label={say('common.requestMedia')}
      isOpen={isOpen}
      onClose={close}
      size="stage"
    >
      <DialogTitle
        size="compact"
        title={say('common.requestMedia')}
        detail={say('screens.adminArea.askForMediaDialog.findAFilmASeriesAn')}
      />

      <DialogContent
        className={cn(
          'flex flex-col gap-4',
          (found !== null && chosen !== null) || isSearchingIndexers
            ? 'min-h-0 flex-1 overflow-hidden'
            : '',
        )}
      >
        {isSearchingIndexers ? (
          <ReleaseSearchPanel query={query} />
        ) : found !== null && chosen !== null ? (
          <ReleasePickTable
            kind={isMusicRequest(kind) ? 'music' : isBookRequest(kind) ? 'book' : 'video'}
            found={found.outcome}
            foundAt={found.at}
            pickingId={pickingId}
            emptyMessage={say('screens.adminArea.askForMediaDialog.nothingTheIndexersHaveIsFor')}
            onPick={(release) => {
              ask(release);
            }}
          />
        ) : chosen === null ? (
          <>
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(event) => {
                event.preventDefault();

                if (query.trim() !== '') {
                  look();
                }
              }}
            >
              <ScopedField
                label={KINDS.find((one) => one.id === kind)?.searchFor ?? say('common.search')}
                isLabelHidden
                placeholder={
                  KINDS.find((one) => one.id === kind)?.searchFor ?? say('common.search')
                }
                value={query}
                onValueChange={setQuery}
                choices={[
                  {
                    label: say('screens.adminArea.addLibraryDialog.type'),
                    options: [
                      ...KINDS.map(({ id, label }) => ({ id, label })),
                      { id: INDEXERS, label: say('common.indexers') },
                    ],
                    value: kind,
                    onChange: (next) => {
                      if (next === INDEXERS) {
                        setIsSearchingIndexers(true);

                        return;
                      }

                      const picked = KINDS.find((one) => one.id === next)?.id;

                      if (picked !== undefined) {
                        setKind(picked);
                        setMatches(null);
                        setMusicMatches(null);
                        setBookMatches(null);
                        setProfileId(null);
                      }
                    },
                  },
                ]}
                className="min-w-0 flex-1"
              />

              <Button
                type="submit"
                variant="secondary"
                disabled={query.trim() === ''}
                isLoading={isSearching}
              >
                <Icon of={SearchIcon} size={16} />
                {say('common.search')}
              </Button>
            </form>

            {isSearching ? <Spinner label={say('common.askingTheCatalogue')} size="sm" /> : null}

            {isSearching ||
            (isMusic ? musicMatches : isBook ? bookMatches : matches) !== null ? null : (
              <NothingHere
                of={SearchIcon}
                fills
                title={say('screens.adminArea.askForMediaDialog.findSomethingToRequest')}
                detail={say('screens.adminArea.askForMediaDialog.searchTheCatalogueAboveOr')}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setIsSearchingIndexers(true);
                    }}
                  >
                    {say('screens.adminArea.askForMediaDialog.searchTheIndexers')}
                  </Button>
                }
              />
            )}

            {isSearching ? null : isBook ? (
              bookMatches === null ? null : 'problem' in bookMatches ? (
                <p role="alert" className="font-body text-sm text-text-muted">
                  {bookMatches.problem}
                </p>
              ) : bookMatches.length === 0 ? (
                <p className="font-body text-sm text-text-muted">
                  {say('common.nothingCameBackUnderThatName')}
                </p>
              ) : (
                <PosterMatchList
                  matches={bookMatches.map((book) => ({
                    id: book.id,
                    title: book.title,
                    year: book.year,
                    detail: detailOfBook(book),
                    posterUrl: book.posterUrl,
                  }))}
                  onChoose={(id) => {
                    const book = bookMatches.find((one) => one.id === id);

                    if (book !== undefined) {
                      setChosen(chosenBook(book));
                    }
                  }}
                />
              )
            ) : isMusic ? (
              musicMatches === null ? null : 'problem' in musicMatches ? (
                <p role="alert" className="font-body text-sm text-text-muted">
                  {musicMatches.problem}
                </p>
              ) : musicMatches.length === 0 ? (
                <p className="font-body text-sm text-text-muted">
                  {say('screens.adminArea.askForMediaDialog.musicBrainzKnowsNothingUnderThatName')}
                </p>
              ) : (
                <MusicMatchList
                  matches={musicMatches}
                  onChoose={(match) => {
                    setChosen(chosenMusic(match));
                  }}
                />
              )
            ) : matches === null ? null : 'problem' in matches ? (
              <p role="alert" className="font-body text-sm text-text-muted">
                {matches.problem}
              </p>
            ) : matches.length === 0 ? (
              <p className="font-body text-sm text-text-muted">
                {say('common.nothingCameBackUnderThatName')}
              </p>
            ) : (
              <CatalogueMatchList
                matches={matches}
                onChoose={(match) => {
                  setChosen(chosenFilm(match));
                }}
              />
            )}
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-sm font-medium text-text">
                  {chosen.title}
                  {chosen.year === null ? '' : ` (${chosen.year.toString()})`}
                </span>
                <span className="line-clamp-3 font-body text-xs text-text-muted">
                  {chosen.overview ?? (isMusic ? '' : say('common.noSynopsis'))}
                </span>
              </span>

              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setChosen(null);
                  setSeasons(null);
                  setFollowsNew(true);
                  setFound(null);
                }}
              >
                {say('common.chooseAnother')}
              </Button>
            </div>

            {isMusic || isBook ? null : (
              <SelectField
                label={say('common.quality')}
                description={say('common.theProfileItsReleasesAreJudged')}
                options={qualities}
                value={profileId ?? THE_LIBRARYS}
                onSelect={(next) => {
                  setProfileId(next === THE_LIBRARYS ? null : next);
                }}
                placeholder={say('common.theLibrarysOwnProfile')}
              />
            )}

            {kind !== 'artist' ? null : (
              <ReleaseTypeChooser value={releaseTypes} onChange={setReleaseTypes} />
            )}

            {kind !== 'series' || chosen.tmdbId === null ? null : (
              <SeasonChooser
                tmdbId={chosen.tmdbId}
                seasons={seasons}
                onChange={setSeasons}
                followsNew={followsNew}
                onFollowsNew={setFollowsNew}
              />
            )}

            <FormField
              label={say('common.release')}
              description={
                isPickedByHand
                  ? say('screens.adminArea.askForMediaDialog.youPickFromWhatTheIndexers', {
                      LATER_PICKS: LATER_PICKS[kind],
                    })
                  : say('screens.adminArea.askForMediaDialog.theBestReleaseByItsQuality')
              }
            >
              <SegmentedRow
                label={say('common.release')}
                size="sm"
                items={PICKING}
                value={isPickedByHand ? 'hand' : 'best'}
                onSelect={(next) => {
                  setIsPickedByHand(next === 'hand');
                }}
              />
            </FormField>
          </>
        )}
      </DialogContent>

      <DialogFooter
        note={problem}
        dismiss={{ onChoose: close }}
        confirm={
          found !== null || isSearchingIndexers
            ? undefined
            : isPickedByHand
              ? {
                  label: say('screens.adminArea.askForMediaDialog.findReleases'),
                  isDisabled: !isReady,
                  isLoading: isFinding,
                  onChoose: findReleases,
                }
              : {
                  label: say('common.request'),
                  isDisabled: !isReady,
                  isLoading: isAsking,
                  onChoose: () => {
                    ask();
                  },
                }
        }
      >
        {found === null && !isSearchingIndexers ? null : (
          <Button
            variant="secondary"
            onClick={() => {
              if (isSearchingIndexers) {
                setIsSearchingIndexers(false);

                return;
              }

              setFound(null);
            }}
          >
            {say('common.back')}
          </Button>
        )}
      </DialogFooter>
    </DialogCompanion>
  );
};

AskForMediaDialog.displayName = 'AskForMediaDialog';

export { AskForMediaDialog };
