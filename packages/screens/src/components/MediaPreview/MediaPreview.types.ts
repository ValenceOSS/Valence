import type { ReactNode } from 'react';
import type { MoodLight } from '@ValenceLabs/core/components/MoodBackground/MoodBackground.types';
type PreviewAbsence = 'pending' | 'absent' | null;

type MediaPreviewProps = {
  mediaId: string;
  fills?: boolean;
  settleMilliseconds?: number;
  backdropUrl: string | null;
  startFraction?: number;
  durationSeconds: number;
  hasSound?: boolean;
  controlsAtTop?: boolean;
  isHeld?: boolean;
  hasClip?: boolean;
  restsOnPause?: boolean;
  repeats?: boolean;
  onEnded?: () => void;
  onPlayingChange?: (isPlaying: boolean) => void;
  onPalette?: (lights: MoodLight[]) => void;
  actions?: ReactNode;
  closing?: ReactNode;
  leavesTheTopLeft?: boolean;
  isRoomy?: boolean;
};

export type { MediaPreviewProps, PreviewAbsence };
