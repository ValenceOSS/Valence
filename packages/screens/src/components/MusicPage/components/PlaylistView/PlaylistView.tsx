import { PICTURE_LIMITS } from '@ValenceContracts/constants/PICTURE_LIMITS';
import { SpacedTime } from '@ValenceUI/SpacedTime';
import { FramePictureDialog } from '@ValenceScreens/components/FramePictureDialog/FramePictureDialog';
import { PICTURE_ASPECTS } from '@ValenceContracts/constants/PICTURE_ASPECTS';
import { PLAY_ON_ARTWORK } from '@ValenceScreens/music/PLAY_ON_ARTWORK';
import { PlayAndShuffle } from '@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle';
import { useState } from 'react';
import { PluginPanels } from '@ValenceScreens/components/PluginPanels/PluginPanels';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download as DownloadIcon,
  ImagePlus as ImagePlusIcon,
  ListMusic as ListMusicIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Plus as PlusIcon,
} from '@keyline-icons/react';
import {
  Bin as BinFilledIcon,
  Image as ImageFilledIcon,
  Share as ShareFilledIcon,
  SquarePen as SquarePenFilledIcon,
} from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Button } from '@ValenceUI/Button';
import { FilePicker } from '@ValenceUI/FilePicker';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Icon } from '@ValenceUI/Icon';
import { NothingHere } from '@ValenceUI/NothingHere';
import { notify } from '@ValenceUI/notify';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { MEDIA_KIND_LABELS } from '@ValenceContracts/schemas/MediaKind';
import {
  dropFromPlaylist,
  dropPlaylistArtwork,
  linkPlaylistEntry,
  moveInPlaylist,
  playlistArtworkUrl,
  removePlaylist,
  savePlaylistArtwork,
  unlinkPlaylistEntry,
  updatePlaylist,
} from '@ValenceClient/music/fetchPlaylists';
import { FindInLibraryDialog } from './components/FindInLibraryDialog/FindInLibraryDialog';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { followPlaylist } from '@ValenceClient/music/followPlaylist';
import { CoverWaiting } from '@ValenceScreens/components/CoverWaiting/CoverWaiting';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { PlaylistArt } from '@ValenceScreens/components/PlaylistArt/PlaylistArt';
import { PlaylistDialog } from '@ValenceScreens/components/PlaylistDialog/PlaylistDialog';
import { MissingSongDialog } from '@ValenceScreens/components/MissingSongDialog/MissingSongDialog';
import { RequestMissingSongsDialog } from '@ValenceScreens/components/RequestMissingSongsDialog/RequestMissingSongsDialog';
import { TrackList } from '@ValenceScreens/components/TrackList/TrackList';
import { DownloadToListen } from '@ValenceScreens/components/DownloadToListen/DownloadToListen';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import { useOpenByName } from '@ValenceScreens/music/useOpenByName';
import type { TrackListMissingSong } from '@ValenceScreens/components/TrackList/TrackList.types';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import { albumKeyOfMissingSong } from '@ValenceCore/functions/albumKeyOfMissingSong';
import { editorsPictureUrl } from '@ValenceClient/music/editorsPictureUrl';
import { useEditorsPlaylistOf } from '@ValenceScreens/music/useEditorsPlaylistOf';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { nameOfOwner } from '@ValenceScreens/music/nameOfOwner';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { writeMusicView } from '@ValenceClient/music/musicView';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { whereAnEntryLands } from '@ValenceClient/music/whereAnEntryLands';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistViewProps } from './PlaylistView.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * A playlist's page: its cover made of what is in it, whose it is, and everything in it in order.
 *
 * Somebody else's shared playlist can be played and shuffled but not changed. One's own can be
 * renamed, given a cover of its own or its songs' covers back, shared with the household or made
 * private again, told its order matters, reordered a
 * song at a time and emptied a song at a time. Anything in it that is not music — a film for a film
 * night — is listed below the songs, since this player only plays songs. A song it holds that the
 * library does not have yet is drawn in its place among them, with a way to request its album, and
 * every such song's album can be requested at once, from the big button in place of Play where the
 * library has none of its songs. A smart playlist holds whatever keeps its rules,
 * so nothing in it is moved or taken out by hand; its owner changes its rules instead.
 *
 * @param playlistId - The playlist.
 * @param isRequestingMissing - Whether to open on requesting its missing songs, as the notice that
 *   their albums were found does.
 */
