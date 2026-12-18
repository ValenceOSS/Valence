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
    className={['v-tab-panel', className].filter(Boolean).join(' ')}
    data-still={still || undefined}
  >
    {children}
  </BaseTabs.Panel>
);
TabPanel.displayName = 'TabPanel';

export { TabPanel };
