import type { ReactNode } from 'react';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';

type AvatarProps = {
  name: string;
  src?: string | null;
  initials?: string;
  colour?: string;
  size?: AvatarSize;
  shape?: 'round' | 'squircle';
  tooltip?: boolean;
  status?: AvatarStatus;
  statusLabel?: string;
  count?: number;
  countLabel?: string;
  badge?: ReactNode;
  className?: string;
};

type AvatarGroupProps = {
  children: ReactNode;
  label: string;
  size?: AvatarSize;
  className?: string;
};

type AvatarCountProps = {
  count: number;
  label: string;
  size?: AvatarSize;
  shape?: 'round' | 'squircle';
};

export type { AvatarCountProps, AvatarGroupProps, AvatarProps, AvatarSize, AvatarStatus };
