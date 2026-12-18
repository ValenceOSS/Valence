import { cn } from '@ValenceLabs/core/functions/cn';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReadMoreProps } from '@ValenceLabs/core/components/Collapsible/Collapsible.types';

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
    <div
      className={cn(
        'grid justify-items-start gap-1.5 font-sans [&>:where(.v-readmore-toggle)]:m-0 [&>:where(.v-readmore-toggle)]:cursor-pointer [&>:where(.v-readmore-toggle)]:[background:none] [&>:where(.v-readmore-toggle)]:underline [&>:where(.v-readmore-toggle)]:decoration-[color:color-mix(in_oklab,currentColor_35%,transparent)] [&>:where(.v-readmore-toggle)]:underline-offset-3 [&>.v-readmore-toggle.v-btn]:h-auto [&>.v-readmore-toggle.v-btn]:rounded-[4px] [&>.v-readmore-toggle.v-btn]:[padding:2px_0] [&>.v-readmore-toggle.v-btn]:[border:0] [&>.v-readmore-toggle.v-btn]:text-text [&>.v-readmore-toggle.v-btn]:[font-family:inherit] [&>.v-readmore-toggle.v-btn]:[font-style:inherit] [&>.v-readmore-toggle.v-btn]:[font-variant:inherit] [&>.v-readmore-toggle.v-btn]:[font-stretch:inherit] [&>.v-readmore-toggle.v-btn]:[line-height:inherit] [&>.v-readmore-toggle.v-btn]:text-[13px] [&>.v-readmore-toggle.v-btn]:font-medium [&>.v-readmore-toggle:focus-visible]:[outline:2px_solid_var(--color-ring)] [&>.v-readmore-toggle:focus-visible]:outline-offset-2',
        className,
      )}
    >
      <div
        ref={text}
        id={passage}
        className="max-h-[calc(var(--lines)*1lh)] overflow-hidden [--lines:4] [transition:max-height_0.32s_cubic-bezier(0.77,0,0.175,1)] data-open:max-h-(--full) data-cut:[mask-image:linear-gradient(to_bottom,var(--color-black)_calc(100%_-_1lh),transparent)] motion-reduce:[transition:none] [&>p]:m-0 [&>p+p]:mt-[0.75em]"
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
