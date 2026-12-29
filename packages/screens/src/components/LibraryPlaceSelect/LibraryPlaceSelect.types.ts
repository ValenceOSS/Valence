type LibraryPlace = {
  id: string;
  label: string;
  group: string | null;
};

type LibraryPlaceSelectProps = {
  label: string;
  places: readonly LibraryPlace[];
  value: string;
  onValueChange: (id: string) => void;
  everything?: string | undefined;
  disabled?: boolean | undefined;
};

export type { LibraryPlace, LibraryPlaceSelectProps };
