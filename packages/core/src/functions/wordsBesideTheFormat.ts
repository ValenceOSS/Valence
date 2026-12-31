const FORMAT_WORDS = new Set([
  "dts",
  "dtshd",
  "dtshdma",
  "dtsx",
  "hdma",
  "hd",
  "ma",
  "hra",
  "hr",
  "es",
  "x",
  "master",
  "audio",
  "high",
  "resolution",
  "dolby",
  "digital",
  "plus",
  "surround",
  "ex",
  "truehd",
  "true",
  "atmos",
  "ac3",
  "ac",
  "eac3",
  "ddp",
  "ddpa",
  "dd",
  "aac",
  "lc",
  "he",
  "flac",
  "alac",
  "pcm",
  "lpcm",
  "opus",
  "mp3",
  "core",
  "lossless",
  "lossy",
  "compatibility",
  "stereo",
  "mono",
  "ch",
  "channel",
  "channels",
  "kbps",
  "kb",
  "mbps",
  "mb",
  "s",
  "khz",
  "hz",
  "bit",
  "bits",
  "track",
]);

const DOLBY_DIGITAL = /(^|[^\p{L}\p{M}\p{N}])(e?)[-\s]?ac[-\s]?3(?!\p{N})/gu;

const MEASURE =
  /(^|[^\p{N}.])\d+(?:\.\d+)*[-\s]*(?:channels?|ch|[km]bps|[km]b(?:it)?\/s|k?hz|bits?)(?!\p{L})/gu;

const SURROUND_LAYOUT = /(^|[^\p{N}.])(?:[3-7]\.[01]|9\.1|22\.2)(?:\.[2-6])?(?!\.?\p{N})/gu;

const TRACK_NUMBER = /(^|[^\p{L}\p{M}\p{N}])track[-\s#]*\d+(?!\p{N})/gu;

/**
 * Breaks a title or a name into its words, in lower case. A surround layout, a bitrate, a sample
 * rate, a bit depth and a track number are left out, while any other number, such as the year or
 * version of a mix, is a word like the rest.
 *
 * @param text - The text.
 * @returns The words, in order.
 */
const wordsOf = (text: string): string[] =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(DOLBY_DIGITAL, "$1$2ac3")
    .replace(MEASURE, "$1 ")
    .replace(SURROUND_LAYOUT, "$1 ")
    .replace(TRACK_NUMBER, "$1")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((word) => word !== "");

/**
 * What a soundtrack's title says apart from its format, so two tracks can be told to be the same
 * recording: `DTS-HD Master Audio 7.1` and `Dolby Digital 5.1` both come to nothing, while a
 * commentary, a described track or a regional dub keeps the words that set it apart.
 *
 * @param title - The track's title, where it has one.
 * @param languageNames - What its language may be called, which says nothing new either.
 * @returns The words left, in order.
 */
const wordsBesideTheFormat = (
  title: string | null | undefined,
  languageNames: readonly string[],
): string => {
  const names = languageNames
    .map(wordsOf)
    .filter((name) => name.length > 0)
    .sort((left, right) => right.length - left.length);
  const words = wordsOf(title ?? "");
  const left: string[] = [];

  for (let at = 0; at < words.length;) {
    const name = names.find((candidate) =>
      candidate.every((word, offset) => words[at + offset] === word),
    );

    if (name === undefined) {
      left.push(...words.slice(at, at + 1));
    }

    at += name?.length ?? 1;
  }

  return left.filter((word) => !FORMAT_WORDS.has(word)).join(" ");
};

export { wordsBesideTheFormat };
