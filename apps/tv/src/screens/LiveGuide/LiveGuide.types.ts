import type { View } from 'react-native';
import type { LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LiveGuideProps = {
  onWatch: (channelId: string, startsOn?: LiveRecording) => void;
  upTo: View | null;
  cameBackTo: { channelId: string } | null;
  isCovered: boolean;
};

export type { LiveGuideProps };
