import { stat } from "node:fs/promises";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { accessProblemOf } from "@ValenceServer/library/unreadable/accessProblemOf";
import { folderProblemOf } from "@ValenceServer/library/unreadable/folderProblemOf";

/**
 * Says why a scan's walk could not look into a place: a folder this server may not open, which
 * hides everything in it, or the odd file it could not even look at.
 *
 * @param path - The folder or file.
 * @returns Why it was not read.
 */
const problemOfUnreadablePath = async (path: string): Promise<Message> => {
  const isFolder = await stat(path).then(
    (details) => details.isDirectory(),
    () => true,
  );

  return isFolder
    ? folderProblemOf(path)
    : ((await accessProblemOf(path)) ?? toMessage("server.library.unreadable.isGone"));
};

export { problemOfUnreadablePath };
