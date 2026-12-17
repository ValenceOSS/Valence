import { Button } from '@ValenceLabs/core/components/Button/Button';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReadMoreProps } from '@ValenceLabs/core/components/Collapsible/Collapsible.types';
import '@ValenceLabs/core/components/Collapsible/collapsible.css';

/** A passage cut to a few lines, offering the rest only where there's measurably more, and easing open and shut. */
const ReadMore = ({
  children,
  lines = 4,
  moreLabel = 'Read more',
  lessLabel = 'Show less',
  className,
}: ReadMoreProps) => {
  const text = useRef<HTMLDivElement>(null);
  const passage = useId();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const box = text.current;
    if (box === null) return undefined;
    box.style.setProperty('--lines', String(lines));
    const measure = () => {
      box.style.setProperty('--full', `${box.scrollHeight}px`);
      if (!box.hasAttribute('data-open')) setMore(box.scrollHeight > box.clientHeight + 1);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [lines]);
  return (
    <div className={['v-readmore', className].filter(Boolean).join(' ')}>
      <div
        ref={text}
        id={passage}
        className="v-readmore-text"
        data-open={open ? '' : undefined}
        data-cut={more && !open ? '' : undefined}
      >
        {children}
      </div>
      {more ? (
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          className="v-readmore-toggle"
          aria-expanded={open}
          aria-controls={passage}
          onClick={() => setOpen((now) => !now)}
        >
          {open ? lessLabel : moreLabel}
        </Button>
      ) : null}
    </div>
  );
};
ReadMore.displayName = 'ReadMore';

export { ReadMore };
