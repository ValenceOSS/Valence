import type { ReactNode } from 'react';

type MusicHeaderFace = {
  src: string | null;
  label: string;
};

type MusicHeaderProps = {
  eyebrow: string;
  title: string;
  artwork?: ReactNode;
  backdrop?: string | null;
  isBackdropSharp?: boolean;
  details?: ReactNode;
  actions?: ReactNode;
  faces?: readonly MusicHeaderFace[];
};

export type { MusicHeaderFace, MusicHeaderProps };
