import { cn } from "@ValenceLabs/core/functions/cn";
import { Menu } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import { Kbd } from "@ValenceLabs/core/components/Kbd/Kbd";
import { ariaShortcut } from "@ValenceLabs/core/components/DropdownItem/ariaShortcut";
import { isElsewhere } from "@ValenceLabs/core/components/Link/isElsewhere";
import { isPlainClick } from "@ValenceLabs/core/components/Link/isPlainClick";
import { shortcutKey } from "@ValenceLabs/core/components/Dropdown/shortcutKey";
import { dropdownItemStyles } from "@ValenceLabs/core/components/Dropdown/dropdownItemStyles";
import { dropdownLabelStyles } from "@ValenceLabs/core/components/Dropdown/dropdownLabelStyles";

type DropdownItemProps = Omit<
  ComponentProps<typeof Menu.Item>,
  "className" | "children" | "onClick"
> & {
  onClick?: (() => void) | undefined;
  children: ReactNode;
  icon?: Glyph | undefined;
  shortcut?: string | undefined;
  tone?: "error" | undefined;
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
      <span className={dropdownLabelStyles()}>{children}</span>
      {badge === undefined || badge === null ? null : (
        <span className="ms-4 inline-flex items-center">{badge}</span>
      )}
      {shortcut ? (
        <span
          className={cn("inline-flex", badge === undefined || badge === null ? "ms-4" : "ms-2")}
          aria-hidden="true"
        >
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
        onClick={(event) => {
          if (rest.onClick === undefined) return;
          if (!isElsewhere(href) && isPlainClick(event)) event.preventDefault();
          rest.onClick();
        }}
        className={dropdownItemStyles()}
        data-tone={tone}
        data-current={current || undefined}
        aria-current={current ? "page" : undefined}
      >
        {face}
      </Menu.LinkItem>
    );
  }
  return (
    <Menu.Item
      {...rest}
      className={dropdownItemStyles()}
      data-tone={tone}
      data-shortcut={shortcut ? shortcutKey(shortcut) : undefined}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut) : undefined}
      data-current={current || undefined}
      aria-current={current ? "true" : undefined}
    >
      {face}
    </Menu.Item>
  );
};
DropdownItem.displayName = "DropdownItem";

export { DropdownItem };
