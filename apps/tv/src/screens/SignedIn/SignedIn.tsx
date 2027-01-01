import { PodcastPage } from "@ValenceTv/screens/PodcastPage/PodcastPage";
import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { useRemote } from "@ValenceTv/remote/useRemote";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { useFreshFromTheSocket } from "@ValenceClient/query/useFreshFromTheSocket";
import {
  allowRealtimeClientToStart,
  getRealtimeClient,
} from "@ValenceClient/realtime/getRealtimeClient";
import { watchPresence } from "@ValenceClient/presence/watchPresence";
import { useWatchParty } from "@ValenceClient/party/useWatchParty";
import { useListenAlong } from "@ValenceClient/party/useListenAlong";
import { PARTY_NOTICE_LINGERS_MS } from "@ValenceClient/party/PARTY_NOTICE_LINGERS_MS";
import { resumeFor } from "@ValenceClient/playback/resumeFor";
import { useProgress } from "@ValenceTv/library/useProgress";
import { readPartyInvitation } from "@ValenceClient/party/readPartyInvitation";
import type { PartyInvitation } from "@ValenceClient/party/readPartyInvitation";
import { onPresenceEvent } from "@ValenceClient/presence/presenceEvents";
import { useMusicRemote } from "@ValenceClient/music/useMusicRemote";
import { useAudiobookRemote } from "@ValenceClient/books/useAudiobookRemote";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { theAudiobookPlayer } from "@ValenceClient/books/theAudiobookPlayer";
import { useEndListeningWithTheProfile } from "@ValenceClient/profiles/useEndListeningWithTheProfile";
import { useListeningKeptFresh } from "@ValenceClient/books/useListeningKeptFresh";
import { useWhatIsHeard } from "@ValenceClient/books/useWhatIsHeard";
import { useSystemNowPlaying } from "@ValenceTv/music/useSystemNowPlaying";
import { useAudiobooks } from "@ValenceTv/books/useAudiobooks";
import { useSystemNowPlayingABook } from "@ValenceTv/books/useSystemNowPlayingABook";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { showIdOf } from "@ValenceClient/library/showIdOf";
import { summariseDetail } from "@ValenceClient/library/summariseDetail";
import { ArrivalBanner } from "@ValenceTv/components/ArrivalBanner/ArrivalBanner";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { FocusFence } from "@ValenceTv/components/FocusFence/FocusFence";
import { CornerCard } from "@ValenceTv/components/CornerCard/CornerCard";
import { ScreenTimeIsUp } from "@ValenceTv/screens/SignedIn/components/ScreenTimeIsUp/ScreenTimeIsUp";
import { useScreenTime } from "@ValenceClient/screenTime/useScreenTime";
import { switchProfile } from "@ValenceClient/profiles/switchProfile";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { DIMMED } from "@ValenceTv/theme/DIMMED";
import { UNDER_THE_BAR } from "@ValenceTv/theme/UNDER_THE_BAR";
import { Hourglass } from "@keyline-icons/react-native";
import { MoodBackdrop } from "@ValenceTv/components/MoodBackdrop/MoodBackdrop";
import { NowPlayingChip } from "@ValenceTv/components/NowPlayingChip/NowPlayingChip";
import { TopBar } from "@ValenceTv/components/TopBar/TopBar";
import { LiveGuide } from "@ValenceTv/screens/LiveGuide/LiveGuide";
import { LivePlayer } from "@ValenceTv/screens/LivePlayer/LivePlayer";
import { useHasLiveChannels } from "@ValenceClient/live/useHasLiveChannels";
import { useHandOff } from "@ValenceTv/navigation/useHandOff";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { isBackHomeFirst } from "@ValenceTv/navigation/isBackHomeFirst";
import { readOpeningLink } from "@ValenceTv/navigation/readOpeningLink";
import { readArrivalLink } from "@ValenceTv/notifications/readArrivalLink";
import { useArrivals } from "@ValenceTv/notifications/useArrivals";
import { Account } from "@ValenceTv/screens/Account/Account";
import { WatchHistory } from "@ValenceTv/screens/WatchHistory/WatchHistory";
import { BookPage } from "@ValenceTv/screens/BookPage/BookPage";
import { BookSeriesPage } from "@ValenceTv/screens/BookSeriesPage/BookSeriesPage";
import { Books } from "@ValenceTv/screens/Books/Books";
import { Catalogue } from "@ValenceTv/screens/Catalogue/Catalogue";
import { AskPage } from "@ValenceTv/screens/AskPage/AskPage";
import { FilmPage } from "@ValenceTv/screens/FilmPage/FilmPage";
import { Home } from "@ValenceTv/screens/Home/Home";
import { Listening } from "@ValenceTv/screens/Listening/Listening";
import { Music } from "@ValenceTv/screens/Music/Music";
import { MusicCollection } from "@ValenceTv/screens/MusicCollection/MusicCollection";
import { NowPlaying } from "@ValenceTv/screens/NowPlaying/NowPlaying";
import { PlayingTogether } from "@ValenceTv/screens/SignedIn/components/PlayingTogether/PlayingTogether";
import { findAShow } from "@ValenceClient/library/findAShow";
import { calendarQueries } from "@ValenceClient/query/calendarQueries";
import { Search } from "@ValenceTv/screens/Search/Search";
import { ShowPage } from "@ValenceTv/screens/ShowPage/ShowPage";
import { PersonPage } from "@ValenceTv/screens/PersonPage/PersonPage";
import { tokens } from "@ValenceTv/theme/tokens";
import type { Book } from "@ValenceContracts/schemas/Book";
import type { BookSeries } from "@ValenceClient/books/gatherSeries";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import type { CalendarEntry } from "@ValenceContracts/schemas/ReleaseCalendar";
import { leavingTheFilmFor } from "@ValenceTv/navigation/leavingTheFilmFor";
import type { Place } from "@ValenceTv/navigation/Place";
import type { Tab } from "@ValenceTv/navigation/Tab";
import type { MusicItem } from "@ValenceTv/music/MusicItem";
import type { HWEvent } from "react-native";
import type { SignedInProps } from "@ValenceTv/screens/SignedIn/SignedIn.types";
import { t } from "@ValenceI18n/t";
import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { giveFocusTo } from "@ValenceTv/navigation/giveFocusTo";
import { nativeTagOf } from "@ValenceTv/navigation/nativeTagOf";
import type { LiveRecording } from "@ValenceContracts/schemas/LiveTv";

