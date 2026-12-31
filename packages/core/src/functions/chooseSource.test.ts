import { describe, expect, it } from "vitest";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";
import type { MediaItem } from "@ValenceContracts/schemas/MediaItem";
import { chooseSource } from "@ValenceCore/functions/chooseSource";
import type { PlayableSource } from "@ValenceCore/functions/chooseSource";

const remux: MediaItem = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  title: "Harry Potter and the Prisoner of Azkaban",
  container: "mkv",
  durationSeconds: 8520,
  videoCodec: "hevc",
  videoRange: "HDR10",
  videoBitDepth: 10,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 3840,
  height: 2160,
  bitrateKbps: 66000,
  audioStreams: [
    { index: 1, codec: "truehd", channels: 8, language: "eng", isDefault: true, isAtmos: true },
  ],
  subtitleStreams: [],
};

const at = (item: MediaItem, width: number, height: number, bitrateKbps: number): MediaItem => ({
  ...item,
  width,
  height,
  bitrateKbps,
});

const television: DeviceProfile = {
  schemaVersion: 1,
  name: "Living room TV",
  maxWidth: 3840,
  maxHeight: 2160,
  maxAudioChannels: 8,
  supportedVideoRanges: ["SDR", "HDR10"],
  tenBitVideoCodecs: ["hevc"],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  needsIdrKeyframes: false,
  unsupportedAudioProfiles: [],
  supportedSubtitleFormats: ["srt", "webvtt"],
  directPlayProfiles: [
    { container: "mkv", videoCodecs: ["hevc", "h264"], audioCodecs: ["truehd", "eac3", "aac"] },
  ],
  transcodingProfiles: [
    { container: "ts", videoCodec: "h264", audioCodec: "aac", protocol: "hls" },
  ],
};

const phone: DeviceProfile = {
  ...television,
  name: "Phone",
  maxWidth: 1920,
  maxHeight: 1080,
  supportedVideoRanges: ["SDR"],
  tenBitVideoCodecs: [],
  directPlayProfiles: [
    { container: "mp4", videoCodecs: ["h264"], audioCodecs: ["aac"] },
    { container: "mkv", videoCodecs: ["h264"], audioCodecs: ["aac", "eac3"] },
  ],
};

const laptop: DeviceProfile = { ...phone, name: "Laptop", maxWidth: 3840, maxHeight: 2160 };

const original: PlayableSource = {
  id: "original",
  isOriginal: true,
  item: remux,
  path: "/media/Films/Azkaban (2004)/Azkaban (2004).mkv",
};

const smallerCopy = (
  id: string,
  width: number,
  height: number,
  bitrateKbps: number,
): PlayableSource => ({
  id,
  isOriginal: false,
  item: {
    ...at(remux, width, height, bitrateKbps),
    id: `3f2504e0-4f89-41d3-9a0c-0305e82c33${id}`,
    videoCodec: "h264",
    videoRange: "SDR",
    videoBitDepth: 8,
    audioStreams: [
      { index: 1, codec: "aac", channels: 2, language: "eng", isDefault: true, isAtmos: false },
    ],
  },
  path: `/media/Films/Azkaban (2004)/.valence/${id}.mkv`,
});

const inLanguages = (
  source: PlayableSource,
  languages: readonly { language: string; isDefault: boolean }[],
): PlayableSource => ({
  ...source,
  item: {
    ...source.item,
    audioStreams: languages.map(({ language, isDefault }, place) => ({
      index: place + 1,
      codec: "aac",
      channels: 2,
      language,
      isDefault,
      isAtmos: false,
    })),
  },
});

describe("chooseSource, asked to hear a language", () => {
  const frenchOriginal = inLanguages(original, [
    { language: "fre", isDefault: false },
    { language: "eng", isDefault: true },
  ]);
  const germanCopy = inLanguages(smallerCopy("20", 1920, 1080, 8000), [
    { language: "ger", isDefault: true },
    { language: "eng", isDefault: false },
  ]);

  it("passes over a copy without the language for one with it", () => {
    const chosen = chooseSource({
      sources: [frenchOriginal, germanCopy],
      profile: phone,
      preferredAudioLanguage: "en",
      askedAudioLanguage: "fr",
    });

    expect(chosen?.source.id).toBe("original");
    expect(chosen?.plan.audio.streamIndex).toBe(1);
  });

  it("hears the library’s language, never the copy’s own, in a copy without the one asked for", () => {
    const chosen = chooseSource({
      sources: [frenchOriginal, germanCopy],
      profile: phone,
      preferredAudioLanguage: "en",
      askedAudioLanguage: "fr",
      pinnedSourceId: "20",
    });

    expect(chosen?.source.id).toBe("20");
    expect(chosen?.plan.audio.streamIndex).toBe(2);
  });

  it("never takes a copy below the floor for the language, where nothing may shrink the picture", () => {
    const frenchCopy = inLanguages(smallerCopy("20", 1920, 1080, 8000), [
      { language: "fre", isDefault: true },
    ]);
    const englishOriginal = inLanguages(original, [{ language: "eng", isDefault: true }]);

    const chosen = chooseSource({
      sources: [englishOriginal, frenchCopy],
      profile: laptop,
      preferredAudioLanguage: "en",
      askedAudioLanguage: "fr",
      neverSmaller: true,
    });

    expect(chosen?.source.isOriginal).toBe(true);
    expect(chosen?.plan.video.kind).toBe("transcode");
  });

  it("weighs every copy as before where none carries the language", () => {
    const chosen = chooseSource({
      sources: [frenchOriginal, germanCopy],
      profile: phone,
      preferredAudioLanguage: "en",
      askedAudioLanguage: "jpn",
    });

    expect(chosen?.source.id).toBe("20");
    expect(chosen?.plan.audio.streamIndex).toBe(2);
  });
});

