import { showSlug } from "@ValenceCore/functions/showSlug";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { setAddingAProfile } from "@ValenceClient/profiles/addingAProfile";
import { Outlet, useNavigate, useRouter } from "@tanstack/react-router";
import { motion } from "motion/react";
import { groupVariants } from "@ValenceScreens/motion/groupVariants";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { switchToProfile } from "@ValenceClient/profiles/switchToProfile";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { SwitchProfileDialog } from "@ValenceScreens/components/SwitchProfileDialog/SwitchProfileDialog";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { AppShell } from "@ValenceScreens/components/AppShell/AppShell";
import { ShowDialog } from "@ValenceScreens/components/ShowDialog/ShowDialog";
import { MediaDetailDialog } from "@ValenceScreens/components/MediaDetailDialog/MediaDetailDialog";
import { PersonDialog } from "@ValenceScreens/components/PersonDialog/PersonDialog";
import { CollectionDialog } from "@ValenceScreens/components/CollectionDialog/CollectionDialog";
import { SearchSheet } from "@ValenceScreens/components/SearchSheet/SearchSheet";
import { AccountDialog } from "@ValenceScreens/components/AccountDialog/AccountDialog";
import { ShareDialog } from "@ValenceScreens/components/ShareDialog/ShareDialog";
import { useMayRequest } from "@ValenceClient/requests/useMayRequest";
import { useSeasonMates } from "@ValenceScreens/library/useSeasonMates";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import type { ShareSubject } from "@ValenceClient/sharing/newShareFor.types";
import { NotificationBell } from "@ValenceScreens/components/NotificationBell/NotificationBell";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import { useDeviceNotifications } from "@ValenceScreens/notifications/useDeviceNotifications";
import { useTheInbox } from "@ValenceScreens/notifications/useTheInbox";
import { isTheDesktopClient } from "@ValenceScreens/desktop/theDesktopShell";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { failureOfThrown } from "@ValenceScreens/admin/failureOf";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { markWatchedInPlace } from "@ValenceClient/playback/markWatchedInPlace";
import { useFavourites } from "@ValenceClient/library/useFavourites";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { useHidden } from "@ValenceClient/library/useHidden";
import { ConfirmHiding } from "@ValenceScreens/components/ConfirmHiding/ConfirmHiding";
import { DecideForSomebody } from "@ValenceScreens/components/DecideForSomebody/DecideForSomebody";
import { useRate } from "@ValenceClient/library/useRate";
import { pickAnything } from "@ValenceClient/library/pickAnything";
import { showIdOf } from "@ValenceClient/library/showIdOf";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import { resumeFor } from "@ValenceClient/playback/resumeFor";
import { ACCOUNT_OPENS_ON } from "@ValenceClient/navigation/readLocation";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { useDialogTrail } from "@ValenceClient/dialogs/useDialogTrail";
import { dialogStepAt } from "@ValenceScreens/library/dialogStepAt";
import { useDialogStack } from "@ValenceScreens/library/useDialogStack";
import { HrefOf } from "@ValenceScreens/navigation/HrefOf";
import { useSignOut } from "@ValenceScreens/session/useSignOut";
import { useShell } from "@ValenceClient/shell/useShell";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import type { ShowSummary } from "@ValenceContracts/schemas/Show";
import { ImmersiveMusic } from "@ValenceScreens/components/ImmersiveMusic/ImmersiveMusic";
import { NowPlayingBar } from "@ValenceScreens/components/NowPlayingBar/NowPlayingBar";
import { ShellMood } from "@ValenceScreens/components/ValenceShell/components/ShellMood/ShellMood";
import { AskableDialog } from "@ValenceScreens/components/AskableDialog/AskableDialog";
import { placeOfArrival } from "@ValenceScreens/requests/placeOfArrival";
import { isAskedInMusic } from "@ValenceScreens/music/isAskedInMusic";
import type { ShellSection } from "@ValenceScreens/components/AppShell/AppShell.types";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import { AudiobookBar } from "@ValenceScreens/components/AudiobookBar/AudiobookBar";
import { BookDialog } from "@ValenceScreens/components/BookDialog/BookDialog";
import { PlayOnDialog } from "@ValenceScreens/components/PlayOnDialog/PlayOnDialog";
import { VideoRemote } from "@ValenceScreens/components/VideoRemote/VideoRemote";
import { VideoRemoteBar } from "@ValenceScreens/components/VideoRemoteBar/VideoRemoteBar";
import { useVideoDevices } from "@ValenceClient/video/useVideoDevices";
import { onControlledDevice, readControlledDevice } from "@ValenceClient/video/controlledDevice";
import { startListening } from "@ValenceClient/books/startListening";
import { theAudiobookPlayer } from "@ValenceClient/books/theAudiobookPlayer";
import { useSurprise } from "@ValenceScreens/library/useSurprise";
import { PosterWall } from "@ValenceScreens/components/PosterWall/PosterWall";
import { writeMusicView } from "@ValenceClient/music/musicView";
import { libraryChoicesFor } from "@ValenceScreens/library/libraryChoicesFor";
import { useHasLiveChannels } from "@ValenceClient/live/useHasLiveChannels";
import { requestsChoicesFor } from "@ValenceScreens/requests/requestsChoicesFor";
import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { GetTheDesktopApp } from "@ValenceScreens/components/GetTheDesktopApp/GetTheDesktopApp";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { FITTED_SECTIONS } from "@ValenceScreens/components/ValenceShell/FITTED_SECTIONS";

