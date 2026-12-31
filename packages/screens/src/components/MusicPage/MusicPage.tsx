import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { Menu as MenuIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useMatchesMedia } from "@ValenceLabs/core/functions/useMatchesMedia";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { setMusicPanel, useMusicPanel } from "@ValenceScreens/music/musicPanel";
import { MusicPanelEdge } from "@ValenceScreens/components/MusicPage/components/MusicPanelEdge/MusicPanelEdge";
import { readMusicPanelCollapsed } from "@ValenceScreens/music/musicPanelCollapsed";
import { useRoomForThePanels } from "@ValenceScreens/music/useRoomForThePanels";
import { writeMusicView } from "@ValenceClient/music/musicView";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { useReadAheadPlayingArtists } from "@ValenceScreens/music/useReadAheadPlayingArtists";
import { PodcastsView } from "@ValenceScreens/components/MusicPage/components/PodcastsView/PodcastsView";
import { PodcastView } from "@ValenceScreens/components/MusicPage/components/PodcastView/PodcastView";
import { PlaylistFolderView } from "@ValenceScreens/components/MusicPage/components/PlaylistFolderView/PlaylistFolderView";
import { RadioView } from "@ValenceScreens/components/MusicPage/components/RadioView/RadioView";
import { AudiobooksView } from "@ValenceScreens/components/MusicPage/components/AudiobooksView/AudiobooksView";
import { AlbumView } from "@ValenceScreens/components/MusicPage/components/AlbumView/AlbumView";
import { AlbumsView } from "@ValenceScreens/components/MusicPage/components/AlbumsView/AlbumsView";
import { ArtistView } from "@ValenceScreens/components/MusicPage/components/ArtistView/ArtistView";
import { ArtistsView } from "@ValenceScreens/components/MusicPage/components/ArtistsView/ArtistsView";
import { DevicesPanel } from "@ValenceScreens/components/MusicPage/components/DevicesPanel/DevicesPanel";
import { MusicChartView } from "@ValenceScreens/components/MusicPage/components/MusicChartView/MusicChartView";
import { LikedView } from "@ValenceScreens/components/MusicPage/components/LikedView/LikedView";
import { ListeningPartyPanel } from "@ValenceScreens/components/MusicPage/components/ListeningPartyPanel/ListeningPartyPanel";
import { MixView } from "@ValenceScreens/components/MusicPage/components/MixView/MixView";
import { LyricsView } from "@ValenceScreens/components/MusicPage/components/LyricsView/LyricsView";
import { LyricsPanel } from "@ValenceScreens/components/MusicPage/components/LyricsPanel/LyricsPanel";
import { MusicHome } from "@ValenceScreens/components/MusicPage/components/MusicHome/MusicHome";
import { MusicLibrary } from "@ValenceScreens/components/MusicPage/components/MusicLibrary/MusicLibrary";
import { MusicSidePanel } from "@ValenceScreens/components/MusicPage/components/MusicSidePanel/MusicSidePanel";
import { AskableDialog } from "@ValenceScreens/components/AskableDialog/AskableDialog";
import { isAskedInMusic } from "@ValenceScreens/music/isAskedInMusic";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { useMayRequestMusic } from "@ValenceClient/requests/useMayRequestMusic";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { NotOnAKidsProfile } from "@ValenceScreens/components/NotOnAKidsProfile/NotOnAKidsProfile";
import { placeOfArrival } from "@ValenceScreens/requests/placeOfArrival";
import { MusicTitledPage } from "@ValenceScreens/components/MusicPage/components/MusicTitledPage/MusicTitledPage";
import { MusicVideoDialog } from "@ValenceScreens/components/MusicPage/components/MusicVideoDialog/MusicVideoDialog";
import { MusicSearchView } from "@ValenceScreens/components/MusicPage/components/MusicSearchView/MusicSearchView";
import { PlaylistView } from "@ValenceScreens/components/MusicPage/components/PlaylistView/PlaylistView";
import { SongsView } from "@ValenceScreens/components/MusicPage/components/SongsView/SongsView";
import { PlaylistsView } from "@ValenceScreens/components/MusicPage/components/PlaylistsView/PlaylistsView";
import { QueuePanel } from "@ValenceScreens/components/MusicPage/components/QueuePanel/QueuePanel";
import { CoverFlight } from "@ValenceScreens/components/CoverFlight/CoverFlight";
import { EditorsPlaylistView } from "@ValenceScreens/components/MusicPage/components/EditorsPlaylistView/EditorsPlaylistView";
import type { MusicView } from "@ValenceClient/music/musicView";
import { t } from "@ValenceI18n/t";

