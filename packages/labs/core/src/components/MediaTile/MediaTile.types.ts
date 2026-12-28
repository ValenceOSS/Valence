import type { ReactNode } from 'react';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { ProgressTone } from '@ValenceLabs/core/components/Progress/Progress.types';

type MediaTileShape = 'poster' | 'wide' | 'square';

type MediaTileBadge = {
  label: string;
  tone: BadgeTone;
  icon?: Glyph | undefined;
};

type MediaTileMeter = {
  value: number;
  label: string;
  tone?: ProgressTone | undefined;
};

type MediaTileProps = {
  title: string;
  subtitle?: ReactNode | undefined;
  picture?: string | null | undefined;
  logo?: string | null | undefined;
  shape?: MediaTileShape | undefined;
  badges?: readonly MediaTileBadge[] | undefined;
  corner?: ReactNode | undefined;
  overlay?: ReactNode | undefined;
  foot?: ReactNode | undefined;
  meter?: MediaTileMeter | undefined;
  label?: string | undefined;
  onPress?: (() => void) | undefined;
  href?: string | undefined;
  className?: string | undefined;
};

export type { MediaTileBadge, MediaTileMeter, MediaTileProps, MediaTileShape };
