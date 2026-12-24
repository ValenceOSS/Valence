import type { ReactNode } from 'react';

type AvatarBorderKind = 'ring' | 'gradient' | 'glow' | 'dashed' | 'double';

type AvatarBorderProps = {
  kind: AvatarBorderKind | null;
  colour: string;
  to?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
};

export type { AvatarBorderKind, AvatarBorderProps };
