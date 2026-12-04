import { describe, expect, it } from 'vitest';
import { channelPictureArguments } from './channelPictureArguments';

describe('channelPictureArguments', () => {
  it('makes a test pattern and a tone in real time, as H.264 and AAC in MPEG-TS on stdout', () => {
    const args = channelPictureArguments('UK News 1');

    expect(args).toContain('-re');
    expect(args).toContain('testsrc2=s=640x360:r=25');
    expect(args.slice(args.indexOf('-c:v'), args.indexOf('-c:v') + 2)).toStrictEqual([
      '-c:v',
      'libx264',
    ]);
    expect(args.slice(args.indexOf('-c:a'), args.indexOf('-c:a') + 2)).toStrictEqual([
      '-c:a',
      'aac',
    ]);
    expect(args.slice(-3)).toStrictEqual(['-f', 'mpegts', 'pipe:1']);
  });

  it('draws the channel name and the time', () => {
    const filters = channelPictureArguments('UK News 1')[13];

    expect(filters).toContain("drawtext=text='UK News 1'");
    expect(filters).toContain("drawtext=text='%{localtime}'");
  });

  it('drops from the name anything the filter graph would read as its own', () => {
    expect(channelPictureArguments("It's: [a,b];c\\d")[13]).toContain("drawtext=text='Its abcd'");
  });

  it('labels a recording with where it starts and ends it after its programme', () => {
    const args = channelPictureArguments('UK News 1', { from: '2026-12-04:09-00', minutes: 60 });

    expect(args[13]).toContain("drawtext=text='Catch-up from 2026-12-04 09-00'");
    expect(args.slice(args.indexOf('-t'), args.indexOf('-t') + 2)).toStrictEqual(['-t', '3600']);
  });
});
