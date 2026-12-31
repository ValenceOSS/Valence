import type { ReactNode } from "react";
import type {
  FileEntry,
  FileManagerLabels,
} from "@ValenceLabs/core/components/FileManager/FileManager.types";

type FileInspectorProps = {
  chosen: readonly FileEntry[];
  here: FileEntry;
  count: number;
  labels: FileManagerLabels;
  children?: ReactNode | undefined;
};

export type { FileInspectorProps };
