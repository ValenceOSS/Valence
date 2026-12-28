import { holdsSearch } from '@ValenceCore/functions/holdsSearch';
import { useEffect, useRef, useState } from 'react';
import { useScrollHeldAsItShrinks } from '@ValenceScreens/scrolling/useScrollHeldAsItShrinks';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { PlaylistCover } from '@ValenceScreens/components/PlaylistCover/PlaylistCover';
import { NameDialog } from '@ValenceScreens/components/NameDialog/NameDialog';
import { usePlaylistFolderEditing } from '@ValenceScreens/music/usePlaylistFolderEditing';
import {
  readOpenPlaylistFolders,
  saveOpenPlaylistFolders,
} from '@ValenceScreens/music/openPlaylistFolders';
import { sayCount } from '@ValenceI18n/sayCount';
import type { MenuGroup } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight as ChevronRightIcon,
  FolderPlus as FolderPlusIcon,
  ListFilter as ListFilterIcon,
  Download as ImportIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
} from '@keyline-icons/react';
import {
  Headphones as HeadphonesIcon,
  Heart as HeartIcon,
  Radio as RadioIcon,
  Podcast as PodcastIcon,
  Home as HomeIcon,
  ListMusic as PlaylistsIcon,
  MusicNote as SongsIcon,
  Record as AlbumsIcon,
  User as ArtistsIcon,
  Users as CompilationsIcon,
} from '@keyline-icons/react/duotone';
import {
  Folder as FolderFilledIcon,
  Headphones as HeadphonesFilledIcon,
  Heart as HeartFilledIcon,
  Home as HomeFilledIcon,
  ListMusic as PlaylistsFilledIcon,
  MusicNote as SongsFilledIcon,
  Record as AlbumsFilledIcon,
  User as ArtistsFilledIcon,
  Users as CompilationsFilledIcon,
} from '@keyline-icons/react/fill';
import { GroupedMenu } from '@ValenceScreens/components/GroupedMenu/GroupedMenu';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ContextMenuRoot } from '@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot';
import { ContextMenuTrigger } from '@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { GroupedMenuItems } from '@ValenceScreens/components/GroupedMenu/components/GroupedMenuItems/GroupedMenuItems';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { HoverHighlight } from '@ValenceLabs/core/components/HoverHighlight/HoverHighlight';
import { cn } from '@ValenceLabs/core/functions/cn';
import { useSlidingHighlight } from '@ValenceLabs/core/functions/useSlidingHighlight';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { pictureOf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { RecentlyPlayedArtwork } from '@ValenceScreens/components/RecentlyPlayedArtwork/RecentlyPlayedArtwork';
import { recentlyPlayedEntryOf } from '@ValenceScreens/music/recentlyPlayedEntryOf';
import { PlaylistArt } from '@ValenceScreens/components/PlaylistArt/PlaylistArt';
import { PlaylistDialog } from '@ValenceScreens/components/PlaylistDialog/PlaylistDialog';
import { ImportPlaylistDialog } from '@ValenceScreens/components/ImportPlaylistDialog/ImportPlaylistDialog';
import { Equaliser } from '@ValenceScreens/components/Equaliser/Equaliser';
import { isPlayingFrom } from '@ValenceScreens/music/isPlayingFrom';
import { useMyPlaylists } from '@ValenceClient/music/useMyPlaylists';
import { musicMenuFor } from '@ValenceScreens/music/musicMenuFor';
import { useStockedKinds } from '@ValenceClient/library/useStockedKinds';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import type { DragEvent, ReactNode } from 'react';
import type { MusicView } from '@ValenceClient/music/musicView';
import { say } from '@ValenceI18n/say';

type Entry = {
  key: string;
  name: string;
  detail: string;
  artwork: ReactNode;
  view: MusicView;
  menu?: MenuGroup[];
  inside?: Entry[];
  folderId?: string;
  dragsPlaylist?: string;
};

const COVER = 'size-10 rounded-thumb';

const PLAYED_FROM_SETTLES_MS = 1_500;

const PLAYLIST_DRAGGED = 'application/x-valence-playlist';

const TOP = 'top';

/**
 * Whether two views of the music section are the same page, so the one showing can be marked.
 *
 * @param left - One view.
 * @param right - The other.
 * @returns Whether they are the same page.
 */
const isSameView = (left: MusicView, right: MusicView): boolean =>
  left.kind === right.kind && ('id' in left ? left.id : null) === ('id' in right ? right.id : null);

/**
 * The sidebar of the music section, standing on the page with nothing round it: the places to go,
 * then what somebody keeps coming back to under a heading each — their playlists, the artists they
 * follow, and the albums, artists, playlists and mixes they started playing last — narrowed by name
 * from the box above them.
 */
const MusicLibrary = () => {
  const { view, open } = useMusicNavigation();
  const { state, player } = useMusicPlayer();
  const cache = useQueryClient();
  const addingTo = useMyPlaylists();
  const { containerRef, rect, follow, clear } = useSlidingHighlight();
  const [filter, setFilter] = useState('');
  const [making, setMaking] = useState<'byHand' | 'smart' | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const canMakeSmart = useServerHas('library.smartLists') === true;
  const playlists = useQuery(musicQueries.playlists());
  const followed = useQuery(musicQueries.artists(true));
  const recentlyPlayed = useQuery(musicQueries.recentlyPlayed());
  const playingId = state.current?.id ?? null;
  const editing = usePlaylistFolderEditing();
  const [openFolders, setOpenFolders] = useState(readOpenPlaylistFolders);
  const [dropOn, setDropOn] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotionConfig();
  const heldContent = useRef<HTMLDivElement>(null);
  const heldRoom = useRef<HTMLDivElement>(null);

  useScrollHeldAsItShrinks({ scroller: containerRef, content: heldContent, spacer: heldRoom });

  const toggleFolder = (folderId: string) => {
    setOpenFolders((was) => {
      const next = new Set(was);

      if (!next.delete(folderId)) {
        next.add(folderId);
      }

      saveOpenPlaylistFolders(next);

      return next;
    });
  };

  const dropTargetFor = (folderId: string | null) => ({
    onDragOver: (event: DragEvent) => {
      if (event.dataTransfer.types.includes(PLAYLIST_DRAGGED)) {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        setDropOn(folderId ?? TOP);
      }
    },
    onDragLeave: () => {
      setDropOn(null);
    },
    onDrop: (event: DragEvent) => {
      const playlistId = event.dataTransfer.getData(PLAYLIST_DRAGGED);

      setDropOn(null);

      if (playlistId === '') {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      void editing.file(
        playlistId,
        folderId === null ? null : (editing.findFolder(folderId)?.folder ?? null),
      );
    },
  });

  useEffect(() => {
    if (playingId === null) {
      return undefined;
    }

    const later = setTimeout(() => {
      void cache.invalidateQueries({ queryKey: musicQueries.recentlyPlayed().queryKey });
      void cache.invalidateQueries({ queryKey: musicQueries.albums('played').queryKey });
    }, PLAYED_FROM_SETTLES_MS);

    return () => {
      clearTimeout(later);
    };
  }, [cache, playingId]);

  const stock = useStockedKinds();
  const isKids = useIsWatchingKids();
  const places = [
    { label: say('common.home'), to: { kind: 'home' }, of: HomeIcon, lit: HomeFilledIcon },
    {
      label: say('common.likedSongs2'),
      to: { kind: 'liked' },
      of: HeartIcon,
      lit: HeartFilledIcon,
    },
    {
      label: say('common.songs2'),
      to: { kind: 'songs' } as const,
      of: SongsIcon,
      lit: SongsFilledIcon,
    },
    { label: say('common.albums'), to: { kind: 'albums' }, of: AlbumsIcon, lit: AlbumsFilledIcon },
    {
      label: say('common.artists'),
      to: { kind: 'artists' },
      of: ArtistsIcon,
      lit: ArtistsFilledIcon,
    },
    {
      label: say('client.requests.releaseTypeNames.compilations'),
      to: { kind: 'compilations' },
      of: CompilationsIcon,
      lit: CompilationsFilledIcon,
    },
    {
      label: say('common.playlists'),
      to: { kind: 'playlists' },
      of: PlaylistsIcon,
      lit: PlaylistsFilledIcon,
    },
    ...(isKids
      ? []
      : [
          {
            label: say('common.podcasts'),
            to: { kind: 'podcasts' } as const,
            of: PodcastIcon,
            lit: PodcastIcon,
          },
        ]),
    ...(isKids || (stock !== null && !stock.music)
      ? []
      : [
          {
            label: say('screens.mixArtwork.station'),
            to: { kind: 'radio' } as const,
            of: RadioIcon,
            lit: RadioIcon,
          },
        ]),
    ...(stock?.audiobooks === true
      ? [
          {
            label: say('screens.adminArea.cataloguePanel.audiobooks'),
            to: { kind: 'audiobooks' } as const,
            of: HeadphonesIcon,
            lit: HeadphonesFilledIcon,
          },
        ]
      : []),
  ] satisfies { label: string; to: MusicView; of: typeof HomeIcon; lit: typeof HomeIcon }[];

  const matching = (entries: Entry[]) => entries.filter((entry) => holdsSearch(entry.name, filter));

  const playlistEntry = (playlist: PlaylistSummary): Entry => {
    const to = { kind: 'playlist', id: playlist.id } as const;

    return {
      key: `playlist-${playlist.id}`,
      name: playlist.name,
      detail:
        playlist.owner === null
          ? say('screens.musicPage.musicLibrary.playlistOfARemovedProfile')
          : say('screens.musicPage.musicLibrary.playlistOwner', { owner: playlist.owner.name }),
      artwork: <PlaylistArt playlist={playlist} className={COVER} />,
      view: to,
      dragsPlaylist: playlist.id,
      menu: [
        ...musicMenuFor(to, playlist.name, player, open, addingTo),
        editing.moveGroupFor(playlist.id),
      ],
    };
  };

  const treeEntries = (
    folders: readonly PlaylistTreeFolder[],
    inside: readonly PlaylistSummary[],
  ): Entry[] => [
    ...folders.map((one): Entry => ({
      key: `folder-${one.folder.id}`,
      name: one.folder.name,
      detail: sayCount('common.count.playlists', one.count),
      artwork: (
        <PlaylistCover
          name={one.folder.name}
          albumIds={[]}
          standIn={FolderFilledIcon}
          iconSize={18}
          className={COVER}
        />
      ),
      view: { kind: 'folder', id: one.folder.id } as const,
      folderId: one.folder.id,
      menu: editing.folderGroupsFor(one.folder, () => {
        if (view.kind === 'folder' && view.id === one.folder.id) {
          open(
            one.folder.parentId === null
              ? { kind: 'playlists' }
              : { kind: 'folder', id: one.folder.parentId },
          );
        }
      }),
      inside: treeEntries(one.folders, one.playlists),
    })),
    ...inside.map(playlistEntry),
  ];

  const sections: {
    heading: string;
    action?: ReactNode;
    entries: Entry[];
    takesPlaylists?: boolean;
  }[] = [
    {
      heading: say('common.playlists'),
      takesPlaylists: true,
      action: (
        <GroupedMenu
          label={say('common.create')}
          icon={PlusIcon}
          size="sm"
          align="end"
          groups={[
            {
              items: [
                {
                  id: 'byHand',
                  label: say('common.newPlaylist'),
                  icon: PlusIcon,
                  onChoose: () => {
                    setMaking('byHand');
                  },
                },
                ...(canMakeSmart
                  ? [
                      {
                        id: 'smart',
                        label: say('common.newSmartPlaylist'),
                        icon: ListFilterIcon,
                        onChoose: () => {
                          setMaking('smart');
                        },
                      },
                    ]
                  : []),
                {
                  id: 'folder',
                  label: say('common.newFolder'),
                  icon: FolderPlusIcon,
                  onChoose: () => {
                    editing.startNewFolder(null);
                  },
                },
                {
                  id: 'import',
                  label: say('screens.playlistImport.importAPlaylist'),
                  icon: ImportIcon,
                  onChoose: () => {
                    setIsImporting(true);
                  },
                },
              ],
            },
          ]}
        />
      ),
      entries:
        filter.trim() === ''
          ? treeEntries(editing.tree.folders, editing.tree.playlists)
          : matching((playlists.data ?? []).map(playlistEntry)),
    },
    {
      heading: say('common.following'),
      entries: matching(
        (followed.data ?? []).map((artist) => ({
          key: `artist-${artist.id}`,
          name: artist.name,
          detail: say('common.artist'),
          artwork: (
            <MusicArtwork
              src={pictureOf(artist)}
              label={artist.name}
              shape="round"
              className="size-10"
            />
          ),
          view: { kind: 'artist', id: artist.id },
        })),
      ),
    },
    {
      heading: say('screens.musicPage.musicHome.recentlyPlayed'),
      entries: matching(
        (recentlyPlayed.data ?? []).map((item) => {
          const entry = recentlyPlayedEntryOf(item);

          return {
            key: `played-${entry.key}`,
            name: entry.name,
            detail: entry.detail,
            artwork: (
              <RecentlyPlayedArtwork
                item={item}
                className={entry.shape === 'round' ? 'size-10' : COVER}
              />
            ),
            view: entry.view,
          };
        }),
      ),
    },
  ];

  const drawEntry = (entry: Entry): ReactNode => {
    const isHere = isSameView(entry.view, view);

    return (
      <li
        key={entry.key}
        className="flex flex-col"
        draggable={entry.dragsPlaylist !== undefined && filter.trim() === ''}
        onDragStart={(event) => {
          if (entry.dragsPlaylist !== undefined) {
            event.dataTransfer.setData(PLAYLIST_DRAGGED, entry.dragsPlaylist);
            event.dataTransfer.effectAllowed = 'move';
          }
        }}
        {...(entry.folderId === undefined ? {} : dropTargetFor(entry.folderId))}
        onPointerEnter={() => {
          if (entry.view.kind === 'artist') {
            void cache.prefetchQuery(musicQueries.artist(entry.view.id));
          }
        }}
      >
        <div data-highlight className="relative">
          <ContextMenuRoot>
            <ContextMenuTrigger className="block">
              <Button
                variant="plain"
                morph={false}
                tooltip={false}
                aria-current={isHere ? 'page' : undefined}
                className={cn(
                  'h-auto w-full justify-start rounded-tile p-1.5 text-start font-normal [&>.v-btn-text]:flex [&>.v-btn-text]:w-full [&>.v-btn-text]:min-w-0 [&>.v-btn-text]:items-center [&>.v-btn-text]:gap-3',
                  isHere || (entry.folderId !== undefined && dropOn === entry.folderId)
                    ? 'bg-wash'
                    : '',
                  entry.folderId === undefined ? '' : 'pe-9',
                )}
                onClick={() => {
                  open(entry.view);
                }}
              >
                {entry.artwork}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      'truncate text-sm text-text',
                      isHere ? 'font-semibold' : 'font-medium',
                    )}
                  >
                    {entry.name}
                  </span>
                  <span className="truncate text-xs text-muted">{entry.detail}</span>
                </span>
                {isPlayingFrom(entry.view, state) ? (
                  <Equaliser
                    label={say('common.playing')}
                    isMoving={state.isPlaying}
                    className="me-1.5 shrink-0 text-text"
                  />
                ) : null}
              </Button>
            </ContextMenuTrigger>
            <DropdownPopup>
              <GroupedMenuItems
                groups={entry.menu ?? musicMenuFor(entry.view, entry.name, player, open, addingTo)}
              />
            </DropdownPopup>
          </ContextMenuRoot>

          {entry.folderId === undefined ? null : (
            <Button
              variant="ghost"
              size="xs"
              tooltip={false}
              aria-label={
                openFolders.has(entry.folderId)
                  ? say('screens.music.playlistFolders.hideWhatIsInName', {
                      name: entry.name,
                    })
                  : say('screens.music.playlistFolders.showWhatIsInName', {
                      name: entry.name,
                    })
              }
              aria-expanded={openFolders.has(entry.folderId)}
              className="absolute inset-y-0 end-1 my-auto p-0"
              onClick={() => {
                if (entry.folderId !== undefined) {
                  toggleFolder(entry.folderId);
                }
              }}
            >
              <Icon
                of={ChevronRightIcon}
                size={14}
                className={cn(
                  'transition-transform duration-150 rtl:-scale-x-100',
                  openFolders.has(entry.folderId) ? 'rotate-90' : '',
                )}
              />
            </Button>
          )}
        </div>

        {entry.inside === undefined || entry.folderId === undefined ? null : (
          <AnimatePresence initial={false}>
            {openFolders.has(entry.folderId) ? (
              <motion.ul
                key="inside"
                className="flex flex-col overflow-hidden ps-3.5"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={revealTransition(prefersReducedMotion)}
              >
                {entry.inside.map(drawEntry)}
              </motion.ul>
            ) : null}
          </AnimatePresence>
        )}
      </li>
    );
  };

  return (
    <nav aria-label={say('common.yourLibrary')} className="flex h-full min-h-0 flex-col">
      <div
        ref={containerRef}
        className="valence-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-2 pb-6"
        onPointerMove={follow}
        onPointerLeave={clear}
      >
        <HoverHighlight rect={rect} />

        <div ref={heldContent} className="relative">
          <ul className="relative flex flex-col">
            {places.map(({ label, to, of, lit }) => {
              const isHere = isSameView(to, view);

              return (
                <li key={to.kind} data-highlight>
                  <Button
                    variant="plain"
                    morph={false}
                    tooltip={false}
                    aria-current={isHere ? 'page' : undefined}
                    className={cn(
                      'h-10 w-full justify-start gap-3 rounded-tile px-3 text-start text-[0.9375rem] font-medium',
                      isHere
                        ? 'bg-wash font-semibold text-text'
                        : 'text-muted pointer-fine:hover:text-text',
                    )}
                    onClick={() => {
                      open(to);
                    }}
                  >
                    <Icon of={of} whenActive={lit} isActive={isHere} size={18} />
                    {label}
                  </Button>
                </li>
              );
            })}
          </ul>

          <div className="relative pt-3 pb-1">
            <Field label={say('screens.searchArea.everythingYouOwn')} hideLabel>
              <Input
                type="search"
                size="sm"
                icon={SearchIcon}
                placeholder={say('screens.searchArea.everythingYouOwn')}
                value={filter}
                onValueChange={setFilter}
              />
            </Field>
          </div>

          {sections.map(({ heading, action, entries, takesPlaylists }) =>
            entries.length === 0 && action === undefined ? null : (
              <section key={heading} aria-label={heading} className="relative pt-4">
                <div
                  className={cn(
                    'mb-1.5 flex h-7 items-center justify-between rounded-tile ps-3 pe-1',
                    takesPlaylists === true && dropOn === TOP ? 'bg-wash' : '',
                  )}
                  {...(takesPlaylists === true ? dropTargetFor(null) : {})}
                >
                  <h2 className="text-xs font-semibold text-muted">{heading}</h2>
                  {action}
                </div>

                <ul className="flex flex-col">{entries.map(drawEntry)}</ul>
              </section>
            ),
          )}
        </div>
        <div ref={heldRoom} aria-hidden />
      </div>

      <PlaylistDialog
        isOpen={making !== null}
        isSmart={making === 'smart'}
        onClose={() => {
          setMaking(null);
        }}
        onSaved={(playlistId) => {
          open({ kind: 'playlist', id: playlistId });
        }}
      />

      <NameDialog {...editing.dialog} />

      <PlaylistDialog {...editing.playlistDialog} />

      <ImportPlaylistDialog
        isOpen={isImporting}
        onClose={() => {
          setIsImporting(false);
        }}
        onImported={(playlistId) => {
          open({ kind: 'playlist', id: playlistId });
        }}
      />
    </nav>
  );
};

MusicLibrary.displayName = 'MusicLibrary';

export { MusicLibrary, isSameView };
