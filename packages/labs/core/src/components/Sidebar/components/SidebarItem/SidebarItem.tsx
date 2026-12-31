import { sideItemStyles } from "@ValenceLabs/core/components/Sidebar/components/SidebarItem/sideItemStyles";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { BrandGlyph } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph";
import { countText } from "@ValenceLabs/core/components/Sidebar/countText";
import type { SidebarItemProps } from "@ValenceLabs/core/components/Sidebar/Sidebar.types";

/** One place in the sidebar: a link when it has an address, otherwise a button, with its icon or brand mark, name and waiting count. */
const SidebarItem = ({
  value,
  label,
  href,
  icon: Icon,
  activeIcon,
  brand,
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
          className="pointer-events-none absolute top-0 [left:0] -z-1 size-full rounded-(--r) bg-wash data-on-current:bg-(--color-wash-hover) [.v-side[data-layout=cards]_&]:rounded-[calc(40px*var(--round))]"
          data-on-current={current || undefined}
          aria-hidden="true"
        />
      ) : null}
      {current && tracked ? (
        <span
          ref={tickRef}
          className="pointer-events-none absolute top-1/2 [left:-10.5px] z-1 h-5 w-0.5 [margin-top:-10px] rounded-[2px] bg-text [.v-side[data-placement=top]_&]:hidden"
          aria-hidden="true"
        />
      ) : null}
      {brand === undefined ? (
        <Shown
          className="size-[17px] shrink-0 [.v-side[data-layout=cards]_&]:size-[18px]"
          aria-hidden="true"
        />
      ) : (
        <BrandGlyph of={brand} size={17} className="shrink-0" />
      )}
      <span className="min-w-0 overflow-hidden text-ellipsis [.v-side[data-state=rail]_&]:hidden">
        {label}
      </span>
      {count > 0 ? (
        <span
          className="v-side-count [corner-shape:round] ms-auto inline-flex flex-none [.v-side[data-state=rail]_&]:absolute [.v-side[data-state=rail]_&]:top-1.5 [.v-side[data-state=rail]_&]:[right:6px] [.v-side[data-placement=top]_&]:ms-0.5"
          aria-hidden="true"
        >
          {rail ? (
            <Badge
              tone={urgent ? "error" : "quiet"}
              icon={null}
              className="[&&.v-badge]:min-h-0 [&&.v-badge]:min-w-0 [&&.v-badge]:rounded-[50%] [&&.v-badge]:p-0 [&&.v-badge]:[corner-shape:round] [&&.v-badge]:[box-shadow:0_0_0_2px_var(--color-surface)] [&&.v-badge[data-tone=quiet]]:bg-muted"
            />
          ) : (
            <Badge size="count" tone={urgent ? "error" : "quiet"} icon={null}>
              {countText(count)}
            </Badge>
          )}
        </span>
      ) : null}
    </>
  );
  const shared = {
    className: sideItemStyles(),
    "data-lit": lit || undefined,
    "data-current": current || undefined,
    "data-tone": tone,
    "aria-label": named,
    onPointerEnter: () => onPoint(value),
    onFocus: () => onPoint(value),
  };
  return (
    <li className="v-side-li flex [.v-side-list[data-card]_&]:relative [.v-side-list[data-card]_.v-side-li+&]:before:pointer-events-none [.v-side-list[data-card]_.v-side-li+&]:before:absolute [.v-side-list[data-card]_.v-side-li+&]:before:top-0 [.v-side-list[data-card]_.v-side-li+&]:before:z-1 [.v-side-list[data-card]_.v-side-li+&]:before:h-px [.v-side-list[data-card]_.v-side-li+&]:before:[inset-inline:44px_12px] [.v-side-list[data-card]_.v-side-li+&]:before:bg-(--color-border) [.v-side-list[data-card]_.v-side-li+&]:before:[transition:opacity_0.15s_ease] [.v-side-list[data-card]_.v-side-li+&]:before:content-[''] [.v-side-list[data-card]_&:has(>[data-lit])::before]:opacity-0 [.v-side-list[data-card]_.v-side-li:has(>[data-lit])+&::before]:opacity-0">
      <Tooltip label={label} side="inline-end" disabled={!rail}>
        {href === undefined ? (
          <Button
            variant="plain"
            morph={false}
            tooltip={false}
            {...shared}
            aria-current={current ? "page" : undefined}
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
SidebarItem.displayName = "SidebarItem";

export { SidebarItem };
