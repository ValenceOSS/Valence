import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { countText } from '@ValenceLabs/core/components/Sidebar/countText';
import type { SidebarItemProps } from '@ValenceLabs/core/components/Sidebar/Sidebar.types';

/** One place in the sidebar: a link when it has an address, otherwise a button, with its icon, name and waiting count. */
const SidebarItem = ({
  value,
  label,
  href,
  icon: Icon,
  activeIcon,
  count = 0,
  urgent = false,
  tone,
  current,
  lit,
  rail,
  solid = false,
  tracked = false,
  washRef,
  tickRef,
  onNavigate,
  onPoint,
}: SidebarItemProps) => {
  const Shown = current || solid ? (activeIcon ?? Icon) : Icon;
  const named = count > 0 ? `${label}, ${count} waiting` : label;
  const face = (
    <>
      {lit ? (
        <span
          ref={washRef}
          className="v-side-wash"
          data-on-current={current || undefined}
          aria-hidden="true"
        />
      ) : null}
      {current && tracked ? (
        <span ref={tickRef} className="v-side-tick" aria-hidden="true" />
      ) : null}
      <Shown className="v-side-ic" aria-hidden="true" />
      <span className="v-side-name">{label}</span>
      {count > 0 ? (
        <span className="v-side-count" aria-hidden="true">
          {rail ? (
            <Badge tone={urgent ? 'error' : 'quiet'} icon={null} className="v-side-dot" />
          ) : (
            <Badge size="count" tone={urgent ? 'error' : 'quiet'} icon={null}>
              {countText(count)}
            </Badge>
          )}
        </span>
      ) : null}
    </>
  );
  const shared = {
    className: 'v-side-item',
    'data-lit': lit || undefined,
    'data-current': current || undefined,
    'data-tone': tone,
    'aria-label': named,
    onPointerEnter: () => onPoint(value),
    onFocus: () => onPoint(value),
  };
  return (
    <li className="v-side-li">
      <Tooltip label={label} side="inline-end" disabled={!rail}>
        {href === undefined ? (
          <Button
            variant="plain"
            morph={false}
            tooltip={false}
            {...shared}
            aria-current={current ? 'page' : undefined}
            onClick={() => onNavigate(value)}
          >
            {face}
          </Button>
        ) : (
          <Link
            look="bare"
            href={href}
            current={current}
            {...shared}
            onNavigate={() => onNavigate(value)}
          >
            {face}
          </Link>
        )}
      </Tooltip>
    </li>
  );
};
SidebarItem.displayName = 'SidebarItem';

export { SidebarItem };
