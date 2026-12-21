import type { ReactNode } from 'react';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';

type AvatarProps = {
  name: string;
  label?: string | undefined;
  src?: string | null | undefined;
  initials?: string | undefined;
  colour?: string | undefined;
  size?: AvatarSize | undefined;
  shape?: 'round' | 'squircle' | undefined;
  tooltip?: boolean | undefined;
  status?: AvatarStatus | undefined;
  statusLabel?: string | undefined;
  count?: number | undefined;
  countLabel?: string | undefined;
  badge?: ReactNode | undefined;
  className?: string | undefined;
};

type AvatarGroupProps = {
  children: ReactNode;
  label: string;
  size?: AvatarSize | undefined;
  className?: string | undefined;
};

type AvatarCountProps = {
  count: number;
  label: string;
  size?: AvatarSize | undefined;
  shape?: 'round' | 'squircle' | undefined;
};

export type { AvatarCountProps, AvatarGroupProps, AvatarProps, AvatarSize, AvatarStatus };
