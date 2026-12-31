import { describe, expect, it } from "vitest";
import { fileKindOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/fileKindOf";

describe("fileKindOf", () => {
  it("tells a folder, and a file by its extension whatever its case", () => {
    expect(fileKindOf("Extras", true)).toBe("folder");
    expect(fileKindOf("Heat (1995).MKV", false)).toBe("video");
    expect(fileKindOf("Heat.en.srt", false)).toBe("subtitle");
    expect(fileKindOf("01 Song.flac", false)).toBe("audio");
    expect(fileKindOf("poster.jpg", false)).toBe("image");
  });

  it("calls anything else a file", () => {
    expect(fileKindOf("README", false)).toBe("file");
    expect(fileKindOf("thing.xyz", false)).toBe("file");
  });
});
