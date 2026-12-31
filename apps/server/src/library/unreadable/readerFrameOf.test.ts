import { describe, expect, it } from "vitest";
import { readerFrameOf } from "@ValenceServer/library/unreadable/readerFrameOf";

/**
 * An error with the stack a reader's failure has.
 *
 * @param stack - Its stack's lines after the first.
 * @returns The error.
 */
const thrownFrom = (...stack: string[]): Error =>
  Object.assign(new Error("Invalid character"), {
    stack: ["InvalidCharacterError: Invalid character", ...stack].join("\n"),
  });

describe("readerFrameOf", () => {
  it("names the reader’s own function and place, past the runtime’s frames above it", () => {
    expect(
      readerFrameOf(
        thrownFrom(
          "    at atob (node:buffer:1416:13)",
          "    at VorbisPictureToken.fromBase64 (file:///app/node_modules/.pnpm/music-metadata@11.16.1/node_modules/music-metadata/lib/ogg/vorbis/Vorbis.js:11:62)",
          "    at VorbisStream.addTag (file:///app/node_modules/music-metadata/lib/ogg/vorbis/VorbisStream.js:73:40)",
        ),
      ),
    ).toBe("VorbisPictureToken.fromBase64 (ogg/vorbis/Vorbis.js:11)");
  });

  it("gives only the place where the frame names no function", () => {
    expect(
      readerFrameOf(
        thrownFrom("    at file:///app/node_modules/music-metadata/lib/flac/FlacParser.js:111:25"),
      ),
    ).toBe("flac/FlacParser.js:111");
  });

  it("reads a Windows path", () => {
    expect(
      readerFrameOf(
        thrownFrom(
          "    at async FlacParser.parse (C:\\valence\\node_modules\\music-metadata\\lib\\flac\\FlacParser.js:40:9)",
        ),
      ),
    ).toBe("FlacParser.parse (flac/FlacParser.js:40)");
  });

  it("gives nothing where the reader is not in the stack", () => {
    expect(readerFrameOf(new Error("Something odd"))).toBeNull();
    expect(readerFrameOf(Object.assign(new Error("x"), { stack: undefined }))).toBeNull();
  });
});
