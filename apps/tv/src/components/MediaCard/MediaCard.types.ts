import type { View } from 'react-native';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

type MediaCardShape = 'wide' | 'poster';

type MediaCardProps = {
  media: MediaSummary;
  onPress: (media: MediaSummary) => void;
  onHold?: (media: MediaSummary) => void;
  shape?: MediaCardShape;
  watchedFraction?: number;
  unwatchedCount?: number;
  isEpisode?: boolean;
  isOfProgramme?: boolean;
  hasPreferredFocus?: boolean;
  isUrgent?: boolean;
  width?: number;
  onFocus?: (media: MediaSummary) => void;
  upTo?: View | null;
};

export type { MediaCardProps, MediaCardShape };
