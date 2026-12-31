import { AUDIO_FILE_EXTENSIONS } from "@ValenceContracts/constants/AUDIO_FILE_EXTENSIONS";
import { AUDIOBOOK_FILE_EXTENSIONS } from "@ValenceContracts/constants/AUDIOBOOK_FILE_EXTENSIONS";
import { describe, expect, it } from "vitest";
import { audioClipArguments } from "@ValenceTranscoder/library/audioClipArguments";

const valueAfter = (args: string[], flag: string): string => args[args.indexOf(flag) + 1] ?? "";

describe("audioClipArguments", () => {
  it("has a recipe for every audio container the scanners read but the one FFmpeg cannot write", () => {
    const missing = [...AUDIO_FILE_EXTENSIONS, ...AUDIOBOOK_FILE_EXTENSIONS].filter(
      (extension) => audioClipArguments(extension, 2, `/out/clip.${extension}`) === null,
    );

    expect(missing).toStrictEqual(["ape"]);
  });

  it("writes a spoken book in the container a phone plays it from", () => {
    const args = audioClipArguments("M4B", 2, "/out/clip.m4b") ?? [];

    expect(valueAfter(args, "-c:a")).toBe("aac");
    expect(args[args.lastIndexOf("-f") + 1]).toBe("ipod");
  });
});
