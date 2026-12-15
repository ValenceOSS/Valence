import { HomePage } from '@ValenceScreens/components/HomePage/HomePage';
import { MusicFeature } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/MusicFeature/MusicFeature';
import { AudiobooksFeature } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/AudiobooksFeature/AudiobooksFeature';
import { LiveFeature } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/LiveFeature/LiveFeature';
import { AdminFeature } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/AdminFeature/AdminFeature';
import { LogsFeature } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/LogsFeature/LogsFeature';
import { RequestsPage } from '@ValenceScreens/components/RequestsPage/RequestsPage';

const FEATURE_PAGES = {
  library: HomePage,
  music: MusicFeature,
  audiobooks: AudiobooksFeature,
  live: LiveFeature,
  requests: RequestsPage,
  admin: AdminFeature,
  logs: LogsFeature,
} as const;

export { FEATURE_PAGES };