describe("chooseSource", () => {
  it("answers nothing where there are no files at all", () => {
    expect(chooseSource({ sources: [], profile: television })).toBeNull();
  });

  it("plays the original where that is the best thing the device can take", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000)],
      profile: television,
    });

    expect(chosen?.source.id).toBe("original");
    expect(chosen?.plan.video.kind).toBe("passthrough");
  });

  it("plays a rendition where the original would have to be encoded for this device", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000)],
      profile: phone,
    });

    expect(chosen?.source.id).toBe("10");
    expect(chosen?.plan.video.kind).toBe("passthrough");
  });

  it("takes the largest rendition the device can take without encoding", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000), smallerCopy("20", 1280, 720, 2500)],
      profile: phone,
    });

    expect(chosen?.source.id).toBe("10");
  });

  it("honours a rung the viewer pinned, because a clamped larger file is no longer passthrough", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000), smallerCopy("20", 1280, 720, 2400)],
      profile: television,
      requestedQuality: "720p",
    });

    expect(chosen?.source.id).toBe("20");
    expect(chosen?.plan.video.kind).toBe("passthrough");
  });

  it("encodes the original rather than a rendition when nothing avoids encoding", () => {
    const noCodecInCommon: DeviceProfile = {
      ...phone,
      directPlayProfiles: [{ container: "mp4", videoCodecs: ["av1"], audioCodecs: ["opus"] }],
    };

    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000)],
      profile: noCodecInCommon,
    });

    expect(chosen?.source.isOriginal).toBe(true);
    expect(chosen?.plan.video.kind).toBe("transcode");
  });

  it("encodes the original once a copy failed to play, rather than a rendition that copies", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000)],
      profile: laptop,
      converted: "picture",
    });

    expect(chosen?.source.isOriginal).toBe(true);
    expect(chosen?.isDirectPlay).toBe(false);
    expect(chosen?.plan.video.reason.code).toBe("ClientCouldNotPlayTheCopy");
  });

  it("keeps an HEVC rendition in the running, and hands a Matroska one over as it is", () => {
    const hevcCopy: PlayableSource = {
      id: "30",
      isOriginal: false,
      item: {
        ...at(remux, 1920, 1080, 5000),
        id: "3f2504e0-4f89-41d3-9a0c-0305e82c3330",
        videoRange: "SDR",
      },
      path: "/media/Films/Azkaban (2004)/.valence/30.mkv",
    };

    const sdrOnly: DeviceProfile = { ...television, supportedVideoRanges: ["SDR"] };
    const chosen = chooseSource({ sources: [original, hevcCopy], profile: sdrOnly });

    expect(chosen?.source.id).toBe("30");
    expect(chosen?.plan.video.kind).toBe("passthrough");
    expect(chosen?.isDirectPlay).toBe(true);
  });

  it("still takes an hev1 rendition, which passes the picture through but is not handed over", () => {
    const mislabelled: PlayableSource = {
      id: "40",
      isOriginal: false,
      item: {
        ...at(remux, 1920, 1080, 5000),
        id: "3f2504e0-4f89-41d3-9a0c-0305e82c3340",
        container: "mp4",
        videoRange: "SDR",
        videoCodecTag: "hev1",
      },
      path: "/media/Films/Azkaban (2004)/.valence/40.mp4",
    };

    const sdrOnly: DeviceProfile = {
      ...television,
      supportedVideoRanges: ["SDR"],
      directPlayProfiles: [
        { container: "mp4", videoCodecs: ["hevc", "h264"], audioCodecs: ["truehd", "eac3", "aac"] },
      ],
    };

    const chosen = chooseSource({ sources: [original, mislabelled], profile: sdrOnly });

    expect(chosen?.source.id).toBe("40");
    expect(chosen?.plan.video.kind).toBe("passthrough");
    expect(chosen?.isDirectPlay).toBe(false);
  });

  it("plays exactly what was pinned, whatever the reasoning would have chosen", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("10", 1920, 1080, 6000)],
      profile: phone,
      pinnedSourceId: "original",
    });

    expect(chosen?.source.id).toBe("original");
  });

  it("ignores a pin naming nothing that is there", () => {
    const chosen = chooseSource({
      sources: [original],
      profile: television,
      pinnedSourceId: "gone",
    });

    expect(chosen?.source.id).toBe("original");
  });

  it("refuses a rendition that would shrink the picture, where nothing may shrink it", () => {
    const sources = [original, smallerCopy("10", 1920, 1080, 6000)];

    expect(chooseSource({ sources, profile: laptop })?.source.id).toBe("10");

    const kept = chooseSource({ sources, profile: laptop, neverSmaller: true });

    expect(kept?.source.isOriginal).toBe(true);
    expect(kept?.plan.video.kind).toBe("transcode");
  });

  it("takes a rendition of the same picture, which shrinks nothing", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("40", 3840, 2160, 20000)],
      profile: laptop,
      neverSmaller: true,
    });

    expect(chosen?.source.id).toBe("40");
    expect(chosen?.plan.video.kind).toBe("passthrough");
  });

  it("measures the floor against the rung asked for, not against the original", () => {
    const chosen = chooseSource({
      sources: [original, smallerCopy("20", 1280, 720, 2400)],
      profile: laptop,
      requestedQuality: "720p",
      neverSmaller: true,
    });

    expect(chosen?.source.id).toBe("20");
    expect(chosen?.plan.video.kind).toBe("passthrough");
  });
});
