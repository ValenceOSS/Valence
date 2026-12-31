import type { DragEvent, MouseEvent, ReactNode } from "react";
import type {
  FileEntry,
  FileManagerLabels,
} from "@ValenceLabs/core/components/FileManager/FileManager.types";

type FileEntryProps = {
  "data-entry": string;
  "data-drop"?: "" | undefined;
  tabIndex: number;
  pressed: boolean | undefined;
  disabled: boolean | undefined;
  draggable?: boolean | undefined;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  onDoubleClick: () => void;
  onFocus: () => void;
  onDragStart?: ((event: DragEvent<HTMLElement>) => void) | undefined;
  onDragEnd?: (() => void) | undefined;
  onDragOver?: ((event: DragEvent<HTMLElement>) => void) | undefined;
  onDragLeave?: (() => void) | undefined;
  onDrop?: ((event: DragEvent<HTMLElement>) => void) | undefined;
};

type FileViewProps = {
  entries: readonly FileEntry[];
  labels: FileManagerLabels;
  entryProps: (entry: FileEntry) => FileEntryProps;
  menuOf?: ((entry: FileEntry) => ReactNode) | undefined;
};

export type { FileEntryProps, FileViewProps };
