import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { MusicTile } from '@ValenceScreens/components/MusicTile/MusicTile';
import { nothing } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/nothing';
import { SHOWCASE_ALBUMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_ALBUMS';

/**
 * The app's own album shelf, still, with each album's cover from the Cover Art Archive and the first
 * one playing.
 */
const MusicScreen = () => (
  <MusicShelf
    heading="Recently played"
    tiles={SHOWCASE_ALBUMS.map((album, index) => ({
      key: album.releaseGroup,
      tile: (
        <MusicTile
          title={album.title}
          detail={album.artist}
          isPlaying={index === 0}
          onOpen={nothing}
          onPlay={nothing}
          artwork={
            <MusicArtwork
              src={`https://coverartarchive.org/release-group/${album.releaseGroup}/front-500`}
              label={album.title}
            />
          }
        />
      ),
    }))}
  />
);

MusicScreen.displayName = 'MusicScreen';

export { MusicScreen };
