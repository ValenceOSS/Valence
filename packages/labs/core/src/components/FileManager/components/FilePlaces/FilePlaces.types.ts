import type { FilePlace } from '@ValenceLabs/core/components/FileManager/FileManager.types';

type FilePlacesProps = {
  label: string;
  places: readonly FilePlace[];
  current: readonly string[];
  onNavigate: (id: string) => void;
};

export type { FilePlacesProps };
