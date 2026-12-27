import { Logo } from '@ValenceLabs/core/components/Logo/Logo';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { CSSProperties } from 'react';
import type { StackingMarkProps } from './StackingMark.types';
import './stackingMark.css';

const BANDS = [
  {
    src: '/valence-layers-base.svg',
    after: 0,
    takes: 0.56,
    once: 'motion-safe:animate-[v-stacking-drop_var(--takes)_var(--after)_both]',
    loop: 'motion-safe:animate-[v-stacking-loop-base_3.2s_var(--after)_infinite_both]',
  },
  {
    src: '/valence-layers-middle.svg',
    after: 0.13,
    takes: 0.54,
    once: 'motion-safe:animate-[v-stacking-drop_var(--takes)_var(--after)_both]',
    loop: 'motion-safe:animate-[v-stacking-loop-middle_3.2s_var(--after)_infinite_both]',
  },
  {
    src: '/valence-layers-top.svg',
    after: 0.24,
    takes: 0.52,
    once: 'motion-safe:animate-[v-stacking-drop_var(--takes)_var(--after)_both]',
    loop: 'motion-safe:animate-[v-stacking-loop-top_3.2s_var(--after)_infinite_both]',
  },
] as const;

/**
 * When one layer starts and how long it takes to land, as the variables its animation reads.
 *
 * @param after - How long it waits, in seconds.
 * @param takes - How long it takes to land, in seconds.
 * @returns The layer's style.
 */
const timing = (after: number, takes: number): CSSProperties & Record<`--${string}`, string> => ({
  '--after': `${after.toString()}s`,
  '--takes': `${takes.toString()}s`,
});

/**
 * Valence's mark built the way the brand moves: the base, then the middle, then the top layer
 * dropping in and settling onto the stack with a little give, once, or over and over, with the
 * stack leaving between turns the way it came in played backwards. Whoever asked for less motion
 * sees the mark already stacked.
 *
 * @param isLooping - Whether it stacks, holds and lifts away again for ever, for a screen that waits.
 * @param isCurrentColour - Whether it takes the colour of the text around it rather than the ink.
 * @param delay - How long to wait before the first layer drops, in seconds.
 * @param label - What it is, for anybody who cannot see it; omit where a name sits beside it.
 * @param className - How large it is and where it sits.
 */
const StackingMark = ({
  isLooping = false,
  isCurrentColour = false,
  delay = 0,
  label,
  className,
}: StackingMarkProps) => (
  <span
    {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    style={{ aspectRatio: (140 / 132).toString() }}
    className={cn('relative inline-block shrink-0', className)}
  >
    {BANDS.map((band) => (
      <span
        key={band.src}
        style={timing(delay + band.after, band.takes)}
        className={cn('absolute inset-0 origin-bottom', isLooping ? band.loop : band.once)}
      >
        <Logo
          src={band.src}
          isSolid={!isCurrentColour}
          isCurrentColour={isCurrentColour}
          className="absolute inset-0 h-full"
        />
      </span>
    ))}
  </span>
);

StackingMark.displayName = 'StackingMark';

export { StackingMark };
