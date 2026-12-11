import { showActionSheet } from '@ValenceMobile/platform/showActionSheet';
import { User, UserCheck, UserPlus } from '@keyline-icons/react-native';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  albumArtworkUrl,
  artistImageUrl,
  setArtistFollowed,
} from '@ValenceClient/music/fetchMusic';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AMusicHead } from '@ValenceMobile/components/AMusicHead/AMusicHead';
import { ARoundAction } from '@ValenceMobile/components/ARoundAction/ARoundAction';
import { AMusicScreen } from '@ValenceMobile/components/AMusicScreen/AMusicScreen';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { AShelf } from '@ValenceMobile/components/AShelf/AShelf';
import { ATrackList } from '@ValenceMobile/components/ATrackList/ATrackList';
import { ALabelledToggle } from '@ValenceMobile/components/ALabelledToggle/ALabelledToggle';
import { requestTheSongOf } from '@ValenceNative/requests/requestTheSongOf';
import { useMayRequestSongs } from '@ValenceClient/requests/useMayRequestSongs';
import { firstOfTheMix } from '@ValenceClient/music/firstOfTheMix';
import { mixTopSongs } from '@ValenceClient/music/mixTopSongs';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import { useRereadAfterSongRequest } from '@ValenceClient/requests/useRereadAfterSongRequest';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import type { MixedTopSongs } from '@ValenceClient/music/mixTopSongs';
import type { ATrackListMissingSong } from '@ValenceMobile/components/ATrackList/ATrackList.types';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { APluginPanels } from '@ValenceMobile/components/APluginPanels/APluginPanels';
import { Words } from '@ValenceMobile/components/Words/Words';
import { thePhonesMusicPlayer } from '@ValenceMobile/music/thePhonesMusicPlayer';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { useAskAboutAnAlbum } from '@ValenceMobile/music/useAskAboutAnAlbum';
import { AnArtistStory } from '@ValenceMobile/components/AnArtist/components/AnArtistStory/AnArtistStory';
import type { MusicAlbum } from '@ValenceContracts/schemas/Music';
import type { AnArtistProps } from './AnArtist.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

const POPULAR_AT_FIRST = 5;

/**
 * One artist, as the web's artist page draws them: their picture, a way to follow them, their
 * most-played tracks — Deezer's mixed with the library's, those the library lacks there to
 * preview and ask for unless only the library's are wanted, a handful, and the rest on asking —
 * and their albums and the albums they
 * appear on, lit from behind in the colours of their picture. Playing them plays their popular
 * tracks. Where MusicBrainz knows them, the head says how many of their albums the library holds,
 * and a shelf shows the albums and EPs it does not, each opening the page for asking for it.
 *
 * @param artistId - Which artist.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open another artist, from a track's menu.
 * @param onPlaylist - Told to open a playlist made from a track's menu.
 * @param onAsk - Told to ask for an album the library does not have.
 * @param onBack - Told somebody is done with them.
 */
