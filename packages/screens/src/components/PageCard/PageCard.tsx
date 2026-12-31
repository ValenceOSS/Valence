import { useRef } from "react";
import { Rise } from "@ValenceLabs/core/components/Rise/Rise";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { useWheelInto } from "@ValenceScreens/navigation/useWheelInto";
import type { PageCardProps } from "@ValenceScreens/components/PageCard/PageCard.types";

/**
 * A section drawn as one card rising from the foot of the window, in the frame the search sheet
 * stands in: a raised heading that stays put, and beneath it the page itself, which scrolls inside
 * the card and fades under the heading. A wheel anywhere on the page scrolls it, so it reads as one
 * page however the pointer lies. The card stops short of the player bar where one is showing.
 *
 * The page's own lane is set on the card, so rails inside run to its edges and everything else
 * steps in by the same amount.
 *
 * @param header - What stays at the top: the page's title and whatever narrows or acts on it.
 * @param children - The page.
 */
const PageCard = ({ header, children }: PageCardProps) => {
  const holder = useRef<HTMLDivElement>(null);

  useWheelInto(holder);

  return (
    <div
      ref={holder}
      className="flex h-[calc(100%-var(--music-bar-room,0px))] min-h-[28rem] flex-col pt-2 sm:pt-3"
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[calc(var(--r)+5px)] border border-b-0 border-border bg-(--color-panel-card) p-1 pb-0 [--r:calc(48px*var(--round))] [box-shadow:var(--dialog-shadow)]">
        <div className="relative isolate flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-(--r) bg-raised [--rail-lane:1rem] sm:[--rail-lane:1.5rem]">
          <Rise className="relative z-10 flex shrink-0 flex-col gap-4 border-b border-line bg-raised px-(--rail-lane) py-6 shadow-(--shadow-raise)">
            <header className="contents">{header}</header>
          </Rise>

          <ScrollArea className="flex-1">
            <div className="flex flex-col gap-6 pt-5 pb-8">{children}</div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
};

PageCard.displayName = "PageCard";

export { PageCard };
