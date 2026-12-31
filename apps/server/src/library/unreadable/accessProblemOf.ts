import { constants } from "node:fs";
import { access, stat } from "node:fs/promises";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { notAllowedTo } from "@ValenceServer/library/unreadable/notAllowedTo";

/**
 * Finds what stops a file being read before its contents are even looked at: it has gone, this
 * server is not allowed to read it or a folder above it, or it is empty.
 *
 * @param path - The file.
 * @returns Why it cannot be read, or nothing where it can be and its contents are to blame.
 */
const accessProblemOf = async (path: string): Promise<Message | null> => {
  const found = await stat(path).then(
    (stats) => ({ stats, code: null }),
    (error: NodeJS.ErrnoException) => ({ stats: null, code: error.code ?? null }),
  );

  if (found.code === "ENOENT") {
    return toMessage("server.library.unreadable.isGone");
  }

  if (found.code === "EACCES" || found.code === "EPERM") {
    return notAllowedTo("file");
  }

  const readable = await access(path, constants.R_OK).then(
    () => true,
    () => false,
  );

  if (!readable) {
    return notAllowedTo("file");
  }

  return found.stats?.isFile() === true && found.stats.size === 0
    ? toMessage("server.library.unreadable.isEmpty")
    : null;
};

export { accessProblemOf };
