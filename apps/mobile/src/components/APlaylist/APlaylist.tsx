import { showActionSheet } from '@ValenceMobile/platform/showActionSheet';
import { AMenu } from '@ValenceMobile/components/AMenu/AMenu';
import { ListMusic, MoreHorizontal, Plus } from '@keyline-icons/react-native';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';
import {
  UIImagePickerPreferredAssetRepresentationMode,
  launchImageLibraryAsync,
} from 'expo-image-picker';
import {
  dropFromPlaylist,
  dropPlaylistArtwork,
  playlistArtworkUrl,
  moveInPlaylist,
  removePlaylist,
  updatePlaylist,
} from '@ValenceClient/music/fetchPlaylists';
import { whereAnEntryLands } from '@ValenceClient/music/whereAnEntryLands';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import { requestTheSongOf } from '@ValenceNative/requests/requestTheSongOf';
import { useMayRequestSongs } from '@ValenceClient/requests/useMayRequestSongs';
import { useRereadAfterSongRequest } from '@ValenceClient/requests/useRereadAfterSongRequest';
import { albumKeyOfMissingSong } from '@ValenceCore/functions/albumKeyOfMissingSong';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import { namedLinks } from '@ValenceMobile/music/namedLinks';
import type { ScreenRows } from '@ValenceMobile/components/Screen/Screen.types';
import type { ATrackListMissingSong } from '@ValenceMobile/components/ATrackList/ATrackList.types';
import { AMusicHead } from '@ValenceMobile/components/AMusicHead/AMusicHead';
import { ARoundAction } from '@ValenceMobile/components/ARoundAction/ARoundAction';
import { AMusicScreen } from '@ValenceMobile/components/AMusicScreen/AMusicScreen';
import { ADownloadToListen } from '@ValenceMobile/components/ADownloadToListen/ADownloadToListen';
import { ATrackList } from '@ValenceMobile/components/ATrackList/ATrackList';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { APluginPanels } from '@ValenceMobile/components/APluginPanels/APluginPanels';
import { Words } from '@ValenceMobile/components/Words/Words';
import { howLongItRuns } from '@ValenceMobile/components/ATitle/howLongItRuns';
import { thePhonesMusicPlayer } from '@ValenceMobile/music/thePhonesMusicPlayer';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { ANothingHere } from '@ValenceMobile/components/ANothingHere/ANothingHere';
import { APlaylistDetails } from '@ValenceMobile/components/APlaylistDetails/APlaylistDetails';
import { ARequestMissingSongs } from '@ValenceMobile/components/ARequestMissingSongs/ARequestMissingSongs';
import { coverAlbumsOf } from '@ValenceClient/music/coverAlbumsOf';
import { sendAPhoto } from '@ValenceMobile/platform/sendAPhoto';
import type { APlaylistProps } from './APlaylist.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

/**
 * One playlist, as the web's playlist page draws it: the cover of its first album, whose it is and
 * how long it runs, a way to play it, and its tracks in its order, lit from behind in the colours
 * of that cover. A track whose file has gone
 * from the library is left out, as the web leaves it out, rather than listed and refusing to play.
 *
 * One of somebody's own can be changed from here as on the web: shared with the household or kept
 * to themselves, renamed or re-described, deleted after asking, and each track moved up or down or
 * taken out from its menu. Where songs in it are not in the library yet, whoever may ask for music
 * can request all their albums at once. A smart playlist fills itself from its rules, so nothing in
 * it is moved or taken out here; its rules are changed in a browser.
 *
 * @param playlistId - Which playlist.
 * @param isRequestingMissing - Whether to open on requesting its missing songs, as the notice that
 *   their albums were found does.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onAskAbout - Told to open the page for asking for something, where it may.
 * @param onBack - Told somebody is done with it.
 */
