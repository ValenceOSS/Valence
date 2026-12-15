import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { howLongItRuns } from '@ValenceClient/library/howLongItRuns';
import { QUALITY_STEPS } from '@ValenceContracts/schemas/QualityStep';
import type { Download } from '@ValenceContracts/schemas/Download';
import type { HeldFile } from '@ValenceContracts/schemas/HeldFile';
import { say } from '@ValenceI18n/say';

/**
 * What there is to know about a download at a glance: its quality, how large it is and how long it
 * runs, from the file on this device where there is one and the server's record otherwise, leaving
 * out whatever neither knows yet.
 *
 * @param download - What the server says of it, where it still lists it.
 * @param file - The file on this device, where there is one.
 * @returns The facts, in that order.
 */
const factsOfADownload = (
  download: Pick<Download, 'quality' | 'sizeBytes'> | null,
  file: Pick<HeldFile, 'quality' | 'ofBytes' | 'durationSeconds'> | null,
): string[] => {
  const quality = file?.quality ?? download?.quality ?? null;
  const size = file?.ofBytes ?? download?.sizeBytes ?? null;
  const runs = file?.durationSeconds ?? null;

  return [
    quality === null
      ? null
      : quality === 'original'
        ? say('common.original')
        : (QUALITY_STEPS.find((step) => step.id === quality)?.label ?? quality),
    size === null || size === 0 ? null : formatBytes(size),
    runs === null ? null : howLongItRuns(runs),
  ].filter((fact) => fact !== null);
};

export { factsOfADownload };