const AnArtist = ({ artistId, onAlbum, onArtist, onPlaylist, onAsk, onBack }: AnArtistProps) => {
  const askAboutAnAlbum = useAskAboutAnAlbum(onPlaylist);
  const colours = useTheColours();
  const cache = useQueryClient();
  const reread = useRereadAfterSongRequest();
  const read = useQuery(musicQueries.artist(artistId));
  const discography = useQuery(musicQueries.discography(artistId));
  const top = useQuery({
    ...musicQueries.topSongs(read.data?.artist.name ?? ''),
    enabled: read.data !== undefined,
  });
  const [isLibraryOnly, setIsLibraryOnly] = useState(false);
  const mayRequestMusic = useMayRequestMusic();
  const maySongs = useMayRequestSongs();

  useStopsPreviewsOnLeaving();
  const player = thePhonesMusicPlayer();
  const [isAllOfIt, setIsAllOfIt] = useState(false);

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
        <Words tone="danger">{say('phone.anArtist.thatArtistCouldNotBeRead')}</Words>
      </Screen>
    );
  }

  const { artist, albums, appearsOn, popular } = read.data;
  const source = { kind: 'artist' as const, id: artist.id, name: artist.name };
  const mixed: MixedTopSongs = isLibraryOnly
    ? { tracks: [...popular], missing: [] }
    : mixTopSongs(popular, top.data?.songs ?? []);
  const songs = mixed.tracks;
  const rowCount = mixed.tracks.length + mixed.missing.length;
  const shown = isAllOfIt ? mixed : firstOfTheMix(mixed, POPULAR_AT_FIRST);
  const shownMissing: ATrackListMissingSong[] = shown.missing.map(({ before, song }) => ({
    key: `${song.title}-${String(song.album)}`,
    before,
    title: song.title,
    artist: artist.name,
    coverUrl: song.coverUrl,
    previewUrl: song.previewUrl,
    isRequested: song.isRequested === true,
    ...(mayRequestMusic
      ? {
          asksForTheSong: maySongs,
          onChoose: () => {
            requestTheSongOf(
              { title: song.title, artist: artist.name, album: song.album, releaseId: null },
              maySongs,
              showActionSheet,
              reread,
            );
          },
        }
      : {}),
  }));
  const hasCatalogueSongs = (top.data?.songs ?? []).some((song) => song.track === null);
  const albumsOut = (discography.data?.releases ?? []).filter(
    (release) => release.type === 'album',
  );
  const missing = (discography.data?.releases ?? []).filter(
    (release) => release.albumId === null && (release.type === 'album' || release.type === 'ep'),
  );

  /**
   * A shelf of albums, each opening its page.
   *
   * @param title - What the shelf is called.
   * @param shelved - The albums on it.
   * @returns The shelf, or nothing where there are none.
   */
  const shelf = (title: string, shelved: readonly MusicAlbum[]) =>
    shelved.length === 0 ? null : (
      <AShelf title={title}>
        {shelved.map((album) => (
          <AMusicTile
            key={album.id}
            title={album.title}
            detail={album.year === null ? null : album.year.toString()}
            artwork={album.hasArtwork ? onThisServer(albumArtworkUrl(album.id)) : null}
            onPress={() => {
              onAlbum(album.id);
            }}
            onLongPress={() => {
              askAboutAnAlbum(album);
            }}
          />
        ))}
      </AShelf>
    );

  return (
    <AMusicScreen
      title={artist.name}
      artwork={artist.hasImage ? onThisServer(artistImageUrl(artist.id)) : null}
      standIn={User}
      onBack={onBack}
    >
      <AMusicHead
        kind={say('common.artist')}
        detail={
          albumsOut.length === 0
            ? sayCount('common.count.albums', artist.albumCount)
            : say('common.ownedOfAlbumsInYourLibrary', {
                owned: albumsOut.filter((release) => release.albumId !== null).length.toString(),
                count: albumsOut.length.toString(),
              })
        }
        canPlay={songs.length > 0}
        onPlay={() => {
          player.play(songs, 0, { source });
        }}
        onShuffle={() => {
          player.play(songs, Math.floor(Math.random() * songs.length), {
            source,
            isShuffled: true,
          });
        }}
      >
        <ARoundAction
          icon={artist.isFavourite ? UserCheck : UserPlus}
          says={artist.isFavourite ? say('common.following') : say('common.follow')}
          isChosen={artist.isFavourite}
          onPress={() => {
            void setArtistFollowed(artist.id, !artist.isFavourite).then(async () =>
              cache.invalidateQueries({ queryKey: musicQueries.key }),
            );
          }}
        />
      </AMusicHead>

      {rowCount === 0 || top.isPending ? null : (
        <>
          <Words size="heading">{say('common.popular')}</Words>
          {hasCatalogueSongs ? (
            <ALabelledToggle
              label={say('screens.musicPage.artistView.onlySongsInYourLibrary')}
              isOn={isLibraryOnly}
              onToggle={setIsLibraryOnly}
            />
          ) : null}
          <ATrackList
            tracks={shown.tracks}
            missing={shownMissing}
            source={source}
            onAlbum={onAlbum}
            onArtist={onArtist}
            {...(onPlaylist === undefined ? {} : { onPlaylist })}
          />
          {rowCount > POPULAR_AT_FIRST ? (
            <Button
              tone="ghost"
              onPress={() => {
                setIsAllOfIt((was) => !was);
              }}
            >
              {isAllOfIt ? say('phone.anArtist.showFewer') : say('phone.anArtist.showAll')}
            </Button>
          ) : null}
        </>
      )}

      {shelf(say('common.albums'), albums)}
      {missing.length === 0 ? null : (
        <AShelf title={say('phone.anArtist.notInYourLibrary')}>
          {missing.map((release) => (
            <AMusicTile
              key={release.id}
              title={release.title}
              detail={release.year === null ? null : release.year.toString()}
              artwork={release.coverUrl}
              onPress={() => {
                onAsk?.(release.id);
              }}
            />
          ))}
        </AShelf>
      )}
      {shelf(say('common.appearsOn'), appearsOn)}

      <AnArtistStory artistId={artist.id} name={artist.name} />

      <APluginPanels on="artist" subjectId={artistId} />
    </AMusicScreen>
  );
};

AnArtist.displayName = 'AnArtist';

export { AnArtist };
