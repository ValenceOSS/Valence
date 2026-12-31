import { describe, expect, it } from "vitest";
import { DeviceProfileSchema } from "@ValenceContracts/schemas/DeviceProfile";
import type { AudioStream } from "@ValenceContracts/schemas/MediaItem";
import { soundToPlay } from "@ValenceCore/functions/soundToPlay";

const phone = DeviceProfileSchema.parse({
  schemaVersion: 1,
  name: "Phone",
  maxWidth: 2796,
  maxHeight: 1290,
  maxAudioChannels: 8,
  prefersUntouchedSound: true,
  supportedVideoRanges: ["SDR"],
  supportedSubtitleFormats: ["webvtt"],
  directPlayProfiles: [
    { container: "mp4", videoCodecs: ["hevc"], audioCodecs: ["aac", "ac3", "eac3"] },
  ],
  transcodingProfiles: [
    { container: "mp4", videoCodec: "h264", audioCodec: "aac", protocol: "hls" },
  ],
});

const dts: AudioStream = {
  index: 1,
  codec: "dts",
  channels: 8,
  language: "eng",
  title: "DTS-HD Master Audio 7.1",
  isDefault: true,
  isAtmos: false,
};

const dolby: AudioStream = {
  index: 2,
  codec: "ac3",
  channels: 6,
  language: "eng",
  title: "Dolby Digital 5.1",
  isDefault: true,
  isAtmos: false,
  bitrateKbps: 640,
};

describe("soundToPlay", () => {
  it("plays the Dolby Digital track beside a DTS one the phone cannot play", () => {
    const german = { ...dolby, index: 3, language: "ger" };

    expect(soundToPlay([dts, german, dolby], phone)?.index).toBe(2);
  });

  it("keeps the file’s own track for a device that did not ask", () => {
    expect(soundToPlay([dts, dolby], { ...phone, prefersUntouchedSound: undefined })?.index).toBe(
      1,
    );
  });

  it("keeps the track a viewer chose", () => {
    expect(soundToPlay([dts, dolby], phone, { chosenStreamIndex: 1 })?.index).toBe(1);
    expect(soundToPlay([dts, dolby], phone, { chosenStreamIndex: 2 })?.index).toBe(2);
  });

  it("keeps the file’s own track where every track would be converted anyway", () => {
    expect(soundToPlay([dts, dolby], phone, { isConvertedAnyway: true })?.index).toBe(1);
  });

  it("keeps the file’s own track where the device can play it", () => {
    expect(soundToPlay([{ ...dts, codec: "eac3" }, dolby], phone)?.index).toBe(1);
  });

  it.each([
    ["a commentary", { title: "Commentary with the director 5.1" }],
    ["a described track", { title: "Audio Description 5.1" }],
    ["stereo", { channels: 2 }],
    ["another language", { language: "ger" }],
    ["a track of no known language", { language: null }],
    ["another the device cannot play", { codec: "truehd" as const }],
  ])("never takes %s for it", (_name, change) => {
    expect(soundToPlay([dts, { ...dolby, ...change }], phone)?.index).toBe(1);
  });

  it("tells two dubs in one language apart", () => {
    const quebec = { ...dts, language: "fre", title: "VFQ DTS 5.1", channels: 6 };
    const france = { ...dolby, language: "fre", title: "VFF Dolby Digital 5.1" };
    const alsoQuebec = { ...dolby, index: 3, language: "fra", title: "VFQ AC3 5.1" };

    expect(soundToPlay([quebec, france], phone)?.index).toBe(1);
    expect(soundToPlay([quebec, france, alsoQuebec], phone)?.index).toBe(3);
  });

  it("reads a title that only names the language as saying nothing more", () => {
    const named = { ...dts, language: "ger", title: "Deutsch" };
    const inEnglish = { ...dolby, language: "deu", title: "German 5.1" };

    expect(soundToPlay([named, inEnglish], phone)?.index).toBe(2);
  });

  it("leaves a track of no known language alone, since nothing says another is the same", () => {
    expect(
      soundToPlay(
        [
          { ...dts, language: null },
          { ...dolby, language: null },
        ],
        phone,
      )?.index,
    ).toBe(1);
  });

  it("takes the fullest of several, then the highest bitrate", () => {
    const lower = { ...dolby, index: 3, bitrateKbps: 448 };
    const wide = { ...dolby, index: 4, codec: "eac3" as const, channels: 8 };

    expect(soundToPlay([dts, lower, dolby], phone)?.index).toBe(2);
    expect(soundToPlay([dts, lower, dolby, wide], phone)?.index).toBe(4);
  });

  it.each(["E-AC-3 5.1", "EAC3 5.1", "E-AC-3 5.1 @ 640 kbps"])(
    'plays a Dolby Digital Plus track titled "%s"',
    (title) => {
      expect(soundToPlay([dts, { ...dolby, codec: "eac3", title }], phone)?.index).toBe(2);
    },
  );

  it("plays a track whose title runs its format into its layout", () => {
    const own = { ...dts, title: "DTS-HD MA5.1" };

    expect(soundToPlay([own, { ...dolby, title: "DD5.1" }], phone)?.index).toBe(2);
  });

  it("keeps the file’s own version rather than another", () => {
    const own = { ...dts, title: "Version 1.2 DTS 7.1" };

    expect(soundToPlay([own, { ...dolby, title: "Version 1.3 AC3 5.1" }], phone)?.index).toBe(1);
  });

  it("keeps the file’s own mix rather than one from another year", () => {
    const own = { ...dts, title: "Original 1977 Mix DTS 7.1" };

    expect(soundToPlay([own, { ...dolby, title: "Original 1997 Mix AC3 5.1" }], phone)?.index).toBe(
      1,
    );
    expect(soundToPlay([own, { ...dolby, title: "Original 1977 Mix AC3 5.1" }], phone)?.index).toBe(
      2,
    );
  });

  it("knows a language by a name of several words", () => {
    const own = { ...dts, language: "vie", title: "Tiếng Việt DTS 7.1" };
    const other = { ...dolby, language: "vie", title: "Vietnamese AC3 5.1" };

    expect(soundToPlay([own, other], phone)?.index).toBe(2);
  });

  it("copes with a language written as a name rather than a code", () => {
    const own = { ...dts, language: "Tiếng Việt" };

    expect(soundToPlay([own, dolby], phone)?.index).toBe(1);
    expect(soundToPlay([own, { ...dolby, language: "Tiếng Việt" }], phone)?.index).toBe(2);
  });

  it("is nothing for a file with no sound", () => {
    expect(soundToPlay([], phone)).toBeUndefined();
  });
});
