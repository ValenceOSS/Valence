import { Collapsible } from '@base-ui/react/collapsible';
import { ChevronDown } from '@keyline-icons/react';
import { useState } from 'react';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { countText } from '@ValenceLabs/core/components/Sidebar/countText';
import { SidebarItem } from '@ValenceLabs/core/components/Sidebar/components/SidebarItem/SidebarItem';
import type { SidebarGroupProps } from '@ValenceLabs/core/components/Sidebar/Sidebar.types';

/** A run of places under an optional heading, which folds away when it's foldable and shows what's waiting inside while folded. */
const SidebarGroup = ({
  label,
  foldable = false,
  defaultOpen = true,
  onOpenChange,
  items,
  value,
  lit,
  rail,
  cards,
  washRef,
  tickRef,
  onNavigate,
  onPoint,
}: SidebarGroupProps) => {
  const [open, setOpen] = useState(defaultOpen);
  const tracked = foldable && !rail && !cards;
  const list = (
    <ul
      className="v-side-list m-0 flex list-none flex-col gap-0.5 p-0 data-track:ms-[17px] data-track:[padding-block:4px_2px] data-track:ps-2.5 data-track:[box-shadow:inset_1px_0_var(--color-border)] data-card:gap-0 data-card:rounded-[calc(48px*var(--round))] data-card:[border:1px_solid_var(--color-border)] data-card:bg-(--color-raised) data-card:p-1 [.v-side[data-placement=top]_&]:flex-row [.v-side[data-placement=top]_&]:gap-0.5"
      data-track={tracked || undefined}
      data-card={(cards && !rail) || undefined}
    >
      {items.map((item) => (
        <SidebarItem
          key={item.value}
          {...item}
          current={item.value === value}
          lit={item.value === lit}
          rail={rail}
          solid={cards}
          tracked={tracked}
          washRef={washRef}
          tickRef={tickRef}
          onNavigate={onNavigate}
          onPoint={onPoint}
        />
      ))}
    </ul>
  );
  const waiting = items.reduce((sum, item) => sum + (item.count ?? 0), 0);
  if (!foldable || label === undefined || rail || cards) {
    return (
      <div
        className="v-side-group flex flex-col gap-1 [.v-side[data-placement=top]_&]:flex-row [.v-side[data-placement=top]_&]:items-center [.v-side[data-placement=top]_.v-side-group+&]:ms-[9px] [.v-side[data-placement=top]_.v-side-group+&]:ps-[9px] [.v-side[data-placement=top]_.v-side-group+&]:[box-shadow:inset_1px_0_var(--color-line)]"
        role="group"
        aria-label={label}
      >
        {label === undefined || rail ? null : (
          <p
            className="m-0 [padding:2px_10px] text-[11px] font-semibold tracking-[0.06em] text-muted uppercase [.v-side[data-layout=cards]_&]:[padding:10px_12px_4px] [.v-side[data-placement=top]_&]:hidden"
            aria-hidden="true"
          >
            {label}
          </p>
        )}
        {list}
      </div>
    );
  }
  return (
    <Collapsible.Root
      className="v-side-group flex flex-col gap-1 [.v-side[data-placement=top]_&]:flex-row [.v-side[data-placement=top]_&]:items-center [.v-side[data-placement=top]_.v-side-group+&]:ms-[9px] [.v-side[data-placement=top]_.v-side-group+&]:ps-[9px] [.v-side[data-placement=top]_.v-side-group+&]:[box-shadow:inset_1px_0_var(--color-line)]"
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      <Collapsible.Trigger className="v-side-fold flex h-[30px] cursor-pointer items-center gap-2 rounded-(--r) [border:0] [background:none] px-[9px] text-start [font:500_13px_var(--font-sans)] text-text [transition:background-color_0.15s_ease] focus-visible:[outline:2px_solid_var(--color-ring)] focus-visible:-outline-offset-2">
        <ChevronDown
          className="size-3.5 shrink-0 text-muted [transition:rotate_0.2s_cubic-bezier(0.23,1,0.32,1),color_0.15s_ease] [.v-side-fold:hover_&]:text-text [.v-side-fold:not([data-panel-open])_&]:[rotate:-90deg]"
          aria-hidden="true"
        />
        <span>{label}</span>
        {!open && waiting > 0 ? (
          <span
            className="v-side-count [corner-shape:round] ms-auto inline-flex flex-none"
            role="img"
            aria-label={`${waiting} waiting`}
          >
            <Badge size="count" icon={null}>
              {countText(waiting)}
            </Badge>
          </span>
        ) : null}
      </Collapsible.Trigger>
      <Collapsible.Panel
        className="h-(--collapsible-panel-height) overflow-hidden [transition:height_0.26s_cubic-bezier(0.23,1,0.32,1),opacity_0.2s_ease] motion-reduce:[transition:opacity_0.15s_ease] [&:is([data-starting-style],[data-ending-style])]:h-0 [&:is([data-starting-style],[data-ending-style])]:opacity-0 [&[hidden]]:hidden"
        keepMounted
      >
        {list}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
SidebarGroup.displayName = 'SidebarGroup';

export { SidebarGroup };
