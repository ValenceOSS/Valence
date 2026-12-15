import { RoutedAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/RoutedAt/RoutedAt';
import { PlayingMusicPage } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/MusicFeature/components/PlayingMusicPage/PlayingMusicPage';

/**
 * The app's music page at its own address, so what it draws knows it is the one open.
 */
const MusicFeature = () => <RoutedAt path="/audio" at="/audio" Page={PlayingMusicPage} />;

MusicFeature.displayName = 'MusicFeature';

export { MusicFeature };
