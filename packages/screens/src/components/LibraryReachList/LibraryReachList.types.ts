import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import type { ReactNode } from 'react';
import type { IconGlyph } from '@ValenceLabs/core/components/Icon/Icon.types';

type AgeChoice = { id: string; label: string; detail?: string | undefined };

type LibraryReachListProps<Shelf extends LibraryReach> = {
  shelves: readonly Shelf[];
  whose: string;
  onChange: (shelf: Shelf, changes: Partial<LibraryReach>) => void;
  agesFor?: (shelf: Shelf) => readonly AgeChoice[];
  changing?: ReadonlySet<string>;
  isInset?: boolean;
  describe?: (shelf: Shelf) => string | null;
  lookOf?: (shelf: Shelf) => { icon: IconGlyph; colour: string } | null;
  serverOf?: (shelf: Shelf) => { id: string; name: string; face: ReactNode } | null;
  hereFace?: ReactNode;
};

export type { LibraryReachListProps };
