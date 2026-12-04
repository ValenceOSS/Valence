import { describe, expect, it } from 'vitest';
import { channelLogoArguments } from './channelLogoArguments';

describe('channelLogoArguments', () => {
  it('makes one PNG frame on stdout with the channel number in the middle', () => {
    const args = channelLogoArguments(12);

    expect(args).toContain("drawtext=text='12':x=(w-tw)/2:y=(h-th)/2:fontsize=96:fontcolor=white");
    expect(args.slice(-7)).toStrictEqual([
      '-frames:v',
      '1',
      '-c:v',
      'png',
      '-f',
      'image2pipe',
      'pipe:1',
    ]);
  });

  it('colours neighbouring channels differently', () => {
    expect(channelLogoArguments(1)[6]).not.toBe(channelLogoArguments(2)[6]);
    expect(channelLogoArguments(1)[6]).toBe('color=c=0x8a2f4f:s=256x256');
  });
});
