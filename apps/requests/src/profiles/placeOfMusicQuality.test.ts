import { describe, expect, it } from "vitest";
import { placeOfMusicQuality } from "@ValenceRequests/profiles/placeOfMusicQuality";

describe("placeOfMusicQuality", () => {
  it("counts every lossless quality at the place of the first one taken", () => {
    const choices = ["mp3-320", "flac24", "flac", "alac"] as const;

    expect(placeOfMusicQuality("flac24", choices)).toBe(1);
    expect(placeOfMusicQuality("flac", choices)).toBe(1);
    expect(placeOfMusicQuality("alac", choices)).toBe(1);
  });

  it("keeps the order given for everything else, and takes nothing the profile leaves out", () => {
    const choices = ["flac", "mp3-320", "mp3-v0"] as const;

    expect(placeOfMusicQuality("mp3-320", choices)).toBe(1);
    expect(placeOfMusicQuality("mp3-v0", choices)).toBe(2);
    expect(placeOfMusicQuality("flac24", choices)).toBeNull();
  });
});
