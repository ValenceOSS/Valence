import { useRef, useState } from "react";
import * as RadixHoverCard from "@radix-ui/react-hover-card";
import { cn } from "@ValenceUI/cn";
import { POPUP_MOTION } from "@ValenceUI/animations/motion";
import { usePortalContainer } from "@ValenceUI/usePortalContainer";
import type { HoverCardProps } from "@ValenceUI/HoverCard.types";

/**
 * Shows more about whatever the pointer has stopped on, without anything being pressed — a
 * description, a cast list, what a figure is measured over. Appears after a pause rather than at
 * once, so crossing a row of things does not flash a card on each of them. A pointer only counts once
 * it has moved over the thing, so one left resting where something else was pressed — a menu item
 * that opened the page this card is on — does not open it by itself.
 *
 * @param children - The thing being hovered.
 * @param detail - What to show about it.
 * @param side - Which side of the thing to appear on.
 * @param align - Which edge of the thing the card lines up with.
 * @param isList - Whether the detail is a list of facts — rows, a heading, a note — laid out as a
 *   menu's options are, rather than words that want room around them.
 * @param openDelayMs - How long the pointer rests before it opens, shorter for a grid scanned
 *   across.
 * @param isBlock - Whether what it hangs from is a block, such as a cell, closing the moment the
 *   pointer moves on to the next.
 * @param className - Extra classes for the caller's own layout.
 */
const HoverCard = ({
  children,
  detail,
  side = "top",
  align = "end",
  isList = false,
  openDelayMs = 700,
  isBlock = false,
  className,
}: HoverCardProps) => {
  const portalContainer = usePortalContainer();
  const [isOpen, setIsOpen] = useState(false);
  const isMeantRef = useRef(false);

  const mean = () => {
    isMeantRef.current = true;
  };

  return (
    <RadixHoverCard.Root
      open={isOpen}
      onOpenChange={(next) => {
        if (!next || isMeantRef.current) {
          setIsOpen(next);
        }
      }}
      openDelay={openDelayMs}
      closeDelay={isBlock ? 0 : 300}
    >
      <RadixHoverCard.Trigger asChild>
        <span
          onPointerMove={mean}
          onFocus={mean}
          className={cn("cursor-default", isBlock ? "block" : "inline-flex items-center gap-2")}
        >
          {children}
        </span>
      </RadixHoverCard.Trigger>

      <RadixHoverCard.Portal
        {...(portalContainer === undefined ? {} : { container: portalContainer })}
      >
        <RadixHoverCard.Content
          side={side}
          align={align}
          sideOffset={8}
          data-slot="hover-card-content"
          className={cn(
            "z-50 valence-menu rounded-lg text-[0.8125rem] text-text outline-none [overflow-wrap:anywhere]",
            isList
              ? "flex w-auto min-w-64 max-w-sm flex-col p-1"
              : "w-72 px-3.5 py-3 leading-relaxed",
            POPUP_MOTION,
            className,
          )}
        >
          {detail}
        </RadixHoverCard.Content>
      </RadixHoverCard.Portal>
    </RadixHoverCard.Root>
  );
};

HoverCard.displayName = "HoverCard";

export { HoverCard };
