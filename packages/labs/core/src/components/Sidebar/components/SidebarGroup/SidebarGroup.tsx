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
      className="v-side-list"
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
      <div className="v-side-group" role="group" aria-label={label}>
        {label === undefined || rail ? null : (
          <p className="v-side-heading" aria-hidden="true">
            {label}
          </p>
        )}
        {list}
      </div>
    );
  }
  return (
    <Collapsible.Root className="v-side-group" open={open} onOpenChange={setOpen}>
      <Collapsible.Trigger className="v-side-fold">
        <ChevronDown className="v-side-chev" aria-hidden="true" />
        <span>{label}</span>
        {!open && waiting > 0 ? (
          <span className="v-side-count" role="img" aria-label={`${waiting} waiting`}>
            <Badge size="count" icon={null}>
              {countText(waiting)}
            </Badge>
          </span>
        ) : null}
      </Collapsible.Trigger>
      <Collapsible.Panel className="v-side-panel" keepMounted>
        {list}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
SidebarGroup.displayName = 'SidebarGroup';

export { SidebarGroup };