const ALL_THREE_FIT_FROM = "(min-width: 80rem)";

const DEFAULT_PANEL = "lyrics";

const HAS_A_HEAD: ReadonlySet<MusicView["kind"]> = new Set([
  "album",
  "artist",
  "playlist",
  "liked",
  "mix",
]);

const PANEL_TITLES = {
  queue: t("common.queue"),
  lyrics: t("common.lyrics"),
  devices: t("common.playOnAnotherDevice"),
  party: t("common.listeningParty"),
} as const;

/**
 * Draws whichever page of the music section the address names, and in place of a podcast page while
 * a kids’ profile is listening, a calm line saying podcasts are not on it.
 *
 * @param props - The view.
 * @param props.view - Which page.
 * @returns The page.
 */
const MusicViewShown = ({ view }: { view: MusicView }) => {
  const isKids = useIsWatchingKids();

  if (isKids && (view.kind === "podcasts" || view.kind === "podcast" || view.kind === "radio")) {
    return <NotOnAKidsProfile />;
  }

  if (view.kind === "album") {
    return <AlbumView albumId={view.id} />;
  }

  if (view.kind === "artist") {
    return <ArtistView artistId={view.id} />;
  }

  if (view.kind === "playlist") {
    return (
      <PlaylistView playlistId={view.id} isRequestingMissing={view.isRequestingMissing === true} />
    );
  }

  if (view.kind === "editors") {
    return <EditorsPlaylistView editorsId={view.id} />;
  }

  if (view.kind === "podcasts") {
    return <PodcastsView key={view.chart ?? ""} chart={view.chart ?? null} />;
  }

  if (view.kind === "podcast") {
    return <PodcastView showKey={view.id} />;
  }

  if (view.kind === "folder") {
    return <PlaylistFolderView folderId={view.id} />;
  }

  if (view.kind === "radio") {
    return <RadioView />;
  }

  if (view.kind === "audiobooks") {
    return <AudiobooksView />;
  }

  if (view.kind === "liked") {
    return <LikedView />;
  }

  if (view.kind === "songs") {
    return <SongsView />;
  }

  if (view.kind === "chart") {
    return <MusicChartView chart={view.chart} />;
  }

  if (view.kind === "mix") {
    return <MixView mixId={view.id} isRequestingMissing={view.isRequestingMissing === true} />;
  }

  if (view.kind === "albums") {
    return <AlbumsView />;
  }

  if (view.kind === "compilations") {
    return <AlbumsView onlyCompilations />;
  }

  if (view.kind === "artists") {
    return <ArtistsView />;
  }

  if (view.kind === "playlists") {
    return <PlaylistsView />;
  }

  if (view.kind === "search") {
    return <MusicSearchView query={view.query} />;
  }

  return view.kind === "lyrics" ? <LyricsView /> : <MusicHome />;
};

MusicViewShown.displayName = "MusicViewShown";

/**
 * The music section: the library down the left, the page between it and the column for the words,
 * the queue, the devices and the party, each its own panel. An album, an artist or a list of songs
 * opens as a page of its own, with its picture at its head. The column is open from the start
 * wherever all three fit, and folds away when closed until the edge of the page brings it back. On
 * a small screen the library and the column are drawers.
 */
