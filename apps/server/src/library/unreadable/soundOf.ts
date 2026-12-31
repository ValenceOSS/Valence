import { toMessage } from "@ValenceI18n/toMessage";
import type { IAudioMetadata } from "music-metadata";
import { SoundlessFileError } from "@ValenceServer/library/unreadable/SoundlessFileError";

/**
 * Checks that a file's audio can be listened to, saying plainly what is missing where it cannot:
 * no sound, sound in a codec the reader has no name for — named as the file gives it, such as
 * `ec-3` — or no length.
 *
 * @param meta - What the file's format says.
 * @returns How long it lasts, in seconds.
 */
const soundOf = (meta: IAudioMetadata): number => {
  if (meta.format.hasAudio === false) {
    throw new SoundlessFileError(toMessage("server.library.unreadable.noSound"));
  }

  if (meta.format.codec === undefined) {
    const named = meta.format.trackInfo.find((track) => track.audio !== undefined)?.codecName;

    throw new SoundlessFileError(
      named === undefined
        ? toMessage("server.library.unreadable.noSound")
        : toMessage("server.library.unreadable.unknownCodec", {
            codec: named.replace(/^<|>$/gu, ""),
          }),
    );
  }

  const seconds = meta.format.duration ?? 0;

  if (seconds <= 0) {
    throw new SoundlessFileError(toMessage("server.library.unreadable.noLength"));
  }

  return seconds;
};

export { soundOf };
