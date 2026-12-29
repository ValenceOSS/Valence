import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Logger } from '@ValenceServer/logging/Logger';
import { drawSetupCodeBanner } from '@ValenceServer/setup/drawSetupCodeBanner';

const REPEATS_EVERY_MS = 5 * 60 * 1000;

const RETRIES_AFTER_MS = 5 * 1000;

type SetupCodeNoticeOptions = {
  code: string;
  path: string;
  countUsers: () => Promise<number>;
  toConsole: (text: string) => void;
  log: Pick<Logger, 'warn'>;
};

/**
 * Tells whoever runs a server its setup code for as long as nobody has an account there: on the
 * console, again every few minutes, and in a file only they can read. The log is not told, since it
 * is kept in the database and read over the network.
 *
 * @param options - The code, where to keep it, how to count accounts, and what to tell.
 * @returns A way to put this run's code in place of an older one before the server answers anybody, a
 * way to start showing it, and a way to stop and remove it once there is an account.
 */
const createSetupCodeNotice = ({
  code,
  path,
  countUsers,
  toConsole,
  log,
}: SetupCodeNoticeOptions) => {
  let timer: NodeJS.Timeout | null = null;
  let isFinished = false;
  let isKept = false;
  let isShown = false;
  let hasWarnedOfKeeping = false;
  let keeping: Promise<void> = Promise.resolve();

  const warnOfCounting = (reason: string): void => {
    log.warn('server', `Whether anybody has an account could not be read: ${reason}`);
  };

  const remove = async (): Promise<void> => {
    await rm(path, { force: true }).catch((error: Error) => {
      log.warn('server', `The old setup code could not be removed: ${error.message}`);
    });
  };

  const finish = async (): Promise<void> => {
    isFinished = true;

    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }

    await keeping;
    await remove();
  };

  const write = async (): Promise<void> => {
    try {
      await mkdir(dirname(path), { recursive: true });
      await rm(path, { force: true });
      await writeFile(path, `${code}\n`, { mode: 0o600, flag: 'wx' });
      isKept = true;
    } catch (error) {
      if (hasWarnedOfKeeping) {
        return;
      }

      hasWarnedOfKeeping = true;
      log.warn(
        'server',
        `The setup code could not be kept for the setup-code command, so it is only on the console: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  const keep = (): Promise<void> => {
    keeping = write();

    return keeping;
  };

  const prepare = async (): Promise<void> => {
    await remove();

    try {
      if ((await countUsers()) === 0) {
        await keep();
      }
    } catch (error) {
      warnOfCounting(error instanceof Error ? error.message : String(error));
    }
  };

  const tell = async (): Promise<number | null> => {
    try {
      if ((await countUsers()) > 0) {
        await finish();

        return null;
      }
    } catch (error) {
      warnOfCounting(error instanceof Error ? error.message : String(error));

      return isShown ? REPEATS_EVERY_MS : RETRIES_AFTER_MS;
    }

    if (!isKept && !isFinished) {
      await keep();
    }

    if (isFinished) {
      return null;
    }

    toConsole(drawSetupCodeBanner(code));
    isShown = true;

    return REPEATS_EVERY_MS;
  };

  const start = async (): Promise<void> => {
    const nextMs = await tell();

    if (nextMs !== null && !isFinished) {
      timer = setTimeout(() => {
        void start();
      }, nextMs);
      timer.unref();
    }
  };

  return { prepare, start, finish };
};

export { createSetupCodeNotice };
