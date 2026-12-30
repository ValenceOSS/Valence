import { toMessage } from "@ValenceI18n/toMessage";
import type { AudioStream } from "@ValenceContracts/schemas/MediaItem";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";
import type { AudioDecision } from "@ValenceContracts/schemas/PlaybackPlan";

/**
 * Why a device cannot be sent a soundtrack as it is: its codec, its sample rate or its profile.
 *
 * @param stream - The soundtrack.
 * @param profile - What the device says it can play.
 * @returns The reason, or null where it can be sent untouched.
 */
const whySoundIsRefused = (
  stream: AudioStream,
  profile: DeviceProfile,
): AudioDecision["reason"] | null => {
  if (!profile.directPlayProfiles.some((entry) => entry.audioCodecs.includes(stream.codec))) {
    return {
      code: "AudioCodecNotSupported",
      detail: toMessage("core.negotiatePlayback.clientDoesNotSupportTheCodec", {
        codec: stream.codec,
      }),
    };
  }

  if (
    profile.maxAudioSampleRate !== null &&
    profile.maxAudioSampleRate !== undefined &&
    stream.sampleRate !== null &&
    stream.sampleRate !== undefined &&
    stream.sampleRate > profile.maxAudioSampleRate
  ) {
    return {
      code: "AudioSampleRateNotSupported",
      detail: toMessage("core.negotiatePlayback.trackIsSampleRateHzAndThe", {
        sampleRate: stream.sampleRate.toString(),
        maxAudioSampleRate: profile.maxAudioSampleRate.toString(),
      }),
    };
  }

  if (
    stream.profile !== null &&
    stream.profile !== undefined &&
    profile.unsupportedAudioProfiles.includes(stream.profile)
  ) {
    return {
      code: "AudioProfileNotSupported",
      detail: toMessage("core.negotiatePlayback.clientDoesNotDecodeTheProfile", {
        profile: stream.profile,
        codec: stream.codec,
      }),
    };
  }

  return null;
};

export { whySoundIsRefused };
