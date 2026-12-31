import { describe, expect, it } from "vitest";
import {
  RECOMMENDED_QUALITY_SIZES,
  VIDEO_QUALITIES,
  QualityProfileChangeSchema,
  QualityProfileDraftSchema,
} from "@ValenceContracts/schemas/QualityProfile";

describe("QualityProfileDraftSchema", () => {
  it("fills in a sensible profile from a name and a kind", () => {
    expect(QualityProfileDraftSchema.parse({ name: " HD ", kind: "video" })).toEqual({
      name: "HD",
      kind: "video",
      qualities: [
        "remux-1080p",
        "bluray-1080p",
        "webdl-1080p",
        "webrip-1080p",
        "hdtv-1080p",
        "bluray-720p",
        "webdl-720p",
        "webrip-720p",
        "hdtv-720p",
      ],
      musicQualities: ["flac", "mp3-320", "mp3-v0"],
      smallestMb: null,
      largestMb: null,
      sizes: [...RECOMMENDED_QUALITY_SIZES],
      preferredWords: [],
      requiredWords: [],
      bannedWords: [],
      formats: [],
      minFormatScore: 0,
      upgradeUntilFormatScore: null,
      isUpgrading: false,
      releaseWait: "digital",
      cutoff: null,
      upgradeUntilMusicQuality: null,
      libraryIds: [],
      preferredLanguage: null,
      animeAudio: "subbed",
      isDefault: false,
      isFallback: false,
      roleIds: [],
      accountIds: [],
    });
  });
});

describe("QualityProfileChangeSchema", () => {
  it("takes a change to one thing, filling in nothing else", () => {
    expect(QualityProfileChangeSchema.parse({ isUpgrading: true })).toEqual({ isUpgrading: true });
  });
});

describe("RECOMMENDED_QUALITY_SIZES", () => {
  it("names only qualities a video profile can hold", () => {
    for (const size of RECOMMENDED_QUALITY_SIZES) {
      expect(
        VIDEO_QUALITIES.some(
          (quality) => quality.source === size.source && quality.resolution === size.resolution,
        ),
      ).toBe(true);
    }
  });
});
