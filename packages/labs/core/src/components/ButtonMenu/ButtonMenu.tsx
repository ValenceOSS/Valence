import type { ReactNode } from 'react';

type ButtonMenuProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
};

const ButtonMenu = ({ children }: ButtonMenuProps) => <>{children}</>;
ButtonMenu.displayName = 'ButtonMenu';

export { ButtonMenu };
export type { ButtonMenuProps };
