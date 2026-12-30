import { describe, expect, it } from "vitest";
import type { MediaItem } from "@ValenceContracts/schemas/MediaItem";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";
import { negotiatePlayback } from "./negotiatePlayback";

const media: MediaItem = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  title: "Sample Film",
  container: "mkv",
  durationSeconds: 7200,
  videoCodec: "hevc",
  videoRange: "HDR10",
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 3840,
  height: 2160,
  bitrateKbps: 24000,
  audioStreams: [
    { index: 1, codec: "truehd", channels: 8, language: "eng", isDefault: true, isAtmos: true },
  ],
  subtitleStreams: [],
};

const profile: DeviceProfile = {
  schemaVersion: 1,
  name: "Living room TV",
  maxWidth: 3840,
  maxHeight: 2160,
  maxBitrateKbps: 40000,
  maxAudioChannels: 8,
  supportedVideoRanges: ["SDR", "HDR10"],
  tenBitVideoCodecs: [],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  needsIdrKeyframes: false,
  unsupportedAudioProfiles: [],
  supportedSubtitleFormats: ["srt", "webvtt"],
  directPlayProfiles: [
    { container: "mkv", videoCodecs: ["hevc", "h264"], audioCodecs: ["truehd", "aac"] },
  ],
  transcodingProfiles: [
    { container: "ts", videoCodec: "h264", audioCodec: "aac", protocol: "hls" },
  ],
};

const unlimited: DeviceProfile = { ...profile, maxBitrateKbps: undefined };

const tenBitHevc: DeviceProfile = {
  ...profile,
  tenBitVideoCodecs: ["hevc"],
  transcodingProfiles: [
    { container: "mp4", videoCodec: "hevc", audioCodec: "aac", protocol: "hls" },
  ],
};

