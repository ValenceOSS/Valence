import { ChevronDown } from '@keyline-icons/react';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { groupsOf } from './groupsOf';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { useSlidingMark } from '@ValenceLabs/core/components/ToggleGroup/useSlidingMark';
import type { TabNavItem, TabNavProps } from '@ValenceLabs/core/components/Tabs/Tabs.types';
import '@ValenceLabs/core/components/ToggleGroup/toggle-group.css';
import '@ValenceLabs/core/components/Tabs/tabs.css';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

/** The places across the top of the app: a capsule whose mark follows the pointer and settles back on the current place, or a bar whose raised pill sits on the current place. A place can carry a badge and open a menu of its pages. */
const TabNav = ({
  label,
  items,
  value,
  onNavigate,
  look = 'capsule',
  defaultMenu,
  className,
}: TabNavProps) => {
  const bar = look === 'bar';
  const [pointed, setPointed] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(defaultMenu ?? null);
  const lit = bar ? value : (menu ?? pointed ?? value);
  const root = useRef<HTMLElement>(null);
  const mark = useSlidingMark(root, lit, ':scope > [data-lit]');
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
                  {o.label}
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
      className={['v-toggle-group v-tab-nav', className].filter(Boolean).join(' ')}
      data-look="segmented"
      data-nav-look={look}
      onPointerLeave={() => setPointed(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPointed(null);
      }}
    >
      <span ref={mark} className="v-segment-mark v-tab-nav-mark" aria-hidden="true" />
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
          className: 'v-segment v-tab-nav-item',
          'data-lit': lit === place || undefined,
          'data-current': current || undefined,
          onPointerEnter: () => setPointed(place),
        };
        const face = (
          <>
            {Shown ? (
              <span className="v-tab-nav-ic" aria-hidden="true">
                <Shown className="v-ic" />
              </span>
            ) : null}
            <span>{name}</span>
            {badge === undefined || badge === null ? null : (
              <span className="v-tab-nav-badge">{badge}</span>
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
                if (!next && details.reason === 'trigger-press') return;
                setMenu((open) => (next ? place : open === place ? null : open));
              }}
            >
              <DropdownTrigger
                {...props}
                openOnHover
                delay={80}
                aria-current={current ? 'page' : undefined}
                onClick={() => onNavigate?.(place)}
                onFocus={(event) => {
                  if (event.target.matches(':focus-visible')) setPointed(place);
                }}
              >
                {face}
                {bar ? null : <ChevronDown className="v-tab-nav-more" aria-hidden="true" />}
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
              if (event.target.matches(':focus-visible')) setPointed(place);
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
TabNav.displayName = 'TabNav';

export { TabNav };
