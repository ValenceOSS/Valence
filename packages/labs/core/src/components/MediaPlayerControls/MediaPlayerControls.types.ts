import type { ReactNode } from 'react';
import type {
  MediaPlayerChapter,
  MediaPlayerLive,
  MediaPlayerStretch,
} from '@ValenceLabs/core/components/MediaPlayer/MediaPlayer.types';

type MediaPlayerLabels = {
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  volume: string;
  seek: string;
  back: string;
  ahead: string;
  fullScreen: string;
  leaveFullScreen: string;
  live: string;
  programme: string;
  showRemaining: string;
  showPlayed: string;
};

type MediaPlayerControlsProps = {
  isShown?: boolean | undefined;
  isPlaying: boolean;
  isLive?: boolean | undefined;
  live?: MediaPlayerLive | null | undefined;
  liveDetail?: string | undefined;
  isDisabled?: boolean | undefined;
  position: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isFullScreen: boolean;
  isShowingRemaining?: boolean | undefined;
  chapters?: readonly MediaPlayerChapter[] | undefined;
  stretches?: readonly MediaPlayerStretch[] | undefined;
  preview?: ((seconds: number) => ReactNode) | undefined;
  jump?: number | undefined;
  actions?: ReactNode | undefined;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onScrub?: ((seconds: number) => void) | undefined;
  onJump?: ((by: number) => void) | undefined;
  onVolumeChange: (level: number) => void;
  onToggleMute: () => void;
  onToggleFullScreen: () => void;
  onToggleRemaining: () => void;
  labels?: Partial<MediaPlayerLabels> | undefined;
  timeLeftLabel?: ((minutes: number) => string) | undefined;
  timeOf?: ((seconds: number) => string) | undefined;
  className?: string | undefined;
};

export type { MediaPlayerControlsProps, MediaPlayerLabels };
