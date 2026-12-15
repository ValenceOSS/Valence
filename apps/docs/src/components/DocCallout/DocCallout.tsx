import { Callout } from '@ValenceUI/Callout';
import { cn } from '@ValenceUI/cn';
import type { CalloutProps, CalloutTone } from '@ValenceUI/Callout.types';

const TONE_GROUNDS: Record<CalloutTone, string> = {
  quiet: 'bg-[var(--home-card)]',
  warning: 'bg-[color-mix(in_oklab,var(--color-highlight)_12%,transparent)]',
  danger: 'bg-[color-mix(in_oklab,var(--color-danger)_12%,transparent)]',
};

/**
 * A note or warning set into a page, as ValenceUI's callout on a borderless tinted ground, spaced for
 * reading in the middle of a page with the paragraphs inside it close together.
 *
 * @param props - What the callout says, and how loudly.
 */
const DocCallout = (props: CalloutProps) => (
  <Callout
    {...props}
    className={cn(
      'my-6 rounded-xl border-0 px-5 py-4 text-[0.9375rem] [&_p]:my-1.5 [&_p]:text-[0.9375rem] [&_p]:leading-relaxed [&_p:first-child]:mt-0',
      TONE_GROUNDS[props.tone ?? 'quiet'],
    )}
  />
);

DocCallout.displayName = 'DocCallout';

export { DocCallout };
