import type { FileLevel } from '@ValenceLabs/core/components/FileManager/FileManager.types';
import type { FileViewProps } from '@ValenceLabs/core/components/FileManager/FileView.types';

type FileColumnsProps = FileViewProps & {
  above: readonly FileLevel[];
  current: string;
  onNavigate: (id: string) => void;
};

export type { FileColumnsProps };
