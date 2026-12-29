/* oxlint-disable valence/no-hard-coded-strings -- written to a terminal, which stays English */
import { readFile } from 'node:fs/promises';
import { z } from 'zod';

type SetupCodeAnswer = { text: string; isProblem: boolean };

const MissingFileSchema = z.object({ code: z.literal('ENOENT') });

const NO_CODE =
  'There is no setup code. Either somebody already has an account on this server, or Valence has not finished starting. If neither is so, Valence could not keep the code in a file, and shows it only on its console: `docker compose logs valence`.\n';

/**
 * Answers the `setup-code` command that ships in the image, run beside the server.
 *
 * @param path - Where the running server keeps its setup code.
 * @returns What to print, and whether it is a problem.
 */
const answerSetupCode = async (path: string): Promise<SetupCodeAnswer> => {
  try {
    return { text: await readFile(path, 'utf8'), isProblem: false };
  } catch (error) {
    return {
      text: MissingFileSchema.safeParse(error).success
        ? NO_CODE
        : `The setup code could not be read: ${error instanceof Error ? error.message : String(error)}\n`,
      isProblem: true,
    };
  }
};

export { answerSetupCode };
