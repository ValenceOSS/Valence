import { useEffect, useRef, useState } from "react";
import { useReducedMotionConfig } from "motion/react";
import { riseDelay } from "@ValenceUI/animations/riseDelay";
import { SidebarToggle } from "@ValenceUI/SidebarToggle";
import { SidebarGroup } from "@ValenceUI/SidebarGroup";
import { cn } from "@ValenceUI/cn";
import { scrollDeltaToReveal } from "@ValenceUI/scrollDeltaToReveal";
import type { SidebarProps } from "@ValenceUI/Sidebar.types";
import { t } from "@ValenceI18n/t";

const REVEAL_MARGIN = 56;

const FADE = 48;

/**
 * The one column of destinations standing against the left edge of a full page — an admin area, an
 * account — grouped and foldable rather than a flat list, and reducible to icons for a page that
 * wants the width back. This is the sidebar the dialogs it replaces never had: those switched
 * sections with a row of tabs across the top, which is not a shape that scales to eleven of them.
 *
 * The highlight travels between destinations rather than jumping between them, the same way it does
 * in the bar across the top of the browsing pages — one name for the mark shared across every group,
 * so moving the pointer from one group into the next still reads as one thing sliding rather than two
 * marks taking turns.
 *
 * Choosing a destination, or arriving at one from somewhere else in the page, brings its name into
 * view by scrolling the list smoothly to it, rather than leaving the current one somewhere below the
 * fold or snapping there.
 *
 * Closes flush rather than to a rail of icons: a destination nobody can read the name of is not
 * worth the width it still spends, so the toggle takes the whole thing away and a trigger of the
 * host page's own brings it back — the same shape a drawer on a narrow screen already needs.
 *
 * @param label - What the sidebar is for, read out to anybody who cannot see it.
 * @param brand - The mark at the top, usually a link back out of this area entirely.
 * @param groups - The destinations, in groups.
 * @param value - Which destination is current.
 * @param onSelect - Told which destination was chosen.
 * @param isCollapsed - Whether the sidebar is closed.
 * @param onCollapsedChange - Told when the close toggle is pressed.
 * @param onGroupOpenChange - Told when a group with an id is opened or folded, so the caller can
 *   remember it.
 * @param areGroupsFoldable - Whether labelled groups fold, or are cards of rows under small
 *   headings, as the phone groups its settings.
 * @param footer - What sits pinned below every group — sign out, a theme choice, an account face.
 * @param lead - What sits under the brand, above every group, such as a way to search.
 * @param variant - Whether it stands flush against the page's own edge, or floats a step in from
 *   every edge with a border and a shadow of its own.
 * @param risesIn - Whether its parts rise into place one after another as the dialog holding it
 *   opens, from the head down to the footer.
 * @param className - Extra classes for the caller's own layout.
 */
