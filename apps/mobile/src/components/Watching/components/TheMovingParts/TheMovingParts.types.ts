import type { VideoPlayer } from 'expo-video';
import type { MediaSegment } from '@ValenceClient/playback/fetchSegments';
import type { SubtitleCue } from '@ValenceClient/playback/fetchSubtitleCues';
import type { CaptionStyle } from '@ValenceClient/playback/captionStyle';
import type { TheControlsProps } from '@ValenceMobile/components/Watching/components/TheControls/TheControls.types';
import type { ABox } from '@ValenceMobile/components/Watching/howBigToDrawIt';
import type { AFrame } from '@ValenceMobile/components/Watching/fittedTo';
import type { PartyPlayback } from '@ValenceClient/party/PartyPlayback';

type TheMovingPartsProps = {
  player: VideoPlayer;
  segments: MediaSegment[];
  cues: readonly SubtitleCue[];
  subtitleOffset: number;
  captionStyle: CaptionStyle;
  frame: AFrame | null;
  screen: ABox;
  areControlsDrawn: boolean;
  onMoveTo: (seconds: number) => void;
  next: {
    isCounting: boolean;
    isHeldAtTheEnd: boolean;
    runsFor: number;
    onPlay: () => void;
  } | null;
  castAt?: number | null;
  intros: {
    mediaId: string;
    opensAt: number;
    isOn: boolean;
    party: Pick<PartyPlayback, 'isHost'> | undefined;
  };
  controls: Omit<TheControlsProps, 'at' | 'runsFor' | 'buffered' | 'onSeek' | 'segments'>;
};

export type { TheMovingPartsProps };