const PlaylistView = ({ playlistId, isRequestingMissing = false }: PlaylistViewProps) => {
  const cache = useQueryClient();
  const asked = useQuery(musicQueries.playlist(playlistId));

  useStopsPreviewsOnLeaving();
  const openByName = useOpenByName();
  const { open } = useMusicNavigation();
  const { replace } = usePlace();
  const { player } = useMusicPlayer();
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const { may } = useWhatIMayDo();
  const detail = asked.data;
  const [isSendingCover, setIsSendingCover] = useState(false);
  const [framing, setFraming] = useState<File | null>(null);
  const [askingAbout, setAskingAbout] = useState<PlaylistMissingSong | null>(null);
  const [isAskingForMissing, setIsAskingForMissing] = useState(false);
  const [finding, setFinding] = useState<{
    entryId: string;
    title: string;
    artist: string;
  } | null>(null);
  const mayRequestMusic = useMayRequestMusic();
  const firstCover = detail?.playlist.artworkAlbumIds[0];
  const ownCover = detail === undefined ? null : playlistArtworkUrl(detail.playlist);
  const editors = useEditorsPlaylistOf(detail?.playlist.catalogueUrl ?? null);
  const heading =
    (editors === null ? null : editorsPictureUrl(editors)) ??
    ownCover ??
    (firstCover === undefined ? null : albumArtworkUrl(firstCover));

  useLightTheMusic(heading);

  const refresh = () => {
    void cache.invalidateQueries({ queryKey: musicQueries.playlistsKey });
  };

  if (asked.isError) {
    return (
      <CouldNotRead
        said={say('screens.musicPage.playlistView.thisPlaylistCouldNotBeRead')}
        isTryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  if (detail === undefined) {
    return (
      <CoverWaiting
        names={[`playlist:${playlistId}`]}
        label={say('screens.musicPage.playlistView.readingThePlaylist')}
      />
    );
  }

  const { playlist, entries } = detail;
  const songs = entries.flatMap((entry) =>
    entry.item === null || entry.item.track === null ? [] : [{ entry, track: entry.item.track }],
  );
  const tracks: MusicTrack[] = songs.map((song) => song.track);
  const others = entries.flatMap((entry) =>
    entry.item === null || entry.item.track !== null ? [] : [{ id: entry.id, item: entry.item }],
  );
  const lost = entries.filter((entry) => entry.item === null && entry.missing === null);
  const mayChangeEntries = playlist.isMine && !playlist.isSmart;
  const missing: TrackListMissingSong[] = [];

  for (const entry of entries) {
    const song = entry.missing;

    if (song !== null) {
      missing.push({
        key: entry.id,
        before: songs.filter((each) => each.entry.position < entry.position).length,
        title: song.title,
        artist: song.artist,
        album: song.album,
        coverUrl: song.coverUrl,
        previewUrl: song.previewUrl ?? null,
        seconds: song.seconds ?? null,
        isRequested: song.isRequested === true,
        onArtist: () => {
          openByName({ kind: 'artist', artist: song.artist });
        },
        ...(song.album === null
          ? {}
          : {
              onAlbum: () => {
                openByName({ kind: 'album', album: song.album ?? '', artist: song.artist });
              },
            }),
        ...(mayRequestMusic
          ? {
              onChoose: () => {
                setAskingAbout(song);
              },
            }
          : {}),
        ...(mayChangeEntries
          ? {
              onFind: () => {
                setFinding({ entryId: entry.id, title: song.title, artist: song.artist });
              },
            }
          : {}),
        ...(playlist.isMine
          ? {
              onRemove: () => {
                void dropFromPlaylist(playlist.id, entry.id).then(refresh);
              },
            }
          : {}),
      });
    }
  }
  const mayClearAbandoned = playlist.owner === null && may('account.manage');
  const source = { kind: 'playlist' as const, id: playlist.id, name: playlist.name };
  const isAllMissing = mayRequestMusic && tracks.length === 0 && missing.length > 0;
  const options = { source, isOrdered: playlist.isOrdered };

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={
          playlist.isSmart
            ? say('common.smartPlaylist')
            : playlist.isShared
              ? say('screens.musicPage.playlistView.sharedPlaylist')
              : say('common.playlist')
        }
        title={playlist.name}
        backdrop={heading}
        artwork={<PlaylistArt playlist={playlist} className="w-full" travels />}
        details={
          <>
            {playlist.description === null ? null : (
              <span className="w-full pb-1 text-text">{playlist.description}</span>
            )}
            <span className="font-semibold text-text">
              {editors === null ? nameOfOwner(playlist.owner) : say('common.valence')}
            </span>
            <span>
              ·{' '}
              {sayCount(
                others.length === 0 ? 'common.count.songs' : 'common.count.items',
                entries.length - lost.length,
              )}
            </span>
            {playlist.durationSeconds === 0 ? null : (
              <span>
                · <SpacedTime time={formatDuration(playlist.durationSeconds)} />
              </span>
            )}
            {playlist.isSmart ? <span>· {say('common.fillsItselfFromItsRules')}</span> : null}
            {playlist.isOrdered && !playlist.isSmart ? (
              <span>{say('screens.musicPage.playlistView.inOrder')}</span>
            ) : null}
            {missing.length === 0 ? null : (
              <span>· {sayCount('common.count.songsNotInYourLibrary', missing.length)}</span>
            )}
            {lost.length === 0 ? null : (
              <span>
                ·{' '}
                {sayCount('screens.musicPage.playlistView.countNoLongerInTheLibrary', lost.length)}
              </span>
            )}
          </>
        }
        actions={
          <>
            {isAllMissing ? (
              <Button
                variant="confirm"
                size="none"
                data-music-play
                className={PLAY_ON_ARTWORK}
                label={say('common.requestMissingSongs')}
                hasTooltip={false}
                onClick={() => {
                  setIsAskingForMissing(true);
                }}
              >
                {say('common.request')}
                <Icon of={DownloadIcon} size={20} />
              </Button>
            ) : (
              <PlayAndShuffle
                tracks={tracks}
                source={source}
                isOrdered={playlist.isOrdered}
                playLabel={say('common.play')}
                shuffleLabel={say('common.shuffle')}
              />
            )}

            {playlist.isPreview ? (
              <Button
                variant="ghost"
                size="none"
                label={say('common.follow')}
                onClick={() => {
                  void followPlaylist(playlist.id).then((isFollowed) => {
                    if (!isFollowed) {
                      notify.say(say('error.music.noSuchPlaylist'));
                    }

                    void cache.invalidateQueries({ queryKey: musicQueries.playlistsKey });
                  });
                }}
              >
                <Icon of={PlusIcon} size={20} />
              </Button>
            ) : null}

            {tracks.length === 0 ? null : (
              <DownloadToListen
                kind="playlist"
                id={playlist.id}
                title={playlist.name}
                tracks={tracks}
                toKeep={(quality) => ({ kind: 'playlist', detail: { playlist, entries }, quality })}
              />
            )}

            {mayRequestMusic && missing.length > 0 && !isAllMissing ? (
              <Button
                variant="ghost"
                size="md"
                isIconOnly
                label={say('common.requestMissingSongs')}
                onClick={() => {
                  setIsAskingForMissing(true);
                }}
              >
                <Icon of={DownloadIcon} size={22} />
              </Button>
            ) : null}

            {playlist.isMine ? (
              <>
                <FilePicker
                  label={say('common.chooseACover')}
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  variant="ghost"
                  size="md"
                  isLoading={isSendingCover}
                  onPick={setFraming}
                >
                  <Icon of={ImagePlusIcon} size={22} />
                </FilePicker>

                <FramePictureDialog
                  file={framing}
                  limits={PICTURE_LIMITS.artwork}
                  aspect={PICTURE_ASPECTS.cover}
                  onClose={() => {
                    setFraming(null);
                  }}
                  onUse={(file, frame) => {
                    setFraming(null);
                    setIsSendingCover(true);
                    void savePlaylistArtwork(playlist.id, file, frame).then((wrong) => {
                      setIsSendingCover(false);
                      refresh();

                      if (wrong === null) {
                        notify.worked(
                          say('screens.musicPage.playlistView.nameHasANewCover', {
                            name: playlist.name,
                          }),
                        );
                      } else {
                        notify.failed(wrong);
                      }
                    });
                  }}
                />
              </>
            ) : null}

            {playlist.isMine || mayClearAbandoned ? (
              <ActionMenu
                label={say('common.moreForName', { name: playlist.name })}
                trigger={<Icon of={MoreHorizontalIcon} size={22} />}
                groups={[
                  {
                    items: [
                      ...(playlist.isMine
                        ? [
                            {
                              id: 'share',
                              label: playlist.isShared
                                ? say('common.stopSharing')
                                : say('common.shareWithTheHousehold'),
                              icon: <Icon of={ShareFilledIcon} size={16} />,
                              onChoose: () => {
                                void updatePlaylist(playlist.id, {
                                  isShared: !playlist.isShared,
                                }).then((agreed) => {
                                  refresh();

                                  if (agreed) {
                                    notify.worked(
                                      playlist.isShared
                                        ? say(
                                            'screens.musicPage.playlistView.nameIsYoursAloneAgain',
                                            { name: playlist.name },
                                          )
                                        : say(
                                            'screens.musicPage.playlistView.nameIsSharedWithTheHousehold',
                                            { name: playlist.name },
                                          ),
                                    );
                                  }
                                });
                              },
                            },
                            {
                              id: 'edit',
                              label: playlist.isSmart
                                ? say('common.editSmartPlaylist')
                                : say('common.editDetails'),
                              icon: <Icon of={SquarePenFilledIcon} size={16} />,
                              onChoose: () => {
                                setIsEditing(true);
                              },
                            },
                            ...(playlist.hasOwnArtwork
                              ? [
                                  {
                                    id: 'cover',
                                    label: say('common.useTheSongsCovers'),
                                    icon: <Icon of={ImageFilledIcon} size={16} />,
                                    onChoose: () => {
                                      void dropPlaylistArtwork(playlist.id).then(refresh);
                                    },
                                  },
                                ]
                              : []),
                          ]
                        : []),
                      {
                        id: 'delete',
                        label: say('common.deletePlaylist'),
                        icon: <Icon of={BinFilledIcon} size={16} />,
                        isDestructive: true,
                        onChoose: () => {
                          setIsRemoving(true);
                        },
                      },
                    ],
                  },
                ]}
              />
            ) : null}
          </>
        }
      />

      <div className={`flex flex-col gap-8 pb-3 ${MUSIC_LANES.tracks}`}>
        {entries.length === 0 ? (
          <NothingHere
            of={ListMusicIcon}
            title={say('common.nothingInThisPlaylistYet')}
            detail={
              playlist.isSmart
                ? say('common.noSongKeepsItsRulesYet')
                : say('common.addSongsToItFromThe')
            }
          />
        ) : (
          <TrackList
            hasHeading
            label={playlist.name}
            tracks={tracks}
            missing={missing}
            showsArtwork
            onPlay={(index) => {
              player.play(tracks, index, options);
            }}
            {...(mayChangeEntries
              ? {
                  onRemove: (index: number) => {
                    const entry = songs[index]?.entry;

                    if (entry !== undefined) {
                      void dropFromPlaylist(playlist.id, entry.id).then(refresh);
                    }
                  },
                  onUnlink: (index: number) => {
                    const entry = songs[index]?.entry;

                    if (entry !== undefined) {
                      void unlinkPlaylistEntry(playlist.id, entry.id).then(refresh);
                    }
                  },
                  onReorder: (from: number, to: number) => {
                    const entry = songs[from]?.entry;
                    const after = whereAnEntryLands(
                      songs.map((song) => song.entry.id),
                      from,
                      to,
                    );

                    if (entry !== undefined && from !== to) {
                      void moveInPlaylist(playlist.id, entry.id, after).then(refresh);
                    }
                  },
                  onMove: (index: number, direction: 'up' | 'down') => {
                    const entry = songs[index]?.entry;
                    const after = whereAnEntryLands(
                      songs.map((song) => song.entry.id),
                      index,
                      direction === 'up' ? index - 1 : index + 1,
                    );

                    if (entry !== undefined) {
                      void moveInPlaylist(playlist.id, entry.id, after).then(refresh);
                    }
                  },
                }
              : {})}
          />
        )}

        {others.length === 0 ? null : (
          <section
            aria-label={say('screens.musicPage.playlistView.alsoInThisPlaylist')}
            className="flex flex-col gap-2"
          >
            <h2 className="px-2 text-sm font-semibold text-text-muted">
              {say('screens.musicPage.playlistView.alsoInThisPlaylist')}
            </h2>
            <ul className="flex flex-col">
              {others.map((other) => (
                <li
                  key={other.id}
                  className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm"
                >
                  <span className="truncate text-text">{other.item.title}</span>
                  <span className="shrink-0 text-text-muted">
                    {MEDIA_KIND_LABELS[other.item.kind]}
                    {other.item.subtitle === null ? '' : ` · ${other.item.subtitle}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {lost.length === 0 ? null : (
          <section
            aria-label={say('common.noLongerInTheLibrary')}
            className="flex flex-col gap-2 px-2"
          >
            <h2 className="text-sm font-semibold text-text-muted">
              {say('common.noLongerInTheLibrary')}
            </h2>
            <p className="text-sm text-text-muted">
              {sayCount('screens.musicPage.playlistView.countWentWithTheLibrary', lost.length)}
            </p>
            {playlist.isMine ? (
              <Button
                variant="secondary"
                size="sm"
                className="self-start"
                label={say('screens.musicPage.playlistView.removeWhatIsGoneFromName', {
                  name: playlist.name,
                })}
                onClick={() => {
                  void Promise.all(
                    lost.map((entry) => dropFromPlaylist(playlist.id, entry.id)),
                  ).then(refresh);
                }}
              >
                {lost.length === 1
                  ? say('common.removeIt')
                  : say('screens.musicPage.playlistView.removeThem')}
              </Button>
            ) : null}
          </section>
        )}
      </div>

      {playlist.isMine ? (
        <PlaylistDialog
          isOpen={isEditing}
          playlist={playlist}
          onClose={() => {
            setIsEditing(false);
          }}
        />
      ) : null}

      {playlist.isMine || mayClearAbandoned ? (
        <ConfirmDialog
          isOpen={isRemoving}
          title={say('common.deleteName', { name: playlist.name })}
          detail={
            playlist.owner === null
              ? say('screens.musicPage.playlistView.thisBelongedToAProfileThat')
              : say('common.theSongsStayInTheLibrary')
          }
          confirmLabel={say('common.delete')}
          isDestructive
          onClose={() => {
            setIsRemoving(false);
          }}
          onConfirm={() => {
            void removePlaylist(playlist.id).then((removed) => {
              setIsRemoving(false);
              refresh();

              if (removed) {
                open({ kind: 'home' });
              }
            });
          }}
        />
      ) : null}

      <PluginPanels on="playlist" subjectId={playlistId} className="px-3 pb-8 pt-6" />

      {mayRequestMusic ? (
        <RequestMissingSongsDialog
          playlistId={playlist.id}
          songs={entries.flatMap((entry) => {
            if (entry.missing === null || entry.missing.isRequested === true) {
              return [];
            }

            const song = {
              title: entry.missing.title,
              artist: entry.missing.artist,
              album: entry.missing.album,
              releaseId: entry.missing.releaseId,
            };

            return [
              {
                key: entry.id,
                song,
                coverUrl: entry.missing.coverUrl,
                albumKey: albumKeyOfMissingSong(song),
              },
            ];
          })}
          isOpen={isAskingForMissing || isRequestingMissing}
          onClose={() => {
            setIsAskingForMissing(false);

            if (isRequestingMissing) {
              replace({
                section: 'music',
                listen: writeMusicView({ kind: 'playlist', id: playlistId }),
              });
            }
          }}
        />
      ) : null}

      <MissingSongDialog
        song={askingAbout}
        onClose={() => {
          setAskingAbout(null);
        }}
      />

      <FindInLibraryDialog
        song={finding}
        onClose={() => {
          setFinding(null);
        }}
        onPick={(track) => {
          const entryId = finding?.entryId;

          setFinding(null);

          if (entryId !== undefined) {
            void linkPlaylistEntry(playlistId, entryId, track.id).then((isLinked) => {
              if (!isLinked) {
                notify.failed(say('screens.playlistView.thatSongCouldNotBeLinked'));
              }

              refresh();
            });
          }
        }}
      />
    </article>
  );
};

PlaylistView.displayName = 'PlaylistView';

export { PlaylistView };
