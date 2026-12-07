import { RevealItem } from '@ValenceUI/RevealItem';
import { PartyVisual } from './components/PartyVisual/PartyVisual';
import { ScreensVisual } from './components/ScreensVisual/ScreensVisual';
import { ServerVisual } from './components/ServerVisual/ServerVisual';
import type { FeatureHighlightProps } from './FeatureHighlight.types';

const VISUALS = {
  screens: <ScreensVisual />,
  party: <PartyVisual />,
  server: <ServerVisual />,
} as const;

/**
 * One of the few things the home page says Valence does: Valence's own components at work on a
 * plain panel, then its number, its name and two lines about it.
 *
 * @param highlight - What it is, a line about it and which piece of the product shows it.
 * @param number - Where it comes among the others.
 */
const FeatureHighlight = ({ highlight, number }: FeatureHighlightProps) => (
  <RevealItem
    index={number - 1}
    className="flex list-none flex-col rounded-[1.75rem] border border-[var(--surface-line)] bg-[var(--frame-panel)] p-3"
  >
    <div className="relative isolate h-72 overflow-hidden rounded-[1.25rem] bg-[var(--frame-card)]">
      <div className="absolute inset-0 flex items-center justify-center p-4">
        {VISUALS[highlight.visual]}
      </div>
    </div>

    <div className="flex flex-col gap-3 px-3 pb-4 pt-6">
      <span className="text-sm tabular-nums text-text-muted">
        {number.toString().padStart(2, '0')}
      </span>
      <h3 className="text-xl font-semibold tracking-[-0.01em] text-text">{highlight.title}</h3>
      <p className="text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
        {highlight.detail}
      </p>
    </div>
  </RevealItem>
);

FeatureHighlight.displayName = 'FeatureHighlight';

export { FeatureHighlight };
