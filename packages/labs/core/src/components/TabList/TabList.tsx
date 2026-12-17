import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { useEffect, useRef } from 'react';
import { TabListContext } from '@ValenceLabs/core/components/Tabs/TabListContext';
import type { TabListProps } from '@ValenceLabs/core/components/Tabs/Tabs.types';
import '@ValenceLabs/core/components/ToggleGroup/toggle-group.css';
import '@ValenceLabs/core/components/Tabs/tabs.css';

/** The row of tabs, with a mark that slides to the active one and scrolls it into view when the row overflows. */
const TabList = ({
  label,
  look = 'segmented',
  size = 'md',
  fill = false,
  children,
  className,
}: TabListProps) => {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    if (el === null) return;
    const scrollToActive = () =>
      el.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const watch = new MutationObserver(scrollToActive);
    watch.observe(el, { subtree: true, attributeFilter: ['data-active'] });
    return () => watch.disconnect();
  }, []);
  return (
    <TabListContext value={look}>
      <BaseTabs.List
        ref={row}
        aria-label={label}
        className={['v-tab-list', look === 'underline' ? '' : 'v-toggle-group', className]
          .filter(Boolean)
          .join(' ')}
        data-look={look === 'underline' ? 'underline' : 'segmented'}
        data-tab-look={look}
        data-size={size}
        data-fill={fill || undefined}
      >
        {children}
        <BaseTabs.Indicator
          className={look === 'underline' ? 'v-tab-bar' : 'v-segment-mark v-tab-mark'}
          renderBeforeHydration
        />
      </BaseTabs.List>
    </TabListContext>
  );
};
TabList.displayName = 'TabList';

export { TabList };