const Sidebar = ({
  label,
  brand,
  groups,
  value,
  onSelect,
  isCollapsed = false,
  collapsedVariant = "hidden",
  onCollapsedChange,
  onGroupOpenChange,
  areGroupsFoldable = true,
  footer,
  lead,
  variant = "flush",
  risesIn = false,
  className,
}: SidebarProps) => {
  const [pointedAt, setPointedAt] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const chosenHere = useRef<string | null>(null);
  const prefersReducedMotion = useReducedMotionConfig();
  const markGroup = `sidebar-mark-${label}`;
  const isFloating = variant === "floating";
  const isRail = isCollapsed && collapsedVariant === "rail";
  const [hidden, setHidden] = useState({ isAbove: false, isBelow: false });
  const risingAt = (step: number) => (risesIn ? { style: riseDelay(step) } : {});

  const measure = () => {
    const list = scroller.current;

    if (list === null) {
      return;
    }

    const next = {
      isAbove: list.scrollTop > 1,
      isBelow: list.scrollTop + list.clientHeight < list.scrollHeight - 1,
    };

    setHidden((before) =>
      before.isAbove === next.isAbove && before.isBelow === next.isBelow ? before : next,
    );
  };

  useEffect(() => {
    const list = scroller.current;

    if (list === null || typeof ResizeObserver === "undefined") {
      return;
    }

    const watcher = new ResizeObserver(measure);

    watcher.observe(list);

    for (const child of list.children) {
      watcher.observe(child);
    }

    return () => {
      watcher.disconnect();
    };
  }, [groups]);

  useEffect(() => {
    const list = scroller.current;

    if (chosenHere.current === value) {
      chosenHere.current = null;

      return;
    }

    if (list === null || list.clientHeight === 0) {
      return;
    }

    const current = list.querySelector('[aria-current="page"]');

    if (current === null) {
      return;
    }

    const delta = scrollDeltaToReveal(
      list.getBoundingClientRect(),
      current.getBoundingClientRect(),
      REVEAL_MARGIN,
    );

    if (delta !== 0) {
      list.scrollBy({ top: delta, behavior: prefersReducedMotion === true ? "auto" : "smooth" });
    }
  }, [value, prefersReducedMotion]);

  return (
    <nav
      aria-label={label}
      aria-hidden={isCollapsed && !isRail}
      className={cn(
        "flex flex-col overflow-clip py-3",
        "transition-[width,margin] duration-200 ease-out in-data-resizing:transition-none",
        isFloating ? "self-stretch" : "h-full",
        isRail
          ? isFloating
            ? "my-6 ms-6 w-16 rounded-2xl border border-[var(--surface-line)] shadow-[var(--shadow-lifted)]"
            : "w-16"
          : isCollapsed
            ? "m-0 w-0"
            : isFloating
              ? "my-6 ms-6 w-[var(--panel-width,15rem)] rounded-2xl border border-[var(--surface-line)] shadow-[var(--shadow-lifted)]"
              : "w-[var(--panel-width,15rem)]",
        className,
      )}
    >
      {brand === undefined && onCollapsedChange === undefined ? null : (
        <div
          className={cn(
            "flex h-10 shrink-0 items-center justify-between gap-2",
            isRail ? "w-16 px-3" : "w-[var(--panel-width,15rem)] px-4",
          )}
        >
          {brand === undefined || (isRail && onCollapsedChange !== undefined) ? null : (
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">{brand}</div>
          )}

          {onCollapsedChange === undefined ? null : (
            <SidebarToggle
              isOpen={!isRail}
              label={isRail ? t("common.openTheSidebar") : t("common.closeTheSidebar")}
              onToggle={() => {
                onCollapsedChange(!isRail);
              }}
            />
          )}
        </div>
      )}

      {lead === undefined ? null : (
        <div
          {...risingAt(0)}
          className={cn(
            "shrink-0 pt-4",
            isRail ? "flex w-16 justify-center" : "w-[var(--panel-width,15rem)] px-3",
            risesIn && "valence-rise",
          )}
        >
          {lead}
        </div>
      )}

      <div
        ref={scroller}
        onScroll={measure}
        {...(hidden.isAbove ? { "data-more-above": "" } : {})}
        {...(hidden.isBelow ? { "data-more-below": "" } : {})}
        style={{
          maskImage: `linear-gradient(to bottom, ${hidden.isAbove ? "transparent" : "black"} 0, black ${(hidden.isAbove ? FADE / 2 : 0).toString()}px, black calc(100% - ${(hidden.isBelow ? FADE : 0).toString()}px), ${hidden.isBelow ? "transparent" : "black"} 100%)`,
        }}
        onPointerLeave={() => {
          setPointedAt(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setPointedAt(null);
          }
        }}
        className={cn(
          "valence-rail flex min-h-0 flex-1 flex-col overflow-y-auto pt-5",
          isRail ? "w-16 items-center gap-2 px-3" : "w-[var(--panel-width,15rem)] gap-5 px-3",
        )}
      >
        {groups.map((group, index) => (
          <SidebarGroup
            {...risingAt(index + 1)}
            {...(risesIn ? { className: "valence-rise" } : {})}
            key={group.id ?? group.label ?? `group-${index.toString()}`}
            {...(group.label === undefined ? {} : { label: group.label })}
            {...(group.count === undefined ? {} : { count: group.count })}
            {...(group.isOpen === undefined ? {} : { isOpen: group.isOpen })}
            {...(onGroupOpenChange === undefined
              ? {}
              : {
                  onOpenChange: (next: boolean) => {
                    if (group.id !== undefined) {
                      onGroupOpenChange(group.id, next);
                    }
                  },
                })}
            isFoldable={areGroupsFoldable}
            items={group.items}
            value={value}
            onSelect={(next: string) => {
              chosenHere.current = next;
              onSelect(next);
            }}
            markGroup={markGroup}
            pointedAt={pointedAt}
            onPointAt={setPointedAt}
            isCollapsed={isRail}
          />
        ))}
      </div>

      {footer === undefined ? null : (
        <div
          {...risingAt(groups.length + 1)}
          className={cn(
            "flex shrink-0 flex-col gap-2 pt-3",
            risesIn && "valence-rise",
            isRail ? "w-16 items-center px-3" : "w-[var(--panel-width,15rem)] px-3",
          )}
        >
          {footer}
        </div>
      )}
    </nav>
  );
};

Sidebar.displayName = "Sidebar";

export { Sidebar };
