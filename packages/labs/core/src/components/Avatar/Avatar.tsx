import { avatarStyles } from "@ValenceLabs/core/components/Avatar/avatarStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { countText } from "@ValenceLabs/core/components/Sidebar/countText";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import type { AvatarProps, AvatarStatus } from "@ValenceLabs/core/components/Avatar/Avatar.types";
import { colourOf } from "@ValenceLabs/core/components/Avatar/colourOf";
import { initialsOf } from "@ValenceLabs/core/components/Avatar/initialsOf";

const STATUS_WORDS: Record<AvatarStatus, string> = {
  online: "Online",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
};

/** A person or server drawn as their picture, or their initials on their colour until it loads or where there's none, with an optional status dot and count, named on hover since the name itself isn't shown. */
const Avatar = ({
  name,
  label,
  src = null,
  initials,
  colour,
  size = "md",
  shape = "round",
  tooltip = true,
  status,
  statusLabel,
  count,
  countLabel,
  badge,
  className,
}: AvatarProps) => {
  const statusWords = status === undefined ? undefined : (statusLabel ?? STATUS_WORDS[status]);
  const counted = count !== undefined && count > 0;
  const countWords = counted ? (countLabel ?? `${count} new`) : undefined;
  const said = [label ?? name, statusWords, countWords].filter(Boolean).join(", ");
  const face = (
    <BaseAvatar.Root
      className={cn(avatarStyles({ size, shape }), className)}
      data-size={size}
      data-shape={shape}
      role="img"
      aria-label={said}
      ref={(el) => {
        if (el !== null) el.style.setProperty("--avatar", colour ?? colourOf(name));
      }}
    >
      <span
        className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[inherit] [corner-shape:inherit]"
        aria-hidden="true"
      >
        {src === null ? null : (
          <BaseAvatar.Image className="absolute inset-0 size-full object-cover" src={src} alt="" />
        )}
        <BaseAvatar.Fallback className="tabular-nums">
          {initials ?? initialsOf(name)}
        </BaseAvatar.Fallback>
      </span>
      {status === undefined ? null : (
        <span
          className="absolute size-(--dot) [left:var(--edge)] [top:var(--edge)] [translate:-50%_-50%] rounded-[50%] [corner-shape:round] bg-muted [box-shadow:0_0_0_2px_var(--ring,var(--color-surface))] [--dot:clamp(8px,calc(var(--size)*0.24),14px)] data-[status=online]:bg-(--color-success) data-[status=away]:bg-(--color-warning) data-[status=busy]:bg-(--color-error) data-[status=offline]:bg-[color:var(--ring,var(--color-surface))] data-[status=offline]:[box-shadow:inset_0_0_0_2px_var(--color-muted),0_0_0_2px_var(--ring,var(--color-surface))]"
          data-status={status}
          aria-hidden="true"
        />
      )}
      {counted ? (
        <span
          className="absolute flex [left:var(--edge)] [top:calc(100%_-_var(--edge))] [translate:-50%_-50%] [&>.v-badge]:[box-shadow:0_0_0_2px_var(--ring,var(--color-surface))] [.v-avatar[data-size=sm]_&]:[scale:0.85] [.v-avatar[data-size=xs]_&]:[scale:0.85]"
          aria-hidden="true"
        >
          <Badge size="count" tone="error" icon={null}>
            {countText(count)}
          </Badge>
        </span>
      ) : badge === undefined ? null : (
        <span
          className="absolute flex [left:var(--edge)] [top:calc(100%_-_var(--edge))] [translate:-50%_-50%] [&>.v-badge]:[box-shadow:0_0_0_2px_var(--ring,var(--color-surface))] [.v-avatar[data-size=sm]_&]:[scale:0.85] [.v-avatar[data-size=xs]_&]:[scale:0.85]"
          aria-hidden="true"
        >
          {badge}
        </span>
      )}
    </BaseAvatar.Root>
  );
  return tooltip ? <Tooltip label={said}>{face}</Tooltip> : face;
};
Avatar.displayName = "Avatar";

export { Avatar };
