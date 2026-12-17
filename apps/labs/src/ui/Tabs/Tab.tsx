import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { useTabListLook } from './TabListContext';
import type { TabProps } from './Tabs.types';

/** One tab in a TabList, with an optional icon that turns solid while it's active. */
const Tab = ({ value, icon: Icon, activeIcon: ActiveIcon, disabled, children, label }: TabProps) => {
  const look = useTabListLook();
  const hasText = children !== undefined && children !== null && children !== false;
  return (
    <BaseTabs.Tab
      value={value}
      disabled={disabled}
      className={look === 'underline' ? 'v-tab' : 'v-segment v-tab'}
      data-icon-only={!hasText && Icon !== undefined ? '' : undefined}
      aria-label={hasText ? undefined : label}
    >
      {Icon && ActiveIcon ? (
        <>
          <Icon className="v-ic v-ic-rest" aria-hidden="true" />
          <ActiveIcon className="v-ic v-ic-pressed" aria-hidden="true" />
        </>
      ) : Icon ? <Icon className="v-ic" aria-hidden="true" /> : null}
      {hasText ? <span>{children}</span> : null}
    </BaseTabs.Tab>
  );
};
Tab.displayName = 'Tab';

export { Tab };
