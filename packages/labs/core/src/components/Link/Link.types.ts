import type { ComponentProps, ReactNode } from 'react';

type LinkProps = Omit<ComponentProps<'a'>, 'href' | 'children' | 'target' | 'rel' | 'download'> & {
  href: string;
  children: ReactNode;
  look?: 'text' | 'muted' | 'bare' | undefined;
  onNavigate?: (() => void) | undefined;
  current?: boolean | undefined;
  opensHere?: boolean | undefined;
  download?: string | true | undefined;
  label?: string | undefined;
  newTabText?: string | undefined;
};

export type { LinkProps };
