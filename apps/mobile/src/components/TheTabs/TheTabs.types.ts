import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';
import type { ReactNode } from 'react';
import type { ThePicture } from '@ValenceMobile/components/APicture/APicture.types';

type ATabFace = {
  id?: string;
  picture: ThePicture | null;
  backdrop: string;
  initial: string;
};

type ATab = {
  id: string;
  label: string;
  icon: AGlyph;
  symbol: string;
  face?: ATabFace;
};

type TheTabsProps = {
  tabs: readonly ATab[];
  value: string;
  onSelect: (id: string) => void;
  children: ReactNode;
  above?: ReactNode;
  onBarHeight?: (height: number) => void;
};

export type { ATab, ATabFace, TheTabsProps };
