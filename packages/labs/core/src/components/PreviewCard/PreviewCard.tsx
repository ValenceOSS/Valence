import { PreviewCard as BasePreviewCard } from "@base-ui/react/preview-card";
import { useLayoutEffect, useRef, useState } from "react";
import { closeMorph } from "@ValenceLabs/core/animations/closeMorph";
import { openMorph } from "@ValenceLabs/core/animations/openMorph";
import { useSteadyAnchor } from "@ValenceLabs/core/components/Dropdown/useSteadyAnchor";
import type { PreviewCardProps } from "@ValenceLabs/core/components/PreviewCard/PreviewCard.types";
import { usePreviewCardGroup } from "@ValenceLabs/core/components/PreviewCard/usePreviewCardGroup";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { dropdownPositionerStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles";
import { previewCardStyles } from "@ValenceLabs/core/components/PreviewCard/previewCardStyles";
import { cn } from "@ValenceLabs/core/functions/cn";

/** Shows more about whatever the pointer has stopped on without anything being pressed, after a pause so crossing a row of things doesn't flash a card on each; inside a PreviewCardGroup it hands its detail to the group's one card. */
const PreviewCard = ({
  children,
  detail,
  side = "top",
  align = "end",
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
      el.style.setProperty("opacity", "0");
      requestAnimationFrame(() => {
        el.style.removeProperty("opacity");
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
        className="inline-flex cursor-default items-center gap-2 data-block:block"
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
        className="inline-flex cursor-default items-center gap-2 data-block:block"
        data-block={block || undefined}
      >
        {children}
      </BasePreviewCard.Trigger>
      <BasePreviewCard.Portal>
        <BasePreviewCard.Positioner
          anchor={steady}
          className={dropdownPositionerStyles()}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
        >
          <BasePreviewCard.Popup
            ref={setEl}
            className={cn(
              previewCardStyles({ look: list ? "list" : media ? "media" : "plain" }),
              className,
            )}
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
PreviewCard.displayName = "PreviewCard";

export { PreviewCard };
