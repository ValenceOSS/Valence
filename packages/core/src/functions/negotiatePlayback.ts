import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import type { AudioStream, MediaItem, VideoRange } from "@ValenceContracts/schemas/MediaItem";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";
import type { Converted } from "@ValenceContracts/schemas/Converted";
import type {
  AudioDecision,
  ContainerDecision,
  PlaybackPlan,
  SubtitleDecision,
  VideoDecision,
} from "@ValenceContracts/schemas/PlaybackPlan";
import type { QualityClamp } from "@ValenceCore/functions/resolveQualityStep";
import { aacKbpsFor } from "@ValenceCore/functions/aacKbpsFor";
import { channelsWithin } from "@ValenceCore/functions/channelsWithin";
import { soundShareOf } from "@ValenceCore/functions/soundShareOf";
import { soundToPlay } from "@ValenceCore/functions/soundToPlay";
import { whySoundIsRefused } from "@ValenceCore/functions/whySoundIsRefused";
import { isImageSubtitle } from "@ValenceCore/functions/isImageSubtitle";
import { selectForcedSubtitle } from "@ValenceCore/functions/selectForcedSubtitle";
import { encodeBitrateFor } from "@ValenceCore/functions/encodeBitrateFor";
import { ladderBitrateFor } from "@ValenceCore/functions/ladderBitrateFor";
import { surroundCodecFor } from "@ValenceCore/functions/surroundCodecFor";

type SubtitleBurnIn = "chosen" | "file";
/**
 * Decides what the file should be delivered in: the container it is already in where the device
 * says it can play that container holding this file's codecs, and the fallback the device asked for
 * otherwise. Every decision carries the reason for it, so a session can afterwards say why it did
 * what it did.
 *
 * A container is only ever claimed together with the codecs inside it, and it is the pair that has
 * to match. Firefox plays Matroska holding H.264 and was asked about nothing else in it, while its
 * MP4 entry lists HEVC; reading the two separately handed it an HEVC Matroska file whole, which it
 * never said it could play and did not. A picture or a sound track that is being re-encoded anyway
 * does not count against the container, since what goes out is no longer that stream.
 *
 * @param media - The file, as the catalogue holds it.
 * @param profile - What the device says it can play.
 * @param sound - The soundtrack being played, where the file has one.
 * @returns The container decision and its reason.
 */
const decideContainer = (
  media: MediaItem,
  profile: DeviceProfile,
  sound: AudioStream | undefined,
): ContainerDecision => {
  const isSoundKept =
    sound !== undefined &&
    profile.directPlayProfiles.some((entry) => entry.audioCodecs.includes(sound.codec));

  const isPictureKept = profile.directPlayProfiles.some((entry) =>
    entry.videoCodecs.includes(media.videoCodec),
  );

  const entries = profile.directPlayProfiles.filter((entry) => entry.container === media.container);

  const holdsThisFile = entries.some(
    (entry) =>
      (!isPictureKept || entry.videoCodecs.includes(media.videoCodec)) &&
      (!isSoundKept || entry.audioCodecs.includes(sound.codec)),
  );

  if (holdsThisFile) {
    return {
      kind: "passthrough",
      reason: {
        code: "ClientSupportsSource",
        detail: toMessage("core.negotiatePlayback.clientDirectPlaysTheContainerContainer", {
          container: media.container,
        }),
      },
    };
  }

  const target = profile.transcodingProfiles[0];

  return {
    kind: "remux",
    target: target === undefined ? "mp4" : target.container,
    reason: {
      code: "ContainerNotSupported",
      detail:
        entries.length === 0
          ? toMessage("core.negotiatePlayback.clientDoesNotSupportTheContainer", {
              container: media.container,
            })
          : toMessage("core.negotiatePlayback.clientDoesNotPlayVideoCodecWith", {
              videoCodec: media.videoCodec,
              container: media.container,
            }),
    },
  };
};

