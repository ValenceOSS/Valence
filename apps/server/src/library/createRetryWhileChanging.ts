import { dirname, sep } from 'node:path';

const CHANGED_WITHIN_MS = 90_000;

const READ_AGAIN_AFTER_SECONDS = 60;

type RetryWhileChangingOptions = {
  modifiedAtMs: (path: string) => Promise<number | null>;
  libraries: () => Promise<readonly { id: string; path: string }[]>;
  readAgainLater: (
    libraryId: string,
    path: string,
    seconds: number,
    folder: string,
  ) => Promise<string | null>;
  now?: () => number;
};

/**
 * Builds what gives a file a scan could not read another try a minute later, where it changed in
 * the last minute and a half, since it may have been read halfway through being copied in. A file
 * still being copied keeps changing, so it is tried again until the copy ends; one that is broken
 * stops changing and is left alone once it has settled. Files in one folder share a try, since a
 * re-read reads the folder.
 *
 * @param options - Where a file's last change, the libraries and the queue come from.
 * @returns What to tell of a file a scan could not read, answering whether it will be tried again.
 */
const createRetryWhileChanging =
  ({ modifiedAtMs, libraries, readAgainLater, now = Date.now }: RetryWhileChangingOptions) =>
  async (path: string): Promise<boolean> => {
    const changedAt = await modifiedAtMs(path);

    if (changedAt === null || now() - changedAt > CHANGED_WITHIN_MS) {
      return false;
    }

    const home = (await libraries())
      .filter((one) => path.startsWith(`${one.path.replace(/[\\/]+$/u, '')}${sep}`))
      .toSorted((a, b) => b.path.length - a.path.length)[0];

    if (home === undefined) {
      return false;
    }

    await readAgainLater(home.id, path, READ_AGAIN_AFTER_SECONDS, dirname(path));

    return true;
  };

export { createRetryWhileChanging };
