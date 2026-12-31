import { useRef, useState } from "react";
import { useGlide } from "@ValenceLabs/core/components/Sidebar/useGlide";
import type { SlidingListProps } from "@ValenceScreens/components/SlidingList/SlidingList.types";

/**
 * A list of rows inside a dialog's panel — episodes, chapters — with one highlight that glides from
 * row to row under the pointer, as a menu's does, rather than each row lighting on its own. Rows are
 * parted by a hairline that spans exactly as wide as the highlight, so the highlight sits flush with
 * the lines around it, and their content lines up with the panel's heading.
 *
 * @param items - What to list, in order.
 * @param keyOf - What tells each item apart.
 * @param renderItem - Draws one row.
 * @param label - What the list is, for somebody who cannot see it.
 */
const SlidingList = <Item,>({ items, keyOf, renderItem, label }: SlidingListProps<Item>) => {
  const list = useRef<HTMLUListElement>(null);
  const [lit, setLit] = useState<string | null>(null);
  const { mark } = useGlide(list, lit ?? "");

  return (
    <ul
      ref={list}
      {...(label === undefined ? {} : { "aria-label": label })}
      className="relative -mx-2 flex flex-col"
      onPointerMove={(event) => {
        const item =
          event.target instanceof Element ? event.target.closest("[data-highlight]") : null;

        setLit(item?.getAttribute("data-highlight") ?? null);
      }}
      onPointerLeave={() => {
        setLit(null);
      }}
    >
      {items.map((item) => {
        const key = keyOf(item);

        return (
          <li
            key={key}
            data-highlight={key}
            className="relative px-2 [&+&]:before:absolute [&+&]:before:inset-x-0 [&+&]:before:top-0 [&+&]:before:h-px [&+&]:before:bg-border"
          >
            {lit === key ? (
              <span
                ref={mark}
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[calc(20px*var(--round))] bg-wash transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none"
              />
            ) : null}
            <div className="relative">{renderItem(item)}</div>
          </li>
        );
      })}
    </ul>
  );
};

SlidingList.displayName = "SlidingList";

export { SlidingList };
