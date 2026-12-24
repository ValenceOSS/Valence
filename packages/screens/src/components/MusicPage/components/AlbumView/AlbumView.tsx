import { PlayAndShuffle } from '@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle';
import { SpacedTime } from '@ValenceLabs/core/components/SpacedTime/SpacedTime';
import { useQuery } from '@tanstack/react-query';
import { PluginPanels } from '@ValenceScreens/components/PluginPanels/PluginPanels';
import { ListPlus as ListPlusIcon, Record as RecordIcon } from '@keyline-icons/react';
import { GroupedMenu } from '@ValenceScreens/components/GroupedMenu/GroupedMenu';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { albumArtworkUrl, artistBannerUrl, artistImageUrl } from '@ValenceClient/music/fetchMusic';
import { useLoadedImage } from '@ValenceScreens/music/useLoadedImage';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { ExplicitMark } from '@ValenceScreens/components/ExplicitMark/ExplicitMark';
import { CoverLanding } from '@ValenceScreens/components/CoverLanding/CoverLanding';
import { CoverWaiting } from '@ValenceScreens/components/CoverWaiting/CoverWaiting';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { TrackList } from '@ValenceScreens/components/TrackList/TrackList';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useMyPlaylists } from '@ValenceClient/music/useMyPlaylists';
import { playlistGroupFor } from '@ValenceScreens/music/playlistGroupFor';
import { DownloadToListen } from '@ValenceScreens/components/DownloadToListen/DownloadToListen';
import type { AlbumViewProps } from './AlbumView.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * An album's page: its cover large, in front of its artist's banner or photograph where the library
 * has one and on a wash of its colour where it does not, who it is by and when, and every track
 * in the order the record plays them, with a button to play it from the top or shuffled, and one
 * to add the whole of it to a playlist.
 *
 * @param albumId - The album.
 */
const AlbumView = ({ albumId }: AlbumViewProps) => {
  const asked = useQuery(musicQueries.album(albumId));
  const { open } = useMusicNavigation();
  const { player } = useMusicPlayer();
  const playlists = useMyPlaylists();
  const detail = asked.data;
  const cover = detail?.album.hasArtwork === true ? albumArtworkUrl(albumId) : null;
  const artistId =
    detail === undefined || detail.album.isCompilation ? null : detail.album.artist.id;
  const banner = useLoadedImage(artistId === null ? null : artistBannerUrl(artistId));
  const face = useLoadedImage(artistId === null ? null : artistImageUrl(artistId));
  const artistPicture = banner ?? face;
  useLightTheMusic(cover);

  if (asked.isError) {
    return (
      <ErrorState
        title={say('screens.musicPage.albumView.thisAlbumCouldNotBeRead')}
        tryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  if (detail === undefined) {
    return (
      <CoverWaiting
        names={[`album:${albumId}`]}
        label={say('screens.musicPage.albumView.readingTheAlbum')}
      />
    );
  }

  const { album, tracks } = detail;
  const source = { kind: 'album' as const, id: album.id, name: album.title };

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={album.isCompilation ? say('common.compilation') : say('common.album')}
        title={album.title}
        backdrop={artistPicture ?? cover}
        backdropLook={artistPicture === null ? 'melted' : 'behind'}
        artwork={
          <CoverLanding names={[`album:${albumId}`]} isFinal className="w-full">
            <MusicArtwork src={cover} label={album.title} className="w-full" />
          </CoverLanding>
        }
        details={
          <>
            <Button
              variant="plain"
              morph={false}
              tooltip={false}
              className="h-auto p-0 [font-size:inherit] pointer-fine:hover:underline font-semibold text-text"
              onClick={() => {
                open(
                  album.isCompilation
                    ? { kind: 'compilations' }
                    : { kind: 'artist', id: album.artist.id },
                );
              }}
            >
              {album.artist.name}
            </Button>
            {album.year === null ? null : <span>· {album.year.toString()}</span>}
            <span>· {sayCount('common.count.songs', album.trackCount)}</span>
            <span>
              · <SpacedTime time={formatDuration(album.durationSeconds)} />
            </span>
            {album.sizeBytes <= 0 ? null : <span>· {formatBytes(album.sizeBytes)}</span>}
            {album.isExplicit ? <ExplicitMark className="ms-1" /> : null}
          </>
        }
        actions={
          <>
            <PlayAndShuffle
              tracks={tracks}
              source={source}
              playLabel={say('common.play')}
              shuffleLabel={say('common.shuffle')}
            />
            {tracks.length === 0 ? null : (
              <GroupedMenu
                label={say('common.addToPlaylist')}
                icon={ListPlusIcon}
                size="md"
                groups={[
                  playlistGroupFor(
                    album.title,
                    () => Promise.resolve(tracks.map((track) => track.id)),
                    playlists,
                    open,
                  ),
                ]}
              />
            )}
            {tracks.length === 0 ? null : (
              <DownloadToListen
                kind="album"
                id={album.id}
                title={album.title}
                tracks={tracks}
                toKeep={(quality) => ({ kind: 'album', detail: { album, tracks }, quality })}
              />
            )}
          </>
        }
      />

      <div className="min-w-0 pb-4">
        {tracks.length === 0 ? (
          <EmptyState
            icon={RecordIcon}
            title={say('screens.musicPage.albumView.nothingOnThisAlbumYouCan')}
          />
        ) : (
          <TrackList
            hasHeading
            label={album.title}
            tracks={tracks}
            numbering="track"
            showsAlbum={false}
            onPlay={(index) => {
              player.play(tracks, index, { source });
            }}
          />
        )}

        {album.genres.length === 0 ? null : (
          <p className="px-3 pt-6 text-xs text-muted">{album.genres.join(' · ')}</p>
        )}

        <PluginPanels on="album" subjectId={albumId} className="px-3 pt-8" />
      </div>
    </article>
  );
};

AlbumView.displayName = 'AlbumView';

export { AlbumView };