/**
 * Which range this file can be delivered in to this client, of the ones it can honestly be read as.
 *
 * A file is graded in one range and is sometimes legible as another. Dolby Vision profile 8.1
 * carries an HDR10 base layer and HDR10+ is HDR10 with per-scene metadata added; in both cases a
 * player that ignores the extra metadata is not being fooled, it is reading the picture the format
 * was built to leave for it. Refusing those is how a film that would have played untouched gets
 * decoded, tone mapped and encoded again on a screen that could have shown the original.
 *
 * Profile 5 is the case this exists to keep out. It has no base layer anything else can read, so a
 * client that cannot decode Dolby Vision is sent something else rather than a green and purple
 * picture, which is the failure that makes people distrust a server.
 *
 * @param media - The file, as the catalogue holds it.
 * @param profile - What the device says it can play.
 * @returns The range to send, or nothing where the client can read neither.
 */
const rangeFor = (media: MediaItem, profile: DeviceProfile): VideoRange | null => {
  if (profile.supportedVideoRanges.includes(media.videoRange)) {
    return media.videoRange;
  }

  const base = media.videoRangeBase;

  if (base !== null && base !== undefined && profile.supportedVideoRanges.includes(base)) {
    return base;
  }

  return null;
};

/**
 * The range a conversion is encoded in.
 *
 * HDR survives a conversion only into a codec the client decodes at ten bits. Eight bits cannot
 * carry PQ or HLG without banding, and no Apple player opens H.264 labelled PQ at all: an iPhone
 * refused the conversion outright, where tone mapping it to SDR would have played. So anything else
 * is tone mapped, which is what the client would have been shown by a screen that cannot do HDR.
 *
 * @param media - The file, as the catalogue holds it.
 * @param profile - What the device says it can play.
 * @param targetCodec - The codec being encoded to.
 * @returns The range to encode in.
 */
const conversionRangeFor = (
  media: MediaItem,
  profile: DeviceProfile,
  targetCodec: DeviceProfile["tenBitVideoCodecs"][number],
): VideoRange =>
  profile.tenBitVideoCodecs.includes(targetCodec) ? (rangeFor(media, profile) ?? "SDR") : "SDR";

/**
 * Decides what to do with the picture: pass it through untouched where the device can play it as it
 * is and it is within any ceiling asked for, or transcode it down to what it can.
 *
 * Bitrate takes the tighter of whatever ceilings exist, because that one is about what a network
 * can carry rather than a matter of taste — but a browser cannot state it and Valence does not
 * invent it on the browser's behalf, so in practice the only ceiling is a rung somebody pinned.
 * Resolution is not a ceiling at all, for the same reason and more plainly: only a rung somebody
 * pinned can force the picture smaller. `profile.maxWidth` is the display's own size, which is a sensible
 * thing to encode towards once something else has decided to encode, and a poor reason to decide
 * it — 4K into a 1440p panel is downsampled by the display and looks better for it than anything
 * re-encoded to fit would, which is why every streaming service offers the choice rather than
 * hiding it.
 *
 * Nor is it a veto, which would decode, scale and re-encode a 4K film so that a panel which cannot
 * show 4K could be sent something slightly smaller than 4K. What the device genuinely cannot
 * decode is enforced elsewhere, through codec support and level limits — a level is a real
 * statement about a decoder,
 * where a panel size is a statement about a piece of glass.
 *
 * Which leaves "original" meaning what a viewer would expect it to: as the file is, sized for the
 * screen in front of them. Asking for a rung is asking for something else on purpose.
 *
 * A client that failed to play a copy of the picture is sent it converted, whatever it says it
 * plays. A file can hold something a decoder refuses, such as a stretch of a download that was never
 * written, and the server's encoder reads past what a browser will not.
 *
 * @param media - The file, as the catalogue holds it.
 * @param profile - What the device says it can play.
 * @param qualityClamp - What the viewer pinned quality to, where they pinned it.
 * @param converted - What the client asked to have converted after a copy of it failed to play.
 * @param soundKbps - What converted sound takes of the device's bitrate limit, which the picture
 *   leaves room for, or nothing where the sound is copied.
 * @returns The video decision, its reason, and the ceiling being encoded to where one applies.
 */
