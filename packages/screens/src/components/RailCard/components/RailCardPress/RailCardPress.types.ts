import type { ReactNode } from 'react';

type RailCardPressProps = {
  children: ReactNode;
  onSelect: () => void;
  href?: string | undefined;
  label?: string | undefined;
  className?: string | undefined;
};

export type { RailCardPressProps };