const MusicPage = () => {
  const { view } = useMusicNavigation();
  const { place, go } = usePlace();
  const mayRequestMusic = useMayRequestMusic();
  const panel = useMusicPanel();
  const [lastPanel, setLastPanel] = useState<Exclude<typeof panel, null>>(DEFAULT_PANEL);

  useReadAheadPlayingArtists();

  const prefersReducedMotion = useReducedMotionConfig();
  const isWide = useRoomForThePanels();
  const hasRoomForAll = useMatchesMedia(ALL_THREE_FIT_FROM);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const viewKey = writeMusicView(view) ?? "home";
  const page = view;
  const pageKey = `${viewKey}|${place.asking ?? ""}`;
  const scrollerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;

    if (scroller === null) {
      return undefined;
    }

    const toTheTop = () => {
      scroller.scrollTop = 0;
    };

    toTheTop();

    const frame = requestAnimationFrame(toTheTop);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [pageKey]);

  useEffect(() => {
    if (panel !== null) {
      setLastPanel(panel);
    }
  }, [panel]);

  useEffect(() => {
    setIsLibraryOpen(false);
  }, [viewKey]);

  useEffect(() => {
    if (hasRoomForAll && panel === null && !readMusicPanelCollapsed()) {
      setMusicPanel(DEFAULT_PANEL);
    }
  }, [hasRoomForAll, panel]);

  return (
    <main>
      <h1 className="sr-only">{t("common.music")}</h1>

      <div className="flex h-[calc(100*var(--app-svh,1svh)-var(--nav-clearance)-var(--music-bar-room,0px))] min-h-[28rem] flex-col transition-[height] duration-300 ease-out motion-reduce:transition-none lg:flex-row lg:px-2 lg:pb-2">
        {isWide ? (
          <aside
            className={cn(
              "hidden min-h-0 w-[18.5rem] shrink-0 overflow-hidden lg:me-2",
              "bg-panel lg:rounded-panel lg:border lg:border-line lg:shadow-[var(--shadow-raise)]",
              panel === null ? "lg:block" : "xl:block",
            )}
          >
            <MusicLibrary />
          </aside>
        ) : (
          <div className="flex shrink-0 justify-start px-3 py-2">
            <Button
              variant="secondary"
              size="sm"
              icon={MenuIcon}
              onClick={() => {
                setIsLibraryOpen(true);
              }}
            >
              {t("common.yourLibrary")}
            </Button>
          </div>
        )}

        <section
          aria-label={t("common.music")}
          className="relative min-h-0 min-w-0 flex-1 overflow-hidden [container-type:size] [--music-lane:1rem] sm:[--music-lane:1.5rem] bg-panel lg:rounded-panel lg:border lg:border-line lg:shadow-[var(--shadow-raise)]"
        >
          <div
            ref={scrollerRef}
            className="h-full overflow-x-hidden overflow-y-auto overscroll-contain [overflow-anchor:none]"
          >
            <motion.div
              key={pageKey}
              variants={revealVariants(prefersReducedMotion)}
              initial="hidden"
              animate="shown"
              transition={revealTransition(prefersReducedMotion)}
              className="min-w-0"
            >
              {mayRequestMusic && isAskedInMusic(place.section, place.asking) ? (
                <AskableDialog
                  isPage
                  asking={place.asking}
                  onClose={() => {
                    go({ asking: null });
                  }}
                  onBack={() => {
                    go({ asking: null });
                  }}
                  onAsk={(asking) => {
                    go({ asking });
                  }}
                  onOpen={(kind, mediaId) => {
                    go(placeOfArrival(kind, mediaId));
                  }}
                  onPlay={(mediaId) => {
                    go({ asking: null, playing: mediaId });
                  }}
                />
              ) : HAS_A_HEAD.has(page.kind) ? (
                <MusicTitledPage>
                  <MusicViewShown view={page} />
                </MusicTitledPage>
              ) : (
                <MusicViewShown view={page} />
              )}
            </motion.div>
          </div>
          <CoverFlight />
          {isWide && panel === null ? (
            <MusicPanelEdge
              label={t("screens.musicPage.openTheSidePanel")}
              onOpen={() => {
                setMusicPanel(lastPanel);
              }}
            />
          ) : null}
        </section>

        {isWide ? <MusicSidePanel panel={panel} /> : null}
      </div>

      <Dialog
        label={t("common.yourLibrary")}
        open={!isWide && isLibraryOpen}
        onOpenChange={setIsLibraryOpen}
        size="sheet"
        closeLabel={t("common.close")}
      >
        <DialogContent>
          <MusicLibrary />
        </DialogContent>
      </Dialog>

      <Dialog
        label={panel === null ? t("common.music") : PANEL_TITLES[panel]}
        open={!isWide && panel !== null}
        onOpenChange={(open) => {
          if (!open) {
            setMusicPanel(null);
          }
        }}
        size="sheet"
      >
        {panel === null ? null : (
          <>
            <DialogHeader close closeLabel={t("common.close")}>
              <DialogTitle>{PANEL_TITLES[panel]}</DialogTitle>
            </DialogHeader>

            <DialogContent>
              {panel === "queue" ? (
                <QueuePanel />
              ) : panel === "lyrics" ? (
                <LyricsPanel />
              ) : panel === "devices" ? (
                <DevicesPanel />
              ) : (
                <ListeningPartyPanel />
              )}
            </DialogContent>
          </>
        )}
      </Dialog>

      <MusicVideoDialog />
    </main>
  );
};

MusicPage.displayName = "MusicPage";

export { MusicPage };