const decideVideo = (
  media: MediaItem,
  profile: DeviceProfile,
  qualityClamp?: QualityClamp | null,
  converted?: Converted | null,
  soundKbps = 0,
): VideoDecision => {
  const fallback = profile.transcodingProfiles[0];
  const targetCodec = fallback === undefined ? "h264" : fallback.videoCodec;
  const clamp = qualityClamp ?? null;

  const stated = profile.maxBitrateKbps ?? null;

  const maxBitrateKbps =
    clamp === null
      ? stated
      : Math.min(stated ?? clamp.maxVideoBitrateKbps, clamp.maxVideoBitrateKbps);
  const pictureKbps =
    maxBitrateKbps === null || stated === null
      ? maxBitrateKbps
      : Math.min(maxBitrateKbps, Math.max(1, stated - soundKbps));
  const maxWidth = clamp === null ? profile.maxWidth : clamp.maxWidth;
  const maxHeight = clamp === null ? profile.maxHeight : clamp.maxHeight;

  const transcodeTo = (
    code:
      | "VideoCodecNotSupported"
      | "VideoProfileNotSupported"
      | "VideoBitrateAboveLimit"
      | "VideoResolutionAboveLimit"
      | "VideoRangeNotSupported"
      | "VideoNotSegmentable"
      | "VideoLevelNotSupported"
      | "VideoFramerateNotSupported"
      | "InterlacedVideoNotSupported"
      | "RefFramesNotSupported"
      | "AnamorphicVideoNotSupported"
      | "VideoRotationNotSupported"
      | "UserForcedTranscode"
      | "ClientCouldNotPlayTheCopy",
    detail: Message,
  ): VideoDecision => ({
    kind: "transcode",
    codec: targetCodec,
    range: conversionRangeFor(media, profile, targetCodec),
    maxBitrateKbps:
      clamp === null
        ? encodeBitrateFor({
            sourceBitrateKbps: media.bitrateKbps,
            sourceCodec: media.videoCodec,
            targetCodec,
            ceilingKbps: pictureKbps,
            sourceWidth: media.width,
            sourceHeight: media.height,
            maxWidth,
            maxHeight,
          })
        : Math.min(
            ladderBitrateFor({ media, targetCodec, maxWidth, maxHeight }),
            pictureKbps ?? Number.POSITIVE_INFINITY,
          ),
    maxWidth,
    maxHeight,
    reason: { code, detail },
  });

  if (converted !== undefined && converted !== null) {
    return transcodeTo(
      "ClientCouldNotPlayTheCopy",
      toMessage("core.negotiatePlayback.theClientCouldNotPlayThePicture"),
    );
  }

  const codecSupported = profile.directPlayProfiles.some((entry) =>
    entry.videoCodecs.includes(media.videoCodec),
  );

  if (!codecSupported) {
    return transcodeTo(
      "VideoCodecNotSupported",
      toMessage("core.negotiatePlayback.clientDoesNotSupportTheVideoCodec", {
        videoCodec: media.videoCodec,
      }),
    );
  }

  if (!media.canCopySegments) {
    return transcodeTo(
      "VideoNotSegmentable",
      toMessage("core.negotiatePlayback.theSourceCannotBeCutInto"),
    );
  }

  const levelCeiling = profile.maxVideoLevels[media.videoCodec];

  if (
    levelCeiling !== undefined &&
    media.videoLevel !== null &&
    media.videoLevel !== undefined &&
    media.videoLevel > levelCeiling
  ) {
    return transcodeTo(
      "VideoLevelNotSupported",
      toMessage("core.negotiatePlayback.clientDecodesVideoCodecToLevelLevelCeiling", {
        videoCodec: media.videoCodec,
        levelCeiling: levelCeiling.toString(),
        videoLevel: media.videoLevel.toString(),
      }),
    );
  }

  if (
    profile.maxFrameRate !== null &&
    profile.maxFrameRate !== undefined &&
    media.videoFrameRate !== null &&
    media.videoFrameRate !== undefined &&
    media.videoFrameRate > profile.maxFrameRate
  ) {
    return transcodeTo(
      "VideoFramerateNotSupported",
      toMessage("core.negotiatePlayback.sourceRunsAtVideoFrameRateFpsAnd", {
        videoFrameRate: media.videoFrameRate.toFixed(3),
        maxFrameRate: profile.maxFrameRate.toString(),
      }),
    );
  }

  if (media.videoIsInterlaced && !profile.canPlayInterlaced) {
    return transcodeTo(
      "InterlacedVideoNotSupported",
      toMessage("core.negotiatePlayback.sourceIsInterlacedAndTheClient"),
    );
  }

  if (
    profile.maxRefFrames !== null &&
    profile.maxRefFrames !== undefined &&
    media.videoRefFrames !== null &&
    media.videoRefFrames !== undefined &&
    media.videoRefFrames > profile.maxRefFrames
  ) {
    return transcodeTo(
      "RefFramesNotSupported",
      toMessage("core.negotiatePlayback.sourceKeepsVideoRefFramesReferenceFramesAnd", {
        videoRefFrames: media.videoRefFrames.toString(),
        maxRefFrames: profile.maxRefFrames.toString(),
      }),
    );
  }

  const isAnamorphic =
    media.videoPixelAspect !== null &&
    media.videoPixelAspect !== undefined &&
    media.videoPixelAspect !== "1/1";

  if (isAnamorphic && !profile.canPlayAnamorphic) {
    return transcodeTo(
      "AnamorphicVideoNotSupported",
      toMessage("core.negotiatePlayback.anamorphicSource", {
        aspect: media.videoPixelAspect ?? "",
      }),
    );
  }

  const isRotated =
    media.videoRotationDegrees !== null &&
    media.videoRotationDegrees !== undefined &&
    media.videoRotationDegrees % 360 !== 0;

  if (isRotated && !profile.canRotate) {
    return transcodeTo(
      "VideoRotationNotSupported",
      toMessage("core.negotiatePlayback.sourceIsRotated", {
        degrees: (media.videoRotationDegrees ?? 0).toString(),
      }),
    );
  }

  if (media.videoBitDepth > 8 && !profile.tenBitVideoCodecs.includes(media.videoCodec)) {
    return transcodeTo(
      "VideoProfileNotSupported",
      toMessage("core.negotiatePlayback.clientDoesNotSupportVideoCodecAt", {
        videoCodec: media.videoCodec,
        videoBitDepth: media.videoBitDepth.toString(),
      }),
    );
  }

  if (rangeFor(media, profile) === null) {
    return transcodeTo(
      "VideoRangeNotSupported",
      toMessage("core.negotiatePlayback.clientDoesNotSupportTheVideoRange", {
        videoRange: media.videoRange,
      }),
    );
  }

  if (maxBitrateKbps !== null && media.bitrateKbps > maxBitrateKbps) {
    const forcedByQuality =
      clamp !== null && (stated === null || clamp.maxVideoBitrateKbps < stated);

    return forcedByQuality
      ? transcodeTo(
          "UserForcedTranscode",
          toMessage("core.negotiatePlayback.qualityStepLimitsBitrateToMaxBitrateKbps", {
            maxBitrateKbps: maxBitrateKbps.toString(),
          }),
        )
      : transcodeTo(
          "VideoBitrateAboveLimit",
          toMessage("core.negotiatePlayback.sourceBitrateBitrateKbpsKbpsExceedsThe", {
            bitrateKbps: media.bitrateKbps.toString(),
            maxBitrateKbps: maxBitrateKbps.toString(),
          }),
        );
  }

  if (clamp !== null && (media.width > clamp.maxWidth || media.height > clamp.maxHeight)) {
    return transcodeTo(
      "UserForcedTranscode",
      toMessage("core.negotiatePlayback.qualityStepLimitsResolutionToMaxWidth", {
        maxWidth: clamp.maxWidth.toString(),
        maxHeight: clamp.maxHeight.toString(),
      }),
    );
  }

  return {
    kind: "passthrough",
    reason: {
      code: "ClientSupportsSource",
      detail: toMessage("core.negotiatePlayback.clientDirectPlaysVideoCodecAtThis", {
        videoCodec: media.videoCodec,
      }),
    },
  };
};

