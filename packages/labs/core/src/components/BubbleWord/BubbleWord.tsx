import { cn } from '@ValenceLabs/core/functions/cn';
import type { BubbleWordProps } from '@ValenceLabs/core/components/BubbleWord/BubbleWord.types';
import '@ValenceLabs/core/components/BubbleWord/bubbleWord.css';

const STAGGER_SECONDS = 0.03;

const STARTS_AFTER_SECONDS = 0.15;

/**
 * One word of a headline whose letters bubble up into place one after another once asked to show,
 * kept whole on its line, its letters hidden from assistive technology for the headline to name.
 *
 * @param word - The word to draw.
 * @param from - How many letters of the headline come before it, so its letters follow theirs.
 * @param isShown - Whether its letters have bubbled in.
 */
const BubbleWord = ({ word, from, isShown }: BubbleWordProps) => (
  <span aria-hidden className="inline-block whitespace-nowrap">
    {[...word].map((letter, at) => (
      <span
        // oxlint-disable-next-line react/no-array-index-key -- A letter's place in a fixed word is what it is.
        key={at}
        style={{
          animationDelay: `${(STARTS_AFTER_SECONDS + (from + at) * STAGGER_SECONDS).toString()}s`,
        }}
        className={cn(
          'inline-block origin-bottom',
          isShown
            ? 'animate-[v-letter-bubble_0.5s_var(--ease-bounce)_both] motion-reduce:animate-[v-letter-fade_0.2s_ease-out_both]'
            : 'opacity-0',
        )}
      >
        {letter}
      </span>
    ))}
  </span>
);

BubbleWord.displayName = 'BubbleWord';

export { BubbleWord };