const WATCHABLE = new Set(["movies", "shows", "anime"]);

const KEPT = ["films", "shows", "music", "books", "live", "account"] as const;

type Moods = {
  home: string | null;
  films: string | null;
  shows: string | null;
  music: string | null;
  books: string | null;
  live: string | null;
  search: string | null;
};

/**
 * The picture a title lights the page with, where it has one.
 *
 * @param media - The title.
 * @returns Where its backdrop is served, or nothing.
 */
const moodOf = (media: MediaSummary): string | null =>
  media.hasBackdrop ? artworkUrl(media.id, "backdrop") : null;

/**
 * The picture a book lights the page with, where it has one.
 *
 * @param book - The book.
 * @returns Where its cover is served, or nothing.
 */
const bookMoodOf = (book: Book): string | null => (book.hasCover ? bookCoverUrl(book.id) : null);

/**
 * Everything behind the way in: the capsule floating along the top — search, Home, Films, Shows and
 * who is watching — the part it points at, and the pages opened from them, one on top of another.
 *
 * Each page is lit by its own picture: the front page by the title its top is showing, Films and
 * Shows by the poster the remote has come to rest on, a title's page by that title, search by the
 * first poster on its shelves and the watch history by the title the remote rests on, while the
 * profile is lit by its own colour — never by a face, which is too small a picture to blur into a
 * wash and comes out as its own shapes blown up across the screen. The light crossfades as the page changes.
 * Menu goes back a page at a time, and from the parts themselves leaves the app as it does anywhere
 * else on the television. A card for an episode or a programme opens the programme; anything else
 * opens its own page; playing takes over the whole screen until it ends or Menu is pressed.
 *
 * A title found in search or on the discovery shelves that the library lacks opens a page for
 * asking for it, lit by its own picture once its details arrive; one the library already has opens
 * its own page instead.
 *
 * Pressing up from the top of a part reaches the item in the capsule it belongs under, which each
 * part is handed and asks to take the remote. The capsule sits in the middle, and the television
 * only moves the remote to what is in line with it; guides laid across the page to catch it could
 * themselves be landed on, which is what left a stop on nothing between the bar and the page.
 * Pressing down from the Home tab hands the remote to the hero's Play button the same way, since it
 * sits at the left, far from the tab.
 *
 * The parts stay mounted beneath whatever is open, hidden, so going back finds the front page
 * scrolled where it was, its preview stopped while it is covered, fading back in as it is uncovered
 * just as a page fades in as it opens; the bar along the top stays put throughout, so a face flying
 * up into it as somebody signs in lands where the bar really is. The front page also stays mounted,
 * hidden, while another part is showing, since it is the heaviest thing to build — a hero and a
 * dozen shelves of pictures — and coming back to Home would otherwise build all of it again. Films,
 * Shows and the profile are the same once first opened, each fading back in as it is shown, so
 * moving along the bar only shows and hides what is already built. Search alone is built afresh
 * each time, since the television's own search screen owns its keyboard.
 *
 * A hidden part is see-through and fenced off from the remote, rather than taken out of the layout,
 * so showing it again changes one value instead of laying every view in it out afresh. Each is kept
 * as a view of its own: React Native otherwise folds a plain wrapper into its parent, and making it
 * see-through would unfold it, moving every view in the part out and back in again.
 *
 * A title chosen on the television's top shelf opens Valence at its page, and a film sent from
 * another of this person's devices — a phone, a laptop — plays straight away, over whatever was
 * open, the device that sent it becoming its remote.
 *
 * Music and audiobooks stop altogether as somebody signs out, changes who is watching or moves to
 * another Valence, rather than carrying on for whoever comes next. A film starting pauses either.
 *
 * Music is offered only where the server has a music library with something in it, and books only
 * where a books library holds something to listen to.
 *
 * Whatever song or book is playing is kept in the top right corner over every page but the players,
 * for the remote to open it from wherever somebody has got to, and Play/Pause on the remote plays
 * and pauses whichever it is. Opened from one of the parts, it opens over the music or books part,
 * so going back from it lands there rather than where it was opened from.
 *
 * The watch party this television may be in is held here rather than in the player, since an
 * invitation arrives with the notifications and a party outlives any one film being opened.
 * Choosing an invitation opens the film it is watching, joined, or joins a listening party and
 * opens what is playing once the host's song arrives, the music kept in step with theirs from then
 * on; somebody put out of a party is told so — over the player where it is open, and otherwise in
 * an alert, so it is not missed. A profile the owner keeps out of parties is not shown an
 * invitation at all.
 *
 * When something this viewer asked for arrives, a banner slides in to say so, and Play/Pause opens
 * it; nothing is announced over the player.
 *
 * Once the profile watching has used its screen time for the day, or it is bedtime, a screen saying
 * so covers everything, with the remote fenced out of what is beneath: every page opened over the
 * parts closes, a film or channel playing included, the parts start afresh with nothing left open
 * in them, any watch or listening party is left, and music and books pause, so Play/Pause and Menu
 * reach nothing beneath and no host starts them again. From it somebody else can be chosen or the
 * account's owner can give more time, and once time is given the remote goes back to the bar, on
 * the part that was showing. As the last five minutes begin, a card below the bar says so, once
 * each time they begin.
 *
 * It listens to the server's socket as the web does, so the library, notifications and requests are
 * read again the moment the server says they have changed, rather than when somebody next looks.
 * The socket runs only while somebody is signed in, so signing out closes it and whoever signs in
 * next opens it afresh as themselves, rather than being heard as whoever was signed in before.
 *
 * @param user - Who is signed in.
 * @param onChangeServer - Told when somebody wants a different Valence.
 * @param isArriving - Whether the face of whoever signed in and Valence's mark are still flying up
 *   into the bar.
 * @param onFaceAt - Told where the face sits in the bar, for it to fly to.
 * @param onMarkAt - Told where Valence's mark sits in the bar, for it to fly to.
 */
