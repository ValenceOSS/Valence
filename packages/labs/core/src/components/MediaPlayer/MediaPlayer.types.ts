import type { ReactNode, Ref } from 'react';

type MediaPlayerLive = {
  startsAt: number;
  endsAt: number;
  now: number;
};

type MediaPlayerTimeline = {
  position: number;
  duration: number;
  onSeek: (seconds: number) => void;
};

type MediaPlayerChapter = {
  start: number;
  title: string;
};

type MediaPlayerStretch = {
  from: number;
  to: number;
};

type MediaPlayerProps = {
  label: string;
  src?: string | undefined;
  poster?: string | undefined;
  videoRef?: Ref<HTMLVideoElement> | undefined;
  detail?: string | undefined;
  isLive?: boolean | undefined;
  live?: MediaPlayerLive | null | undefined;
  isWaiting?: boolean | undefined;
  isDisabled?: boolean | undefined;
  cover?: ReactNode | undefined;
  embedSrc?: string | null | undefined;
  timeline?: MediaPlayerTimeline | null | undefined;
  startsPlaying?: boolean | undefined;
  actions?: ReactNode | undefined;
  topActions?: ReactNode | undefined;
  fills?: boolean | undefined;
  onClose?: (() => void) | undefined;
  closeLabel?: string | undefined;
  notice?: ReactNode | undefined;
  chapters?: readonly MediaPlayerChapter[] | undefined;
  stretches?: readonly MediaPlayerStretch[] | undefined;
  preview?: ((seconds: number) => ReactNode) | undefined;
  captions?: ReactNode | undefined;
  cue?: ReactNode | undefined;
  corner?: ReactNode | undefined;
  panel?: ReactNode | undefined;
  holdsControls?: boolean | undefined;
  onEnded?: (() => void) | undefined;
  playLabel?: string | undefined;
  pauseLabel?: string | undefined;
  muteLabel?: string | undefined;
  unmuteLabel?: string | undefined;
  volumeLabel?: string | undefined;
  seekLabel?: string | undefined;
  backLabel?: string | undefined;
  aheadLabel?: string | undefined;
  fullScreenLabel?: string | undefined;
  leaveFullScreenLabel?: string | undefined;
  liveLabel?: string | undefined;
  loadingLabel?: string | undefined;
  programmeLabel?: string | undefined;
  showRemainingLabel?: string | undefined;
  showPlayedLabel?: string | undefined;
  timeLeftLabel?: ((minutes: number) => string) | undefined;
  timeOf?: ((seconds: number) => string) | undefined;
  className?: string | undefined;
};

export type {
  MediaPlayerChapter,
  MediaPlayerLive,
  MediaPlayerProps,
  MediaPlayerStretch,
  MediaPlayerTimeline,
};
