import { useState } from 'react';
import { AnimatedHeight } from '@ValenceUI/AnimatedHeight';
import { Button } from '@ValenceUI/Button';

/**
 * A card that grows and shrinks to what it holds as more of it is shown, easing rather than
 * jumping.
 */
const AnimatedHeightDemo = () => {
  const [isMore, setIsMore] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-lg border border-[var(--surface-line)] bg-[var(--surface-hover)] px-4 py-3">
        <AnimatedHeight>
          <p className="text-sm text-text">A live TV source reads its channels every six hours.</p>
          {isMore ? (
            <p className="pt-2 text-sm text-text-muted">
              Its guide is read with it, and a provider that keeps earlier programmes lists them to
              catch up on. Channels marked for adults are kept from anybody with an age limit.
            </p>
          ) : null}
        </AnimatedHeight>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => {
          setIsMore((was) => !was);
        }}
      >
        {isMore ? 'Show less' : 'Show more'}
      </Button>
    </div>
  );
};

AnimatedHeightDemo.displayName = 'AnimatedHeightDemo';

export { AnimatedHeightDemo };
