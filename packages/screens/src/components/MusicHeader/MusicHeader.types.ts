import type { ReactNode } from 'react';
import type { BackdropLook } from '@ValenceScreens/components/MusicBackdrop/MusicBackdrop.types';

type MusicHeaderFace = {
  src: string | null;
  label: string;
};

type MusicHeaderProps = {
  eyebrow: string;
  title: string;
  artwork?: ReactNode;
  backdrop?: string | null;
  backdropLook?: BackdropLook;
  details?: ReactNode;
  actions?: ReactNode;
  faces?: readonly MusicHeaderFace[];
};

export type { MusicHeaderFace, MusicHeaderProps };
