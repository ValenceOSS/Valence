import type { ComponentProps, ReactNode } from 'react';

type LinkProps = Omit<ComponentProps<'a'>, 'href' | 'children' | 'target' | 'rel' | 'download'> & {
  href: string;
  children: ReactNode;
  look?: 'text' | 'muted' | 'bare';
  onNavigate?: () => void;
  current?: boolean;
  opensHere?: boolean;
  download?: string | true;
  label?: string;
  newTabText?: string;
};

export type { LinkProps };