const DOLBY_DIGITAL_PLUS_KBPS = 640;

/**
 * Decides what to do with the soundtrack being played. A track the
 * device can play is passed through; anything else is transcoded to what it asked for. Sound is
 * decided separately from picture because the common case is a file whose picture is fine and whose
 * sound is not, and remuxing one is far cheaper than re-encoding both.
 *
 * How many channels a track carries is not a reason to touch it. A client that can decode the codec
 * has an operating system underneath it that knows what is plugged in, and will fold a 5.1 bed down
 * for two speakers, render it binaurally for headphones, or pass it to a receiver untouched.
 * Downmixing first takes that choice away from every listener and cannot be undone further along.
 *
 * Measured on a Mac playing an E-AC-3 5.1 film through Safari with AirPods in: the output reports
 * two channels and always will, because AirPods are a stereo endpoint and macOS renders spatial
 * audio into them. Refusing 5.1 on that number sent a stereo downmix to the one arrangement that
 * had something to do with the other four channels. See VAL-152.
 *
 * `maxAudioChannels` still says what to encode to once something else has forced an encode, which
 * is what it is good for: a stereo device has no use for a 5.1 encode.
 *
 * Surround is encoded as Dolby Digital Plus for a client that asked for it, so a DTS track reaches an
 * iPhone or an Apple TV in the codec Apple wants surround in, at 640 kb/s. Not where the viewer
 * pinned a quality, whose audio ceiling AAC fills better, nor where the client could not play what it
 * was sent, which might have been exactly that. AAC is given a bitrate that grows with the channels
 * it carries, and surround is folded into stereo under a ceiling too low for it. Where the device or
 * the account has a bitrate limit, converted sound is held to a share of it.
 *
 * @param stream - The soundtrack being played, where the file has one.
 * @param profile - What the device says it can play.
 * @param qualityClamp - What the viewer pinned quality to, where they pinned it.
 * @param converted - What the client asked to have converted after a copy of it failed to play.
 * @returns The audio decision, its reason, and the bitrate being encoded to where one applies.
 */
