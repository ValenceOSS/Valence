import type { Message } from "@ValenceI18n/MessageSchema";

/**
 * Tells why each place a scan's walk could not look into was not read, rather than leaving whatever
 * was inside it out without a word: a folder this server may not open hides every book or track in
 * it, and nothing else would say so.
 *
 * @param paths - The folders, and the odd file, the walk could not read.
 * @param explain - Says why one was not read, where the file system can find out.
 * @param onProblem - Told each one, with why.
 */
const reportUnreadablePaths = async (
  paths: readonly string[],
  explain: ((path: string) => Promise<Message>) | undefined,
  onProblem: ((path: string, reason: Message) => void) | undefined,
): Promise<void> => {
  if (explain === undefined || onProblem === undefined) {
    return;
  }

  for (const path of paths) {
    onProblem(path, await explain(path));
  }
};

export { reportUnreadablePaths };
