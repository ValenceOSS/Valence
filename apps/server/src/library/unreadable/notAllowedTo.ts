import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";

/**
 * Says this server is not allowed to read a file or open a folder, naming the user and group it
 * runs as where the system has them, since that is who needs the permission.
 *
 * @param what - Whether it was a file or a folder.
 * @param account - The user and group this server runs as, where the system has them.
 * @returns The reason.
 */
const notAllowedTo = (
  what: "file" | "folder",
  account: { uid: number; gid: number } | null = process.getuid === undefined ||
  process.getgid === undefined
    ? null
    : { uid: process.getuid(), gid: process.getgid() },
): Message =>
  account === null
    ? toMessage(
        what === "file"
          ? "server.library.unreadable.fileNotAllowed"
          : "server.library.unreadable.folderNotAllowed",
      )
    : toMessage(
        what === "file"
          ? "server.library.unreadable.fileNotAllowedAs"
          : "server.library.unreadable.folderNotAllowedAs",
        { uid: account.uid.toString(), gid: account.gid.toString() },
      );

export { notAllowedTo };
