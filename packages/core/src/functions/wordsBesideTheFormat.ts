const FORMAT_WORDS = new Set([
  'dts',
  'hd',
  'ma',
  'hra',
  'hr',
  'es',
  'x',
  'master',
  'audio',
  'high',
  'resolution',
  'dolby',
  'digital',
  'plus',
  'surround',
  'ex',
  'truehd',
  'true',
  'atmos',
  'ac3',
  'ac',
  'eac3',
  'ddp',
  'dd',
  'aac',
  'lc',
  'he',
  'flac',
  'alac',
  'pcm',
  'lpcm',
  'opus',
  'mp3',
  'core',
  'lossless',
  'lossy',
  'compatibility',
  'stereo',
  'mono',
  'ch',
  'channel',
  'channels',
  'kbps',
  'kb',
  'mbps',
  'mb',
  's',
  'khz',
  'hz',
  'bit',
  'bits',
  'track',
]);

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
  const said = new Set(languageNames.map((name) => name.toLowerCase()));

  return (title ?? '')
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(
      (word) => word !== '' && !/^\d+(?:ch|kbps|khz|bit)?$/.test(word) && !FORMAT_WORDS.has(word),
    )
    .filter((word) => !said.has(word))
    .join(' ');
};

export { wordsBesideTheFormat };
