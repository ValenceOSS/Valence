import { useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { Badge } from '@ValenceUI/Badge';
import { InfoRow } from '@ValenceUI/InfoRow';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { useStepCycle } from '@ValenceLanding/components/HomePage/useStepCycle';
import { SwappingValue } from './components/SwappingValue/SwappingValue';

const SCREENS = [
  {
    id: 'phone',
    label: 'Phone',
    video: '1080p · SDR',
    audio: 'Stereo',
    plays: { label: 'Direct play', tone: 'success' },
  },
  {
    id: 'tv',
    label: 'TV',
    video: '4K · HDR10',
    audio: 'Dolby Atmos',
    plays: { label: 'Direct play', tone: 'success' },
  },
  {
    id: 'browser',
    label: 'Browser',
    video: '1080p from 4K',
    audio: 'Stereo',
    plays: { label: 'Converting', tone: 'busy' },
  },
] as const;

const SCREEN_STAYS_MS = 2600;

/**
 * The same episode picked up on three screens in turn, drawn with Valence's own controls: the
 * screen chosen above, and beneath it what that screen is sent and whether it plays the file as it
 * is.
 */
const ScreensVisual = () => {
  const isStill = useReducedMotionConfig() === true;
  const [isHeld, setIsHeld] = useState(false);
  const { active, select } = useStepCycle(SCREENS.length, SCREEN_STAYS_MS, !isStill && !isHeld);
  const screen = SCREENS[active] ?? SCREENS[0];

  return (
    <div
      className="flex w-72 flex-col gap-3"
      onPointerEnter={() => {
        setIsHeld(true);
      }}
      onPointerLeave={() => {
        setIsHeld(false);
      }}
    >
      <SegmentedRow
        label="Watching on"
        size="sm"
        fills
        items={SCREENS.map(({ id, label }) => ({ id, label }))}
        value={screen.id}
        onSelect={(id) => {
          select(SCREENS.findIndex((each) => each.id === id));
        }}
      />
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--surface-line)] bg-[var(--frame-panel)] p-4">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-text">Ember</span>
          <span className="text-xs text-text-muted">S01E03 · Second Light</span>
        </span>
        <div className="flex flex-col gap-2 text-xs">
          <InfoRow label="Video">
            <SwappingValue id={screen.video}>{screen.video}</SwappingValue>
          </InfoRow>
          <InfoRow label="Audio">
            <SwappingValue id={screen.audio}>{screen.audio}</SwappingValue>
          </InfoRow>
          <InfoRow label="Plays as">
            <SwappingValue id={screen.plays.label}>
              <Badge size="sm" tone={screen.plays.tone}>
                {screen.plays.label}
              </Badge>
            </SwappingValue>
          </InfoRow>
        </div>
      </div>
    </div>
  );
};

ScreensVisual.displayName = 'ScreensVisual';

export { ScreensVisual };
