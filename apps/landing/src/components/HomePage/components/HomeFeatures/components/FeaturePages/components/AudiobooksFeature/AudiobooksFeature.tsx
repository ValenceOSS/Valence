import { PlayingMusicPage } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/MusicFeature/components/PlayingMusicPage/PlayingMusicPage';
import { RoutedAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/RoutedAt/RoutedAt';

/**
 * The app's audiobooks, open where they live in the audio section, with the music bar along its foot
 * as the audio section always has.
 */
const AudiobooksFeature = () => (
  <RoutedAt path="/audio" at="/audio?listen=audiobooks" Page={PlayingMusicPage} />
);

AudiobooksFeature.displayName = 'AudiobooksFeature';

export { AudiobooksFeature };
