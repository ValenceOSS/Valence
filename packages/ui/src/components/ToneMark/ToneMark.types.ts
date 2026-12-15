import type { BadgeTone } from '@ValenceUI/Badge.types';
import type { IconGlyph } from '@ValenceUI/Icon.types';

type ToneMarkSize = 'sm' | 'md';

type ToneMarkProps = {
  tone: BadgeTone;
  icon?: IconGlyph | undefined;
  label?: string;
  size?: ToneMarkSize;
  className?: string;
};

export type { ToneMarkProps, ToneMarkSize };
