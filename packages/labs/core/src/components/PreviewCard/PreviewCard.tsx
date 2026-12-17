import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';
import { useLayoutEffect, useRef, useState } from 'react';
import { closeMorph } from '@ValenceLabs/core/components/Dropdown/closeMorph';
import { openMorph } from '@ValenceLabs/core/components/Dropdown/openMorph';
import { useSteadyAnchor } from '@ValenceLabs/core/components/Dropdown/useSteadyAnchor';
import type { PreviewCardProps } from './PreviewCard.types';
import { usePreviewCardGroup } from './usePreviewCardGroup';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import './preview-card.css';

/** Shows more about whatever the pointer has stopped on without anything being pressed, after a pause so crossing a row of things doesn't flash a card on each; inside a PreviewCardGroup it hands its detail to the group's one card. */
const PreviewCard = ({
  children,
  detail,
  side = 'top',
  align = 'end',
  list = false,
  media = false,
  defaultOpen = false,
  delay = 400,
  block = false,
  className,
}: PreviewCardProps) => {
  const group = usePreviewCardGroup();
  const [open, setOpen] = useState(defaultOpen);
  const anchor = useRef<HTMLElement | null>(null);
  const steady = useSteadyAnchor(anchor);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const opened = useRef(false);
  useLayoutEffect(() => {
    const tr = anchor.current;
    if (el === null || tr === null) return;
    if (open) {
      if (opened.current) return;
      opened.current = true;
      el.style.setProperty('opacity', '0');
      requestAnimationFrame(() => {
        el.style.removeProperty('opacity');
        if (opened.current) openMorph(el, tr);
      });
      return;
    }
    if (!opened.current) return;
    opened.current = false;
    closeMorph(el, tr);
  }, [open, el]);
  if (group !== null) {
    return (
      <BasePreviewCard.Trigger
        handle={group.handle}
        payload={detail}
        delay={group.delay}
        closeDelay={group.block ? 0 : 300}
        render={<span />}
        className="v-preview-trigger"
        data-block={group.block || undefined}
      >
        {children}
      </BasePreviewCard.Trigger>
    );
  }
  return (
    <BasePreviewCard.Root open={open} onOpenChange={setOpen}>
      <BasePreviewCard.Trigger
        delay={delay}
        closeDelay={block ? 0 : 300}
        render={<span />}
        ref={(node: HTMLElement | null) => {
          anchor.current = node;
        }}
        className="v-preview-trigger"
        data-block={block || undefined}
      >
        {children}
      </BasePreviewCard.Trigger>
      <BasePreviewCard.Portal>
        <BasePreviewCard.Positioner
          anchor={steady}
          className="v-preview-pos"
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
        >
          <BasePreviewCard.Popup
            ref={setEl}
            className={['v-preview', className].filter(Boolean).join(' ')}
            data-list={list || undefined}
            data-media={media || undefined}
          >
            {detail}
          </BasePreviewCard.Popup>
        </BasePreviewCard.Positioner>
      </BasePreviewCard.Portal>
    </BasePreviewCard.Root>
  );
};
PreviewCard.displayName = 'PreviewCard';

export { PreviewCard };
