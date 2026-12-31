import type { LibraryKind } from "@ValenceContracts/schemas/Library";

type ChosenLibraryType = {
  type: string;
  kind: LibraryKind;
  typeName: string;
};

type LibraryTypeRowsProps = {
  held: LibraryKind;
  chosen: ChosenLibraryType;
  onChange: (chosen: ChosenLibraryType) => void;
};

export type { ChosenLibraryType, LibraryTypeRowsProps };
