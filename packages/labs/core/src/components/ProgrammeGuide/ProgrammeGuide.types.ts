import type { ReactNode } from 'react';

type GuideChannel = {
  id: string;
  name: string;
  logo?: string | null | undefined;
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
  timeOf?: ((at: number) => string) | undefined;
  timeLeftLabel?: ((minutes: number) => string) | undefined;
  watchLabel?: ((name: string) => string) | undefined;
  noGuideLabel?: string | undefined;
  nowLabel?: string | undefined;
  corner?: ReactNode | undefined;
  empty?: ReactNode | undefined;
  inViewId?: string | null | undefined;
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
  onPress: () => void;
};

type LogoTone = 'dark' | 'light' | null;

type LogoCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type LogoReading = {
  tone: LogoTone;
  crop: LogoCrop | null;
};

type LogoCanvas = Pick<CanvasRenderingContext2D, 'drawImage' | 'getImageData'>;

type LogoPainter = {
  context: Pick<CanvasRenderingContext2D, 'drawImage'>;
  toDataURL: () => string;
};

export type {
  GuideChannel,
  GuideChannelCellProps,
  GuideProgramme,
  GuideProgrammeBlockProps,
  ProgrammeGuideProps,
  LogoCanvas,
  LogoCrop,
  LogoPainter,
  LogoReading,
  LogoTone,
};
