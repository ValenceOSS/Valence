import type { ReactNode } from 'react';

type GuideChannel = {
  id: string;
  name: string;
  number?: string | number | null | undefined;
  logo?: string | null | undefined;
  colour?: string | undefined;
  isUnavailable?: boolean | undefined;
};

type GuideProgramme = {
  id: string;
  channelId: string;
  title: string;
  startsAt: number;
  endsAt: number;
};

type ProgrammeGuideProps = {
  label: string;
  channels: readonly GuideChannel[];
  programmes: readonly GuideProgramme[];
  from: number;
  until: number;
  now: number;
  playingId?: string | null | undefined;
  onChoose: (channelId: string) => void;
  channelActions?: ((channel: GuideChannel) => ReactNode) | undefined;
  timeOf?: ((at: number) => string) | undefined;
  timeLeftLabel?: ((minutes: number) => string) | undefined;
  watchLabel?: ((name: string) => string) | undefined;
  numberLabel?: ((number: string) => string) | undefined;
  noGuideLabel?: string | undefined;
  nowLabel?: string | undefined;
  className?: string | undefined;
};

type GuideProgrammeBlockProps = {
  programme: GuideProgramme | null;
  left: number;
  width: number;
  now: number;
  isPlaying: boolean;
  meta: string;
  label: string;
  onPress: () => void;
};

type GuideChannelCellProps = {
  channel: GuideChannel;
  isPlaying: boolean;
  label: string;
  numberLabel: string;
  onPress: () => void;
  actions?: ReactNode;
};

export type {
  GuideChannel,
  GuideChannelCellProps,
  GuideProgramme,
  GuideProgrammeBlockProps,
  ProgrammeGuideProps,
};
