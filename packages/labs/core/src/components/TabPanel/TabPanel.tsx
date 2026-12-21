import { cn } from '@ValenceLabs/core/functions/cn';
import '@ValenceLabs/core/components/Tabs/tabs.css';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import type { TabPanelProps } from '@ValenceLabs/core/components/Tabs/Tabs.types';

/** The content shown while its tab is active, sliding in from the side its tab lies on. */
const TabPanel = ({
  value,
  keepMounted = false,
  still = false,
  children,
  className,
}: TabPanelProps) => (
  <BaseTabs.Panel
    value={value}
    keepMounted={keepMounted}
    className={cn(
      '[outline:none] focus-visible:rounded-[8px] focus-visible:[box-shadow:0_0_0_2px_var(--color-ring)] [&:not([data-still])]:animate-[v-tab-in_0.28s_cubic-bezier(0.23,1,0.32,1)] [&[data-activation-direction=left]:not([data-still])]:[animation-name:v-tab-in-left] motion-reduce:[&:not([data-still])]:animate-[v-tab-fade_0.15s_ease] [&:is([data-hidden],[data-ending-style])]:hidden',
      className,
    )}
    data-still={still || undefined}
  >
    {children}
  </BaseTabs.Panel>
);
TabPanel.displayName = 'TabPanel';

export { TabPanel };
