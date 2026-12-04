const BOX = 'fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=8';

/**
 * Drops from text what a filter graph would read as its own syntax, since a channel's name is only
 * there to tell channels apart.
 *
 * @param text - The text.
 * @returns It, safe to put between quotes in a filter graph.
 */
const plainOf = (text: string): string => text.replaceAll(/[^\p{L}\p{N} .-]/gu, '');

/**
 * The FFmpeg arguments for one live channel: a moving test pattern with the channel's name and the
 * time on it and a steady tone, made in real time and sent as MPEG-TS on standard output, in H.264
 * and AAC as most providers send, for as long as somebody is reading it.
 *
 * @param name - The channel's name.
 * @returns The arguments.
 */
const channelPictureArguments = (name: string): string[] => [
  '-hide_banner',
  '-loglevel',
  'error',
  '-re',
  '-f',
  'lavfi',
  '-i',
  'testsrc2=s=640x360:r=25',
  '-f',
  'lavfi',
  '-i',
  'sine=frequency=440:sample_rate=48000',
  '-vf',
  [
    `drawtext=text='${plainOf(name)}':x=24:y=48:fontsize=36:${BOX}`,
    `drawtext=text='%{localtime}':x=24:y=h-60:fontsize=28:${BOX}`,
  ].join(','),
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-tune',
  'zerolatency',
  '-g',
  '50',
  '-pix_fmt',
  'yuv420p',
  '-c:a',
  'aac',
  '-b:a',
  '128k',
  '-f',
  'mpegts',
  'pipe:1',
];

export { channelPictureArguments };
