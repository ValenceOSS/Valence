import { describe, expect, it } from "vitest";
import { DeviceProfileSchema } from "@ValenceContracts/schemas/DeviceProfile";
import type { AudioStream } from "@ValenceContracts/schemas/MediaItem";
import { whySoundIsRefused } from "@ValenceCore/functions/whySoundIsRefused";

const profile = DeviceProfileSchema.parse({
  schemaVersion: 1,
  name: "Device",
  maxWidth: 1920,
  maxHeight: 1080,
  maxAudioChannels: 2,
  maxAudioSampleRate: 48_000,
  unsupportedAudioProfiles: ["HE-AAC"],
  supportedVideoRanges: ["SDR"],
  supportedSubtitleFormats: ["webvtt"],
  directPlayProfiles: [{ container: "mp4", videoCodecs: ["h264"], audioCodecs: ["aac"] }],
  transcodingProfiles: [
    { container: "mp4", videoCodec: "h264", audioCodec: "aac", protocol: "hls" },
  ],
});

const stream: AudioStream = {
  index: 1,
  codec: "aac",
  channels: 6,
  isDefault: true,
  isAtmos: false,
};

describe("whySoundIsRefused", () => {
  it("refuses nothing the device plays, however many channels it has", () => {
    expect(whySoundIsRefused(stream, profile)).toBeNull();
  });

  it.each([
    ["AudioCodecNotSupported", { codec: "dts" as const }],
    ["AudioSampleRateNotSupported", { sampleRate: 96_000 }],
    ["AudioProfileNotSupported", { profile: "HE-AAC" }],
  ])("says %s", (code, change) => {
    expect(whySoundIsRefused({ ...stream, ...change }, profile)?.code).toBe(code);
  });
});
