import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import type { FolderSizeProps } from './FolderSize.types';
import { say } from '@ValenceI18n/say';

/**
 * How much a folder in the file manager's list takes on the disk, everything inside it added up,
 * so a film kept in two editions shows both. Added up only once its row is drawn, since a list can
 * hold far more folders than are shown at once and each one is a walk through the disk. A folder
 * too large to count in a moment says it holds at least what was counted, and one that could not
 * be read says nothing.
 *
 * @param path - The folder.
 */
const FolderSize = ({ path }: FolderSizeProps) => {
  const measured = useQuery(adminQueries.folderMeasure(path));

  if (measured.isPending) {
    return <Skeleton className="h-3.5 w-12" />;
  }

  if (measured.data === undefined) {
    return <span className="text-muted">—</span>;
  }

  return (
    <span className="whitespace-nowrap tabular-nums text-muted">
      {measured.data.isPartial
        ? say('screens.adminArea.fileDetails.atLeastSize', {
            size: formatBytes(measured.data.sizeBytes),
          })
        : formatBytes(measured.data.sizeBytes)}
    </span>
  );
};

FolderSize.displayName = 'FolderSize';

export { FolderSize };
