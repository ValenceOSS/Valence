import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { ChevronDown } from '@keyline-icons/react';
import type { CollapsibleProps } from './Collapsible.types';
import './collapsible.css';

/** A titled part that opens and closes in place, for detail most people won't need, easing its height open and shut. */
const Collapsible = ({
  title,
  icon: Icon,
  aside,
  children,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: CollapsibleProps) => (
  <BaseCollapsible.Root
    className={['v-collapsible', className].filter(Boolean).join(' ')}
    open={open}
    defaultOpen={defaultOpen}
    onOpenChange={onOpenChange === undefined ? undefined : (next) => onOpenChange(next)}
  >
    <BaseCollapsible.Trigger className="v-collapsible-trigger">
      {Icon === undefined ? null : <Icon className="v-collapsible-icon" aria-hidden="true" />}
      <span className="v-collapsible-title">{title}</span>
      {aside === undefined ? null : <span className="v-collapsible-aside">{aside}</span>}
      <ChevronDown className="v-collapsible-chevron" aria-hidden="true" />
    </BaseCollapsible.Trigger>
    <BaseCollapsible.Panel className="v-collapsible-panel">
      <div className="v-collapsible-body">{children}</div>
    </BaseCollapsible.Panel>
  </BaseCollapsible.Root>
);
Collapsible.displayName = 'Collapsible';

export { Collapsible };
