import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { SoundlessFileError } from "@ValenceServer/library/unreadable/SoundlessFileError";
import { reasonOfAudioFailure } from "@ValenceServer/library/unreadable/reasonOfAudioFailure";

/**
 * An error by the name a reader gives it.
 *
 * @param name - The name.
 * @param message - What it says.
 * @returns The error.
 */
const named = (name: string, message: string): Error => Object.assign(new Error(message), { name });

describe("reasonOfAudioFailure", () => {
  it("passes on why a file holds nothing to listen to", () => {
    const reason = toMessage("server.library.unreadable.noLength");

    expect(reasonOfAudioFailure("/books/a.m4b", new SoundlessFileError(reason))).toBe(reason);
  });

  it("says a kind of file could not be told, naming what it claims to be", () => {
    expect(
      reasonOfAudioFailure(
        "/books/Book.M4B",
        named("CouldNotDetermineFileTypeError", "Failed to determine audio format"),
      ),
    ).toMatchObject({
      code: "server.library.unreadable.unknownKind",
      message:
        "Valence couldn’t tell what kind of file this is. It may be damaged, or not really a .m4b file. (Failed to determine audio format)",
    });
  });

  it("says a format is not one that is read", () => {
    expect(
      reasonOfAudioFailure("/books/a.wma", named("UnsupportedFileTypeError", "Unsupported: asf")),
    ).toMatchObject({
      code: "server.library.unreadable.unsupported",
      values: { detail: "Unsupported: asf" },
    });
  });

  it("says a file looks damaged where its contents do not hold together", () => {
    expect(
      reasonOfAudioFailure("/books/a.mp3", named("EndOfStreamError", "End-Of-Stream")),
    ).toMatchObject({
      code: "server.library.unreadable.damaged",
      values: { detail: "End-Of-Stream" },
    });
  });

  it("keeps any other failure in its own words", () => {
    expect(reasonOfAudioFailure("/books/a.mp3", new Error("Something odd"))).toMatchObject({
      code: "server.library.unreadable.failed",
      values: { detail: "Something odd" },
    });
  });

  it("names a failure from outside the reader, and counts a broken encoding as damage", () => {
    expect(
      reasonOfAudioFailure("/music/a.flac", named("InvalidCharacterError", "Invalid character")),
    ).toMatchObject({
      code: "server.library.unreadable.damaged",
      values: { detail: "InvalidCharacterError: Invalid character" },
    });
  });

  it("says where in the reader it gave up, and blames an embedded picture where that is where", () => {
    const error = Object.assign(named("InvalidCharacterError", "Invalid character"), {
      stack: [
        "InvalidCharacterError: Invalid character",
        "    at atob (node:buffer:1416:13)",
        "    at VorbisPictureToken.fromBase64 (file:///app/node_modules/music-metadata/lib/ogg/vorbis/Vorbis.js:11:62)",
      ].join("\n"),
    });

    expect(reasonOfAudioFailure("/music/a.flac", error)).toMatchObject({
      code: "server.library.unreadable.damagedPicture",
      values: {
        detail:
          "InvalidCharacterError: Invalid character, in VorbisPictureToken.fromBase64 (ogg/vorbis/Vorbis.js:11)",
      },
    });
  });

  it("keeps where in the reader a failure was thrown for any other reason too", () => {
    const error = Object.assign(named("EndOfStreamError", "End-Of-Stream"), {
      stack: [
        "EndOfStreamError: End-Of-Stream",
        "    at FlacParser.parseDataBlock (file:///app/node_modules/music-metadata/lib/flac/FlacParser.js:60:13)",
      ].join("\n"),
    });

    expect(reasonOfAudioFailure("/music/a.flac", error)).toMatchObject({
      code: "server.library.unreadable.damaged",
      values: { detail: "End-Of-Stream, in FlacParser.parseDataBlock (flac/FlacParser.js:60)" },
    });
  });
});