const SignedIn = ({ user, onChangeServer, isArriving, onFaceAt, onMarkAt }: SignedInProps) => {
  useEffect(() => {
    allowRealtimeClientToStart(true);

    return () => {
      allowRealtimeClientToStart(false);
    };
  }, []);
  useFreshFromTheSocket(getRealtimeClient());
  useEffect(() => watchPresence(), [user]);
  useMusicRemote();
  useAudiobookRemote();
  useListeningKeptFresh();

  const heard = useWhatIsHeard();

  useSystemNowPlaying(heard === "music");
  useSystemNowPlayingABook(heard === "book");

  const watchingId = useQuery(profileQueries.watching()).data?.id ?? null;
  const [warnings, setWarnings] = useState(0);

  const warnRunningLow = useCallback(() => {
    setWarnings((made) => made + 1);
  }, []);

  const screenTime = useScreenTime(true, warnRunningLow);
  const lockedOut =
    screenTime.isLockedOut && screenTime.standing !== null ? screenTime.standing : null;
  const isLockedOut = lockedOut !== null;

  useEndListeningWithTheProfile(user.id, watchingId);

  const [tab, setTab] = useState<Tab>("home");
  const [visited, setVisited] = useState<ReadonlySet<Tab>>(new Set(["home"]));
  const [opened, setOpened] = useState<readonly Place[]>([]);
  const [moods, setMoods] = useState<Moods>({
    home: null,
    films: null,
    shows: null,
    music: null,
    books: null,
    live: null,
    search: null,
  });
  const [items, setItems] = useState<ReadonlyMap<Tab, View>>(new Map());
  const [playingChip, setPlayingChip] = useState<View | null>(null);
  const [heroPlay, setHeroPlay] = useState<View | null>(null);
  const [accountLanding, setAccountLanding] = useState<View | null>(null);
  const [isBarCovered, setIsBarCovered] = useState(false);
  const [isHomeDown, setIsHomeDown] = useState(false);
  const downTo = tab === "home" ? heroPlay : tab === "account" ? accountLanding : null;
  const downFromBar = useHandOff("down", downTo);

  const tabFocus = useCallback(
    (isIn: boolean) => {
      if (isIn) {
        setIsHomeDown(false);
        downFromBar.arrive();
      } else {
        downFromBar.leave();
      }
    },
    [downFromBar],
  );

  const itemRef = useCallback((item: Tab, element: View | null) => {
    setItems((was) => {
      if ((was.get(item) ?? null) === element) {
        return was;
      }

      const next = new Map(was);

      if (element === null) {
        next.delete(item);
      } else {
        next.set(item, element);
      }

      return next;
    });
  }, []);

  const homeTab = items.get("home") ?? null;
  const searchPill = items.get("search") ?? null;
  const searchTag = useMemo(() => nativeTagOf(searchPill), [searchPill]);
  const libraries = useQuery(libraryQueries.all());
  const watching = useQuery(profileQueries.watching());

  const watchable = useMemo(
    () => (libraries.data ?? []).filter((one) => WATCHABLE.has(one.kind)).map((one) => one.id),
    [libraries.data],
  );

  const stock = useStockedKinds();
  const hasFilms = stock?.films !== false;
  const hasShows = stock?.shows !== false;
  const hasMusicLibrary = useMemo(
    () => (libraries.data ?? []).some((one) => one.kind === "music"),
    [libraries.data],
  );
  const albums = useQuery({ ...musicQueries.albums("recent"), enabled: hasMusicLibrary });
  const hasMusic = hasMusicLibrary && (albums.data?.length ?? 0) > 0;

  const bookLibraries = useMemo(
    () => (libraries.data ?? []).filter((one) => isBookKind(one.kind)).map((one) => one.id),
    [libraries.data],
  );
  const audiobooks = useAudiobooks(bookLibraries);
  const hasBooks = audiobooks.books.length > 0;

  const hasLive = useHasLiveChannels();

  const choose = useCallback((part: Tab) => {
    setTab(part);
    setVisited((was) => (was.has(part) ? was : new Set([...was, part])));
  }, []);

  useEffect(() => {
    if (
      (!hasMusic && tab === "music") ||
      (!hasBooks && tab === "books") ||
      (!hasLive && tab === "live") ||
      (!hasFilms && tab === "films") ||
      (!hasShows && tab === "shows")
    ) {
      setTab("home");
    }
  }, [hasMusic, hasBooks, hasLive, hasFilms, hasShows, tab]);

  const open = useCallback((place: Place) => {
    setOpened((was) => [...was, place]);
  }, []);

  const back = useCallback(() => {
    setOpened((was) => was.slice(0, -1));
  }, []);

  const watchParty = useWatchParty(getRealtimeClient());
  const [listenInvitation, setListenInvitation] = useState<string | null>(null);

  useListenAlong(watchParty, listenInvitation);
  const { notice: partyNotice, forgetNotice: forgetPartyNotice, leave: leaveTheParty } = watchParty;
  const { progress } = useProgress();

  useEffect(() => {
    if (partyNotice === null) {
      return;
    }

    const goes = setTimeout(() => {
      forgetPartyNotice();
    }, PARTY_NOTICE_LINGERS_MS);

    return () => {
      clearTimeout(goes);
    };
  }, [partyNotice, forgetPartyNotice]);

  useEffect(
    () =>
      onPresenceEvent((event) => {
        if (event.kind !== "video" || event.command.kind !== "play") {
          return;
        }

        const { mediaId, startSeconds, subtitleLanguage, audioLanguage } = event.command;

        setOpened((was) => [
          ...was.filter(
            (place) =>
              place.kind !== "play" &&
              place.kind !== "live" &&
              place.kind !== "nowPlaying" &&
              place.kind !== "listening",
          ),
          {
            kind: "play",
            mediaId,
            startSeconds: Math.floor(startSeconds),
            carriedOn: 0,
            ...(subtitleLanguage === null ? {} : { subtitleLanguage }),
            ...(audioLanguage === null ? {} : { audioLanguage }),
            startedFrom: event.fromLabel,
          },
        ]);
      }),
    [],
  );

  const playNext = useCallback(
    (
      media: MediaSummary,
      carriedOn: number,
      audioLanguage?: string,
      shuffled?: readonly string[],
    ) => {
      setOpened((was) => [
        ...was.slice(0, -1),
        {
          kind: "play",
          mediaId: media.id,
          startSeconds: 0,
          carriedOn,
          ...(audioLanguage === undefined ? {} : { audioLanguage }),
          ...(shuffled === undefined ? {} : { shuffled }),
        },
      ]);
    },
    [],
  );

  const followTheParty = useCallback((mediaId: string) => {
    setOpened((was) => {
      const now = was.at(-1);

      return [
        ...was.slice(0, -1),
        {
          kind: "play",
          mediaId,
          startSeconds: 0,
          carriedOn: now?.kind === "play" ? now.carriedOn : 0,
        },
      ];
    });
  }, []);

  const goHome = useCallback(() => {
    choose("home");
    giveFocusTo(homeTab);
  }, [choose, homeTab]);

  const openTitle = useCallback(
    (media: MediaSummary) => {
      const showId = showIdOf(media);
      const mood = moodOf(media);

      open(
        showId === null
          ? { kind: "film", mediaId: media.id, mood }
          : { kind: "show", libraryId: media.libraryId, showId, mood },
      );
    },
    [open],
  );

  const openFilm = useCallback(
    (mediaId: string) => {
      open({ kind: "film", mediaId, mood: artworkUrl(mediaId, "backdrop") });
    },
    [open],
  );

  const openPerson = useCallback(
    (personId: number) => {
      open({ kind: "person", personId, mood: null });
    },
    [open],
  );

  const openHistory = useCallback(() => {
    open({ kind: "history", mood: null });
  }, [open]);

  const openRequest = useCallback(
    (request: MediaRequest) => {
      if ((request.kind === "film" || request.kind === "series") && request.tmdbId !== null) {
        open({ kind: "ask", titleKind: request.kind, id: request.tmdbId.toString(), mood: null });
      }
    },
    [open],
  );

  const cache = useQueryClient();
  const { arrival, dismiss } = useArrivals();
  const arrived = arrival === null ? null : readArrivalLink(arrival.link);
  const mayJoinParties = useWatchingMay("mayJoinParties");
  const invitation = arrival === null ? null : readPartyInvitation(arrival.link);
  const isKeptFromIt = invitation !== null && !mayJoinParties;

  useEffect(() => {
    if (isKeptFromIt) {
      dismiss();
    }
  }, [isKeptFromIt, dismiss]);

  const openByMediaId = useCallback(
    (wanted: { kind: "film" | "show"; mediaId: string; seriesId?: string | null }) => {
      if (wanted.kind === "film") {
        openFilm(wanted.mediaId);

        return;
      }

      void cache.fetchQuery(libraryQueries.detail(wanted.mediaId)).then((detail) => {
        if (detail !== null) {
          openTitle({ ...summariseDetail(detail), seriesId: wanted.seriesId ?? null });
        }
      });
    },
    [cache, openFilm, openTitle],
  );

  const openAsk = useCallback(
    (title: CatalogueTitle) => {
      if (title.kind !== "film" && title.kind !== "series") {
        return;
      }

      const had = title.standing.status === "library" ? title.standing.mediaId : null;

      if (had !== null) {
        openByMediaId({ kind: title.kind === "film" ? "film" : "show", mediaId: had });

        return;
      }

      open({ kind: "ask", titleKind: title.kind, id: title.id, mood: null });
    },
    [open, openByMediaId],
  );

  const openCalendarEntry = useCallback(
    (entry: CalendarEntry) => {
      const { opens } = entry;

      switch (opens.kind) {
        case "item":
          openFilm(opens.mediaId);
          break;
        case "asking":
          if (opens.requestKind === "film" || opens.requestKind === "series") {
            open({ kind: "ask", titleKind: opens.requestKind, id: opens.catalogueId, mood: null });
          }
          break;
        case "show":
          void findAShow(cache, opens.showId)
            .then((show) => {
              if (show === null) {
                void cache.invalidateQueries({ queryKey: calendarQueries.key });

                return;
              }

              open({ kind: "show", libraryId: show.libraryId, showId: show.id, mood: null });
            })
            .catch(() => {
              void cache.invalidateQueries({ queryKey: calendarQueries.key });
            });
          break;
      }
    },
    [cache, open, openFilm],
  );

  const watchArrival = useCallback(() => {
    if (arrived !== null) {
      openByMediaId(arrived);
    }
  }, [arrived, openByMediaId]);

  useEffect(() => {
    const follow = (link: string | null) => {
      const wanted = readOpeningLink(link);

      if (wanted !== null) {
        openByMediaId(wanted);
      }
    };

    void Linking.getInitialURL().then(follow);

    const listening = Linking.addEventListener("url", ({ url }) => {
      follow(url);
    });

    return () => {
      listening.remove();
    };
  }, [openByMediaId]);

  const lightTheTop = useCallback((mood: string | null) => {
    setOpened((was) => {
      const last = was.at(-1);

      return last === undefined ||
        last.kind === "play" ||
        last.kind === "live" ||
        last.mood === mood
        ? was
        : [...was.slice(0, -1), { ...last, mood }];
    });
  }, []);

  const play = useCallback(
    (media: MediaSummary, startSeconds: number) => {
      open({ kind: "play", mediaId: media.id, startSeconds, carriedOn: 0 });
    },
    [open],
  );

  const shuffleFrom = useCallback(
    (episode: MediaSummary) => {
      open({ kind: "play", mediaId: episode.id, startSeconds: 0, carriedOn: 0, shuffled: [] });
    },
    [open],
  );

  const feature = useCallback((media: MediaSummary) => {
    setMoods((was) => ({ ...was, home: moodOf(media) }));
  }, []);

  const featureFilm = useCallback((media: MediaSummary) => {
    setMoods((was) => ({ ...was, films: moodOf(media) }));
  }, []);

  const featureSearch = useCallback((path: string | null) => {
    setMoods((was) => ({ ...was, search: path }));
  }, []);

  const playFrom = useCallback(
    (mediaId: string, startSeconds: number) => {
      open({ kind: "play", mediaId, startSeconds, carriedOn: 0 });
    },
    [open],
  );

  const featureMusic = useCallback((path: string | null) => {
    setMoods((was) => ({ ...was, music: path }));
  }, []);

  const openMusic = useCallback(
    (item: MusicItem) => {
      if (item.act !== undefined) {
        item.act();

        return;
      }

      if (item.view !== null) {
        open({ kind: "music", view: item.view, mood: item.art });
      }
    },
    [open],
  );

  const openNowPlaying = useCallback(() => {
    setOpened((was) =>
      was.at(-1)?.kind === "nowPlaying" ? was : [...was, { kind: "nowPlaying", mood: null }],
    );
  }, []);

  const closeNowPlaying = useCallback(() => {
    setOpened((was) => was.filter((place) => place.kind !== "nowPlaying"));
  }, []);

  const [isWaitingToHear, setIsWaitingToHear] = useState(false);

  useEffect(() => {
    if (isWaitingToHear && heard === "music") {
      setIsWaitingToHear(false);
      openNowPlaying();
    }
  }, [isWaitingToHear, heard, openNowPlaying]);

  const join = useCallback(
    (invitation: PartyInvitation) => {
      if (invitation.kind === "listen") {
        setListenInvitation(invitation.partyId);
        setIsWaitingToHear(true);

        return;
      }

      open({
        kind: "play",
        mediaId: invitation.mediaId,
        startSeconds: resumeFor(progress, invitation.mediaId) ?? 0,
        carriedOn: 0,
        invitedTo: invitation.partyId,
      });
    },
    [open, progress],
  );

  const playFromSource = useCallback(
    (mediaId: string) => {
      open({
        kind: "play",
        mediaId,
        startSeconds: resumeFor(progress, mediaId) ?? 0,
        carriedOn: 0,
      });
    },
    [open, progress],
  );

  const featureBooks = useCallback((path: string | null) => {
    setMoods((was) => ({ ...was, books: path }));
  }, []);

  const openBook = useCallback(
    (book: Book) => {
      open({ kind: "book", bookId: book.id, mood: bookMoodOf(book) });
    },
    [open],
  );

  const openBookSeries = useCallback(
    (series: BookSeries) => {
      const [first] = series.books;

      open({
        kind: "bookSeries",
        name: series.name,
        mood: first === undefined ? null : bookMoodOf(first),
      });
    },
    [open],
  );

  const openListening = useCallback(() => {
    setOpened((was) =>
      was.at(-1)?.kind === "listening" ? was : [...was, { kind: "listening", mood: null }],
    );
  }, []);

  const closeListening = useCallback(() => {
    setOpened((was) => was.filter((place) => place.kind !== "listening"));
  }, []);

  const [liveCameBack, setLiveCameBack] = useState<{ channelId: string } | null>(null);

  const leaveLive = useCallback(
    (channelId: string) => {
      setLiveCameBack({ channelId });
      back();
    },
    [back],
  );

  const liveShowing = useRef<string | null>(null);

  const showLive = useCallback((channelId: string) => {
    liveShowing.current = channelId;
  }, []);

  const watchLive = useCallback((channelId: string, startsOn?: LiveRecording) => {
    liveShowing.current = channelId;
    setOpened((was) => [
      ...(was.at(-1)?.kind === "live" ? was.slice(0, -1) : was),
      startsOn === undefined ? { kind: "live", channelId } : { kind: "live", channelId, startsOn },
    ]);
  }, []);

  const featureShow = useCallback((media: MediaSummary) => {
    setMoods((was) => ({ ...was, shows: moodOf(media) }));
  }, []);

  const top = opened.at(-1);

  const leaveTheLive = useCallback(() => {
    if (liveShowing.current === null) {
      back();
    } else {
      leaveLive(liveShowing.current);
    }
  }, [back, leaveLive]);

  useMenuButton(
    isLockedOut
      ? null
      : top?.kind === "live"
        ? leaveTheLive
        : opened.length > 0
          ? back
          : isBackHomeFirst(tab)
            ? goHome
            : null,
  );
  const isWatching = top?.kind === "play" || top?.kind === "live";
  const isPlayerUp = useRef(false);

  useEffect(() => {
    isPlayerUp.current = isWatching;
  });

  useEffect(() => {
    if (partyNotice !== null && !isPlayerUp.current) {
      Alert.alert(t("common.partyMenu.watchParty"), partyNotice);
    }
  }, [partyNotice]);

  useEffect(() => {
    if (isWatching) {
      theMusicPlayer().pause();
      theAudiobookPlayer().pause();
    }
  }, [isWatching]);

  const [lockings, setLockings] = useState(0);
  const wasLockedOut = useRef(false);

  useEffect(() => {
    if (!isLockedOut) {
      return;
    }

    leaveTheParty();
    setListenInvitation(null);
    theMusicPlayer().pause();
    theAudiobookPlayer().pause();
    setOpened([]);
    setWarnings(0);
    setLockings((made) => made + 1);
  }, [isLockedOut, leaveTheParty]);

  useEffect(() => {
    if (wasLockedOut.current && !isLockedOut) {
      giveFocusTo(items.get(tab) ?? homeTab);
    }

    wasLockedOut.current = isLockedOut;
  }, [isLockedOut, items, tab, homeTab]);

  const hearPlayPause = useCallback(
    (event: HWEvent) => {
      if (event.eventType !== "playPause" || isWatching || arrival !== null || isLockedOut) {
        return;
      }

      if (heard === "book") {
        theAudiobookPlayer().toggle();

        return;
      }

      const music = theMusicPlayer();

      if (music.read().current !== null || music.read().remote !== null) {
        music.toggle();
      }
    },
    [isWatching, arrival, heard, isLockedOut],
  );

  useRemote(hearPlayPause);
  const pageOnTop = opened.findLast((place) => place.kind !== "play" && place.kind !== "live");
  const mood = pageOnTop !== undefined ? pageOnTop.mood : tab === "account" ? null : moods[tab];

  return (
    <View style={styles.screen}>
      <FocusFence
        isShut={isLockedOut || screenTime.isSettling}
        style={[styles.parts, screenTime.isSettling && styles.away]}
      >
        <MoodBackdrop path={mood} />

        <FocusFence
          isShut={top !== undefined}
          style={[styles.parts, top !== undefined && styles.away]}
        >
          <FadeIn isShown={top === undefined}>
            <View style={styles.page}>
              <FocusFence
                isShut={tab !== "home"}
                style={[styles.layer, tab !== "home" && styles.away]}
              >
                <FadeIn isShown={tab === "home" && !isArriving}>
                  <Home
                    isHeldBack={isArriving}
                    viewerId={user.id}
                    watchable={watchable}
                    onOpen={openTitle}
                    onPlay={play}
                    isCovered={top !== undefined || tab !== "home"}
                    onFeature={feature}
                    upTo={homeTab}
                    playRef={setHeroPlay}
                    onLeaveTheTop={setIsHomeDown}
                  />
                </FadeIn>
              </FocusFence>

              {KEPT.map((part) =>
                visited.has(part) ? (
                  <FocusFence
                    key={`${part}:${lockings.toString()}`}
                    isShut={tab !== part}
                    style={[styles.layer, styles.underTheBar, tab !== part && styles.away]}
                  >
                    <FadeIn isShown={tab === part}>
                      {part === "music" ? (
                        <Music
                          onOpen={openMusic}
                          onOpenBook={(bookId) => {
                            open({ kind: "book", bookId, mood: null });
                          }}
                          onOpenPodcast={(showKey) => {
                            open({ kind: "podcast", showKey, mood: null });
                          }}
                          onPlayed={openNowPlaying}
                          onFeature={featureMusic}
                          upTo={items.get("music") ?? null}
                        />
                      ) : part === "books" ? (
                        <Books
                          libraryIds={bookLibraries}
                          onOpen={openBook}
                          onOpenSeries={openBookSeries}
                          onFeature={featureBooks}
                          upTo={items.get("books") ?? null}
                        />
                      ) : part === "live" ? (
                        <LiveGuide
                          onWatch={watchLive}
                          upTo={items.get("live") ?? null}
                          cameBackTo={liveCameBack}
                          isCovered={top !== undefined || tab !== "live"}
                        />
                      ) : part === "account" ? (
                        <FocusGuide sendsTo={accountLanding} style={styles.fill}>
                          <Account
                            user={user}
                            onChangeServer={onChangeServer}
                            onOpenCalendarEntry={openCalendarEntry}
                            onHistory={openHistory}
                            onOpenRequest={openRequest}
                            onOpenNamed={openByMediaId}
                            upTo={items.get("account") ?? null}
                            onLanding={setAccountLanding}
                            onCoverTheBar={setIsBarCovered}
                            isShown={tab === "account" && top === undefined}
                          />
                        </FocusGuide>
                      ) : (
                        <Catalogue
                          kind={part}
                          watchable={watchable}
                          onOpen={openTitle}
                          onFeature={part === "films" ? featureFilm : featureShow}
                          upTo={items.get(part) ?? null}
                        />
                      )}
                    </FadeIn>
                  </FocusFence>
                ) : null,
              )}

              {tab === "search" ? (
                <View style={styles.underTheBar}>
                  <FadeIn>
                    <Search
                      watchable={watchable}
                      onOpen={openTitle}
                      onAsk={openAsk}
                      onFeature={featureSearch}
                      upTo={searchTag}
                      hasMusic={hasMusic}
                      onOpenMusic={openMusic}
                      onPlayedMusic={openNowPlaying}
                    />
                  </FadeIn>
                </View>
              ) : null}
            </View>
          </FadeIn>

          <TopBar
            current={tab}
            onChoose={choose}
            profile={watching.data ?? null}
            itemRef={itemRef}
            onTabFocus={tabFocus}
            isArriving={isArriving}
            isAway={tab === "home" && isHomeDown}
            onFaceAt={onFaceAt}
            onMarkAt={onMarkAt}
            hasFilms={hasFilms}
            hasShows={hasShows}
            hasMusic={hasMusic}
            hasBooks={hasBooks}
            hasLive={hasLive}
            rightOfTheBar={playingChip}
            downFromTheBar={downTo}
          />

          {isBarCovered && tab === "account" ? (
            <View pointerEvents="none" style={styles.barDimmed} />
          ) : null}
        </FocusFence>

        {top?.kind === "film" ? (
          <View style={styles.over}>
            <FilmPage
              key={top.mediaId}
              mediaId={top.mediaId}
              viewerId={user.id}
              onPlay={play}
              onOpenPerson={openPerson}
              onOpen={openTitle}
            />
          </View>
        ) : null}

        {top?.kind === "show" ? (
          <View style={styles.over}>
            <ShowPage
              key={top.showId}
              libraryId={top.libraryId}
              showId={top.showId}
              viewerId={user.id}
              onPlay={play}
              onShuffle={shuffleFrom}
              onOpenPerson={openPerson}
              onOpen={openTitle}
              onRequestMore={(tmdbId) => {
                open({ kind: "ask", titleKind: "series", id: tmdbId.toString(), mood: null });
              }}
            />
          </View>
        ) : null}

        {top?.kind === "person" ? (
          <View style={styles.over}>
            <PersonPage
              key={top.personId}
              personId={top.personId}
              onOpen={openTitle}
              onLight={lightTheTop}
            />
          </View>
        ) : null}

        {top?.kind === "ask" ? (
          <View style={styles.over}>
            <AskPage
              key={`${top.titleKind}:${top.id}`}
              kind={top.titleKind}
              id={top.id}
              onOpenFilm={openFilm}
              onPlay={playFromSource}
              onLight={lightTheTop}
            />
          </View>
        ) : null}

        {top?.kind === "music" ? (
          <View style={styles.over}>
            <MusicCollection
              key={`${top.view.kind}:${top.view.kind === "liked" ? "" : top.view.id}`}
              view={top.view}
              onPlayed={openNowPlaying}
              onOpen={openMusic}
              onLight={lightTheTop}
            />
          </View>
        ) : null}

        {top?.kind === "nowPlaying" ? (
          <View style={styles.over}>
            <NowPlaying onEmpty={closeNowPlaying} onBack={back} watchParty={watchParty} />
          </View>
        ) : null}

        {top?.kind === "book" ? (
          <View style={styles.over}>
            <BookPage key={top.bookId} bookId={top.bookId} onListen={openListening} />
          </View>
        ) : null}

        {top?.kind === "bookSeries" ? (
          <View style={styles.over}>
            <BookSeriesPage
              key={top.name}
              libraryIds={bookLibraries}
              name={top.name}
              onOpen={openBook}
            />
          </View>
        ) : null}

        {top?.kind === "podcast" ? (
          <View style={styles.over}>
            <PodcastPage
              key={top.showKey}
              showKey={top.showKey}
              onPlayed={openNowPlaying}
              onLight={lightTheTop}
            />
          </View>
        ) : null}

        {top?.kind === "listening" ? (
          <View style={styles.over}>
            <Listening onEmpty={closeListening} onBack={back} />
          </View>
        ) : null}

        {top?.kind === "history" ? (
          <View style={styles.over}>
            <WatchHistory onOpen={openByMediaId} onPlay={playFrom} onMood={lightTheTop} />
          </View>
        ) : null}

        {top?.kind === "play" ? (
          <View style={[styles.over, styles.dark]}>
            <PlayingTogether
              key={`${top.mediaId}:${top.startSeconds.toString()}`}
              watchParty={watchParty}
              invitedTo={top.invitedTo ?? null}
              mediaId={top.mediaId}
              startSeconds={top.startSeconds}
              carriedOn={top.carriedOn}
              {...(top.subtitleLanguage === undefined
                ? {}
                : { subtitleLanguage: top.subtitleLanguage })}
              {...(top.audioLanguage === undefined ? {} : { audioLanguage: top.audioLanguage })}
              {...(top.startedFrom === undefined ? {} : { startedFrom: top.startedFrom })}
              {...(top.shuffled === undefined ? {} : { shuffled: top.shuffled })}
              onLeave={back}
              onNext={playNext}
              onPartyMovesTo={followTheParty}
              onOpenPerson={(personId, atSeconds) => {
                setOpened((was) =>
                  leavingTheFilmFor(was, { kind: "person", personId, mood: null }, atSeconds),
                );
              }}
              onOpenAlbum={(id, atSeconds) => {
                setOpened((was) =>
                  leavingTheFilmFor(
                    was,
                    { kind: "music", view: { kind: "album", id }, mood: null },
                    atSeconds,
                  ),
                );
              }}
            />
          </View>
        ) : null}

        {top?.kind === "live" ? (
          <View style={[styles.over, styles.dark]}>
            <LivePlayer
              key={top.channelId}
              channelId={top.channelId}
              startsOn={top.startsOn}
              onLeave={leaveLive}
              onShowing={showLive}
            />
          </View>
        ) : null}

        {isWatching || top?.kind === "nowPlaying" || top?.kind === "listening" ? null : (
          <View style={styles.playing}>
            <NowPlayingChip
              ref={setPlayingChip}
              onOpen={(which) => {
                if (which === "book") {
                  if (top === undefined && hasBooks) {
                    choose("books");
                  }

                  openListening();

                  return;
                }

                if (top === undefined && hasMusic) {
                  choose("music");
                }

                openNowPlaying();
              }}
            />
          </View>
        )}

        {arrival === null || isWatching || isLockedOut || isKeptFromIt ? null : (
          <ArrivalBanner
            key={arrival.id}
            arrival={arrival}
            picture={
              invitation?.kind === "watch"
                ? artworkUrl(invitation.mediaId, "backdrop", { size: "medium" })
                : arrived === null
                  ? null
                  : artworkUrl(arrived.mediaId, "backdrop", { size: "medium" })
            }
            isAnInvitation={invitation !== null}
            onWatch={
              invitation === null
                ? watchArrival
                : () => {
                    join(invitation);
                  }
            }
            onDismiss={dismiss}
          />
        )}
      </FocusFence>

      {lockedOut === null ? null : (
        <View style={styles.over}>
          <ScreenTimeIsUp
            standing={lockedOut}
            watcher={watching.data ?? null}
            onSwitchProfile={() => {
              void switchProfile(cache);
            }}
          />
        </View>
      )}

      {warnings === 0 || isLockedOut ? null : (
        <CornerCard
          key={warnings}
          icon={Hourglass}
          says={t("screens.screenTime.fiveMinutesOfScreenTimeLeft")}
          isUnderTheBar
        />
      )}
    </View>
  );
};

SignedIn.displayName = "SignedIn";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: tokens.colours.canvas },
  parts: { flex: 1 },
  page: { flex: 1 },
  underTheBar: { flex: 1, paddingTop: UNDER_THE_BAR },
  fill: { flex: 1 },
  layer: { ...StyleSheet.absoluteFill },
  away: { opacity: 0 },
  over: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  dark: { backgroundColor: tokens.colours.canvas },
  barDimmed: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    height: UNDER_THE_BAR,
    backgroundColor: DIMMED,
  },
  playing: { position: "absolute", top: tokens.space.md, right: tokens.space.edge },
});

export { SignedIn };
