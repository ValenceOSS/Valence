import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { countText } from '@ValenceLabs/core/components/Sidebar/countText';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import type { AvatarProps, AvatarStatus } from './Avatar.types';
import { colourOf } from './colourOf';
import { initialsOf } from './initialsOf';
import './avatar.css';

const STATUS_WORDS: Record<AvatarStatus, string> = {
  online: 'Online',
  away: 'Away',
  busy: 'Busy',
  offline: 'Offline',
};

/** A person or server drawn as their picture, or their initials on their colour until it loads or where there's none, with an optional status dot and count, named on hover since the name itself isn't shown. */
const Avatar = ({
  name,
  src = null,
  initials,
  colour,
  size = 'md',
  shape = 'round',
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
  const said = [name, statusWords, countWords].filter(Boolean).join(', ');
  const face = (
    <BaseAvatar.Root
      className={['v-avatar', className].filter(Boolean).join(' ')}
      data-size={size}
      data-shape={shape}
      role="img"
      aria-label={said}
      ref={(el) => {
        if (el !== null) el.style.setProperty('--avatar', colour ?? colourOf(name));
      }}
    >
      <span className="v-avatar-face" aria-hidden="true">
        {src === null ? null : <BaseAvatar.Image className="v-avatar-image" src={src} alt="" />}
        <BaseAvatar.Fallback className="v-avatar-initials">
          {initials ?? initialsOf(name)}
        </BaseAvatar.Fallback>
      </span>
      {status === undefined ? null : (
        <span className="v-avatar-status" data-status={status} aria-hidden="true" />
      )}
      {counted ? (
        <span className="v-avatar-corner" aria-hidden="true">
          <Badge size="count" tone="error" icon={null}>
            {countText(count)}
          </Badge>
        </span>
      ) : badge === undefined ? null : (
        <span className="v-avatar-corner" aria-hidden="true">
          {badge}
        </span>
      )}
    </BaseAvatar.Root>
  );
  return tooltip ? <Tooltip label={said}>{face}</Tooltip> : face;
};
Avatar.displayName = 'Avatar';

export { Avatar };
