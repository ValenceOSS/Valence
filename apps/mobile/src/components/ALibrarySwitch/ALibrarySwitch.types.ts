import type { LibraryKind } from '@ValenceContracts/schemas/Library';

type ALibrarySwitchProps = {
  kind: LibraryKind | undefined;
  name: string;
  label: string;
  isOn: boolean;
  onToggle: (isOn: boolean) => void;
};

export type { ALibrarySwitchProps };
