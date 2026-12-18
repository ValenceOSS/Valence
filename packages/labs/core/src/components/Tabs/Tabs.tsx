import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import type { TabsProps } from './Tabs.types';
import './tabs.css';

/** Holds a row of tabs and the panels they switch between, with one panel shown at a time. */
const Tabs = ({ value, defaultValue, onValueChange, children, className }: TabsProps) => (
  <BaseTabs.Root
    className={['v-tabs', className].filter(Boolean).join(' ')}
    {...(value === undefined ? {} : { value })}
    {...(defaultValue === undefined ? {} : { defaultValue })}
    {...(onValueChange === undefined
      ? {}
      : { onValueChange: (next) => onValueChange(String(next)) })}
  >
    {children}
  </BaseTabs.Root>
);
Tabs.displayName = 'Tabs';

export { Tabs };
