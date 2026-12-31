import { VIDEO_FILE_EXTENSIONS } from "@ValenceContracts/constants/VIDEO_FILE_EXTENSIONS";
import { describe, expect, it } from "vitest";
import { clipArguments } from "@ValenceTranscoder/library/clipArguments";

const valueAfter = (args: string[], flag: string): string => args[args.indexOf(flag) + 1] ?? "";

describe("clipArguments", () => {
  it("has a recipe for every container the scanner reads", () => {
    for (const extension of VIDEO_FILE_EXTENSIONS) {
      expect(clipArguments(extension, 2, `/out/clip.${extension}`)).not.toBeNull();
    }
  });

  it("has none for a container the scanner would pass over", () => {
    expect(clipArguments("txt", 2, "/out/clip.txt")).toBeNull();
  });

  it("reads the extension whatever its case", () => {
    expect(clipArguments("MKV", 2, "/out/clip.MKV")).not.toBeNull();
  });

  it("carries a sound track, since a file without one is not what a library holds", () => {
    expect(clipArguments("mp4", 2, "/out/clip.mp4")).toContain("1:a");
  });

  it("uses codecs a webm may hold", () => {
    const args = clipArguments("webm", 2, "/out/clip.webm") ?? [];

    expect(valueAfter(args, "-c:v")).toBe("libvpx-vp9");
    expect(valueAfter(args, "-c:a")).toBe("libopus");
  });
});