const decideAudio = (
  stream: AudioStream | undefined,
  profile: DeviceProfile,
  qualityClamp?: QualityClamp | null,
  converted?: Converted | null,
): AudioDecision => {
  const fallback = profile.transcodingProfiles[0];
  const compressedBitrateKbps = qualityClamp?.maxAudioBitrateKbps ?? null;
  const shareKbps = soundShareOf(profile.maxBitrateKbps ?? null);
  const mostKbps =
    compressedBitrateKbps === null || shareKbps === null
      ? (compressedBitrateKbps ?? shareKbps)
      : Math.min(compressedBitrateKbps, shareKbps);

  if (stream === undefined) {
    return {
      kind: "passthrough",
      streamIndex: null,
      reason: {
        code: "ClientSupportsSource",
        detail: toMessage("core.negotiatePlayback.sourceHasNoAudioStream"),
      },
    };
  }

  const channels = channelsWithin(Math.min(stream.channels, profile.maxAudioChannels), mostKbps);
  const surroundCodec =
    compressedBitrateKbps === null && converted !== "pictureAndSound"
      ? surroundCodecFor(profile, channels)
      : null;
  const refused: AudioDecision["reason"] | null =
    converted === "pictureAndSound"
      ? {
          code: "ClientCouldNotPlayTheCopy",
          detail: toMessage("core.negotiatePlayback.theClientCouldNotPlayTheSound"),
        }
      : whySoundIsRefused(stream, profile);
  const targetCodec = surroundCodec ?? fallback?.audioCodec ?? "aac";

  if (refused !== null) {
    return {
      kind: "transcode",
      streamIndex: stream.index,
      codec: targetCodec,
      channels,
      maxBitrateKbps: Math.min(
        compressedBitrateKbps ??
          (surroundCodec === null ? aacKbpsFor(channels) : DOLBY_DIGITAL_PLUS_KBPS),
        mostKbps ?? Number.POSITIVE_INFINITY,
      ),
      reason: refused,
    };
  }

  if (compressedBitrateKbps !== null) {
    return {
      kind: "transcode",
      streamIndex: stream.index,
      codec: targetCodec,
      channels,
      maxBitrateKbps: mostKbps ?? compressedBitrateKbps,
      reason: {
        code: "UserForcedTranscode",
        detail: toMessage(
          "core.negotiatePlayback.qualityStepCompressesAudioToCompressedBitrateKbps",
          {
            compressedBitrateKbps: compressedBitrateKbps.toString(),
          },
        ),
      },
    };
  }

  return {
    kind: "passthrough",
    streamIndex: stream.index,
    reason: {
      code: "ClientSupportsSource",
      detail: toMessage("core.negotiatePlayback.clientDirectPlaysCodecAtChannels", {
        codec: stream.codec,
        channels: stream.channels.toString(),
      }),
    },
  };
};

