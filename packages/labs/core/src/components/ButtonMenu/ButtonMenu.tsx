import type { ReactNode } from 'react';

type ButtonMenuProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  maxHeight?: number | undefined;
};

const ButtonMenu = ({ children }: ButtonMenuProps) => <>{children}</>;
ButtonMenu.displayName = 'ButtonMenu';

export { ButtonMenu };
export type { ButtonMenuProps };
