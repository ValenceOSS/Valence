import { useState } from 'react';
import { ChevronLeft, Folder, ListMusic, Plus } from '@keyline-icons/react-native';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { coverAlbumsOf } from '@ValenceClient/music/coverAlbumsOf';
import { playlistArtworkUrl } from '@ValenceClient/music/fetchPlaylists';
import { findPlaylistFolder } from '@ValenceClient/music/findPlaylistFolder';
import { usePlaylistTree } from '@ValenceClient/music/usePlaylistTree';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Words } from '@ValenceMobile/components/Words/Words';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { PartOfAudio } from '@ValenceMobile/music/PartOfAudio';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

type PlaylistsPartOptions = {
  onPlaylist: (playlistId: string) => void;
  onLiked: () => void;
  onNew: () => void;
  isWanted: boolean;
};

const styles = StyleSheet.create({
  inside: { alignItems: 'flex-start', gap: 4 },
});

/**
 * The playlists part of the audio tab: liked songs, then the profile's folders of playlists, then
 * the playlists filed in none, and a tile to start a new one. A folder opens in place to show the
 * folders and playlists inside it, under its name and a way back up to where it sits. Folders are
 * made and filled on the web; here they are only opened.
 *
 * @param options - What to open a playlist or liked songs with, how to start a new playlist, and
 *   whether the part is showing, so nothing is read for it until it is.
 * @returns The part.
 */
const usePlaylistsPart = ({ onPlaylist, onLiked, onNew, isWanted }: PlaylistsPartOptions) => {
  const colours = useTheColours();
  const { tree, isReading } = usePlaylistTree();
  const liked = useQuery({ ...musicQueries.liked(), enabled: isWanted });
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = openId === null ? null : findPlaylistFolder(tree.folders, openId);
  const folders = opened?.folders ?? tree.folders;
  const playlists = opened?.playlists ?? tree.playlists;
  const parent =
    opened?.folder.parentId === null || opened === null
      ? null
      : findPlaylistFolder(tree.folders, opened.folder.parentId);

  const part: PartOfAudio = {
    above: isReading ? (
      <ASpinner colour={colours.textMuted} />
    ) : opened === null ? null : (
      <View style={styles.inside}>
        <Button
          tone="quiet"
          icon={ChevronLeft}
          onPress={() => {
            setOpenId(opened.folder.parentId);
          }}
        >
          {parent === null ? say('common.playlists') : parent.folder.name}
        </Button>
        <Words size="title">{opened.folder.name}</Words>
      </View>
    ),
    tiles: [
      ...(opened === null
        ? [
            {
              key: 'liked',
              draw: (side: number) => (
                <AMusicTile
                  side={side}
                  title={say('common.likedSongs')}
                  detail={sayCount('common.count.songs', (liked.data ?? []).length)}
                  artwork={null}
                  albumIds={coverAlbumsOf(liked.data ?? [])}
                  onPress={onLiked}
                />
              ),
            },
          ]
        : []),
      ...folders.map((one) => ({
        key: `folder:${one.folder.id}`,
        draw: (side: number) => (
          <AMusicTile
            side={side}
            title={one.folder.name}
            detail={sayCount('common.count.playlists', one.count)}
            artwork={null}
            standIn={Folder}
            onPress={() => {
              setOpenId(one.folder.id);
            }}
          />
        ),
      })),
      ...playlists.map((playlist) => {
        const ownCover = playlistArtworkUrl(playlist);

        return {
          key: playlist.id,
          draw: (side: number) => (
            <AMusicTile
              side={side}
              title={playlist.name}
              detail={
                playlist.isMine || playlist.owner === null
                  ? sayCount('common.count.songs', playlist.entryCount)
                  : playlist.owner.name
              }
              artwork={ownCover === null ? null : onThisServer(ownCover)}
              {...(ownCover === null ? { albumIds: playlist.artworkAlbumIds } : {})}
              standIn={ListMusic}
              onPress={() => {
                onPlaylist(playlist.id);
              }}
            />
          ),
        };
      }),
      ...(opened === null
        ? [
            {
              key: 'new',
              draw: (side: number) => (
                <AMusicTile
                  side={side}
                  title={say('common.newPlaylist')}
                  artwork={null}
                  standIn={Plus}
                  onPress={onNew}
                />
              ),
            },
          ]
        : []),
    ],
  };

  return part;
};

export { usePlaylistsPart };
