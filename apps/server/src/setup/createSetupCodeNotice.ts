import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Logger } from '@ValenceServer/logging/Logger';
import { drawSetupCodeBanner } from '@ValenceServer/setup/drawSetupCodeBanner';

const REPEATS_EVERY_MS = 5 * 60 * 1000;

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
 * @returns A way to start, and a way to stop and remove the file once there is an account.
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

  const finish = async (): Promise<void> => {
    isFinished = true;

    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }

    await rm(path, { force: true }).catch((error: Error) => {
      log.warn('server', `The used setup code could not be removed: ${error.message}`);
    });
  };

  const keep = async (): Promise<void> => {
    try {
      await mkdir(dirname(path), { recursive: true });
      await rm(path, { force: true });
      await writeFile(path, `${code}\n`, { mode: 0o600, flag: 'wx' });
    } catch (error) {
      log.warn(
        'server',
        `The setup code could not be kept for the setup-code command, so it is only on the console: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  const remind = async (): Promise<void> => {
    if ((await countUsers()) > 0) {
      await finish();
    } else if (!isFinished) {
      toConsole(drawSetupCodeBanner(code));
    }
  };

  const start = async (): Promise<void> => {
    if ((await countUsers()) > 0) {
      await finish();

      return;
    }

    await keep();

    if (isFinished) {
      await finish();

      return;
    }

    toConsole(drawSetupCodeBanner(code));
    timer = setInterval(() => {
      void remind().catch((error: Error) => {
        log.warn('server', `Whether anybody has an account could not be read: ${error.message}`);
      });
    }, REPEATS_EVERY_MS);
    timer.unref();
  };

  return { start, finish };
};

export { createSetupCodeNotice };
