import { MissingSongDialog } from '@ValenceScreens/components/MissingSongDialog/MissingSongDialog';
import { useMayRequestSongs } from '@ValenceClient/requests/useMayRequestSongs';
import type { CatalogueTrack } from '@ValenceContracts/schemas/CatalogueTitle';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import { useMe } from '@ValenceClient/requests/useMe';
import { SpacedTime } from '@ValenceUI/SpacedTime';
import { askableReadAgainIn } from '@ValenceClient/requests/askableReadAgainIn';
import { DEFAULT_RELEASE_TYPES } from '@ValenceContracts/schemas/MediaRequest';
import { useEffect, useState } from 'react';
import { Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import {
  BookOpen as BookOpenIcon,
  ChevronDown as ChevronDownIcon,
  CircleX as CircleXIcon,
  Headphones as HeadphonesIcon,
  Layers as LayersIcon,
  ListVideo as ListVideoIcon,
  Plus as PlusIcon,
  Send as SendIcon,
  SquarePlay as SquarePlayIcon,
} from '@keyline-icons/react';
import { DownloadProgressReadout } from '@ValenceScreens/components/DownloadProgressReadout/DownloadProgressReadout';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Dialog } from '@ValenceUI/Dialog';
import { EmbeddedVideo } from '@ValenceUI/EmbeddedVideo';
import { DialogContent } from '@ValenceUI/DialogContent';
import { Icon } from '@ValenceUI/Icon';
import { ProgressBar } from '@ValenceUI/ProgressBar';
import { ReadMore } from '@ValenceUI/ReadMore';
import { Spinner } from '@ValenceUI/Spinner';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { saidByTheServer } from '@ValenceClient/query/saidByTheServer';
import { askableWhileReading } from '@ValenceClient/requests/askableWhileReading';
import {
  askForMedia,
  joinMediaRequest,
  removeMediaRequest,
} from '@ValenceClient/requests/fetchMediaRequests';
import { describeOthersStillWanting } from '@ValenceClient/requests/describeOthersStillWanting';
import { describeWhoElseAsked } from '@ValenceClient/requests/describeWhoElseAsked';
import { describeMyProfileAsk } from '@ValenceClient/requests/describeMyProfileAsk';
import { mayJoinRequest } from '@ValenceClient/requests/mayJoinRequest';
import { askersOf } from '@ValenceContracts/functions/askersOf';
import { isAskedByMe } from '@ValenceContracts/functions/isAskedByMe';
import { askingFor } from '@ValenceClient/requests/askingFor';
import { useRequestableKinds } from '@ValenceClient/requests/useRequestableKinds';
import { useRequestableBookFormats } from '@ValenceClient/requests/useRequestableBookFormats';
import { firstBookFormatsOf } from '@ValenceClient/requests/firstBookFormatsOf';
import { asinOfBookId } from '@ValenceContracts/functions/asinOfBookId';
import { seasonsWithItemsOf } from '@ValenceClient/requests/seasonsWithItemsOf';
import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { CastGrid } from '@ValenceScreens/components/CastGrid/CastGrid';
import type { CastMember } from '@ValenceScreens/components/CastGrid/CastGrid.types';
import { AgeRating } from '@ValenceUI/AgeRating';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { Skeleton } from '@ValenceUI/Skeleton';
import { ReleaseTypeChooser } from '@ValenceScreens/components/ReleaseTypeChooser/ReleaseTypeChooser';
import { SlidingList } from '@ValenceScreens/components/SlidingList/SlidingList';
import { AlbumTracks } from '@ValenceScreens/components/AskableDialog/components/AlbumTracks/AlbumTracks';
import { useOpenByName } from '@ValenceScreens/music/useOpenByName';
import { useLoadedImage } from '@ValenceScreens/music/useLoadedImage';
import { catalogueArtistPictureUrl } from '@ValenceClient/music/catalogueArtistPictureUrl';
import { Checkbox } from '@ValenceUI/Checkbox';
import { ChooseQualityDialog } from '@ValenceScreens/components/AskableDialog/components/ChooseQualityDialog/ChooseQualityDialog';
import { SeasonChooser } from '@ValenceScreens/components/SeasonChooser/SeasonChooser';
import { describeAskableFacts } from '@ValenceClient/requests/describeAskableFacts';
import { describeStanding } from '@ValenceClient/requests/describeStanding';
import { readAsking } from './readAsking';
import { progressOfRequest } from '@ValenceClient/requests/progressOfRequest';
import { catalogueTrailerUrl } from '@ValenceScreens/library/catalogueTrailerUrl';
import { groupReleases } from '@ValenceClient/requests/groupReleases';
import { DialogSection } from '@ValenceScreens/components/DialogSection/DialogSection';
import { DialogSections } from '@ValenceScreens/components/DialogSections/DialogSections';
import { TrailerBackdrop } from '@ValenceScreens/components/TrailerBackdrop/TrailerBackdrop';
import { TitleLogo } from '@ValenceScreens/components/TitleLogo/TitleLogo';
import { catalogueTrailerStreamUrl } from '@ValenceClient/requests/catalogueTrailerStreamUrl';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { iconOfQuality } from '@ValenceScreens/library/iconOfQuality';
import { BookAboutSections } from '@ValenceScreens/components/BookAboutSections/BookAboutSections';
import { TitleHero } from '@ValenceScreens/components/TitleHero/TitleHero';
import { TintedGround } from '@ValenceScreens/components/TintedGround/TintedGround';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { nameTheReleaseDay } from '@ValenceClient/calendar/nameTheReleaseDay';
import { ArtworkCloseButton } from '@ValenceScreens/components/ArtworkCloseButton/ArtworkCloseButton';
import { ArtworkBackButton } from '@ValenceScreens/components/ArtworkBackButton/ArtworkBackButton';
import { RoundActions } from '@ValenceScreens/components/RoundActions/RoundActions';
import type { RoundAction } from '@ValenceScreens/components/RoundActions/RoundActions.types';
import { PlayWithRestart } from '@ValenceScreens/components/PlayWithRestart/PlayWithRestart';
import { PLAY_FACE } from '@ValenceUI/tokens/PLAY_FACE';
import { useArtworkTint } from '@ValenceScreens/library/useArtworkTint';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { DialogArrival } from '@ValenceScreens/components/DialogArrival/DialogArrival';
import { DialogHeadline } from '@ValenceScreens/components/DialogHeadline/DialogHeadline';
import { DialogHeadlinePart } from '@ValenceScreens/components/DialogHeadlinePart/DialogHeadlinePart';
import { askLinkedServer } from '@ValenceClient/linking/askLinkedServer';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { failureOfRefusal } from '@ValenceScreens/admin/failureOf';
import type {
  BookFormat,
  MediaRequestAsk,
  ReleaseType,
} from '@ValenceContracts/schemas/MediaRequest';
import { useMayStream } from '@ValenceClient/streams/useMayStream';
import { usePlayFromSource } from '@ValenceClient/streams/usePlayFromSource';
import { screenOfProfile } from '@ValenceClient/streams/screenOfProfile';
import { detectFromBrowser } from '@ValenceClient/playback/detectFromBrowser';
import { ChooseSourceDialog } from '@ValenceScreens/components/ChooseSourceDialog/ChooseSourceDialog';
import type { DialogConfirmation } from '@ValenceUI/DialogFooter.types';
import type { AskableDialogProps } from './AskableDialog.types';
import { STATUS_LOOK } from '@ValenceClient/status/STATUS_LOOK';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const FOLLOWED_EVERY_MS = 5000;