/**
 * Decides what to do with subtitles: none where none was asked for, passed through where the device
 * renders the format itself, and otherwise converted to text or drawn into the picture.
 *
 * Nothing is turned on unasked. A viewer who has chosen no subtitle gets none, whatever the file
 * carries — putting them on is a decision about how a film is watched and it is not this server's to
 * make. The single exception is a forced track in the language being heard, which carries the parts
 * of a film nobody is meant to miss, and where several of those qualify the text one wins over the
 * pictures. See `selectForcedSubtitle`.
 *
 * Drawing into the picture stays the last resort. It cannot be turned off without restarting the
 * stream and it forces the picture to be encoded for as long as it is on, so it happens only where a
 * viewer asked for that track by name or where a forced track leaves no alternative.
 *
 * @param media - The file, as the catalogue holds it.
 * @param profile - What the device says it can render.
 * @param chosenStreamIndex - The stream a viewer picked, where they picked one.
 * @param spokenLanguage - The language of the audio being heard, which decides whether a forced track belongs to this viewing.
 * @param burnIn - Whether to draw the chosen track, or a subtitle file kept beside the film, into
 *   the picture whatever the device could do with it, for a screen it is being shown on that
 *   cannot be handed subtitles.
 * @returns The subtitle decision and its reason.
 */