/**
 * The chrome every section sits inside: the dock, the bell, the mood behind it, and the dialogs that
 * sit over whichever section is showing. The dialogs live here rather than in the pages because they
 * are opened from the address and outlive the page that opened them. A child's profile gets a
 * quieter bar: search and its account, without downloads, the randomiser, the wall or the bell.
 */

const ValenceShell = () => {
  const cache = useQueryClient();
  const profileList = useQuery(profileQueries.list());
  const { place, go, replace, hrefOf } = usePlace();
  const navigate = useNavigate();
  const router = useRouter();
  const [sendingToTv, setSendingToTv] = useState<{ media: MediaSummary; seconds: number } | null>(
    null,
  );
  const [isRemoteOpen, setIsRemoteOpen] = useState(false);
  const [isWallOpen, setIsWallOpen] = useState(false);
  const [switchingTo, setSwitchingTo] = useState<ViewerProfile | null>(null);
  const hasTelevision = useVideoDevices().some((device) => device.kind === "tv");
  const controlled = useSyncExternalStore(
    onControlledDevice,
    readControlledDevice,
    readControlledDevice,
  );

  useEffect(() => {
    setIsRemoteOpen(controlled !== null);
  }, [controlled]);

  const {
    watcher,
    known,
    rememberItems,
    progress,
    forgetReported,
    setStartOverride,
    watchParty,
    isHoldingTheScreen,
  } = useShell();
  const isForAChild = watcher?.isKids === true;

  const surprise = useSurprise(pickAnything, (found) => {
    const move = place.inspecting !== null || place.show !== null ? replace : go;

    if (found.kind === "show") {
      move({ show: found.showId, inspecting: null });

      return;
    }

    if (found.kind === "album") {
      go({
        section: "music",
        listen: writeMusicView({ kind: "album", id: found.albumId }),
        inspecting: null,
        show: null,
      });

      return;
    }

    rememberItems([found.item]);
    move({ inspecting: found.item.id, show: null });
  });

  const watching = useWatchingProfile();
  const mayJoinParties = useWatchingMay("mayJoinParties");
  const favourites = useFavourites(watching);
  const keptBooks = useFavourites(watching, "books");
  const rate = useRate(watching);

  const markThemWatched = (items: readonly MediaSummary[], isWatched: boolean): void => {
    forgetReported(items.map((item) => item.id));

    void failureOfThrown(() => markWatchedInPlace(cache, items, isWatched)).then((failure) => {
      if (failure !== null) {
        failed(failure);
      }
    });
  };
  const hiding = useHidden(watching);
  const { may, mayAdminister } = useWhatIMayDo();
  const mayShare = may("sharing.link");
  const mayRequest = useMayRequest();
  const leave = useSignOut();

  const [openShow, setOpenShow] = useState<ShowSummary | null>(null);
  const [openRole, setOpenRole] = useState<string | null>(null);
  const [sharing, setSharing] = useState<ShareSubject | null>(null);
  const [deciding, setDeciding] = useState<MediaSummary | null>(null);
  const bell = useTheInbox();

  useDeviceNotifications({
    isKnown: bell.isKnown,
    notifications: bell.notifications,
    unread: bell.unread,
    onOpen: (notification) => {
      bell.onRead(notification.id);

      if (notification.link !== null) {
        window.location.assign(notification.link);
      }
    },
  });

  const libraries = useQuery(libraryQueries.all());

  const libraryKinds = [...new Set((libraries.data ?? []).map((one) => one.kind))];
  const faces = useQuery(linkingQueries.faces());
  const here = useQuery(linkingQueries.here());

  const libraryChoices = useMemo(
    () =>
      libraryChoicesFor(
        libraries.data ?? [],
        faces.data ?? [],
        here.data ?? null,
        place.library,
        (library, section) => {
          go({ section, library });
        },
      ),
    [libraries.data, faces.data, here.data, place.library, go],
  );

  const requestableKinds = useRequestableKinds();
  const requestsChoices = useMemo(
    () =>
      requestsChoicesFor(
        place.requestsView,
        (requestsView) => {
          go({ section: "requests", requestsView });
        },
        requestableKinds,
      ),
    [place.requestsView, go, requestableKinds],
  );

  const stock = useStockedKinds();
  const hasLive = useHasLiveChannels();

  const stocked: ShellSection[] =
    stock === null
      ? []
      : [
          ...(stock.films ? (["films"] as const) : []),
          ...(stock.shows ? (["shows"] as const) : []),
          ...(hasLive ? (["live"] as const) : []),
          ...(stock.books ? (["read"] as const) : []),
          ...(stock.music || stock.audiobooks ? (["music"] as const) : []),
        ];

  const inspecting = place.inspecting === null ? null : (known.get(place.inspecting) ?? null);
  const seasonMates = useSeasonMates(inspecting, [...known.values()]);
  const topDialog = useDialogStack({
    show: place.show !== null,
    film: place.inspecting !== null,
    asking: place.asking !== null,
    person: place.person !== null,
    collection: place.collection !== null,
  });
  const openPerson = useQuery(libraryQueries.person(place.person));
  const cameFrom = useDialogTrail(
    dialogStepAt(
      topDialog,
      place,
      inspecting,
      openShow !== null && (openShow.id === place.show || showSlug(openShow.title) === place.show)
        ? openShow.title
        : null,
      openPerson.data?.name ?? null,
    ),
  );
  const backToCameFrom =
    cameFrom === null
      ? null
      : {
          onBack: () => {
            go(cameFrom.place);
          },
          ...(cameFrom.title === null ? {} : { backLabel: cameFrom.title }),
        };

  useEffect(() => {
    if (place.show === null) {
      setOpenShow(null);

      return;
    }

    if (
      openShow !== null &&
      (openShow.id === place.show || showSlug(openShow.title) === place.show)
    ) {
      return;
    }

    let abandoned = false;

    void cache
      .ensureQueryData(libraryQueries.all())
      .then(async (found) => {
        const shows = (
          await Promise.all(
            found.map((entry) => cache.ensureQueryData(libraryQueries.shows(entry.id))),
          )
        ).flat();
        const byId = shows.find((one) => one.id === place.show);
        const bySlug = shows.filter((one) => showSlug(one.title) === place.show);

        return byId ?? (bySlug.length === 1 ? (bySlug[0] ?? null) : null);
      })
      .catch(() => null)
      .then((found) => {
        if (abandoned) {
          return;
        }

        setOpenShow(found);

        if (found !== null && found.id !== place.show) {
          replace({ show: found.id });
        }
      });

    return () => {
      abandoned = true;
    };
  }, [place.show, openShow, cache, replace]);

  return (
    <HrefOf.Provider value={hrefOf}>
      <AppShell
        history={router.history}
        section={place.section}
        dock={
          <>
            <ImmersiveMusic />
            <NowPlayingBar />
            <VideoRemoteBar
              onOpen={() => {
                setIsRemoteOpen(true);
              }}
            />
            <AudiobookBar />
          </>
        }
        isFitted={FITTED_SECTIONS.has(place.section)}
        onSectionChange={(next) => {
          go(
            next === "music"
              ? { section: next, listen: null, library: null }
              : { section: next, library: null },
          );
        }}
        isAccountOpen={place.account !== null}
        onOpenAccount={() => {
          go({ account: ACCOUNT_OPENS_ON });
        }}
        onOpenAdmin={() => {
          void navigate({ to: "/admin" });
        }}
        isDownloadsOpen={place.account === "downloads"}
        {...(isForAChild
          ? {}
          : {
              onOpenDownloads: () => {
                go({ account: "downloads" });
              },
            })}
        isSearchOpen={place.finding !== null}
        onOpenSearch={() => {
          go({ finding: "" });
        }}
        background={<ShellMood section={place.section} />}
        isAdministrator={mayAdminister}
        hasMark={!isHoldingTheScreen}
        libraryChoices={libraryChoices}
        requestsChoices={requestsChoices}
        {...(libraries.data === undefined ? {} : { libraryKinds })}
        {...(stock === null ? {} : { stocked })}
        mayRequest={mayRequest}
        onOpenFavourites={() => {
          go({ section: "favourites" });
        }}
        onOpenMyRequests={() => {
          go({ section: "requests", requestsView: "mine" });
        }}
        {...(isForAChild
          ? {}
          : {
              ...(isTheDesktopClient() ? {} : { notifications: <NotificationBell {...bell} /> }),
              onSurprise: surprise,
              onOpenWall: () => {
                setIsWallOpen(true);
              },
            })}
        isWallOpen={isWallOpen}
        onSignOut={() => {
          void leave();
        }}
        profiles={(profileList.data?.profiles ?? []).map((profile) => ({
          id: profile.id,
          name: profile.name,
          face: <ProfileFace profile={profile} showsPin className="size-full text-sm" />,
          isCurrent: profile.id === watcher?.id,
        }))}
        onChooseProfile={(profileId) => {
          const profile = profileList.data?.profiles.find((each) => each.id === profileId);

          if (profile === undefined) {
            return;
          }

          if (profile.hasPin || profile.needsAPin === true) {
            setSwitchingTo(profile);

            return;
          }

          void switchToProfile(cache, profile);
        }}
        isOwnersProfile={watcher?.isOwner !== false}
        {...(watcher?.isOwner === true
          ? {
              onManageProfiles: () => {
                go({ account: "profiles" });
              },
              onAddProfile: () => {
                setAddingAProfile(true);
                go({ account: "profiles" });
              },
            }
          : {})}
        {...(watcher === null
          ? {}
          : {
              avatar: <ProfileFace profile={watcher} isUnmarked className="size-7 text-xs" />,
              accountName: watcher.name,
            })}
      >
        <ShowDialog
          show={topDialog === "show" ? openShow : null}
          {...backToCameFrom}
          onSwitchCopy={(copy) => {
            setOpenShow(copy);
            go({ show: copy.id });
          }}
          onOpenPerson={(member) => {
            setOpenRole(member.role);
            go({ person: member.personId ?? null });
          }}
          {...(mayRequest
            ? {
                onAsk: (asking: string) => {
                  go({ show: null, asking });
                },
              }
            : {})}
          {...(may("requests.ask") && requestableKinds.has("series")
            ? {
                onRequestMore: (tmdbId: number, season?: number) => {
                  go({
                    asking: `series:${tmdbId.toString()}:more${season === undefined ? "" : `:${season.toString()}`}`,
                  });
                },
              }
            : {})}
          {...(mayShare
            ? {
                onShare: (show) => {
                  setSharing({ kind: "series", seriesId: show.seriesId ?? "", title: show.title });
                },
              }
            : {})}
          onClose={() => {
            go({ show: null });
          }}
          onPlay={(media, startSeconds) => {
            setStartOverride({ mediaId: media.id, seconds: Math.floor(startSeconds) });
            go({ playing: media.id, show: null });
          }}
          onShuffle={(episode) => {
            setStartOverride({ mediaId: episode.id, seconds: 0 });
            go({ playing: episode.id, show: null, isShuffling: true });
          }}
          onInspect={(media) => {
            go({ inspecting: media.id });
          }}
          onOpenShow={(media) => {
            const series = showIdOf(media);

            if (series !== null) {
              go({ show: series });
            }
          }}
          watchedFractionFor={(mediaId) => {
            const found = progress.get(mediaId);

            return found === undefined ? undefined : watchedFraction(found);
          }}
          resumeFor={(mediaId) => resumeFor(progress, mediaId)}
          isFinished={(mediaId) => progress.get(mediaId)?.isFinished === true}
          onRate={(show, stars) => {
            if ((show.seriesId ?? null) !== null) {
              rate({ seriesId: show.seriesId ?? "" }, stars);
            }
          }}
          onMarkWatched={markThemWatched}
        />

        <DecideForSomebody
          about={deciding}
          onClose={() => {
            setDeciding(null);
          }}
        />

        <ConfirmHiding
          hiding={hiding}
          onHidden={() => {
            go({ inspecting: null, show: null });
          }}
        />

        <MediaDetailDialog
          media={topDialog === "film" ? inspecting : null}
          {...(mayRequest
            ? {
                onAsk: (asking: string) => {
                  go({ inspecting: null, show: null, asking });
                },
              }
            : {})}
          siblings={seasonMates}
          watchedFractionFor={(mediaId) => {
            const found = progress.get(mediaId);

            return found === undefined ? undefined : watchedFraction(found);
          }}
          onSelectSibling={(sibling) => {
            go({ inspecting: sibling.id });
          }}
          onInspect={(media) => {
            go({ inspecting: media.id });
          }}
          onOpenShow={(media) => {
            const series = showIdOf(media);

            if (series !== null) {
              go({ inspecting: null, show: series });
            }
          }}
          {...(inspecting !== null && resumeFor(progress, inspecting.id) !== null
            ? {
                resumeSeconds: resumeFor(progress, inspecting.id) ?? 0,
                resumeCopyId: progress.get(inspecting.id)?.copyId ?? null,
              }
            : {})}
          {...(backToCameFrom ??
            (openShow === null
              ? {}
              : {
                  onBack: () => {
                    go({ inspecting: null });
                  },
                  backLabel: openShow.title,
                }))}
          isKept={inspecting !== null && favourites.isKept(inspecting.id)}
          isWatched={inspecting !== null && progress.get(inspecting.id)?.isFinished === true}
          onMarkWatched={(media, isWatched) => {
            markThemWatched([media], isWatched);
          }}
          onToggleKept={(media) => {
            favourites.toggle(media.id);
          }}
          onHide={(media) => {
            hiding.ask(media);
          }}
          {...(mayAdminister
            ? {
                onDecideForSomebody: (media: MediaSummary) => {
                  setDeciding(media);
                },
              }
            : {})}
          onRate={(media, stars) => {
            rate({ mediaId: media.id }, stars);
          }}
          onOpenPerson={(member) => {
            setOpenRole(member.role);
            go({ person: member.personId ?? null });
          }}
          {...(mayShare
            ? {
                onShare: (media) => {
                  setSharing({ kind: "item", media });
                },
              }
            : {})}
          {...(hasTelevision
            ? {
                onPlayOn: (media: MediaSummary, startSeconds: number) => {
                  setSendingToTv({ media, seconds: startSeconds });
                },
              }
            : {})}
          {...(mayJoinParties
            ? {
                onStartParty: (media: MediaSummary) => {
                  watchParty.open(media.id);
                  go({ inspecting: null, playing: media.id });
                },
              }
            : {})}
          onClose={() => {
            go({ inspecting: null });
          }}
          onPlay={(media, startSeconds) => {
            setStartOverride({ mediaId: media.id, seconds: Math.floor(startSeconds) });
            go({ inspecting: null, playing: media.id });
          }}
        />

        <PlayOnDialog
          media={sendingToTv?.media ?? null}
          startSeconds={sendingToTv?.seconds ?? 0}
          onClose={() => {
            setSendingToTv(null);
          }}
          onSent={() => {
            setSendingToTv(null);
            go({ inspecting: null });
          }}
        />

        <VideoRemote
          isOpen={isRemoteOpen}
          onClose={() => {
            setIsRemoteOpen(false);
          }}
          onPlayHere={(mediaId, seconds) => {
            setStartOverride({ mediaId, seconds: Math.floor(seconds) });
            go({ playing: mediaId });
          }}
        />

        <BookDialog
          bookId={place.book}
          isKept={place.book !== null && keptBooks.isKept(place.book)}
          onClose={() => {
            go({ book: null });
          }}
          onRead={(book) => {
            void navigate({ to: "/read/$bookId", params: { bookId: book.id } });
          }}
          onReadChapter={(book, chapterId) => {
            void navigate({
              to: "/read/$bookId",
              params: { bookId: book.id },
              search: { chapter: chapterId },
            });
          }}
          onListen={(detail) => {
            go({ book: null });
            void startListening(detail, theAudiobookPlayer());
          }}
          onToggleKept={(book) => {
            keptBooks.toggle(book.id);
          }}
          onRate={(book, stars) => {
            rate({ bookId: book.id }, stars);
          }}
          onOpenBook={(bookId) => {
            go({ book: bookId });
          }}
          {...(mayRequest && requestableKinds.has("book")
            ? {
                onAsk: (asking: string) => {
                  go({ book: null, asking });
                },
              }
            : {})}
          {...(mayShare
            ? {
                onShare: (book) => {
                  setSharing({ kind: "book", book });
                },
              }
            : {})}
        />

        <SearchSheet />

        <SwitchProfileDialog
          profile={switchingTo}
          onClose={() => {
            setSwitchingTo(null);
          }}
        />

        <AccountDialog
          panel={place.account}
          onPanel={(next) => {
            go({ account: next });
          }}
          onClose={() => {
            go({ account: null });
          }}
        />

        <PosterWall
          isOpen={isWallOpen}
          onClose={() => {
            setIsWallOpen(false);
          }}
          onOpenFilm={(mediaId) => {
            go({ inspecting: mediaId });
          }}
          onOpenShow={(showId) => {
            go({ show: showId });
          }}
        />

        {mayRequest ? (
          <AskableDialog
            asking={
              topDialog === "asking" && !isAskedInMusic(place.section, place.asking)
                ? place.asking
                : null
            }
            onAsk={(asking) => {
              go({ asking });
            }}
            onOpenPerson={(personId, role) => {
              setOpenRole(role);
              go({ person: personId });
            }}
            {...(backToCameFrom ??
              (openShow === null
                ? {}
                : {
                    onBack: () => {
                      go({ asking: null });
                    },
                    backLabel: openShow.title,
                  }))}
            onClose={() => {
              go({ asking: null, show: null });
            }}
            onOpen={(kind, mediaId) => {
              replace(placeOfArrival(kind, mediaId));
            }}
            onPlay={(mediaId) => {
              go({ asking: null, playing: mediaId });
            }}
          />
        ) : null}

        <ShareDialog
          subject={sharing}
          isOpen={sharing !== null}
          onClose={() => {
            setSharing(null);
          }}
        />

        <PersonDialog
          personId={topDialog === "person" ? place.person : null}
          role={openRole}
          {...(mayRequest
            ? {
                onAsk: (asking: string) => {
                  go({ person: null, inspecting: null, show: null, asking });
                },
              }
            : {})}
          {...(backToCameFrom ??
            (inspecting === null && openShow === null && place.asking === null
              ? {}
              : {
                  onBack: () => {
                    go({ person: null });
                  },
                  ...(inspecting === null && openShow === null
                    ? {}
                    : { backLabel: inspecting?.title ?? openShow?.title ?? "" }),
                }))}
          onClose={() => {
            go({ person: null });
          }}
          onPlay={(media, startSeconds) => {
            setStartOverride({ mediaId: media.id, seconds: Math.floor(startSeconds) });
            go({ person: null, inspecting: null, playing: media.id });
          }}
          onInspect={(media) => {
            rememberItems([media]);
            go({ person: null, asking: null, inspecting: media.id });
          }}
          onOpenShow={(media) => {
            const series = showIdOf(media);

            if (series !== null) {
              go({ person: null, asking: null, inspecting: null, show: series });
            }
          }}
        />

        <CollectionDialog
          collectionId={topDialog === "collection" ? place.collection : null}
          onClose={() => {
            go({ collection: null });
          }}
          onPlay={(media, startSeconds) => {
            setStartOverride({ mediaId: media.id, seconds: Math.floor(startSeconds) });
            go({ collection: null, inspecting: null, playing: media.id });
          }}
          onInspect={(media) => {
            rememberItems([media]);
            go({ collection: null, asking: null, inspecting: media.id });
          }}
          onOpenShow={(media) => {
            const series = showIdOf(media);

            if (series !== null) {
              go({ collection: null, asking: null, inspecting: null, show: series });
            }
          }}
        />

        <motion.div
          key={place.section}
          variants={groupVariants}
          initial="hidden"
          animate="shown"
          style={{ display: "contents" }}
        >
          <Outlet />
        </motion.div>
      </AppShell>

      <GetTheDesktopApp />
    </HrefOf.Provider>
  );
};

ValenceShell.displayName = "ValenceShell";

export { ValenceShell };
