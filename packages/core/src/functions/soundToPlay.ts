import {
  describeLanguage,
  readLanguage,
  selectAudioStream,
} from "@ValenceCore/functions/describeTrack";
import { languageInEnglish } from "@ValenceCore/functions/languageInEnglish";
import { whySoundIsRefused } from "@ValenceCore/functions/whySoundIsRefused";
import { wordsBesideTheFormat } from "@ValenceCore/functions/wordsBesideTheFormat";
import type { AudioStream } from "@ValenceContracts/schemas/MediaItem";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";

const STEREO = 2;

const FULL_SURROUND = 6;

type SoundAsked = {
  preferredLanguage?: string | null | undefined;
  chosenStreamIndex?: number | null | undefined;
  isConvertedAnyway?: boolean;
};

/**
 * What sets a soundtrack apart from others in its language, once its format and the language's own
 * name are taken out of its title.
 *
 * @param stream - The soundtrack.
 * @returns The words left, or nothing where the title names only a format.
 */
const whatSetsApart = (stream: AudioStream): string => {
  const code = readLanguage(stream.language);

  return wordsBesideTheFormat(stream.title, [
    stream.language ?? "",
    code ?? "",
    describeLanguage(stream.language) ?? "",
    code === null ? "" : (languageInEnglish(code) ?? ""),
  ]);
};

/**
 * Picks which soundtrack to play: the one a viewer chose, or else the file's own in the language
 * preferred. A device that would sooner have a soundtrack untouched is given another one where the
 * file's own is surround it cannot play and the other is the same recording it can: in the same
 * language, titled no differently beside its format, and with at least 5.1 or as many channels. That is the
 * Dolby Digital track a disc carries beside its DTS one. A commentary, a described track or a dub
 * for another country is never taken for it.
 *
 * @param streams - The file's soundtracks.
 * @param profile - What the device says it can play.
 * @param asked - The language preferred, the track chosen, and whether every track would be
 *   converted anyway, which leaves nothing to gain from another.
 * @returns The soundtrack, or undefined where the file has none.
 */
const soundToPlay = (
  streams: AudioStream[],
  profile: DeviceProfile,
  { preferredLanguage, chosenStreamIndex, isConvertedAnyway = false }: SoundAsked = {},
): AudioStream | undefined => {
  const chosen = streams.find((stream) => stream.index === chosenStreamIndex);

  if (chosen !== undefined) {
    return chosen;
  }

  const own = selectAudioStream(streams, preferredLanguage);

  if (
    own === undefined ||
    profile.prefersUntouchedSound !== true ||
    isConvertedAnyway ||
    own.channels <= STEREO ||
    whySoundIsRefused(own, profile) === null
  ) {
    return own;
  }

  const language = readLanguage(own.language);

  if (language === null) {
    return own;
  }

  const apart = whatSetsApart(own);
  const [untouched] = streams
    .filter(
      (stream) =>
        readLanguage(stream.language) === language &&
        stream.channels >= Math.min(own.channels, FULL_SURROUND) &&
        whySoundIsRefused(stream, profile) === null &&
        whatSetsApart(stream) === apart,
    )
    .sort(
      (left, right) =>
        right.channels - left.channels || (right.bitrateKbps ?? 0) - (left.bitrateKbps ?? 0),
    );

  return untouched ?? own;
};

export type { SoundAsked };

export { soundToPlay };
