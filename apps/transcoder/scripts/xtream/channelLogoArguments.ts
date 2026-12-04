const COLOURS = ['2f5d8a', '8a2f4f', '2f8a5a', '8a6a2f', '5a2f8a', '2f7a8a', '8a3f2f', '4f4f4f'];

/**
 * The FFmpeg arguments for a channel's stand-in logo: a square in one of a few colours with the
 * channel's number on it, written as a PNG on standard output.
 *
 * @param number - The channel's number.
 * @returns The arguments.
 */
const channelLogoArguments = (number: number): string[] => [
  '-hide_banner',
  '-loglevel',
  'error',
  '-f',
  'lavfi',
  '-i',
  `color=c=0x${COLOURS[number % COLOURS.length] ?? '4f4f4f'}:s=256x256`,
  '-vf',
  `drawtext=text='${number.toString()}':x=(w-tw)/2:y=(h-th)/2:fontsize=96:fontcolor=white`,
  '-frames:v',
  '1',
  '-c:v',
  'png',
  '-f',
  'image2pipe',
  'pipe:1',
];

export { channelLogoArguments };
