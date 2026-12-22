import type { Trickplay } from '@ValenceClient/playback/fetchTrickplay';
import type { Moment } from '@ValenceClient/playback/onScreenAt';
import type { MediaSegment } from '@ValenceContracts/schemas/MediaSegment';
import type { VideoChapter } from '@ValenceContracts/schemas/VideoChapter';

type PlayerControlsProps = {
  title: string;
  year: number | null;
  rating: { certification: string; region: string } | null;
  subtitle: string | null;
  position: number;
  duration: number;
  isPlaying: boolean;
  scrubAt: number | null;
  trickplay: Trickplay | null;
  segments?: readonly MediaSegment[];
  chapters?: readonly VideoChapter[];
  onToggle: () => void;
  onSeekBy: (seconds: number) => void;
  onScrubFocus: () => void;
  onScrubBlur: () => void;
  onScrubPress: () => void;
  onSettings: () => void;
  onScreen?: { now: Moment; isPausedOnIt: boolean; onOpen: () => void } | null;
  onNext: (() => void) | null;
  shuffle?: { isOn: boolean; onToggle: () => void } | null;
  onTouched: () => void;
  screenTimeNote?: string | null;
};

export type { PlayerControlsProps };