const decideSubtitles = (
  media: MediaItem,
  profile: DeviceProfile,
  chosenStreamIndex?: number | null,
  spokenLanguage?: string | null,
  burnIn?: SubtitleBurnIn | null,
): SubtitleDecision => {
  if (burnIn === "file") {
    return {
      kind: "burnIn",
      streamIndex: null,
      reason: {
        code: "SubtitleFormatNotSupported",
        detail: toMessage("core.negotiatePlayback.drawnInForAnotherScreen"),
      },
    };
  }

  const chosen =
    chosenStreamIndex === undefined || chosenStreamIndex === null
      ? undefined
      : media.subtitleStreams.find((candidate) => candidate.index === chosenStreamIndex);

  const stream = chosen ?? selectForcedSubtitle(media.subtitleStreams, spokenLanguage);

  if (stream === undefined) {
    return {
      kind: "none",
      reason: {
        code: "ClientSupportsSource",
        detail:
          media.subtitleStreams.length === 0
            ? toMessage("core.negotiatePlayback.sourceHasNoSubtitleStream")
            : toMessage("core.negotiatePlayback.noSubtitleWasAskedForAnd"),
      },
    };
  }

  if (burnIn === "chosen" && chosen !== undefined) {
    return {
      kind: "burnIn",
      streamIndex: stream.index,
      reason: {
        code: "SubtitleFormatNotSupported",
        detail: toMessage("core.negotiatePlayback.drawnInForAnotherScreen"),
      },
    };
  }

  if (profile.supportedSubtitleFormats.includes(stream.format)) {
    return {
      kind: "passthrough",
      streamIndex: stream.index,
      reason: {
        code: "ClientSupportsSource",
        detail: toMessage("core.negotiatePlayback.clientRendersFormatSubtitles", {
          format: stream.format,
        }),
      },
    };
  }

  if (isImageSubtitle(stream.format)) {
    return {
      kind: "burnIn",
      streamIndex: stream.index,
      reason: {
        code: "SubtitleFormatNotSupported",
        detail: toMessage("core.negotiatePlayback.formatIsImageBasedAndCannot", {
          format: stream.format,
        }),
      },
    };
  }

  return {
    kind: "sidecar",
    streamIndex: stream.index,
    format: "webvtt",
    reason: {
      code: "SubtitleFormatNotSupported",
      detail: toMessage("core.negotiatePlayback.clientDoesNotRenderFormatDelivering", {
        format: stream.format,
      }),
    },
  };
};

/**
 * Decides how one file should reach one client, one axis at a time: whether its container, picture,
 * sound and subtitles can be sent as they are, or have to be re-encoded, and why. Every decision
 * carries the reason for it, so a session can explain itself afterwards rather than being a verdict
 * nobody can argue with.
 *
 * @param media - The file being played, as the scanner probed it.
 * @param profile - What this client says it can play.
 * @param qualityClamp - A ceiling a viewer chose, or nothing to let the client's own limits decide.
 * @param preferredAudioLanguage - The language to pick an audio track in where the file has one.
 * @param chosenSubtitleStreamIndex - The subtitle stream a viewer picked, where they picked one.
 * @param converted - What the client asked to have converted after a copy of it failed to play.
 * @param subtitleBurnIn - Whether subtitles are to be drawn into the picture whatever the device
 *   could do with them, and from where.
 * @param chosenAudioStreamIndex - The soundtrack a viewer picked, where they picked one.
 * @returns The plan for this file and this client, axis by axis.
 */
const negotiatePlayback = (
  media: MediaItem,
  profile: DeviceProfile,
  qualityClamp?: QualityClamp | null,
  preferredAudioLanguage?: string | null,
  chosenSubtitleStreamIndex?: number | null,
  converted?: Converted | null,
  subtitleBurnIn?: SubtitleBurnIn | null,
  chosenAudioStreamIndex?: number | null,
): PlaybackPlan => {
  const sound = soundToPlay(media.audioStreams, profile, {
    preferredLanguage: preferredAudioLanguage,
    chosenStreamIndex: chosenAudioStreamIndex,
    isConvertedAnyway:
      converted === "pictureAndSound" || (qualityClamp?.maxAudioBitrateKbps ?? null) !== null,
  });

  const audio = decideAudio(sound, profile, qualityClamp, converted);

  return {
    mediaId: media.id,
    container: decideContainer(media, profile, sound),
    video: decideVideo(
      media,
      profile,
      qualityClamp,
      converted,
      audio.kind === "transcode" ? audio.maxBitrateKbps : 0,
    ),
    audio,
    subtitles: decideSubtitles(
      media,
      profile,
      chosenSubtitleStreamIndex,
      sound?.language,
      subtitleBurnIn,
    ),
  };
};

export type { SubtitleBurnIn };

export { negotiatePlayback };
