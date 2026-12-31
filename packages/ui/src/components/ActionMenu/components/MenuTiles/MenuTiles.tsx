import * as RadixMenu from "@radix-ui/react-dropdown-menu";
import { useState } from "react";
import { cn } from "@ValenceUI/cn";
import { PageDots } from "@ValenceUI/PageDots";
import { usePagedScroller } from "@ValenceUI/usePagedScroller";
import { tileColumnsFor } from "@ValenceUI/tileColumnsFor";
import { tileScale } from "@ValenceUI/tileScale";
import type { CSSProperties } from "react";
import type { MenuTilesProps } from "@ValenceUI/MenuTiles.types";

/**
 * A menu's group drawn as tiles, a face over a name, side by side across the menu's whole width,
 * each read out name first and then whatever its face is marked with.
 * Four are in view at most; beyond that the row scrolls sideways a page at a time, with a dot for
 * each page under it as a shelf has. The face in force stands a little larger, and one pointed at
 * or moved to takes that over, handing it back once nothing is.
 *
 * @param items - The tiles, each one item of the menu.
 * @param onLeaveRows - Told when the pointer or focus comes onto the tiles, so the highlight that
 *   slides between the menu's rows lets go.
 * @param className - Extra classes for where it sits in the menu.
 */
const MenuTiles = ({ items, onLeaveRows, className }: MenuTilesProps) => {
  const [pointedAt, setPointedAt] = useState<number | null>(null);
  const current = items.findIndex((item) => item.isCurrent === true);
  const lit = pointedAt ?? (current === -1 ? null : current);
  const width = `${String(100 / tileColumnsFor(items.length))}%`;
  const { trackRef, pages, measure, scrollTo } = usePagedScroller<HTMLDivElement>(items.length);

  return (
    <div
      onPointerMove={onLeaveRows}
      onFocusCapture={onLeaveRows}
      onPointerLeave={() => {
        setPointedAt(null);
      }}
      onBlur={(event) => {
        if (
          !(
            event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)
          )
        ) {
          setPointedAt(null);
        }
      }}
      className={cn(
        "relative isolate flex flex-col bg-[var(--tiles-ground)] [contain:inline-size]",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 [background-size:6px_6px] [mask-image:linear-gradient(to_bottom,black,transparent)]",
          "[background-image:radial-gradient(circle,var(--tiles-grain)_0.8px,transparent_1.3px)]",
        )}
      />

      <div
        ref={trackRef}
        onScroll={measure}
        className="valence-rail flex snap-x snap-mandatory overflow-x-auto scroll-smooth py-1.5"
      >
        {items.map((item, position) => {
          const grown: CSSProperties = { scale: String(tileScale(position, lit)) };

          return (
            <RadixMenu.Item
              key={item.id}
              disabled={item.isDisabled ?? false}
              {...(item.isCurrent === true ? { "aria-current": "true" as const } : {})}
              onPointerEnter={() => {
                setPointedAt(position);
              }}
              onFocus={() => {
                setPointedAt(position);
              }}
              onSelect={(event) => {
                if (item.keepsOpen === true) {
                  event.preventDefault();
                }

                item.onChoose();
              }}
              style={{ width }}
              className={cn(
                "group/tile relative isolate flex min-w-0 flex-none snap-start cursor-pointer flex-col-reverse items-center gap-2 px-2 py-2 outline-none",
                position === lit ? "text-text" : "text-text-muted",
                "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40",
              )}
            >
              <span className="w-full truncate pb-px text-center text-[0.8125rem] leading-none font-medium">
                {item.label}
              </span>
              <span
                data-testid="menu-tile-face"
                style={grown}
                className={cn(
                  "flex size-11 items-center justify-center rounded-full p-[3px]",
                  "transition-[scale,background-color] duration-200 ease-[var(--ease-out)] still:transition-none",
                  position === lit ? "bg-on-scrim" : "bg-on-scrim/15",
                )}
              >
                {item.icon}
              </span>
            </RadixMenu.Item>
          );
        })}
      </div>

      <PageDots
        count={pages.count}
        selectedIndex={pages.at}
        onSelect={scrollTo}
        className="-mt-1.5 justify-center pb-0.5"
      />
    </div>
  );
};

MenuTiles.displayName = "MenuTiles";

export { MenuTiles };
