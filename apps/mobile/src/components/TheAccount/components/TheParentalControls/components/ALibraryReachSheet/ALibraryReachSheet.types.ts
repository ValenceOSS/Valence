import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import type { ProfileLibrary } from '@ValenceContracts/schemas/ProfileLibraries';

type ALibraryReachSheetProps = {
  shelf: ProfileLibrary | null;
  whose: string;
  isKids: boolean;
  onChange: (shelf: ProfileLibrary, changes: Partial<LibraryReach>) => void;
  onClose: () => void;
};

export type { ALibraryReachSheetProps };
