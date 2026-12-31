import { readdir } from "node:fs/promises";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { notAllowedTo } from "@ValenceServer/library/unreadable/notAllowedTo";

/**
 * Says why a scan could not look inside a folder, trying it once more to find out: this server is
 * not allowed to open it, it has gone, or it opens and was only too deep to walk into.
 *
 * @param path - The folder.
 * @returns Why nothing in it was read.
 */
const folderProblemOf = async (path: string): Promise<Message> => {
  const code = await readdir(path).then(
    () => null,
    (error: NodeJS.ErrnoException) => error.code ?? error.message,
  );

  if (code === null) {
    return toMessage("server.library.unreadable.folderTooDeep");
  }

  if (code === "EACCES" || code === "EPERM") {
    return notAllowedTo("folder");
  }

  return code === "ENOENT"
    ? toMessage("server.library.unreadable.folderIsGone")
    : toMessage("server.library.unreadable.folderFailed", { detail: code });
};

export { folderProblemOf };