const ARRIVING_SONG_ROWS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

type Choosing = { asked: MediaRequestAsk; onAsked: () => void };

const BOOK_FORMAT_CHOICES: readonly {
  id: string;
  formats: readonly BookFormat[];
  label: () => string;
  icon: IconGlyph;
}[] = [
  { id: 'ebook', formats: ['ebook'], label: () => say('common.ebook'), icon: BookOpenIcon },
  {
    id: 'audiobook',
    formats: ['audiobook'],
    label: () => say('common.audiobook'),
    icon: HeadphonesIcon,
  },
  {
    id: 'both',
    formats: ['ebook', 'audiobook'],
    label: () => say('screens.bookDialog.ebookAndAudiobook'),
    icon: LayersIcon,
  },
];
/**
 * The page of a film, series, artist or album that can be asked for, opened from anywhere its
 * address names it: its artwork — a book's cover shown beside its title, as its own page shows it —
 * what it is, a book's told as Audible or Hardcover tell it where they know it, who is in it, and
 * where it stands — in the library
 * already, or on a linked server, where it opens that title's own page instead, as if it were here;
 * somewhere along being fetched; or there to be asked for, with
 * the seasons of a series or the kinds of an artist's releases to choose. A film that is not in the
 * library plays straight from a source a plugin offers, for somebody who may: Play chooses the best
 * stream and plays it, and Sources lets them choose. A series already asked
 * for can have more seasons added. An artist's albums can be asked for one at a time as well. Somebody's own request can be cancelled from here until it is in
 * the library, which deletes whatever it had started downloading.
 *
 * @param asking - The title the address names, as its kind and id, or nothing.
 * @param onClose - Called when it is dismissed.
 * @param onPlay - Called with the title to play once a film has started playing from a source.
 * @param onOpen - Called to open what is in the library already, in its place of asking — a title
 *   the library holds is not asked about, but opened as it would be anywhere else, unless the
 *   address asks for more of it, as a show's Request more does: then its seasons are offered, those
 *   held whole locked, and only what is missing is fetched.
 * @param onOpenPerson - Told whose page to open from its cast, and the part they played, where
 *   opening one is offered.
 * @param onAsk - Told to ask about another book instead, from a book's rows of others, and left
 *   out where those rows show only what the library holds.
 * @param onBack - Told to go back to whatever opened this, offered in place of closing it.
 * @param isPage - Whether to draw it as a page of its own, in place of a dialog over the page.
 * @param backLabel - What going back is called.
 */
