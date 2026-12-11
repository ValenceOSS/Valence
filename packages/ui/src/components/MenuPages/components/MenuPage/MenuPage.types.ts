import type { ReactNode, Ref } from 'react';

type MenuPageProps = {
  direction: 1 | -1;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
};

export type { MenuPageProps };