const APlaylist = ({
  playlistId,
  isRequestingMissing = false,
  onAlbum,
  onArtist,
  onAskAbout,
  onBack,
}: APlaylistProps) => {
  const colours = useTheColours();
  const cache = useQueryClient();
  const mayRequestMusic = useMayRequestMusic();
  const maySongs = useMayRequestSongs();
  const reread = useRereadAfterSongRequest();
  const read = useQuery(musicQueries.playlist(playlistId));

  useStopsPreviewsOnLeaving();
  const player = thePhonesMusicPlayer();
  const ownCover = read.data === undefined ? null : playlistArtworkUrl(read.data.playlist);
  const [isEditing, setIsEditing] = useState(false);
  const [isAskingForMissing, setIsAskingForMissing] = useState(isRequestingMissing);

  const refresh = () => cache.invalidateQueries({ queryKey: musicQueries.key });

  if (read.isPending) {
    return (
      <Screen centres onBack={onBack}>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    );
  }

  if (read.data === undefined) {
    return (
      <Screen centres onBack={onBack}>
        <Words tone="danger">{say('phone.aPlaylist.thatPlaylistCouldNotBeRead')}</Words>
      </Screen>
    );
  }

  const { playlist, entries } = read.data;
  const songs = entries.flatMap((entry) =>
    entry.item === null || entry.item.track === null
      ? []
      : [{ entryId: entry.id, track: entry.item.track }],
  );
  const tracks = songs.map((song) => song.track);
  const entryIds = songs.map((song) => song.entryId);
  const missing: ATrackListMissingSong[] = entries.flatMap((entry) => {
    const song = entry.missing;

    return song === null
      ? []
      : [
          {
            key: entry.id,
            before: entries.filter(
              (each) =>
                each.item !== null && each.item.track !== null && each.position < entry.position,
            ).length,
            title: song.title,
            artist: song.artist,
            coverUrl: song.coverUrl === null ? null : onThisServer(song.coverUrl),
            previewUrl: song.previewUrl ?? null,
            isRequested: song.isRequested === true,
            ...namedLinks(song, { onArtist, onAlbum, onAskAbout }),
            ...(mayRequestMusic
              ? {
                  asksForTheSong: maySongs,
                  onChoose: () => {
                    requestTheSongOf(song, maySongs, showActionSheet, reread);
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
          },
        ];
  });

  const chooseACover = async () => {
    const chosen = await launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    const asset = chosen.assets?.[0];

    if (chosen.canceled || asset === undefined) {
      return;
    }

    const wrong = await sendAPhoto(`/api/playlists/${playlist.id}/artwork`, asset.uri);

    if (wrong !== null) {
      Alert.alert(wrong);

      return;
    }

    await refresh();
  };

  const whatToDo = [
    {
      id: 'share',
      symbol: playlist.isShared ? ('person.2.slash' as const) : ('person.2' as const),
      label: playlist.isShared ? say('common.stopSharing') : say('common.shareWithTheHousehold'),
      onChoose: () => {
        void updatePlaylist(playlist.id, { isShared: !playlist.isShared }).then(refresh);
      },
    },
    {
      id: 'edit',
      symbol: 'pencil' as const,
      label: say('common.editDetails'),
      onChoose: () => {
        setIsEditing(true);
      },
    },
    {
      id: 'cover',
      symbol: 'photo' as const,
      label: say('common.chooseACover'),
      onChoose: () => {
        void chooseACover();
      },
    },
    ...(playlist.hasOwnArtwork
      ? [
          {
            id: 'covers',
            symbol: 'square.grid.2x2' as const,
            label: say('common.useTheSongsCovers'),
            onChoose: () => {
              void dropPlaylistArtwork(playlist.id).then(refresh);
            },
          },
        ]
      : []),
    {
      id: 'delete',
      symbol: 'trash' as const,
      isDestructive: true,
      startsAGroup: true,
      label: say('common.deletePlaylist'),
      onChoose: () => {
        Alert.alert(
          say('common.deleteName', { name: playlist.name }),
          say('common.theSongsStayInTheLibrary'),
          [
            { text: say('common.cancel'), style: 'cancel' },
            {
              text: say('common.delete'),
              style: 'destructive',
              onPress: () => {
                void removePlaylist(playlist.id).then(async (isGone) => {
                  if (isGone) {
                    await refresh();
                    onBack();
                  }
                });
              },
            },
          ],
        );
      },
    },
  ];
  const source = { kind: 'playlist' as const, id: playlist.id, name: playlist.name };
  const detail = [
    playlist.isMine || playlist.owner === null ? null : playlist.owner.name,
    sayCount('common.count.songs', tracks.length),
    missing.length === 0 ? null : sayCount('common.count.songsNotInYourLibrary', missing.length),
    howLongItRuns(playlist.durationSeconds),
    playlist.isSmart ? say('common.fillsItselfFromItsRules') : null,
  ].filter((part) => part !== null);
  const mayChangeEntries = playlist.isMine && !playlist.isSmart;

  const afterTheSongs = (
    <>
      <APlaylistDetails
        isOpen={isEditing}
        editing={playlist}
        onClose={() => {
          setIsEditing(false);
        }}
        onDone={() => {
          setIsEditing(false);
          void refresh();
        }}
      />
      {mayRequestMusic ? (
        <ARequestMissingSongs
          playlistId={playlist.id}
          maySongs={maySongs}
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
          isOpen={isAskingForMissing}
          onClose={() => {
            setIsAskingForMissing(false);
          }}
          onRequested={reread}
        />
      ) : null}
      <APluginPanels on="playlist" subjectId={playlistId} />
    </>
  );

  return (
    <ATrackList
      tracks={tracks}
      source={source}
      isOrdered={playlist.isOrdered}
      onAlbum={onAlbum}
      onArtist={onArtist}
      missing={missing}
      {...(mayChangeEntries
        ? {
            editing: {
              onRemove: (at: number) => {
                const entryId = entryIds[at];

                if (entryId !== undefined) {
                  void dropFromPlaylist(playlist.id, entryId).then(refresh);
                }
              },
              onMove: (from: number, to: number) => {
                const entryId = entryIds[from];

                if (entryId !== undefined) {
                  void moveInPlaylist(
                    playlist.id,
                    entryId,
                    whereAnEntryLands(entryIds, from, to),
                  ).then(refresh);
                }
              },
            },
          }
        : {})}
      drawnIn={(rows: ScreenRows) => (
        <AMusicScreen
          title={playlist.name}
          artwork={ownCover === null ? null : onThisServer(ownCover)}
          {...(ownCover === null ? { albumIds: coverAlbumsOf(tracks) } : {})}
          standIn={ListMusic}
          onBack={onBack}
          rows={rows}
          afterRows={afterTheSongs}
        >
          <AMusicHead
            kind={playlist.isSmart ? say('common.smartPlaylist') : say('common.playlist')}
            detail={detail.join(' · ')}
            about={playlist.description}
            canPlay={tracks.length > 0}
            onPlay={() => {
              player.play(tracks, 0, { source, isOrdered: playlist.isOrdered });
            }}
            onShuffle={() => {
              player.play(tracks, Math.floor(Math.random() * tracks.length), {
                source,
                isShuffled: true,
              });
            }}
          >
            {playlist.isMine ? (
              <AMenu
                label={say('common.moreForName', { name: playlist.name })}
                title={playlist.name}
                items={whatToDo}
              >
                <ARoundAction icon={MoreHorizontal} says={say('common.more')} />
              </AMenu>
            ) : null}

            {mayRequestMusic && missing.length > 0 ? (
              <ARoundAction
                icon={Plus}
                says={say('common.requestMissingSongs')}
                onPress={() => {
                  setIsAskingForMissing(true);
                }}
              />
            ) : null}

            {tracks.length === 0 ? null : (
              <ADownloadToListen
                isRound
                kind="playlist"
                id={playlist.id}
                title={playlist.name}
                tracks={tracks}
                toKeep={(quality) => ({ kind: 'playlist', detail: { playlist, entries }, quality })}
              />
            )}
          </AMusicHead>

          {tracks.length === 0 && missing.length === 0 ? (
            <ANothingHere
              of={ListMusic}
              title={say('common.nothingInThisPlaylistYet')}
              detail={
                playlist.isSmart
                  ? say('common.noSongKeepsItsRulesYet')
                  : say('common.addSongsToItFromThe')
              }
            />
          ) : null}
        </AMusicScreen>
      )}
    />
  );
};

APlaylist.displayName = 'APlaylist';

export { APlaylist };
