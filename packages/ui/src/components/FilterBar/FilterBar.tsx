import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown as ChevronDownIcon, ListFilter as ListFilterIcon } from "@keyline-icons/react";
import { Badge } from "@ValenceUI/Badge";
import { FilterSplit } from "@ValenceUI/FilterSplit";
import { Icon } from "@ValenceUI/Icon";
import { OptionMenu } from "@ValenceUI/OptionMenu";
import { cn } from "@ValenceUI/cn";
import { JOINED_LOOKS } from "@ValenceUI/tokens/joinedLooks";
import { filterMenuGroupOf } from "@ValenceUI/filterMenuGroupOf";
import type { FilterBarMenu, FilterBarProps } from "@ValenceUI/FilterBar.types";
import { t } from "@ValenceI18n/t";

const ROOM_TO_SPARE_PX = 48;

/**
 * Draws the choices that sit beside the filters, such as how to sort, each its own joined choice.
 *
 * @param menus - The choices.
 * @returns Them, one after another.
 */
const drawMenus = (menus: readonly FilterBarMenu[]) =>
  menus.map((menu) => (
    <div key={menu.label} className={cn(JOINED_LOOKS.track, "shrink-0")}>
      <OptionMenu
        label={menu.label}
        align="end"
        triggerShape="segment"
        trigger={menu.trigger}
        groups={menu.groups}
      />
    </div>
  ));

/**
 * Filters as a row of joined choices, with the choices that sit beside them — how to sort, which to
 * show — at its end, where the row fits; and otherwise all of it as one choice that lists every kind
 * and opens each in turn, unfolding again only once there is room to spare. Folded, it never gives
 * up the room its one choice needs, so whatever sits beside it moves on rather than over it.
 *
 * @param label - What is being filtered, read out to anybody who cannot see the row.
 * @param groups - The kinds of filter, each with its choices.
 * @param selected - Every choice in force, across every kind.
 * @param onChange - Told every choice in force once one changes.
 * @param menus - The choices that sit beside the filters, folded in with them where there is no
 *   room.
 * @param className - Where it sits.
 */
const FilterBar = ({
  label,
  groups,
  selected,
  onChange,
  menus = [],
  className,
}: FilterBarProps) => {
  const room = useRef<HTMLDivElement>(null);
  const whole = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);

  useLayoutEffect(() => {
    const roomFor = room.current;
    const row = whole.current;

    if (roomFor === null || row === null || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const measure = () => {
      setFits((was) =>
        was
          ? row.scrollWidth <= roomFor.clientWidth
          : row.scrollWidth + ROOM_TO_SPARE_PX <= roomFor.clientWidth,
      );
    };
    const watcher = new ResizeObserver(measure);

    watcher.observe(roomFor);
    watcher.observe(row);
    measure();

    return () => {
      watcher.disconnect();
    };
  }, []);

  const filters =
    groups.length === 0 ? null : (
      <FilterSplit label={label} groups={groups} selected={selected} onChange={onChange} />
    );

  return (
    <div
      ref={room}
      className={cn("relative flex min-w-0 items-center gap-3", className, fits ? "" : "min-w-fit")}
    >
      <div aria-hidden inert className="pointer-events-none absolute inset-0 overflow-hidden">
        <div ref={whole} className="invisible flex w-max items-center gap-3">
          {filters}
          <span />
          {drawMenus(menus)}
        </div>
      </div>

      {fits ? (
        <>
          {filters}
          <span className="flex-1" />
          {drawMenus(menus)}
        </>
      ) : (
        <div role="group" aria-label={label} className={JOINED_LOOKS.track}>
          <OptionMenu
            label={label}
            triggerShape="segment"
            align="start"
            drillsIn
            groups={[
              ...groups.map((group) => filterMenuGroupOf(group, selected, onChange)),
              ...menus.flatMap((menu) => menu.groups),
            ]}
            trigger={
              <>
                <Icon of={ListFilterIcon} size={16} />
                <span className="whitespace-nowrap">
                  {menus.length === 0 ? t("common.filters") : t("ui.filterBar.filterAndSort")}
                </span>
                {selected.size === 0 ? null : (
                  <Badge tone="bright" size="tally">
                    {selected.size}
                  </Badge>
                )}
                <Icon of={ChevronDownIcon} size={14} tone="muted" className="shrink-0" />
              </>
            }
          />
        </div>
      )}
    </div>
  );
};

FilterBar.displayName = "FilterBar";

export { FilterBar };
