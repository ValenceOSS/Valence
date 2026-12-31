import type {
  FileColumn,
  FileSort,
} from "@ValenceLabs/core/components/FileManager/FileManager.types";
import type { FileViewProps } from "@ValenceLabs/core/components/FileManager/FileView.types";

type FileListProps = FileViewProps & {
  label: string;
  columns: readonly FileColumn[];
  sort: FileSort;
  onSortChange: (sort: FileSort) => void;
};

export type { FileListProps };