describe("negotiatePlayback", () => {
  it.each([
    [512, 2, 128, 384],
    [2000, 6, 500, 1500],
    [8000, 6, 768, 7232],
  ])(
    "keeps converted sound and picture together within a limit of %i kb/s",
    (maxBitrateKbps, channels, soundKbps, pictureKbps) => {
      const plan = negotiatePlayback(
        {
          ...media,
          audioStreams: [
            {
              index: 1,
              codec: "dts",
              channels: 6,
              language: "eng",
              isDefault: true,
              isAtmos: false,
            },
          ],
        },
        { ...profile, maxBitrateKbps },
      );

      expect(plan.audio).toMatchObject({ kind: "transcode", channels, maxBitrateKbps: soundKbps });
      expect(plan.video).toMatchObject({ kind: "transcode", maxBitrateKbps: pictureKbps });
    },
  );

  it("passes every axis through when the client supports the source", () => {
    const plan = negotiatePlayback(media, profile);

    expect(plan.container.kind).toBe("passthrough");
    expect(plan.video.kind).toBe("passthrough");
    expect(plan.audio.kind).toBe("passthrough");
    expect(plan.subtitles.kind).toBe("none");
  });

  it("remuxes when only the container is unsupported", () => {
    const plan = negotiatePlayback({ ...media, container: "avi" }, profile);

    expect(plan.container).toMatchObject({ kind: "remux", target: "ts" });
    expect(plan.video.kind).toBe("passthrough");
    expect(plan.audio.kind).toBe("passthrough");
  });

  it("remuxes a container the client plays, holding a codec it plays only in another", () => {
    const firefox: DeviceProfile = {
      ...profile,
      directPlayProfiles: [
        { container: "mp4", videoCodecs: ["h264", "hevc"], audioCodecs: ["aac"] },
        { container: "mkv", videoCodecs: ["h264", "vp9"], audioCodecs: ["aac", "opus"] },
      ],
    };
    const episode: MediaItem = {
      ...media,
      videoRange: "SDR",
      audioStreams: [
        { index: 1, codec: "aac", channels: 2, language: "jpn", isDefault: true, isAtmos: false },
      ],
    };

    const plan = negotiatePlayback(episode, firefox);

    expect(plan.container).toMatchObject({ kind: "remux", target: "ts" });
    expect(plan.container.reason.detail.message).toBe(
      "Client doesn’t support hevc with this audio in the mkv container",
    );
    expect(plan.video.kind).toBe("passthrough");
    expect(plan.audio.kind).toBe("passthrough");
  });

  it("remuxes a container the client plays, holding sound it plays only in another", () => {
    const narrow: DeviceProfile = {
      ...profile,
      directPlayProfiles: [
        { container: "mp4", videoCodecs: ["hevc"], audioCodecs: ["truehd"] },
        { container: "mkv", videoCodecs: ["hevc"], audioCodecs: ["aac"] },
      ],
    };

    expect(negotiatePlayback(media, narrow).container.kind).toBe("remux");
  });

  it("keeps the container where the stream it does not hold is being re-encoded anyway", () => {
    const plan = negotiatePlayback(
      {
        ...media,
        videoCodec: "av1",
        audioStreams: [
          { index: 1, codec: "dts", channels: 6, language: "eng", isDefault: true, isAtmos: false },
        ],
      },
      profile,
    );

    expect(plan.container.kind).toBe("passthrough");
    expect(plan.video.kind).toBe("transcode");
    expect(plan.audio.kind).toBe("transcode");
  });

  it("transcodes video when the codec is unsupported", () => {
    const plan = negotiatePlayback({ ...media, videoCodec: "av1" }, profile);

    expect(plan.video).toMatchObject({ kind: "transcode", codec: "h264" });
    expect(plan.video.reason.code).toBe("VideoCodecNotSupported");
  });

  it("does not touch audio when the video range is unsupported", () => {
    const sdrOnly: DeviceProfile = { ...profile, supportedVideoRanges: ["SDR"] };

    const plan = negotiatePlayback(media, sdrOnly);

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("VideoRangeNotSupported");
    expect(plan.audio.kind).toBe("passthrough");
  });

  it("copies a Dolby Vision source whose base layer is a range the client reads", () => {
    const profile81 = {
      ...media,
      videoRange: "DolbyVision" as const,
      videoRangeBase: "HDR10" as const,
    };

    const plan = negotiatePlayback(profile81, profile);

    expect(plan.video.kind).toBe("passthrough");
  });

  it("copies an HDR10+ source to an HDR10 client, which reads the layer underneath it", () => {
    const plus = { ...media, videoRange: "HDR10Plus" as const, videoRangeBase: "HDR10" as const };

    const plan = negotiatePlayback(plus, profile);

    expect(plan.video.kind).toBe("passthrough");
  });

  it("re-encodes a Dolby Vision source with no base layer anything else can read", () => {
    const profile5 = {
      ...media,
      videoRange: "DolbyVision" as const,
      videoRangeBase: "DolbyVision" as const,
    };

    const plan = negotiatePlayback(profile5, profile);

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("VideoRangeNotSupported");
  });

  it("re-encodes a source read as a range this client still cannot show", () => {
    const hlgBase = {
      ...media,
      videoRange: "DolbyVision" as const,
      videoRangeBase: "HLG" as const,
    };

    const plan = negotiatePlayback(hlgBase, profile);

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("VideoRangeNotSupported");
  });

  it("re-encodes a Dolby Vision source that predates knowing what is underneath it", () => {
    const unprobed = { ...media, videoRange: "DolbyVision" as const };

    const plan = negotiatePlayback(unprobed, profile);

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("VideoRangeNotSupported");
  });

  it("encodes to the base layer rather than flattening it, where something else forces a transcode", () => {
    const profile81 = {
      ...media,
      videoRange: "DolbyVision" as const,
      videoRangeBase: "HDR10" as const,
      videoCodec: "av1",
    };

    const plan = negotiatePlayback(profile81, tenBitHevc);

    expect(plan.video).toMatchObject({ kind: "transcode", range: "HDR10" });
  });

  it("will not copy a source whose keyframes cannot be cut into playable segments", () => {
    const openGop = { ...media, canCopySegments: false };

    const plan = negotiatePlayback(openGop, profile);

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("VideoNotSegmentable");
  });

  it("will not copy ten bit video to a client that only claimed eight", () => {
    const tenBit = { ...media, videoBitDepth: 10 };

    const plan = negotiatePlayback(tenBit, profile);

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("VideoProfileNotSupported");
  });

  it("copies ten bit video to a client that says it can decode it", () => {
    const tenBit = { ...media, videoBitDepth: 10, videoRange: "SDR" as const };
    const capable: DeviceProfile = { ...profile, tenBitVideoCodecs: ["hevc"] };

    const plan = negotiatePlayback(tenBit, capable);

    expect(plan.video.kind).toBe("passthrough");
  });

  it("copies eight bit video to a client that claimed nothing about ten", () => {
    const eightBit = { ...media, videoRange: "SDR" as const };

    const plan = negotiatePlayback(eightBit, { ...profile, supportedVideoRanges: ["SDR"] });

    expect(plan.video.kind).toBe("passthrough");
  });

  it("sends a heavy source as it is where nothing stated a ceiling to hold it to", () => {
    const heavy = { ...media, bitrateKbps: 25756 };

    const plan = negotiatePlayback(heavy, unlimited);

    expect(plan.video.kind).toBe("passthrough");
  });

  it("still holds a heavy source to a rung the viewer pinned, ceiling or no ceiling", () => {
    const heavy = { ...media, bitrateKbps: 25756 };

    const plan = negotiatePlayback(heavy, unlimited, {
      maxWidth: 3840,
      maxHeight: 2160,
      maxVideoBitrateKbps: 8000,
      maxAudioBitrateKbps: 128,
    });

    expect(plan.video.kind).toBe("transcode");
    expect(plan.video.reason.code).toBe("UserForcedTranscode");
  });

  it("encodes to what the source is worth where nothing capped it", () => {
    const modest = { ...media, bitrateKbps: 8900, videoCodec: "av1" as const };

    const plan = negotiatePlayback(modest, { ...unlimited, supportedVideoRanges: ["SDR"] });

    expect(plan.video).toMatchObject({ kind: "transcode", codec: "h264" });
    expect(plan.video.kind === "transcode" && plan.video.maxBitrateKbps).toBeGreaterThan(8900);
  });

  it("preserves a supported HDR range through a bitrate transcode", () => {
    const lowBitrate: DeviceProfile = { ...tenBitHevc, maxBitrateKbps: 8000 };

    const plan = negotiatePlayback(media, lowBitrate);

    expect(plan.video).toMatchObject({ kind: "transcode", range: "HDR10" });
    expect(plan.video.reason.code).toBe("VideoBitrateAboveLimit");
  });

  it("tone maps a conversion into a codec the client only takes at eight bits", () => {
    const lowBitrate: DeviceProfile = { ...profile, maxBitrateKbps: 8000 };

    const plan = negotiatePlayback(media, lowBitrate);

    expect(plan.video).toMatchObject({ kind: "transcode", codec: "h264", range: "SDR" });
  });

  it("tone maps a copy the client could not play, converted to eight bits", () => {
    const plan = negotiatePlayback(media, profile, null, null, null, "picture");

    expect(plan.video).toMatchObject({ kind: "transcode", range: "SDR" });
  });

  it("encodes near what the source spends rather than at what the client would allow", () => {
    const modest = { ...media, bitrateKbps: 8900, videoCodec: "hevc" as const };
    const roomy: DeviceProfile = { ...profile, maxBitrateKbps: 20000, tenBitVideoCodecs: [] };

    const plan = negotiatePlayback(modest, { ...roomy, supportedVideoRanges: ["SDR"] });

    expect(plan.video).toMatchObject({ kind: "transcode", codec: "h264", maxBitrateKbps: 14833 });
  });

  it("never asks for more than the client said it can carry", () => {
    const heavy = { ...media, bitrateKbps: 18000, videoCodec: "hevc" as const };
    const capped: DeviceProfile = { ...profile, maxBitrateKbps: 20000 };

    const plan = negotiatePlayback(heavy, { ...capped, supportedVideoRanges: ["SDR"] });

    expect(plan.video).toMatchObject({ kind: "transcode", maxBitrateKbps: 20000 });
  });

  describe("the facts a client refuses a direct play over", () => {
    const sdr = { ...media, videoRange: "SDR" as const };
    const capable: DeviceProfile = { ...profile, supportedVideoRanges: ["SDR"] };

    it("transcodes a level the client does not decode", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoLevel: 153 },
        { ...capable, maxVideoLevels: { hevc: 120 } },
      );

      expect(plan.video.reason.code).toBe("VideoLevelNotSupported");
    });

    it("copies a level the client does decode", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoLevel: 120 },
        { ...capable, maxVideoLevels: { hevc: 120 } },
      );

      expect(plan.video.kind).toBe("passthrough");
    });

    it("reads the level ceiling for the source codec rather than any codec", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoLevel: 153 },
        { ...capable, maxVideoLevels: { h264: 51 } },
      );

      expect(plan.video.kind).toBe("passthrough");
    });

    it("transcodes a frame rate above what the client accepts", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoFrameRate: 60 },
        { ...capable, maxFrameRate: 30 },
      );

      expect(plan.video.reason.code).toBe("VideoFramerateNotSupported");
    });

    it("transcodes interlaced video for a client that cannot deinterlace", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoIsInterlaced: true },
        { ...capable, canPlayInterlaced: false },
      );

      expect(plan.video.reason.code).toBe("InterlacedVideoNotSupported");
    });

    it("transcodes more reference frames than the decoder can hold", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoRefFrames: 9 },
        { ...capable, maxRefFrames: 4 },
      );

      expect(plan.video.reason.code).toBe("RefFramesNotSupported");
    });

    it("transcodes non-square pixels for a client that shows every picture square", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoPixelAspect: "4/3" },
        { ...capable, canPlayAnamorphic: false },
      );

      expect(plan.video.reason.code).toBe("AnamorphicVideoNotSupported");
    });

    it("leaves square pixels alone even where the client cannot rotate", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoPixelAspect: "1/1" },
        { ...capable, canPlayAnamorphic: false },
      );

      expect(plan.video.kind).toBe("passthrough");
    });

    it("transcodes rotated video for a client that cannot turn it back", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoRotationDegrees: 90 },
        { ...capable, canRotate: false },
      );

      expect(plan.video.reason.code).toBe("VideoRotationNotSupported");
    });

    it("treats a rotation of a full turn as no rotation", () => {
      const plan = negotiatePlayback(
        { ...sdr, videoRotationDegrees: 360 },
        { ...capable, canRotate: false },
      );

      expect(plan.video.kind).toBe("passthrough");
    });

    it("passes through every fact the client stated no limit on", () => {
      const plan = negotiatePlayback(
        {
          ...sdr,
          videoLevel: 186,
          videoFrameRate: 120,
          videoRefFrames: 16,
          videoPixelAspect: "4/3",
          videoRotationDegrees: 90,
        },
        capable,
      );

      expect(plan.video.kind).toBe("passthrough");
    });

    it("transcodes a sample rate above what the client accepts", () => {
      const highRate = {
        ...sdr,
        audioStreams: [{ ...media.audioStreams[0]!, sampleRate: 96000 }],
      };

      const plan = negotiatePlayback(highRate, { ...capable, maxAudioSampleRate: 48000 });

      expect(plan.audio.reason.code).toBe("AudioSampleRateNotSupported");
    });

    it("transcodes an audio profile the client cannot decode", () => {
      const highEfficiency = {
        ...sdr,
        audioStreams: [{ ...media.audioStreams[0]!, profile: "HE-AAC" }],
      };

      const plan = negotiatePlayback(highEfficiency, {
        ...capable,
        unsupportedAudioProfiles: ["HE-AAC"],
      });

      expect(plan.audio.reason.code).toBe("AudioProfileNotSupported");
    });
  });

  it("tone maps to SDR only when the client cannot render the source range", () => {
    const sdrOnly: DeviceProfile = { ...profile, supportedVideoRanges: ["SDR"] };

    const plan = negotiatePlayback(media, sdrOnly);

    expect(plan.video).toMatchObject({ kind: "transcode", range: "SDR" });
  });

  it("does not touch video when only the audio codec is unsupported", () => {
    const noTrueHd: DeviceProfile = {
      ...profile,
      directPlayProfiles: [
        { container: "mkv", videoCodecs: ["hevc", "h264"], audioCodecs: ["aac"] },
      ],
    };

    const plan = negotiatePlayback(media, noTrueHd);

    expect(plan.video.kind).toBe("passthrough");
    expect(plan.audio).toMatchObject({ kind: "transcode", codec: "aac" });
  });

  it("leaves the channels alone where the client can decode the track itself", () => {
    const stereoOnly: DeviceProfile = { ...profile, maxAudioChannels: 2 };

    const plan = negotiatePlayback(media, stereoOnly);

    expect(plan.audio.kind).toBe("passthrough");
  });

  it("passes a surround track through to a client with the channels for it", () => {
    const surround = {
      ...media,
      audioStreams: [
        { index: 1, codec: "aac", channels: 6, language: "eng", isDefault: true, isAtmos: false },
      ],
    };

    const plan = negotiatePlayback(surround, { ...profile, maxAudioChannels: 6 });

    expect(plan.audio).toMatchObject({ kind: "passthrough" });
  });

  it("passes that same track to a client whose output only takes two, which folds it down itself", () => {
    const surround = {
      ...media,
      audioStreams: [
        { index: 1, codec: "aac", channels: 6, language: "eng", isDefault: true, isAtmos: false },
      ],
    };

    const plan = negotiatePlayback(surround, { ...profile, maxAudioChannels: 2 });

    expect(plan.audio.kind).toBe("passthrough");
  });

  it("still encodes to the channels a client has, once something else has forced an encode", () => {
    const surround = {
      ...media,
      audioStreams: [
        {
          index: 1,
          codec: "truehd",
          channels: 6,
          language: "eng",
          isDefault: true,
          isAtmos: false,
        },
      ],
    };

    const noTrueHd: DeviceProfile = {
      ...profile,
      maxAudioChannels: 2,
      directPlayProfiles: [
        { container: "mkv", videoCodecs: ["hevc", "h264"], audioCodecs: ["aac"] },
      ],
    };

    const plan = negotiatePlayback(surround, noTrueHd);

    expect(plan.audio).toMatchObject({ kind: "transcode", codec: "aac", channels: 2 });
  });

  describe("for a client that asks for surround in Dolby Digital Plus", () => {
    const dts = {
      ...media,
      audioStreams: [
        { index: 1, codec: "dts", channels: 6, language: "eng", isDefault: true, isAtmos: false },
      ],
    };

    const apple: DeviceProfile = {
      ...profile,
      surroundAudioCodec: "eac3",
      directPlayProfiles: [
        { container: "mkv", videoCodecs: ["hevc", "h264"], audioCodecs: ["aac", "eac3"] },
      ],
    };

    it("encodes a 5.1 track it cannot play as Dolby Digital Plus at 640 kb/s", () => {
      const plan = negotiatePlayback(dts, apple);

      expect(plan.audio).toMatchObject({
        kind: "transcode",
        codec: "eac3",
        channels: 6,
        maxBitrateKbps: 640,
        reason: { code: "AudioCodecNotSupported" },
      });
    });

    it("keeps AAC for a client that did not ask", () => {
      const plan = negotiatePlayback(dts, { ...apple, surroundAudioCodec: undefined });

      expect(plan.audio).toMatchObject({ kind: "transcode", codec: "aac", maxBitrateKbps: 768 });
    });

    it("plans for the track a viewer chose rather than the file’s own", () => {
      const both: MediaItem = {
        ...media,
        audioStreams: [
          { index: 1, codec: "dts", channels: 8, language: "eng", isDefault: true, isAtmos: false },
          {
            index: 2,
            codec: "eac3",
            channels: 6,
            language: "eng",
            isDefault: false,
            isAtmos: false,
          },
        ],
      };
      const choosing = (index: number) =>
        negotiatePlayback(both, apple, null, null, null, null, null, index).audio;

      expect(choosing(1)).toMatchObject({ kind: "transcode", streamIndex: 1, channels: 8 });
      expect(choosing(2)).toMatchObject({ kind: "passthrough", streamIndex: 2 });
    });

    it("folds surround into stereo at a quality step that holds sound to 128 kb/s", () => {
      const plan = negotiatePlayback(dts, apple, {
        maxWidth: 854,
        maxHeight: 480,
        maxVideoBitrateKbps: 1000,
        maxAudioBitrateKbps: 128,
      });

      expect(plan.audio).toMatchObject({
        kind: "transcode",
        codec: "aac",
        channels: 2,
        maxBitrateKbps: 128,
      });
    });

    it("keeps AAC where the encode is stereo", () => {
      const plan = negotiatePlayback(dts, { ...apple, maxAudioChannels: 2 });

      expect(plan.audio).toMatchObject({ kind: "transcode", codec: "aac", channels: 2 });
    });

    it("keeps AAC for a 7.1 track rather than lose two channels", () => {
      const wide = {
        ...media,
        audioStreams: [
          { index: 1, codec: "dts", channels: 8, language: "eng", isDefault: true, isAtmos: false },
        ],
      };

      const plan = negotiatePlayback(wide, apple);

      expect(plan.audio).toMatchObject({
        kind: "transcode",
        codec: "aac",
        channels: 8,
        maxBitrateKbps: 1024,
      });
    });

    it("keeps AAC where the viewer pinned a quality, at the ceiling it sets", () => {
      const plan = negotiatePlayback(dts, apple, {
        maxWidth: 1920,
        maxHeight: 1080,
        maxVideoBitrateKbps: 8000,
        maxAudioBitrateKbps: 192,
      });

      expect(plan.audio).toMatchObject({ kind: "transcode", codec: "aac", maxBitrateKbps: 192 });
    });

    it("keeps AAC where the client could not play the sound it was sent", () => {
      const plan = negotiatePlayback(dts, apple, null, null, null, "pictureAndSound");

      expect(plan.audio).toMatchObject({ kind: "transcode", codec: "aac" });
    });
  });

  it("passes a picture larger than the screen through, rather than re-encoding it to fit", () => {
    const hd: DeviceProfile = { ...profile, maxWidth: 1920, maxHeight: 1080 };

    const plan = negotiatePlayback(media, hd);

    expect(plan.video.kind).toBe("passthrough");
  });

  it("still refuses a picture the decoder itself cannot take, which is the real limit", () => {
    const modest: DeviceProfile = { ...profile, maxVideoLevels: { hevc: 120 } };

    const plan = negotiatePlayback({ ...media, videoLevel: 153 }, modest);

    expect(plan.video.reason.code).toBe("VideoLevelNotSupported");
  });

  it("passes supported text subtitles through once one is asked for", () => {
    const withSubs: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "srt", language: "eng", isForced: false }],
    };

    const plan = negotiatePlayback(withSubs, profile, undefined, undefined, 2);

    expect(plan.subtitles).toMatchObject({ kind: "passthrough", streamIndex: 2 });
  });

  it("converts unsupported text subtitles to a sidecar rather than burning in", () => {
    const withSubs: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "ass", language: "eng", isForced: false }],
    };

    const plan = negotiatePlayback(withSubs, profile, undefined, undefined, 2);

    expect(plan.subtitles).toMatchObject({ kind: "sidecar", format: "webvtt" });
  });

  it("leaves an ordinary text track off until somebody asks for it", () => {
    const withSubs: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "srt", language: "eng", isForced: false }],
    };

    expect(negotiatePlayback(withSubs, profile).subtitles.kind).toBe("none");
  });

  it("turns on a forced track in the language being heard", () => {
    const withSubs: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "srt", language: "eng", isForced: true }],
    };

    expect(negotiatePlayback(withSubs, profile).subtitles).toMatchObject({
      kind: "passthrough",
      streamIndex: 2,
    });
  });

  it("ignores a forced track belonging to a dub nobody is listening to", () => {
    const withSubs: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "srt", language: "ita", isForced: true }],
    };

    expect(negotiatePlayback(withSubs, profile).subtitles.kind).toBe("none");
  });

  it("prefers a forced text track over a forced picture one, to avoid burning in", () => {
    const both: MediaItem = {
      ...media,
      subtitleStreams: [
        { index: 2, format: "pgs", language: "eng", isForced: true },
        { index: 3, format: "srt", language: "eng", isForced: true },
      ],
    };

    expect(negotiatePlayback(both, profile).subtitles).toMatchObject({
      kind: "passthrough",
      streamIndex: 3,
    });
  });

  it("takes the forced picture track where that is the only forced one there is", () => {
    const onlyPictures: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "pgs", language: "eng", isForced: true }],
    };

    expect(negotiatePlayback(onlyPictures, profile).subtitles).toMatchObject({
      kind: "burnIn",
      streamIndex: 2,
    });
  });

  it("does not reach past the first subtitle stream to find something to turn on", () => {
    const many: MediaItem = {
      ...media,
      subtitleStreams: [
        { index: 2, format: "srt", language: "eng", isForced: false },
        { index: 3, format: "srt", language: "fra", isForced: false },
      ],
    };

    expect(negotiatePlayback(many, profile).subtitles.kind).toBe("none");
  });

  const withPgs = (isForced = false): MediaItem => ({
    ...media,
    subtitleStreams: [{ index: 2, format: "pgs", language: "eng", isForced }],
  });

  it("burns in image based subtitles a viewer asked for", () => {
    const plan = negotiatePlayback(withPgs(), profile, undefined, undefined, 2);

    expect(plan.subtitles).toMatchObject({ kind: "burnIn", streamIndex: 2 });
  });

  it("burns in a text track the device could have drawn, for a screen it is cast to", () => {
    const withSubs: MediaItem = {
      ...media,
      subtitleStreams: [{ index: 2, format: "webvtt", language: "eng", isForced: false }],
    };

    const plan = negotiatePlayback(withSubs, profile, undefined, undefined, 2, undefined, "chosen");

    expect(plan.subtitles).toMatchObject({ kind: "burnIn", streamIndex: 2 });
  });

  it("burns in a subtitle file kept beside the film, which no stream of its own holds", () => {
    const plan = negotiatePlayback(media, profile, undefined, undefined, null, undefined, "file");

    expect(plan.subtitles).toMatchObject({ kind: "burnIn", streamIndex: null });
  });

  it("burns in nothing for a cast where no track was chosen", () => {
    const plan = negotiatePlayback(
      withPgs(),
      profile,
      undefined,
      undefined,
      null,
      undefined,
      "chosen",
    );

    expect(plan.subtitles.kind).toBe("none");
  });

  it("leaves image based subtitles off until somebody asks for them", () => {
    const plan = negotiatePlayback(withPgs(), profile);

    expect(plan.subtitles.kind).toBe("none");
  });

  it("says why they are off, rather than reading as a file with no subtitles", () => {
    const plan = negotiatePlayback(withPgs(), profile);

    expect(plan.subtitles.reason.detail.message).toContain("No subtitles selected");
  });

  it("still burns in a forced track, which is meant to be read either way", () => {
    const plan = negotiatePlayback(withPgs(true), profile);

    expect(plan.subtitles).toMatchObject({ kind: "burnIn", streamIndex: 2 });
  });

  it("never burns in a track nobody chose just because another one was asked for", () => {
    const twoTracks: MediaItem = {
      ...media,
      subtitleStreams: [
        { index: 2, format: "pgs", language: "eng", isForced: false },
        { index: 3, format: "pgs", language: "fra", isForced: false },
      ],
    };

    expect(negotiatePlayback(twoTracks, profile, undefined, undefined, 3).subtitles).toMatchObject({
      kind: "burnIn",
      streamIndex: 3,
    });
  });

  it("always populates a reason on every axis", () => {
    const plan = negotiatePlayback(media, profile);

    expect(plan.container.reason.detail).not.toBe("");
    expect(plan.video.reason.detail).not.toBe("");
    expect(plan.audio.reason.detail).not.toBe("");
    expect(plan.subtitles.reason.detail).not.toBe("");
  });

  describe("preferred audio language", () => {
    const multilingual: MediaItem = {
      ...media,
      audioStreams: [
        { index: 1, codec: "truehd", channels: 8, language: "deu", isDefault: true, isAtmos: true },
        { index: 2, codec: "aac", channels: 2, language: "eng", isDefault: false, isAtmos: false },
      ],
    };

    it("picks the stream matching the preferred language over the default", () => {
      const plan = negotiatePlayback(multilingual, profile, null, "en");

      expect(plan.audio).toMatchObject({ streamIndex: 2 });
    });

    it("accepts language written in any of the forms a file might use", () => {
      const plan = negotiatePlayback(multilingual, profile, null, "english");

      expect(plan.audio).toMatchObject({ streamIndex: 2 });
    });

    it("falls back to the default stream when no stream matches", () => {
      const plan = negotiatePlayback(multilingual, profile, null, "fr");

      expect(plan.audio).toMatchObject({ streamIndex: 1 });
    });

    it("falls back to the default stream when no language is preferred", () => {
      const plan = negotiatePlayback(multilingual, profile);

      expect(plan.audio).toMatchObject({ streamIndex: 1 });
    });

    it("records the streamIndex actually chosen even with no preference at all", () => {
      const plan = negotiatePlayback(media, profile);

      expect(plan.audio).toMatchObject({ streamIndex: 1 });
    });
  });

  describe("quality clamp", () => {
    it("leaves the plan untouched when there is no clamp", () => {
      const plan = negotiatePlayback(media, profile, null);

      expect(plan.video.kind).toBe("passthrough");
    });

    it("forces a resolution transcode below what the device alone would require", () => {
      const plan = negotiatePlayback(media, profile, {
        maxWidth: 1280,
        maxHeight: 720,
        maxVideoBitrateKbps: 2500,
        maxAudioBitrateKbps: null,
      });

      expect(plan.video).toMatchObject({
        kind: "transcode",
        maxWidth: 1280,
        maxHeight: 720,
        maxBitrateKbps: 2500,
      });
      expect(plan.video.reason.code).toBe("UserForcedTranscode");
    });

    it("builds the smaller picture of a modest source from what it spends, below the rung", () => {
      const modest: MediaItem = { ...media, videoCodec: "hevc", bitrateKbps: 1520 };

      const plan = negotiatePlayback(modest, profile, {
        maxWidth: 1280,
        maxHeight: 720,
        maxVideoBitrateKbps: 2500,
        maxAudioBitrateKbps: null,
      });

      expect(plan.video.kind).toBe("transcode");
      expect(plan.video.kind === "transcode" && plan.video.maxBitrateKbps).toBeLessThan(2500);
    });

    it("attributes the transcode to the device, not the clamp, when the device is the tighter limit", () => {
      const weak: DeviceProfile = {
        ...profile,
        maxWidth: 640,
        maxHeight: 360,
        maxBitrateKbps: 700,
      };

      const plan = negotiatePlayback(media, weak, {
        maxWidth: 1280,
        maxHeight: 720,
        maxVideoBitrateKbps: 2500,
        maxAudioBitrateKbps: null,
      });

      expect(plan.video.reason.code).not.toBe("UserForcedTranscode");
    });

    it("never loosens the bitrate beyond the device profile, whatever was pinned", () => {
      const weak: DeviceProfile = {
        ...profile,
        maxWidth: 640,
        maxHeight: 360,
        maxBitrateKbps: 700,
      };

      const plan = negotiatePlayback(media, weak, {
        maxWidth: 2560,
        maxHeight: 1440,
        maxVideoBitrateKbps: 8000,
        maxAudioBitrateKbps: null,
      });

      expect(plan.video).toMatchObject({ maxBitrateKbps: 700 });
    });

    it("lets a pinned rung ask for more picture than the screen, as every service does", () => {
      const smallScreen: DeviceProfile = { ...profile, maxWidth: 1920, maxHeight: 1080 };

      const plan = negotiatePlayback(media, smallScreen, {
        maxWidth: 3840,
        maxHeight: 2160,
        maxVideoBitrateKbps: 15_000,
        maxAudioBitrateKbps: null,
      });

      expect(plan.video).toMatchObject({ maxWidth: 3840, maxHeight: 2160 });
    });

    it("leaves the original at its own size, a rung being the deliberate part", () => {
      const smallScreen: DeviceProfile = { ...profile, maxWidth: 1920, maxHeight: 1080 };

      const plan = negotiatePlayback(media, smallScreen, null);

      expect(plan.video.kind).toBe("passthrough");
    });

    it("sizes an encode for the screen once a rung has asked for one", () => {
      const smallScreen: DeviceProfile = { ...profile, maxWidth: 1920, maxHeight: 1080 };

      const plan = negotiatePlayback(media, smallScreen, {
        maxWidth: 1280,
        maxHeight: 720,
        maxVideoBitrateKbps: 3000,
        maxAudioBitrateKbps: null,
      });

      expect(plan.video).toMatchObject({ kind: "transcode", maxWidth: 1280, maxHeight: 720 });
    });

    it("leaves audio alone when the clamp does not compress it", () => {
      const plan = negotiatePlayback(media, profile, {
        maxWidth: 1920,
        maxHeight: 1080,
        maxVideoBitrateKbps: 4500,
        maxAudioBitrateKbps: null,
      });

      expect(plan.audio.kind).toBe("passthrough");
    });

    it("forces audio compression when the clamp asks for it", () => {
      const plan = negotiatePlayback(media, profile, {
        maxWidth: 854,
        maxHeight: 480,
        maxVideoBitrateKbps: 1000,
        maxAudioBitrateKbps: 128,
      });

      expect(plan.audio).toMatchObject({ kind: "transcode", maxBitrateKbps: 128 });
      expect(plan.audio.reason.code).toBe("UserForcedTranscode");
    });

    it("uses the compressed bitrate even when audio must transcode for another reason", () => {
      const noTrueHd: DeviceProfile = {
        ...profile,
        directPlayProfiles: [
          { container: "mkv", videoCodecs: ["hevc", "h264"], audioCodecs: ["aac"] },
        ],
      };

      const plan = negotiatePlayback(media, noTrueHd, {
        maxWidth: 854,
        maxHeight: 480,
        maxVideoBitrateKbps: 1000,
        maxAudioBitrateKbps: 128,
      });

      expect(plan.audio).toMatchObject({ kind: "transcode", maxBitrateKbps: 128 });
      expect(plan.audio.reason.code).toBe("AudioCodecNotSupported");
    });
  });

  it("leaves audio alone on a file that has none", () => {
    const plan = negotiatePlayback({ ...media, audioStreams: [] }, profile);

    expect(plan.audio).toMatchObject({
      kind: "passthrough",
      streamIndex: null,
      reason: { code: "ClientSupportsSource" },
    });
  });

  describe("a codec nobody listed", () => {
    it("transcodes a video codec no client claims rather than refusing the file", () => {
      const plan = negotiatePlayback({ ...media, videoCodec: "mpeg4" }, profile);

      expect(plan.video.kind).toBe("transcode");
      expect(plan.video.reason.code).toBe("VideoCodecNotSupported");
    });

    it("transcodes an audio codec no client claims", () => {
      const plan = negotiatePlayback(
        {
          ...media,
          audioStreams: [{ index: 1, codec: "mp2", channels: 2, isDefault: true, isAtmos: false }],
        },
        profile,
      );

      expect(plan.audio.kind).toBe("transcode");
      expect(plan.audio.reason.code).toBe("AudioCodecNotSupported");
    });

    it("remuxes a container Valence could not name", () => {
      const plan = negotiatePlayback({ ...media, container: "unknown" }, profile);

      expect(plan.container.kind).not.toBe("directPlay");
    });

    it("holds for a codec that does not exist yet", () => {
      const plan = negotiatePlayback({ ...media, videoCodec: "ffv2" }, profile);

      expect(plan.video.kind).toBe("transcode");
      expect(plan.video.reason.code).toBe("VideoCodecNotSupported");
    });
  });

  describe("after a copy failed to play", () => {
    it("converts the picture a device says it plays, and still copies the sound", () => {
      const plan = negotiatePlayback(media, profile, null, null, null, "picture");

      expect(plan.video.kind).toBe("transcode");
      expect(plan.video.reason.code).toBe("ClientCouldNotPlayTheCopy");
      expect(plan.audio.kind).toBe("passthrough");
    });

    it("converts the sound as well once that was asked for", () => {
      const plan = negotiatePlayback(media, profile, null, null, null, "pictureAndSound");

      expect(plan.video.reason.code).toBe("ClientCouldNotPlayTheCopy");
      expect(plan.audio.kind).toBe("transcode");
      expect(plan.audio.reason.code).toBe("ClientCouldNotPlayTheCopy");
    });

    it("keeps the HDR range the device can show while converting to ten bits", () => {
      const plan = negotiatePlayback(media, tenBitHevc, null, null, null, "picture");

      expect(plan.video.kind === "transcode" && plan.video.range).toBe("HDR10");
    });

    it("changes nothing where nothing was asked", () => {
      expect(negotiatePlayback(media, profile, null, null, null, null)).toStrictEqual(
        negotiatePlayback(media, profile),
      );
    });
  });
});
