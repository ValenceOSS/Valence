import type { ReactNode } from 'react';

type ALibrariesByServerProps<
  Library extends { id: string; linkedServerId?: string | null | undefined },
> = {
  libraries: readonly Library[];
  rowOf: (library: Library) => ReactNode;
};

export type { ALibrariesByServerProps };
