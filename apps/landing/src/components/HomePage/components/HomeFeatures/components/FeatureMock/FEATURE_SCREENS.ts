import { BooksScreen } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/BooksScreen/BooksScreen';
import { FilmsScreen } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FilmsScreen/FilmsScreen';
import { LiveScreen } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/LiveScreen/LiveScreen';
import { MusicScreen } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/MusicScreen/MusicScreen';
import { RequestsScreen } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/RequestsScreen/RequestsScreen';

const FEATURE_SCREENS = {
  library: FilmsScreen,
  music: MusicScreen,
  audiobooks: BooksScreen,
  live: LiveScreen,
  requests: RequestsScreen,
} as const;

export { FEATURE_SCREENS };
