import type { ADownloadKind } from '@ValenceMobile/components/TheDownloads/TheDownloads.types';

type AStorageSummaryProps = {
  kept: { id: ADownloadKind; bytes: number; here: number }[];
};

export type { AStorageSummaryProps };
