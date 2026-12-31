import { z } from "zod";
import {
  ContainerSchema,
  VideoCodecSchema,
  AudioCodecSchema,
  SubtitleFormatSchema,
  VideoRangeSchema,
} from "@ValenceContracts/schemas/MediaItem";

const DirectPlayProfileSchema = z.object({
  container: ContainerSchema,
  videoCodecs: z.array(VideoCodecSchema).min(1),
  audioCodecs: z.array(AudioCodecSchema).min(1),
});

const TranscodingProfileSchema = z.object({
  container: ContainerSchema,
  videoCodec: VideoCodecSchema,
  audioCodec: AudioCodecSchema,
  protocol: z.enum(["hls", "dash", "http"]),
});

const DeviceProfileSchema = z.object({
  schemaVersion: z.literal(1),
  name: z.string().min(1),
  maxWidth: z.number().int().positive(),
  maxHeight: z.number().int().positive(),
  maxBitrateKbps: z
    .number()
    .int()
    .positive()
    .nullish()
    .describe(
      "The most this client can be sent per second, where something actually knows. Absent means unstated, which is the honest answer from a browser \u2014 nothing in it reports the speed of the link it is on, and a number invented on its behalf refuses files it would have played. A viewer who wants a ceiling asks for one by pinning a quality step.",
    ),
  maxAudioChannels: z.number().int().positive(),
  supportedVideoRanges: z.array(VideoRangeSchema).min(1),
  tenBitVideoCodecs: z
    .array(VideoCodecSchema)
    .default([])
    .describe(
      "Which codecs this client can play at more than eight bits per sample. Empty means eight bit only.",
    ),
  maxVideoLevels: z
    .record(VideoCodecSchema, z.number().int().positive())
    .default({})
    .describe(
      "The highest codec level this client decodes, per codec, numbered as that codec numbers it. Absent for a codec means no limit is claimed.",
    ),
  maxFrameRate: z.number().positive().nullish(),
  maxRefFrames: z.number().int().positive().nullish(),
  canPlayInterlaced: z.boolean().default(true),
  canPlayAnamorphic: z.boolean().default(true),
  canRotate: z.boolean().default(true),
  needsIdrKeyframes: z
    .boolean()
    .default(false)
    .describe(
      "Whether this client starts an HEVC picture only from an IDR keyframe after its buffer is reset, on starting, resuming or seeking. Firefox does: a copied HEVC film whose keyframes are CRA pictures, as an open-GOP encode makes them, plays its first segment and freezes, so the media service encodes it instead. False means any keyframe will do, which is every other client.",
    ),
  surroundAudioCodec: AudioCodecSchema.nullish().describe(
    "What this client would have a track of three to six channels encoded to, where its own player decodes something better suited to surround than the transcoding profile names. E-AC-3 is the one a server acts on; anything else, or absent, means the transcoding profile decides.",
  ),
  prefersUntouchedSound: z
    .boolean()
    .optional()
    .describe(
      "Whether this client would sooner play another soundtrack untouched than have surround it cannot play converted: the 5.1 Dolby Digital track beside a 7.1 DTS one, say. Only one in the same language, not titled as anything else and with every channel up to 5.1 stands in, and never for a soundtrack a viewer chose. Absent means the file\u2019s own soundtrack is always played, which is right for a device wired to more than six speakers.",
    ),
  maxAudioSampleRate: z.number().int().positive().nullish(),
  unsupportedAudioProfiles: z.array(z.string()).default([]),
  supportedSubtitleFormats: z.array(SubtitleFormatSchema),
  directPlayProfiles: z.array(DirectPlayProfileSchema).min(1),
  transcodingProfiles: z.array(TranscodingProfileSchema).min(1),
});

export type DeviceProfile = z.infer<typeof DeviceProfileSchema>;

export { DeviceProfileSchema, DirectPlayProfileSchema, TranscodingProfileSchema };
