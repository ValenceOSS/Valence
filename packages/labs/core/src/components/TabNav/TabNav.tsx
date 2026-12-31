import { ChevronDown } from "@keyline-icons/react";
import { Fragment, useRef, useState, type ReactNode } from "react";
import { groupsOf } from "@ValenceLabs/core/components/TabNav/groupsOf";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { useSlidingMark } from "@ValenceLabs/core/components/ToggleGroup/useSlidingMark";
import type { TabNavItem, TabNavProps } from "@ValenceLabs/core/components/Tabs/Tabs.types";
import { segmentMarkStyles } from "@ValenceLabs/core/components/ToggleGroup/segmentMarkStyles";
import { segmentStyles } from "@ValenceLabs/core/components/ToggleGroup/segmentStyles";
import { toggleGroupStyles } from "@ValenceLabs/core/components/ToggleGroup/toggleGroupStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";

/** The places across the top of the app: a capsule whose mark follows the pointer and settles back on the current place, or a bar whose raised pill sits on the current place. Its corners are rounded, or fully round as a pill. A place can carry a badge and open a menu of its pages. */
const TabNav = ({
  label,
  items,
  value,
  onNavigate,
  look = "capsule",
  shape = "rounded",
  defaultMenu,
  className,
}: TabNavProps) => {
  const bar = look === "bar";
  const [pointed, setPointed] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(defaultMenu ?? null);
  const lit = bar ? value : (menu ?? pointed ?? value);
  const root = useRef<HTMLElement>(null);
  const mark = useSlidingMark(root, lit, ":scope > [data-lit]");
  const popup = (item: TabNavItem): ReactNode => {
    if (item.menu !== undefined) {
      const { label: title, items: pages, value: page, onValueChange } = item.menu;
      return (
        <DropdownPopup label={title} align="start">
          <DropdownGroup label={title}>
            {pages.map((p) => (
              <DropdownItem
                key={p.value}
                href={p.href}
                icon={p.icon}
                badge={p.badge}
                current={p.value === page}
                onClick={() => {
                  onValueChange?.(p.value);
                  onNavigate?.(item.value);
                }}
              >
                {p.label}
              </DropdownItem>
            ))}
          </DropdownGroup>
        </DropdownPopup>
      );
    }
    const choices = item.choices;
    if (choices === undefined) return null;
    return (
      <DropdownPopup label={choices.label} align="start">
        {groupsOf(choices.options).map(([group, options], at) => {
          const pick = (
            <DropdownRadioGroup
              value={choices.value}
              onValueChange={(next) => {
                choices.onValueChange(String(next));
                onNavigate?.(item.value);
              }}
            >
              {options.map((o) => (
                <DropdownRadioItem key={o.value} value={o.value}>
                  <span className={cn("flex items-center gap-2", o.nested ? "ps-4" : "")}>
                    {o.face}
                    {o.label}
                  </span>
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          );
          return (
            <Fragment key={group ?? at}>
              {at === 0 ? null : <Separator inset="menu" />}
              {group === undefined ? pick : <DropdownGroup label={group}>{pick}</DropdownGroup>}
            </Fragment>
          );
        })}
      </DropdownPopup>
    );
  };
  return (
    <nav
      ref={root}
      aria-label={label}
      className={cn(
        toggleGroupStyles(),
        "v-tab-nav [&&[data-shape=pill]]:rounded-full [&&[data-shape=pill]]:[corner-shape:round] [&&[data-shape=pill][data-nav-look=capsule]]:[--h:36px] [&&[data-shape=pill][data-nav-look=capsule]]:[--px:14px] [&&[data-shape=pill][data-nav-look=capsule]]:[--fs:15px] [&&[data-shape=pill][data-nav-look=capsule]]:[--pad:4px] [backdrop-filter:blur(24px)_saturate(1.5)] [&:has([data-anchor])]:z-60 [&&[data-nav-look=bar]]:gap-0.5 [&&[data-nav-look=bar]]:overflow-visible [&&[data-nav-look=bar]]:rounded-none [&&[data-nav-look=bar]]:p-0 [&&[data-nav-look=bar]]:[background:none] [&&[data-nav-look=bar]]:[backdrop-filter:none] [&&[data-nav-look=bar]]:[box-shadow:none] [&&[data-nav-look=bar]]:[--h:36px] [&&[data-nav-look=bar]]:[--px:14px] [&&[data-nav-look=bar]]:[--fs:14px] [&&[data-nav-look=bar]]:[--pad:0px]",
        className,
      )}
      data-look="segmented"
      data-nav-look={look}
      data-shape={shape}
      onPointerLeave={() => setPointed(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPointed(null);
      }}
    >
      <span
        ref={mark}
        className={cn(
          segmentMarkStyles(),
          "bg-text [box-shadow:none] [.v-tab-nav[data-shape=pill]_&]:rounded-full [.v-tab-nav[data-shape=pill]_&]:[corner-shape:round] [transition:translate_0.34s_var(--bounce-ease),width_0.34s_var(--bounce-ease),opacity_0.15s_ease] [.v-tab-nav[data-nav-look=bar]_&]:rounded-[calc(var(--h)*var(--round))] [.v-tab-nav[data-nav-look=bar]_&]:bg-(--color-wash-hover) [.v-tab-nav[data-nav-look=bar]_&]:[box-shadow:inset_0_0_0_1px_var(--color-line),var(--shadow-raise)]",
        )}
        aria-hidden="true"
      />
      {items.map((item) => {
        const {
          value: place,
          label: name,
          href,
          choices,
          menu: pages,
          badge,
          icon: Icon,
          activeIcon: ActiveIcon,
        } = item;
        const current = place === value;
        const Shown = current ? (ActiveIcon ?? Icon) : Icon;
        const props = {
          className: cn(
            segmentStyles(),
            "v-tab-nav-item [.v-tab-nav[data-shape=pill]_&.v-segment]:rounded-full [.v-tab-nav[data-shape=pill]_&.v-segment]:[corner-shape:round] [&.v-segment]:gap-0 [&.v-segment]:text-text [&.v-segment]:no-underline [&.v-segment]:[transition:color_0.18s_ease,scale_0.12s_ease] [&.v-segment[data-lit]]:text-(--color-surface) [.v-tab-nav[data-nav-look=bar]_&.v-segment]:gap-2 [.v-tab-nav[data-nav-look=bar]_&.v-segment]:rounded-[calc(var(--h)*var(--round))] [.v-tab-nav[data-nav-look=bar]_&.v-segment]:font-medium [.v-tab-nav[data-nav-look=bar]_&.v-segment]:text-muted [.v-tab-nav[data-nav-look=bar]_&.v-segment]:[transition:color_0.18s_ease,background-color_0.18s_ease,scale_0.12s_ease] [.v-tab-nav[data-nav-look=bar]_&.v-segment:is(:hover,[data-popup-open],[data-current])]:text-text [.v-tab-nav[data-nav-look=bar]_&.v-segment:not([data-current]):is(:hover,[data-popup-open])]:bg-wash",
          ),
          "data-lit": lit === place || undefined,
          "data-current": current || undefined,
          onPointerEnter: () => setPointed(place),
        };
        const face = (
          <>
            {Shown ? (
              <span
                className="inline-flex w-0 overflow-hidden opacity-0 [transition:width_0.3s_var(--bounce-ease),margin_0.3s_var(--bounce-ease),opacity_0.2s_ease] motion-reduce:[transition:opacity_0.15s_ease] [&&_.v-ic]:size-[18px] [&&_.v-ic]:shrink-0 [.v-tab-nav-item[data-current]_&]:me-[7px] [.v-tab-nav-item[data-current]_&]:w-[18px] [.v-tab-nav-item[data-current]_&]:opacity-100 [.v-tab-nav[data-nav-look=bar]_&&]:m-0 [.v-tab-nav[data-nav-look=bar]_&&]:w-[calc(var(--fs)*1.15)] [.v-tab-nav[data-nav-look=bar]_&&]:opacity-100 [.v-tab-nav[data-nav-look=bar]_&_.v-ic]:size-[calc(var(--fs)*1.15)]"
                aria-hidden="true"
              >
                <Shown className="v-ic" />
              </span>
            ) : null}
            <span>{name}</span>
            {badge === undefined || badge === null ? null : (
              <span className="ms-2 inline-flex items-center [.v-tab-nav[data-nav-look=bar]_&]:ms-0 [.v-tab-nav[data-nav-look=bar]_&_.v-badge[data-size=tally]]:h-[18px] [.v-tab-nav[data-nav-look=bar]_&_.v-badge[data-size=tally]]:min-w-[18px] [.v-tab-nav[data-nav-look=bar]_&_.v-badge[data-size=tally]]:[padding:0_5px] [.v-tab-nav[data-nav-look=bar]_&_.v-badge[data-size=tally]]:text-[11px]">
                {badge}
              </span>
            )}
          </>
        );
        if (choices !== undefined || pages !== undefined) {
          return (
            <DropdownRoot
              key={place}
              modal={false}
              open={menu === place}
              onOpenChange={(next, details) => {
                if (!next && details.reason === "trigger-press") return;
                setMenu((open) => (next ? place : open === place ? null : open));
              }}
            >
              <DropdownTrigger
                {...props}
                openOnHover
                delay={80}
                aria-current={current ? "page" : undefined}
                onClick={() => onNavigate?.(place)}
                onFocus={(event) => {
                  if (event.target.matches(":focus-visible")) setPointed(place);
                }}
              >
                {face}
                {bar ? null : (
                  <ChevronDown
                    className="ms-1 size-[13px] opacity-60 [transition:rotate_0.2s_cubic-bezier(0.23,1,0.32,1)] [.v-tab-nav-item[data-popup-open]_&]:[rotate:180deg]"
                    aria-hidden="true"
                  />
                )}
              </DropdownTrigger>
              {popup(item)}
            </DropdownRoot>
          );
        }
        return (
          <Link
            key={place}
            look="bare"
            href={href}
            current={current}
            {...props}
            onFocus={(event) => {
              if (event.target.matches(":focus-visible")) setPointed(place);
            }}
            onNavigate={() => onNavigate?.(place)}
          >
            {face}
          </Link>
        );
      })}
    </nav>
  );
};
TabNav.displayName = "TabNav";

export { TabNav };