const AskableDialog = ({
  asking,
  onClose,
  onOpen,
  onPlay,
  onOpenPerson,
  onAsk,
  onBack,
  backLabel,
  isPage = false,
}: AskableDialogProps) => {
  const cache = useQueryClient();
  const named = readAsking(asking);
  const found = useQuery({
    ...requestsQueries.askable(named?.kind ?? 'film', named?.id ?? null),
    refetchInterval: (query) =>
      askableReadAgainIn(query.state.data, query.state.dataUpdateCount, FOLLOWED_EVERY_MS),
  });
  const [seasons, setSeasons] = useState<number[] | null>(
    named?.season === undefined ? null : [named.season],
  );
  const [followsNew, setFollowsNew] = useState(true);
  const [adding, setAdding] = useState<number[] | null>([]);
  const [addsFollowing, setAddsFollowing] = useState(false);
  const [releaseTypes, setReleaseTypes] = useState<ReleaseType[]>([...DEFAULT_RELEASE_TYPES]);
  const offeredFormats = useRequestableBookFormats();
  const [isWholeSeries, setIsWholeSeries] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [askingElsewhere, setAskingElsewhere] = useState<string | null>(null);
  const faces = useQuery(linkingQueries.faces());
  const [askedAlbums, setAskedAlbums] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [unlettered, setUnlettered] = useState<string | null>(null);
  const [askingSong, setAskingSong] = useState<PlaylistMissingSong | null>(null);
  const openByName = useOpenByName();
  const maySongs = useMayRequestSongs();
  const title = found.data ?? null;
  const isAudibleListing =
    title?.kind === 'book' &&
    asinOfBookId(title.id) !== null &&
    offeredFormats.includes('audiobook');
  const bookFormats: BookFormat[] = isAudibleListing
    ? ['audiobook']
    : firstBookFormatsOf(offeredFormats);
  const artistPicture = useLoadedImage(
    isPage && title?.kind === 'album' && title.subtitle !== null
      ? catalogueArtistPictureUrl(title.subtitle)
      : null,
  );
  const arriving =
    isPage && named !== null && isMusicRequest(named.kind)
      ? askableWhileReading(cache, named.kind, named.id)
      : null;
  const told = useQuery(
    bookQueries.details(
      title === null || title.kind !== 'book'
        ? null
        : {
            title: title.title,
            author: title.authors[0] ?? title.subtitle ?? null,
            isHeard: false,
          },
    ),
  ).data;
  const isToldBetter = told !== undefined && told !== null && told.source !== 'openlibrary';
  const overview =
    isToldBetter && told.overview !== null ? told.overview : (title?.overview ?? null);
  const genres = isToldBetter && told.subjects.length > 0 ? told.subjects : (title?.genres ?? []);
  const heldKind = title?.kind ?? null;
  const isMore = named?.isMore === true;
  const heldId =
    !isMore && (title?.standing.status === 'library' || title?.standing.status === 'linked')
      ? title.standing.mediaId
      : null;
  const isElsewhere = title?.standing.status === 'linked';
  const kinds = useRequestableKinds();
  const isUnrequestable = title !== null && !kinds.has(title.kind);
  const isAskable =
    !isUnrequestable &&
    (title?.standing.status === 'askable' ||
      (isMore && title?.standing.status === 'library') ||
      (isElsewhere && title.standing.requestId === null));
  const requestsTrack =
    maySongs && isAskable && title.kind === 'album'
      ? (track: CatalogueTrack) => {
          setAskingSong({
            title: track.title,
            artist: title.subtitle ?? '',
            album: title.title,
            releaseId: null,
          });
        }
      : undefined;

  useEffect(() => {
    if (heldKind !== null && heldId !== null) {
      onOpen(heldKind, heldId);
    }
  }, [heldKind, heldId, onOpen]);
  const requestId = title?.standing.requestId ?? null;
  const requests = useQuery({ ...requestsQueries.mediaRequests(), enabled: requestId !== null });
  const request = requests.data?.find((one) => one.id === requestId) ?? null;
  const progress = useQuery(requestsQueries.requestProgress(request?.state === 'downloading'));
  const going = request === null ? null : progressOfRequest(request, progress.data ?? []);
  const asMe = useMe();
  const [isCancelling, setIsCancelling] = useState(false);
  const [choosing, setChoosing] = useState<Choosing | null>(null);
  const [isWatchingTrailer, setIsWatchingTrailer] = useState(false);
  const trailerKey = title?.trailerKey ?? null;
  const tint = useArtworkTint(
    title?.backdropUrl ??
      (title?.kind === 'book' || title?.kind === 'bookSeries' ? title.posterUrl : null),
  );
  const mayStream = useMayStream();
  const isStreamable =
    mayStream &&
    title?.kind === 'film' &&
    !isMore &&
    (title.standing.status === 'askable' ||
      title.standing.status === 'requested' ||
      title.standing.status === 'linked');
  const [device] = useState(() => detectFromBrowser(window, document.createElement('video')));
  const streaming = usePlayFromSource(
    isStreamable ? Number(title.id) : null,
    screenOfProfile(device, title?.runtimeMinutes ?? null),
    (mediaId) => {
      onPlay(mediaId);
    },
  );
  const isMusic = title !== null && isMusicRequest(title.kind);
  const offered = useQuery(
    requestsQueries.profilesOnOffer(
      title?.kind ?? 'film',
      isAskable && !isMusic,
      title !== null && (title.kind === 'film' || title.kind === 'series')
        ? Number(title.id)
        : undefined,
    ),
  );
  const choices = offered.data?.forcedId === null && !isMusic ? offered.data.choices : [];
  const formatChoices =
    title?.kind === 'book'
      ? BOOK_FORMAT_CHOICES.filter(
          (choice) =>
            choice.formats.every((format) => offeredFormats.includes(format)) &&
            (!isAudibleListing || choice.id === 'audiobook'),
        )
      : [];
  const mayCancel =
    request !== null &&
    isAskedByMe(request, asMe) &&
    request.state !== 'filed' &&
    request.state !== 'available';
  const standing = title === null ? null : describeStanding(title.standing);
  const whoElse = title === null ? null : describeWhoElseAsked(title.standing.askedBy ?? [], asMe);
  const myProfileAsk = request === null ? null : describeMyProfileAsk(request, asMe);
  const isJoinable = title !== null && !isUnrequestable && mayJoinRequest(title.standing, asMe);
  const isAddingSeasons =
    !isUnrequestable &&
    title?.kind === 'series' &&
    title.standing.status === 'requested' &&
    request !== null &&
    request.approval !== 'refused';
  const askedSeasons =
    request === null ? [] : (request.seasons ?? seasonsWithItemsOf(request.items));
  const isFollowedAlready =
    request !== null && (request.seasons === null || request.followsNewSeasons);
  const hasMoreToAdd =
    adding === null || adding.length > 0 || (addsFollowing && !isFollowedAlready);
  const isReady =
    title !== null &&
    (seasons === null || seasons.length > 0) &&
    (title.kind !== 'artist' || releaseTypes.length > 0) &&
    (title.kind !== 'book' || bookFormats.length > 0);

  const send = (asked: MediaRequestAsk, onAsked: () => void = () => undefined) => {
    setIsAsking(true);
    setProblem(null);

    void askForMedia(asked)
      .then(({ value, refusal }) => {
        if (value === null) {
          setProblem(refusal?.message ?? say('common.thatCouldNotBeRequested'));

          return;
        }

        onAsked();
        void cache.invalidateQueries({ queryKey: requestsQueries.key });
      })
      .finally(() => {
        setIsAsking(false);
      });
  };

  const join = (requestId: string) => {
    setIsAsking(true);
    setProblem(null);

    void joinMediaRequest(requestId)
      .then(({ value, refusal }) => {
        if (value === null) {
          setProblem(refusal?.message ?? say('common.thatCouldNotBeRequested'));

          return;
        }

        void cache.invalidateQueries({ queryKey: requestsQueries.key });
      })
      .catch(() => {
        setProblem(say('common.thatCouldNotBeRequested'));
      })
      .finally(() => {
        setIsAsking(false);
      });
  };

  const ask = (asked: MediaRequestAsk, onAsked: () => void = () => undefined) => {
    if (choices.length < 2) {
      send(asked, onAsked);

      return;
    }

    setChoosing({ asked, onAsked });
  };

  const mainAsk: Choosing | null =
    title === null || isElsewhere
      ? null
      : isAskable
        ? {
            asked: askingFor(title, seasons, releaseTypes, followsNew, bookFormats, isWholeSeries),
            onAsked: () => undefined,
          }
        : isAddingSeasons
          ? {
              asked: {
                kind: 'series',
                tmdbId: Number(title.id),
                seasons: adding,
                followsNewSeasons: addsFollowing,
              },
              onAsked: () => {
                setAdding([]);
                setAddsFollowing(false);
              },
            }
          : null;

  const requestAction: DialogConfirmation | undefined =
    title === null
      ? undefined
      : isElsewhere && title.standing.mediaId !== null
        ? {
            label: say('common.watchOnName', {
              name: title.standing.fromServer ?? say('common.linkedServers'),
            }),
            onChoose: () => {
              if (title.standing.mediaId !== null) {
                onOpen(title.kind, title.standing.mediaId);
              }
            },
          }
        : isAskable
          ? {
              label:
                title.kind === 'artist'
                  ? say('screens.askableDialog.watchThisArtist')
                  : say('common.request'),
              isDisabled: !isReady,
              isLoading: isAsking,
              onChoose: () => {
                ask(
                  askingFor(title, seasons, releaseTypes, followsNew, bookFormats, isWholeSeries),
                );
              },
            }
          : isAddingSeasons
            ? {
                label: say('common.addSeasons'),
                isDisabled: !hasMoreToAdd,
                isLoading: isAsking,
                onChoose: () => {
                  ask(
                    {
                      kind: 'series',
                      tmdbId: Number(title.id),
                      seasons: adding,
                      followsNewSeasons: addsFollowing,
                    },
                    () => {
                      setAdding([]);
                      setAddsFollowing(false);
                    },
                  );
                },
              }
            : isJoinable && title.standing.requestId !== null
              ? {
                  label: say('common.iWantThisToo'),
                  isLoading: isAsking,
                  onChoose: () => {
                    if (title.standing.requestId !== null) {
                      join(title.standing.requestId);
                    }
                  },
                }
              : undefined;

  const note =
    problem ??
    (isStreamable ? streaming.problem : null) ??
    (isUnrequestable && title.standing.status === 'askable'
      ? say('common.noLibraryTakesRequestsForThis')
      : null);

  const mainAction: (DialogConfirmation & { icon: IconGlyph }) | null = isStreamable
    ? {
        label: say('common.play'),
        icon: PlayFilledIcon,
        isLoading: streaming.isFinding || streaming.isStarting,
        onChoose: streaming.start,
      }
    : requestAction === undefined
      ? null
      : {
          ...requestAction,
          icon: isElsewhere && title.standing.mediaId !== null ? PlayFilledIcon : PlusIcon,
        };

  const actions: RoundAction[] = [
    ...(trailerKey === null
      ? []
      : [
          {
            id: 'trailer',
            label: say('common.watchTheTrailer'),
            icon: <Icon of={SquarePlayIcon} size={20} />,
            onChoose: () => {
              setIsWatchingTrailer(true);
            },
          },
        ]),
    ...(isStreamable
      ? [
          {
            id: 'sources',
            label: say('common.sources'),
            icon: <Icon of={ListVideoIcon} size={20} />,
            onChoose: streaming.openPicker,
          },
        ]
      : []),
    ...(isStreamable && requestAction !== undefined
      ? [
          {
            id: 'request',
            label: requestAction.label,
            icon: <Icon of={PlusIcon} size={20} />,
            isDisabled: requestAction.isDisabled === true || requestAction.isLoading === true,
            onChoose: () => {
              requestAction.onChoose?.();
            },
          },
        ]
      : []),
    ...(title !== null && isElsewhere && isAskable
      ? [
          {
            id: 'request-here',
            label: say('common.requestHere'),
            icon: <Icon of={PlusIcon} size={20} />,
            isDisabled: !isReady || isAsking,
            onChoose: () => {
              ask(askingFor(title, seasons, releaseTypes, followsNew, bookFormats, isWholeSeries));
            },
            ...(formatChoices.length > 1
              ? {
                  choices: formatChoices.map((choice) => ({
                    id: choice.id,
                    label: choice.label(),
                    onChoose: () => {
                      ask(
                        askingFor(
                          title,
                          seasons,
                          releaseTypes,
                          followsNew,
                          [...choice.formats],
                          isWholeSeries,
                        ),
                      );
                    },
                  })),
                }
              : {}),
          },
        ]
      : []),
    ...(title === null || !isAskable || (title.kind !== 'film' && title.kind !== 'series')
      ? []
      : (faces.data ?? [])
          .filter((server) => server.takesRequests && server.isReachable)
          .map((server) => ({
            id: `ask-${server.id}`,
            label: say('common.askName', { name: server.name }),
            icon: <Icon of={SendIcon} size={20} />,
            isDisabled: !isReady || askingElsewhere === server.id,
            onChoose: () => {
              setAskingElsewhere(server.id);

              void askLinkedServer(
                server.id,
                askingFor(title, seasons, releaseTypes, followsNew, bookFormats, isWholeSeries),
              )
                .then((sent) => {
                  tellOutcome(
                    say('screens.askableDialog.askedNameForTitle', {
                      name: server.name,
                      title: title.title,
                    }),
                    failureOfRefusal(sent.refusal),
                  );
                })
                .finally(() => {
                  setAskingElsewhere(null);
                });
            },
          }))),
    ...(mayCancel
      ? [
          {
            id: 'cancel',
            label: say('common.cancelRequest'),
            icon: <Icon of={CircleXIcon} size={20} />,
            onChoose: () => {
              setIsCancelling(true);
            },
          },
        ]
      : []),
  ];

  const albumSeconds =
    title === null ? 0 : title.tracks.reduce((sum, track) => sum + (track.seconds ?? 0), 0);
  const requestButtons =
    title === null || (mainAction === null && actions.length === 0) ? null : (
      <>
        {mainAction === null ? null : (
          <div data-music-play className="w-full md:w-[21rem]">
            {!isStreamable &&
            mainAsk !== null &&
            (choices.length > 1 || formatChoices.length > 1) &&
            mainAction.isDisabled !== true &&
            !isAsking ? (
              <ActionMenu
                label={mainAction.label}
                align="start"
                look="play"
                trigger={
                  <>
                    <Icon of={mainAction.icon} size={18} />
                    {mainAction.label}
                    <Icon of={ChevronDownIcon} size={16} />
                  </>
                }
                groups={[
                  formatChoices.length > 1
                    ? {
                        name: say('screens.adminArea.profileEditor.formats'),
                        items: formatChoices.map((choice) => ({
                          id: choice.id,
                          label: choice.label(),
                          icon: <Icon of={choice.icon} size={18} />,
                          onChoose: () => {
                            send(
                              askingFor(
                                title,
                                seasons,
                                releaseTypes,
                                followsNew,
                                [...choice.formats],
                                isWholeSeries,
                              ),
                              mainAsk.onAsked,
                            );
                          },
                        })),
                      }
                    : {
                        name: say('common.quality'),
                        items: choices.map((choice) => ({
                          id: choice.id,
                          label: choice.name,
                          icon: <Icon of={iconOfQuality(choice.name)} size={18} />,
                          onChoose: () => {
                            send({ ...mainAsk.asked, profileId: choice.id }, mainAsk.onAsked);
                          },
                        })),
                      },
                ]}
              />
            ) : (
              <PlayWithRestart>
                <Button
                  variant="confirm"
                  size="none"
                  className={PLAY_FACE}
                  disabled={mainAction.isDisabled === true}
                  isLoading={mainAction.isLoading === true}
                  onClick={() => {
                    mainAction.onChoose?.();
                  }}
                >
                  <Icon of={mainAction.icon} size={18} />
                  {mainAction.label}
                </Button>
              </PlayWithRestart>
            )}
          </div>
        )}

        {actions.length === 0 ? null : (
          <RoundActions
            label={say('screens.askableDialog.moreToDoWithThis')}
            actions={actions}
            isCompact
            className="md:ms-auto"
          />
        )}
      </>
    );

  const body = (
    <>
      {found.isError ? (
        <CouldNotRead
          said={say('screens.askableDialog.thisTitleCouldNotBeRead')}
          why={saidByTheServer(found.error)}
          isTryingAgain={found.isFetching}
          onTryAgain={() => {
            void found.refetch();
          }}
        />
      ) : title === null && arriving === null ? (
        <div
          aria-busy
          className="flex min-h-[24rem] flex-col items-center justify-center gap-3 text-text-muted"
        >
          <Spinner size="lg" label={say('screens.askableDialog.fetchingItsDetails')} />
          <span aria-hidden className="text-sm font-medium">
            {say('screens.askableDialog.fetchingItsDetails')}
          </span>
        </div>
      ) : (
        <TintedGround tint={tint}>
          <DialogArrival key={asking} className="flex flex-col">
            {title === null ? (
              arriving === null ? null : (
                <>
                  <>
                    <MusicHeader
                      eyebrow={
                        arriving.kind === 'artist' ? say('common.artist') : say('common.album')
                      }
                      title={arriving.title}
                      backdrop={arriving.posterUrl}
                      artwork={
                        <MusicArtwork
                          src={arriving.posterUrl}
                          label={say('common.theCoverOfTitle', { title: arriving.title })}
                          shape={arriving.kind === 'artist' ? 'round' : 'square'}
                          className="w-full"
                        />
                      }
                      details={
                        <>
                          {arriving.subtitle === null ? null : (
                            <span className="font-semibold text-text">{arriving.subtitle}</span>
                          )}
                          {arriving.year === null ? null : (
                            <span>
                              {arriving.subtitle === null ? '' : '· '}
                              {arriving.year.toString()}
                            </span>
                          )}
                        </>
                      }
                      actions={<Skeleton shape="round" className="h-11 w-32" />}
                    />
                  </>
                  <div aria-busy className="flex flex-col gap-2 px-1 pb-8 pt-10 sm:px-2">
                    <Skeleton
                      label={say('screens.askableDialog.fetchingItsDetails')}
                      className="h-6 w-24"
                    />
                    {ARRIVING_SONG_ROWS.map((row) => (
                      <Skeleton key={row} className="h-11 w-full" />
                    ))}
                  </div>
                </>
              )
            ) : (
              <>
                {isPage && isMusicRequest(title.kind) ? (
                  <>
                    <MusicHeader
                      eyebrow={
                        title.kind === 'artist'
                          ? say('common.artist')
                          : (title.albumFacts?.type ?? say('common.album'))
                      }
                      title={title.title}
                      backdrop={artistPicture ?? title.posterUrl}
                      backdropLook={artistPicture === null ? 'melted' : 'behind'}
                      artwork={
                        <MusicArtwork
                          src={title.posterUrl}
                          label={say('common.theCoverOfTitle', { title: title.title })}
                          shape={title.kind === 'artist' ? 'round' : 'square'}
                          className="w-full"
                        />
                      }
                      details={
                        <>
                          {title.subtitle === null ? null : title.kind === 'album' ? (
                            <Button
                              variant="link"
                              size="none"
                              hasTooltip={false}
                              className="font-semibold text-text"
                              onClick={() => {
                                openByName({ kind: 'artist', artist: title.subtitle ?? '' });
                              }}
                            >
                              {title.subtitle}
                            </Button>
                          ) : (
                            <span className="font-semibold text-text">{title.subtitle}</span>
                          )}
                          {[
                            title.albumFacts?.releasedOn === null ||
                            title.albumFacts?.releasedOn === undefined
                              ? title.year === null
                                ? null
                                : title.year.toString()
                              : nameTheReleaseDay(title.albumFacts.releasedOn),
                            title.tracks.length === 0
                              ? null
                              : sayCount('common.count.songs', title.tracks.length),
                            albumSeconds === 0 ? null : formatDuration(albumSeconds),
                          ]
                            .filter((fact) => fact !== null)
                            .map((fact, at, facts) => (
                              <span key={fact}>
                                {at === 0 && title.subtitle === null ? '' : '· '}
                                {albumSeconds !== 0 && at === facts.length - 1 ? (
                                  <SpacedTime time={fact} />
                                ) : (
                                  fact
                                )}
                              </span>
                            ))}
                          {standing === null ? null : (
                            <span className="ms-1 flex">
                              <Badge size="sm" tone={standing.tone}>
                                {standing.label}
                              </Badge>
                            </span>
                          )}
                        </>
                      }
                      actions={requestButtons ?? undefined}
                    />
                    {going === null && note === null ? null : (
                      <div className="flex flex-col gap-2 px-2 pb-4 sm:px-3">
                        {going === null ? null : (
                          <ProgressBar
                            label={say('common.howFarTitleHasDownloaded', { title: title.title })}
                            value={Math.round(going.progress * 1000) / 10}
                            className="max-w-md"
                            readout={<DownloadProgressReadout progress={going} />}
                          />
                        )}
                        {note === null ? null : (
                          <span role="alert" className="text-sm font-medium text-text">
                            {note}
                          </span>
                        )}
                      </div>
                    )}
                    {title.tracks.length === 0 ? null : (
                      <div className="min-w-0 pb-4">
                        <AlbumTracks
                          tracks={title.tracks}
                          label={title.label}
                          artist={title.subtitle ?? ''}
                          onRequest={requestsTrack}
                          {...(title.subtitle === null
                            ? {}
                            : {
                                onArtist: () => {
                                  openByName({ kind: 'artist', artist: title.subtitle ?? '' });
                                },
                              })}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <TitleHero
                    preview={
                      <TrailerBackdrop
                        label={say('common.titleTheTrailer', { title: title.title })}
                        trailerUrl={
                          title.backdropUrl === null ||
                          title.trailerKey === null ||
                          (title.kind !== 'film' && title.kind !== 'series')
                            ? null
                            : catalogueTrailerStreamUrl(title.kind, title.id)
                        }
                        closing={
                          onBack === undefined ? (
                            <ArtworkCloseButton onClose={onClose} />
                          ) : (
                            <ArtworkBackButton
                              label={
                                backLabel === undefined
                                  ? say('common.back')
                                  : say('common.backToName', { name: backLabel })
                              }
                              onBack={onBack}
                            />
                          )
                        }
                        backdrop={
                          title.backdropUrl === null ? (
                            <div className="absolute inset-0 overflow-hidden">
                              {title.posterUrl === null ? null : (
                                <img
                                  src={title.posterUrl}
                                  alt=""
                                  className="size-full scale-110 object-cover opacity-60 blur-2xl"
                                />
                              )}
                            </div>
                          ) : (
                            <img
                              src={title.backdropUrl}
                              alt=""
                              className="absolute inset-0 size-full object-cover"
                            />
                          )
                        }
                      />
                    }
                  >
                    <DialogHeadline className="flex flex-col items-start gap-8">
                      <div className="flex items-end gap-5">
                        {isMusicRequest(title.kind) ? (
                          <DialogHeadlinePart className="hidden w-32 sm:flex">
                            <MusicArtwork
                              src={title.posterUrl}
                              label={say('common.theCoverOfTitle', { title: title.title })}
                              shape={title.kind === 'artist' ? 'round' : 'square'}
                              isLifted
                              className="w-full"
                            />
                          </DialogHeadlinePart>
                        ) : (title.kind === 'book' || title.kind === 'bookSeries') &&
                          title.posterUrl !== null ? (
                          <DialogHeadlinePart className="hidden w-32 sm:flex">
                            <img
                              src={title.posterUrl}
                              alt=""
                              className="aspect-[2/3] w-full rounded-lg object-cover shadow-2xl"
                            />
                          </DialogHeadlinePart>
                        ) : null}

                        <div className="flex min-w-0 flex-col gap-2">
                          {standing === null ? null : (
                            <DialogHeadlinePart as="span">
                              <Badge size="sm" tone={standing.tone}>
                                {standing.label}
                              </Badge>
                            </DialogHeadlinePart>
                          )}
                          <DialogHeadlinePart
                            as="h2"
                            isTitle
                            className={
                              title.logoUrl === null || unlettered === title.id
                                ? 'text-[clamp(1.75rem,5vw,3.25rem)] font-semibold leading-[0.95] tracking-[-0.03em] text-on-scrim'
                                : 'flex'
                            }
                          >
                            {title.logoUrl === null || unlettered === title.id ? (
                              title.title
                            ) : (
                              <TitleLogo
                                src={title.logoUrl}
                                alt={title.title}
                                className="max-h-[20svh] w-auto max-w-[min(70vw,30rem)] object-contain object-left"
                                onError={() => {
                                  setUnlettered(title.id);
                                }}
                              />
                            )}
                          </DialogHeadlinePart>

                          {going === null ? null : (
                            <DialogHeadlinePart>
                              <ProgressBar
                                label={say('common.howFarTitleHasDownloaded', {
                                  title: title.title,
                                })}
                                value={Math.round(going.progress * 1000) / 10}
                                className="max-w-md"
                                readout={
                                  <DownloadProgressReadout
                                    progress={going}
                                    className="text-on-scrim/75"
                                  />
                                }
                              />
                            </DialogHeadlinePart>
                          )}
                        </div>
                      </div>

                      {requestButtons === null ? null : (
                        <DialogHeadlinePart className="flex w-full flex-wrap items-center gap-3">
                          {requestButtons}
                        </DialogHeadlinePart>
                      )}

                      {note === null ? null : (
                        <DialogHeadlinePart as="span" className="text-sm font-medium text-on-scrim">
                          <span role="alert">{note}</span>
                        </DialogHeadlinePart>
                      )}
                    </DialogHeadline>
                  </TitleHero>
                )}

                <DialogHeadline className="grid gap-x-12 gap-y-5 px-1 pt-2 sm:px-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
                  <div className="flex min-w-0 flex-col gap-4">
                    {isPage && isMusicRequest(title.kind) ? null : (
                      <DialogHeadlinePart className="flex flex-col gap-2.5">
                        <span className="text-base text-text-muted">
                          {[
                            title.rating === null || title.rating === undefined
                              ? told?.rating === null || told?.rating === undefined
                                ? null
                                : `★ ${told.rating.average.toFixed(1)}`
                              : `★ ${title.rating.toFixed(1)}`,
                            describeAskableFacts({ ...title, genres: [] }),
                            told?.pages === null || told?.pages === undefined
                              ? null
                              : sayCount('common.count.pages', told.pages),
                          ]
                            .filter((fact) => fact !== null && fact !== '')
                            .join(' · ')}
                        </span>

                        {title.certification === null ||
                        title.certification === undefined ||
                        title.certification === '' ||
                        title.certificationRegion === null ||
                        title.certificationRegion === undefined ? null : (
                          <span className="flex">
                            <AgeRating
                              certification={title.certification}
                              region={title.certificationRegion}
                            />
                          </span>
                        )}
                      </DialogHeadlinePart>
                    )}

                    {whoElse === null && myProfileAsk === null ? null : (
                      <DialogHeadlinePart className="flex flex-col gap-1 text-sm text-text-muted">
                        {whoElse === null ? null : <span>{whoElse}</span>}
                        {myProfileAsk === null ? null : <span>{myProfileAsk}</span>}
                      </DialogHeadlinePart>
                    )}

                    {overview === null ? null : (
                      <DialogHeadlinePart>
                        <ReadMore
                          lines={5}
                          className="max-w-[65ch] whitespace-pre-line text-base leading-relaxed text-text"
                        >
                          {overview}
                        </ReadMore>
                      </DialogHeadlinePart>
                    )}
                  </div>

                  <DialogHeadlinePart className="flex flex-col gap-3 text-sm leading-relaxed">
                    {title.cast.length === 0 ? null : (
                      <p>
                        <span className="text-text-muted">{say('common.cast')}: </span>
                        <span className="text-text">
                          {title.cast
                            .slice(0, 3)
                            .map((member) => member.name)
                            .join(', ')}
                        </span>
                      </p>
                    )}

                    {(title.narrators ?? []).length === 0 ? null : (
                      <p>
                        <span className="text-text-muted">
                          {say('screens.askableDialog.readBy')}:{' '}
                        </span>
                        <span className="text-text">
                          {(title.narrators ?? []).slice(0, 3).join(', ')}
                        </span>
                      </p>
                    )}

                    {genres.length === 0 ? null : (
                      <p>
                        <span className="text-text-muted">{say('common.genres')}: </span>
                        <span className="text-text">{genres.join(', ')}</span>
                      </p>
                    )}

                    {told?.publishers[0] === undefined ? null : (
                      <p>
                        <span className="text-text-muted">
                          {say('screens.bookDialog.publisher')}:{' '}
                        </span>
                        <span className="text-text">{told.publishers[0]}</span>
                      </p>
                    )}

                    {told?.languages[0] === undefined ? null : (
                      <p>
                        <span className="text-text-muted">{say('common.language')}: </span>
                        <span className="text-text">{told.languages[0]}</span>
                      </p>
                    )}

                    {told?.rating === null || told?.rating === undefined ? null : (
                      <p>
                        <span className="text-text-muted">
                          {say('screens.bookDialog.readersRating')}:{' '}
                        </span>
                        <span className="text-text">
                          {say('screens.bookDialog.ratingOutOfFive', {
                            rating: told.rating.average.toFixed(1),
                          })}
                        </span>
                        <span className="text-text-muted">
                          {' · '}
                          {sayCount('screens.bookDialog.count.ratings', told.rating.count)}
                        </span>
                      </p>
                    )}
                  </DialogHeadlinePart>
                </DialogHeadline>

                <DialogSections isOpen className="flex flex-col gap-10 px-1 pb-8 pt-10 sm:px-2">
                  {title.tracks.length === 0 || (isPage && isMusicRequest(title.kind)) ? null : (
                    <DialogSection heading={say('common.songs2')}>
                      <AlbumTracks
                        tracks={title.tracks}
                        label={title.label}
                        artist={title.subtitle ?? ''}
                        onRequest={requestsTrack}
                      />
                    </DialogSection>
                  )}

                  {isAddingSeasons ? (
                    <DialogSection>
                      <SeasonChooser
                        tmdbId={Number(title.id)}
                        seasons={adding}
                        onChange={setAdding}
                        followsNew={addsFollowing}
                        onFollowsNew={setAddsFollowing}
                        alreadyAsked={askedSeasons}
                        isFollowedAlready={isFollowedAlready}
                      />
                    </DialogSection>
                  ) : !isAskable ? null : title.kind === 'series' ? (
                    <DialogSection>
                      <SeasonChooser
                        tmdbId={Number(title.id)}
                        seasons={seasons}
                        onChange={setSeasons}
                        followsNew={followsNew}
                        onFollowsNew={setFollowsNew}
                      />
                    </DialogSection>
                  ) : title.kind === 'artist' ? (
                    <DialogSection>
                      <ReleaseTypeChooser value={releaseTypes} onChange={setReleaseTypes} />
                    </DialogSection>
                  ) : title.kind === 'book' &&
                    title.series !== null &&
                    title.series !== undefined ? (
                    <DialogSection>
                      <Checkbox
                        label={say('screens.askableDialog.everyBookInSeries', {
                          series: title.series.name,
                        })}
                        description={say('screens.askableDialog.andItsNewBooks')}
                        checked={isWholeSeries}
                        onCheckedChange={setIsWholeSeries}
                      />
                    </DialogSection>
                  ) : null}

                  {groupReleases(title.albums).map((group) => (
                    <DialogSection key={group.id} heading={group.title}>
                      <SlidingList
                        items={group.albums}
                        keyOf={(album) => album.id}
                        renderItem={(album) => (
                          <span className="group flex items-center gap-3 py-2">
                            <MusicArtwork
                              src={album.coverUrl}
                              label={say('common.theCoverOfTitle', { title: album.title })}
                              className="size-12 shrink-0"
                            />
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate text-sm text-text">{album.title}</span>
                              <span className="text-xs text-text-muted">
                                {album.firstReleased?.slice(0, 4) ??
                                  say('screens.askableDialog.noYearGiven')}
                              </span>
                            </span>
                            {!kinds.has('album') ? null : askedAlbums.has(album.id) ? (
                              <Badge size="sm" tone={STATUS_LOOK.queued.tone}>
                                {say('common.requested')}
                              </Badge>
                            ) : (
                              <Button
                                variant="ghost"
                                size="xs"
                                isLoading={isAsking}
                                onClick={() => {
                                  ask({ kind: 'album', musicBrainzId: album.id }, () => {
                                    setAskedAlbums(new Set([...askedAlbums, album.id]));
                                  });
                                }}
                              >
                                {say('common.request')}
                              </Button>
                            )}
                          </span>
                        )}
                      />
                    </DialogSection>
                  ))}

                  {title.cast.length === 0 ? null : (
                    <DialogSection>
                      <CastGrid
                        members={title.cast.map((member) => ({
                          personId: member.personId,
                          name: member.name,
                          role: member.role ?? '',
                          imageUrl: member.photoUrl,
                        }))}
                        {...(onOpenPerson === undefined
                          ? {}
                          : {
                              onOpenPerson: (member: CastMember) => {
                                if (member.personId !== null && member.personId !== undefined) {
                                  onOpenPerson(member.personId, member.role);
                                }
                              },
                            })}
                      />
                    </DialogSection>
                  )}

                  {told === undefined || told === null || title.kind !== 'book' ? null : (
                    <BookAboutSections
                      known={told}
                      author={title.authors[0] ?? title.subtitle}
                      onOpenBook={(bookId) => {
                        onOpen('book', bookId);
                      }}
                      {...(onAsk === undefined
                        ? {}
                        : {
                            onAsk: (another: string) => {
                              setIsWholeSeries(false);
                              onAsk(another);
                            },
                          })}
                    />
                  )}
                </DialogSections>
              </>
            )}
          </DialogArrival>
        </TintedGround>
      )}
    </>
  );

  const beside = (
    <>
      <MissingSongDialog
        song={askingSong}
        {...(title === null ? {} : { albumMusicBrainzId: title.id })}
        onClose={() => {
          setAskingSong(null);
        }}
      />
      <Dialog
        label={
          title === null
            ? say('common.trailer')
            : say('common.titleTheTrailer', { title: title.title })
        }
        isOpen={isWatchingTrailer && trailerKey !== null}
        className="sm:w-[min(64rem,94vw)]"
        onClose={() => {
          setIsWatchingTrailer(false);
        }}
      >
        <DialogContent className="p-0">
          {trailerKey === null ? null : (
            <EmbeddedVideo
              label={
                title === null
                  ? say('common.trailer')
                  : say('common.titleTheTrailer', { title: title.title })
              }
              src={catalogueTrailerUrl(trailerKey)}
            />
          )}
        </DialogContent>
      </Dialog>

      {title === null || !isStreamable ? null : (
        <ChooseSourceDialog
          title={title.title}
          isOpen={streaming.isPickerOpen}
          offers={streaming.offers.data}
          isLooking={streaming.isLooking}
          isFailed={streaming.isFailed}
          bestId={streaming.bestId}
          isPlaying={streaming.isStarting}
          problem={streaming.problem}
          onTryAgain={streaming.lookAgain}
          onChoose={streaming.choose}
          onClose={streaming.closePicker}
        />
      )}

      {title === null ? null : (
        <ChooseQualityDialog
          title={title.title}
          choices={choices}
          isOpen={choosing !== null}
          isAsking={isAsking}
          onChoose={(profileId) => {
            const waiting = choosing;

            setChoosing(null);

            if (waiting !== null) {
              send({ ...waiting.asked, profileId }, waiting.onAsked);
            }
          }}
          onClose={() => {
            setChoosing(null);
          }}
        />
      )}

      <ConfirmDialog
        title={
          title === null
            ? say('common.cancelThisRequest')
            : say('common.cancelTitle', { title: title.title })
        }
        detail={
          (request === null ? null : describeOthersStillWanting(askersOf(request), asMe)) ??
          say('common.itWillNotBeFetchedAnd')
        }
        confirmLabel={say('common.cancelRequest')}
        isDestructive
        isOpen={isCancelling}
        onClose={() => {
          setIsCancelling(false);
        }}
        onConfirm={() => {
          setIsCancelling(false);
          setProblem(null);

          if (request !== null) {
            void removeMediaRequest(request.id, true).then((refusal) => {
              if (refusal !== null) {
                setProblem(refusal.message);
              }

              void cache.invalidateQueries({ queryKey: requestsQueries.key });
            });
          }
        }}
      />
    </>
  );

  if (isPage) {
    return named === null ? null : (
      <div className="p-2">
        {body}
        {beside}
      </div>
    );
  }

  return (
    <Dialog
      label={title?.title ?? say('screens.askableDialog.somethingToAskFor')}
      isOpen={named !== null && heldId === null}
      onClose={onClose}
      size="stage"
      edge={tint}
    >
      <DialogContent className="p-3 sm:p-4">{body}</DialogContent>
      {beside}
    </Dialog>
  );
};

AskableDialog.displayName = 'AskableDialog';

export { AskableDialog };
