import type { ReactNode } from 'react';

type ButtonMenuProps = { children: ReactNode; side?: 'top' | 'bottom'; align?: 'start' | 'center' | 'end' };

const ButtonMenu = ({ children }: ButtonMenuProps) => <>{children}</>;
ButtonMenu.displayName = 'ButtonMenu';

export { ButtonMenu };
export type { ButtonMenuProps };
