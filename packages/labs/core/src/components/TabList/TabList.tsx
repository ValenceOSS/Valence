import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { useEffect, useRef } from 'react';
import { TabListContext } from '@ValenceLabs/core/components/Tabs/TabListContext';
import type { TabListProps } from '@ValenceLabs/core/components/Tabs/Tabs.types';
import { segmentMarkStyles } from '@ValenceLabs/core/components/ToggleGroup/segmentMarkStyles';
import { toggleGroupStyles } from '@ValenceLabs/core/components/ToggleGroup/toggleGroupStyles';
import { cn } from '@ValenceLabs/core/functions/cn';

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
        className={cn(
          look === 'underline'
            ? 'v-tab-list relative data-[look=underline]:flex data-[look=underline]:w-full data-[look=underline]:items-stretch data-[look=underline]:gap-[22px] data-[look=underline]:overflow-x-auto data-[look=underline]:[scrollbar-width:none] data-[look=underline]:[box-shadow:inset_0_-1px_0_color-mix(in_oklab,var(--color-text)_10%,transparent)] data-[look=underline]:[--h:38px] data-[look=underline]:[--fs:14px] data-[look=underline]:data-[size=sm]:gap-[18px] data-[look=underline]:data-[size=sm]:[--h:32px] data-[look=underline]:data-[size=sm]:[--fs:13px] data-[look=underline]:data-[size=xs]:gap-[14px] data-[look=underline]:data-[size=xs]:[--h:26px] data-[look=underline]:data-[size=xs]:[--fs:12px]'
            : cn(
                toggleGroupStyles(),
                'v-tab-list relative [&&[data-tab-look=plain]]:gap-1 [&&[data-tab-look=plain]]:p-0 [&&[data-tab-look=plain]]:[background:none] [&&[data-tab-look=plain]]:[box-shadow:none]',
              ),
          className,
        )}
        data-look={look === 'underline' ? 'underline' : 'segmented'}
        data-tab-look={look}
        data-size={size}
        data-fill={fill || undefined}
      >
        {children}
        <BaseTabs.Indicator
          className={
            look === 'underline'
              ? 'pointer-events-none absolute bottom-0 [left:0] h-0.5 w-(--active-tab-width) [translate:var(--active-tab-left)_0] rounded-[999px] bg-text [transition:translate_0.26s_var(--bounce-ease),width_0.26s_var(--bounce-ease)] motion-reduce:[transition:none]'
              : cn(
                  segmentMarkStyles(),
                  'h-(--active-tab-height) w-(--active-tab-width) [translate:var(--active-tab-left)_var(--active-tab-top)] [.v-tab-list[data-tab-look=plain]_&]:bg-(--color-wash-hover) [.v-tab-list[data-tab-look=plain]_&]:[box-shadow:none]',
                )
          }
          renderBeforeHydration
        />
      </BaseTabs.List>
    </TabListContext>
  );
};
TabList.displayName = 'TabList';

export { TabList };
