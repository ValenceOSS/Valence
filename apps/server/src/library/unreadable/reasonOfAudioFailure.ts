import { extname } from "node:path";
import { t } from "@ValenceI18n/t";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { SoundlessFileError } from "@ValenceServer/library/unreadable/SoundlessFileError";
import { readerFrameOf } from "@ValenceServer/library/unreadable/readerFrameOf";

const READERS_DAMAGED = [
  "UnexpectedFileContentError",
  "FieldDecodingError",
  "InternalParserError",
  "EndOfStreamError",
];

const DAMAGED = new Set([...READERS_DAMAGED, "InvalidCharacterError"]);

const READERS_OWN = new Set([
  ...READERS_DAMAGED,
  "CouldNotDetermineFileTypeError",
  "UnsupportedFileTypeError",
]);

/**
 * What a failure said, for the brackets after the reason: its words, its name where that is not
 * one of the reader's own the reason already explains — `InvalidCharacterError: Invalid character`
 * says more than `Invalid character` — and where in the reader it was thrown.
 *
 * @param error - What reading the file threw.
 * @param frame - Where in the reader it was thrown, where that is known.
 * @returns The detail.
 */
const detailOf = (error: Error, frame: string | null): string => {
  const named =
    error.name === "" || error.name === "Error" || READERS_OWN.has(error.name)
      ? error.message
      : `${error.name}: ${error.message}`;

  return frame === null
    ? named
    : t("server.library.unreadable.detailInReader", { detail: named, frame });
};

/**
 * Says why a file could not be read as audio, from what reading it threw: no sound in it, a kind of
 * file that could not be told, a format that is not read, an embedded picture that does not hold
 * together, or contents that do not. What the reader said, and where in the reader it gave up, are
 * kept in brackets for whoever has to look into it, and so reach the server's log as well.
 *
 * @param path - The file.
 * @param error - What reading it threw.
 * @returns The reason to keep against the file.
 */
const reasonOfAudioFailure = (path: string, error: Error): Message => {
  if (error instanceof SoundlessFileError) {
    return error.reason;
  }

  const frame = readerFrameOf(error);
  const detail = detailOf(error, frame);

  if (error.name === "CouldNotDetermineFileTypeError") {
    return toMessage("server.library.unreadable.unknownKind", {
      extension: extname(path).slice(1).toLowerCase(),
      detail,
    });
  }

  if (error.name === "UnsupportedFileTypeError") {
    return toMessage("server.library.unreadable.unsupported", { detail });
  }

  if (frame !== null && /picture/iu.test(frame)) {
    return toMessage("server.library.unreadable.damagedPicture", { detail });
  }

  return DAMAGED.has(error.name)
    ? toMessage("server.library.unreadable.damaged", { detail })
    : toMessage("server.library.unreadable.failed", { detail });
};

export { reasonOfAudioFailure };
