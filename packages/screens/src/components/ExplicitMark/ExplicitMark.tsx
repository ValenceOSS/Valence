import { cn } from '@ValenceLabs/core/functions/cn';
import type { ExplicitMarkProps } from './ExplicitMark.types';
import { say } from '@ValenceI18n/say';

/**
 * The small E set beside a song or an album whose tags say it is explicit — the mark people already
 * know from every other music app, so it needs no explaining.
 *
 * @param className - Extra classes for the caller's own layout.
 */
const ExplicitMark = ({ className }: ExplicitMarkProps) => (
  <span
    role="img"
    aria-label={say('screens.explicitMark.explicit')}
    title={say('screens.explicitMark.explicit')}
    className={cn(
      'inline-flex size-4 shrink-0 items-center justify-center rounded-xs bg-muted text-[0.625rem] font-bold leading-none text-surface',
      className,
    )}
  >
    {say('common.e')}
  </span>
);

ExplicitMark.displayName = 'ExplicitMark';

export { ExplicitMark };
