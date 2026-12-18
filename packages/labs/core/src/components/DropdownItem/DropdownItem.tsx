import { Menu } from '@base-ui/react/menu';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import { ariaShortcut } from './ariaShortcut';
import { shortcutKey } from '@ValenceLabs/core/components/Dropdown/shortcutKey';

type DropdownItemProps = Omit<
  ComponentProps<typeof Menu.Item>,
  'className' | 'children' | 'onClick'
> & {
  onClick?: (() => void) | undefined;
  children: ReactNode;
  icon?: Glyph | undefined;
  shortcut?: string | undefined;
  tone?: 'error' | undefined;
  badge?: ReactNode | undefined;
  href?: string | undefined;
  current?: boolean | undefined;
};

/** One thing a menu can do, or with an href one place it can go, with an optional icon, shortcut and a badge at its end. */
const DropdownItem = ({
  children,
  icon: Icon,
  shortcut,
  tone,
  badge,
  href,
  current = false,
  ...rest
}: DropdownItemProps) => {
  const face = (
    <>
      {Icon ? <Icon aria-hidden="true" /> : null}
      <span className="dd-label">{children}</span>
      {badge === undefined || badge === null ? null : <span className="dd-badge">{badge}</span>}
      {shortcut ? (
        <span className="dd-kbd" aria-hidden="true">
          <Kbd look="plain" keys={shortcut} />
        </span>
      ) : null}
    </>
  );
  if (href !== undefined) {
    return (
      <Menu.LinkItem
        href={href}
        closeOnClick
        onClick={rest.onClick}
        className="dd-item"
        data-tone={tone}
        data-current={current || undefined}
        aria-current={current ? 'page' : undefined}
      >
        {face}
      </Menu.LinkItem>
    );
  }
  return (
    <Menu.Item
      {...rest}
      className="dd-item"
      data-tone={tone}
      data-shortcut={shortcut ? shortcutKey(shortcut) : undefined}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut) : undefined}
    >
      {face}
    </Menu.Item>
  );
};
DropdownItem.displayName = 'DropdownItem';

export { DropdownItem };
