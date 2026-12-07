import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import {
  createEmbeddedSubtitleService,
  describeSubtitle,
  marksHearingImpaired,
} from './createEmbeddedSubtitleService';
import type { EmbeddedStream } from './createEmbeddedSubtitleService';
import { TranscoderError } from '@ValenceServer/transcoder/TranscoderClient';

const MEDIA_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';
const PATH = '/media/Parasite (2019).mkv';

type ReadsPictures = NonNullable<
  Parameters<typeof createEmbeddedSubtitleService>[0]['transcoder']['readPictureSubtitle']
>;

const SCRIPT = [
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  'Dialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,{\\pos(10,10)}From the script',
].join('\n');

const NOT_TEXT = 'That stream is pictures, not text.';

const refused = () =>
  new TranscoderError(`The media service rejected /subtitles: ${NOT_TEXT}`, 400, NOT_TEXT);

const streamOf = (changes: Partial<EmbeddedStream> = {}): EmbeddedStream => ({
  index: 2,
  format: 'subrip',
  language: 'eng',
  title: null,
  isForced: false,
  ...changes,
});

const build = (
  streams: EmbeddedStream[],
  readSubtitle = vi.fn().mockResolvedValue('WEBVTT'),
  canBurnImageSubtitles = true,
) => {
  const onProblem = vi.fn();

  const service = createEmbeddedSubtitleService({
    media: {
      find: (mediaId) => Promise.resolve(mediaId === MEDIA_ID ? { path: PATH, streams } : null),
    },
    transcoder: { readSubtitle },
    canBurnImageSubtitles: () => Promise.resolve(canBurnImageSubtitles),
    onProblem,
  });

  return { service, readSubtitle, onProblem };
};

describe('describeSubtitle', () => {
  it('uses the name the container gave, which is better than any convention', () => {
    expect(describeSubtitle(streamOf({ title: 'English-SDH', language: null }), 1)).toBe(
      'English-SDH',
    );
  });

  it('names a track by its language when the container did not name it', () => {
    expect(describeSubtitle(streamOf({ title: null }), 1)).toBe('English');
  });

  it('says both when the title adds something the language does not', () => {
    expect(describeSubtitle(streamOf({ title: 'Signs' }), 1)).toBe('English · Signs');
  });

  it('does not say the language twice', () => {
    expect(describeSubtitle(streamOf({ title: 'English (SDH)' }), 1)).toBe('English (SDH)');
  });

  it('falls back to a number when the container said nothing at all', () => {
    expect(describeSubtitle(streamOf({ title: null, language: null }), 3)).toBe('Track 3');
  });

  it('says a forced track is forced', () => {
    expect(describeSubtitle(streamOf({ isForced: true }), 1)).toBe('English · Forced');
  });

  it('does not say forced twice when the container already said it', () => {
    expect(describeSubtitle(streamOf({ isForced: true, title: 'Forced' }), 1)).toBe(
      'English · Forced',
    );
  });
});

describe('marksHearingImpaired', () => {
  it('reads the marks a title puts on a track carrying more than dialogue', () => {
    expect(marksHearingImpaired('English SDH')).toBe(true);
    expect(marksHearingImpaired('English CC')).toBe(true);
    expect(marksHearingImpaired('Hard of hearing')).toBe(true);
  });

  it('does not read a mark into an ordinary track', () => {
    expect(marksHearingImpaired('English')).toBe(false);
  });

  it('is untroubled by a track with no name', () => {
    expect(marksHearingImpaired(null)).toBe(false);
  });
});

describe('createEmbeddedSubtitleService', () => {
  it('offers what is inside the container, which is why VLC finds tracks Valence once did not', async () => {
    const { service } = build([streamOf()]);

    await expect(service.list(MEDIA_ID)).resolves.toHaveLength(1);
  });

  it('says it has never heard of an item it cannot find', async () => {
    const { service } = build([streamOf()]);

    await expect(service.list('00000000-0000-4000-8000-000000000000')).resolves.toBeNull();
  });

  it('offers a track of pictures as one that has to be drawn into the picture', async () => {
    const { service } = build([streamOf({ format: 'pgs' })]);

    const tracks = await service.list(MEDIA_ID);

    expect(tracks?.[0]).toMatchObject({ format: 'pgs', delivery: 'burnIn', streamIndex: 2 });
  });

  it('leaves a track of pictures out where this machine cannot draw one', async () => {
    const { service } = build(
      [streamOf({ format: 'pgs' }), streamOf({ index: 3 })],
      undefined,
      false,
    );

    const tracks = await service.list(MEDIA_ID);

    expect(tracks).toHaveLength(1);
    expect(tracks?.[0]?.delivery).toBe('text');
  });

  it('says a track of words is delivered as words, and which stream it is', async () => {
    const { service } = build([streamOf({ index: 3 })]);

    expect(await service.list(MEDIA_ID)).toMatchObject([{ delivery: 'text', streamIndex: 3 }]);
  });

  it('never spends a decode reading pictures as text', async () => {
    const readSubtitle = vi.fn().mockResolvedValue('WEBVTT');
    const { service } = build([streamOf({ format: 'pgs' })], readSubtitle);

    const tracks = await service.list(MEDIA_ID);
    const id = tracks?.[0]?.id ?? '';

    await expect(service.read(MEDIA_ID, id)).resolves.toBeNull();
    expect(readSubtitle).not.toHaveBeenCalled();
  });

  it('asks whether this machine can draw pictures only where there are pictures', async () => {
    const asked = vi.fn().mockResolvedValue(true);

    await createEmbeddedSubtitleService({
      media: { find: () => Promise.resolve({ path: PATH, streams: [streamOf()] }) },
      transcoder: { readSubtitle: vi.fn().mockResolvedValue('WEBVTT') },
      canBurnImageSubtitles: asked,
    }).list(MEDIA_ID);

    expect(asked).not.toHaveBeenCalled();
  });

  it('leaves out a track whose codec nothing recognised', async () => {
    const { service } = build([streamOf({ format: 'unknown' }), streamOf({ index: 3 })]);

    await expect(service.list(MEDIA_ID)).resolves.toHaveLength(1);
  });

  it('names a track from the file and the stream, so it survives a restart', async () => {
    const { service } = build([streamOf()]);

    const first = await service.list(MEDIA_ID);
    const again = await service.list(MEDIA_ID);

    expect(first?.[0]?.id).toBe(again?.[0]?.id);
  });

  it('does not name two streams the same thing', async () => {
    const { service } = build([streamOf({ index: 2 }), streamOf({ index: 3 })]);

    const tracks = await service.list(MEDIA_ID);

    expect(new Set(tracks?.map((track) => track.id)).size).toBe(2);
  });

  it('pulls a track out of the container when it is asked for', async () => {
    const { service, readSubtitle } = build([streamOf()]);
    const tracks = await service.list(MEDIA_ID);

    await expect(service.read(MEDIA_ID, tracks?.[0]?.id ?? '')).resolves.toBe('WEBVTT');
    expect(readSubtitle).toHaveBeenCalledWith({ inputPath: PATH, streamIndex: 2 });
  });

  it('starts reading the text tracks as soon as they are listed, before any is chosen', async () => {
    const { service, readSubtitle } = build([
      streamOf({ index: 2, format: 'pgs' }),
      streamOf({ index: 3 }),
    ]);

    await service.list(MEDIA_ID);

    expect(readSubtitle).toHaveBeenCalledWith({ inputPath: PATH, streamIndex: 3 });
  });

  it('lists the tracks even when the early read fails', async () => {
    const { service, onProblem } = build(
      [streamOf()],
      vi.fn().mockRejectedValue(new Error('no such stream')),
    );

    await expect(service.list(MEDIA_ID)).resolves.toHaveLength(1);
    expect(onProblem).not.toHaveBeenCalled();
  });

  it('answers with nothing for a track the file does not have', async () => {
    const { service } = build([streamOf()]);

    await expect(service.read(MEDIA_ID, 'made-up')).resolves.toBeNull();
  });

  it('answers with nothing rather than failing when the media service refuses the track', async () => {
    const { service } = build([streamOf()], vi.fn().mockRejectedValue(refused()));
    const tracks = await service.list(MEDIA_ID);

    await expect(service.read(MEDIA_ID, tracks?.[0]?.id ?? '')).resolves.toBeNull();
  });

  it('says why it could not read a track, rather than failing quietly', async () => {
    const { service, onProblem } = build([streamOf()], vi.fn().mockRejectedValue(refused()));
    const tracks = await service.list(MEDIA_ID);

    await service.read(MEDIA_ID, tracks?.[0]?.id ?? '');

    expect(onProblem).toHaveBeenCalledWith(
      PATH,
      expect.objectContaining({
        code: 'server.transcoder.reasonOfMediaServiceFailure.failed',
        values: { detail: NOT_TEXT },
      }),
    );
  });

  it('fails a read the media service could not be asked about, so the player asks again', async () => {
    const { service, onProblem } = build(
      [streamOf()],
      vi.fn().mockRejectedValue(new TypeError('fetch failed')),
    );
    const tracks = await service.list(MEDIA_ID);

    await expect(service.read(MEDIA_ID, tracks?.[0]?.id ?? '')).rejects.toThrow('fetch failed');
    expect(onProblem).not.toHaveBeenCalled();
  });

  describe('scripts', () => {
    const scriptReader = (script: Promise<string>) =>
      vi.fn(({ format }: { format?: 'webvtt' | 'ass' }) =>
        format === 'ass'
          ? script
          : Promise.resolve('WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nconverted'),
      );

    it('reads a script out of the container for its styled lines', async () => {
      const readSubtitle = scriptReader(Promise.resolve(SCRIPT));
      const { service } = build([streamOf({ format: 'ass' })], readSubtitle);
      const tracks = await service.list(MEDIA_ID);
      const cues = await service.readCues(MEDIA_ID, tracks?.[0]?.id ?? '');

      expect(cues?.map((cue) => cue.isSign)).toEqual([true]);
      expect(readSubtitle).toHaveBeenCalledWith({ inputPath: PATH, streamIndex: 2, format: 'ass' });
    });

    it('answers no styled lines where the media service refuses the script', async () => {
      const { service } = build(
        [streamOf({ format: 'ass' })],
        scriptReader(Promise.reject(refused())),
      );
      const tracks = await service.list(MEDIA_ID);

      await expect(service.readCues(MEDIA_ID, tracks?.[0]?.id ?? '')).resolves.toBeNull();
    });

    it('fails the styled read where the media service cannot be reached', async () => {
      const { service } = build(
        [streamOf({ format: 'ass' })],
        scriptReader(Promise.reject(new TypeError('fetch failed'))),
      );
      const tracks = await service.list(MEDIA_ID);

      await expect(service.readCues(MEDIA_ID, tracks?.[0]?.id ?? '')).rejects.toThrow();
    });

    it('writes a script’s WebVTT from the script, so both forms of the track agree', async () => {
      const { service } = build(
        [streamOf({ format: 'ass' })],
        scriptReader(Promise.resolve(SCRIPT)),
      );
      const tracks = await service.list(MEDIA_ID);
      const read = await service.read(MEDIA_ID, tracks?.[0]?.id ?? '');

      expect(read).toContain('From the script');
      expect(read).not.toContain('converted');
    });

    it('falls back to the media service’s WebVTT where the script has no line in it', async () => {
      const { service } = build(
        [streamOf({ format: 'ass' })],
        scriptReader(Promise.resolve('[Script Info]\nTitle: Nothing')),
      );
      const tracks = await service.list(MEDIA_ID);

      await expect(service.read(MEDIA_ID, tracks?.[0]?.id ?? '')).resolves.toContain('converted');
    });
  });

  describe('pictures read into words', () => {
    const READ = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHello.\n';

    const buildReading = (readPictureSubtitle: Mock<ReadsPictures>, canBurnImageSubtitles = true) =>
      createEmbeddedSubtitleService({
        media: {
          find: (mediaId) =>
            Promise.resolve(
              mediaId === MEDIA_ID ? { path: PATH, streams: [streamOf({ format: 'pgs' })] } : null,
            ),
        },
        transcoder: { readSubtitle: vi.fn().mockResolvedValue('WEBVTT'), readPictureSubtitle },
        canBurnImageSubtitles: () => Promise.resolve(canBurnImageSubtitles),
        onProblem: vi.fn(),
      });

    it('offers the words beside the pictures once they have been read', async () => {
      const service = buildReading(
        vi.fn<ReadsPictures>().mockResolvedValue({ state: 'ready', content: READ }),
      );

      expect(await service.list(MEDIA_ID)).toMatchObject([
        { format: 'ocr', delivery: 'text', streamIndex: 2 },
        { format: 'pgs', delivery: 'burnIn', streamIndex: 2 },
      ]);
    });

    it('asks for the track in the language the file names', async () => {
      const readPictureSubtitle = vi.fn<ReadsPictures>().mockResolvedValue({ state: 'working' });

      await buildReading(readPictureSubtitle).list(MEDIA_ID);

      expect(readPictureSubtitle).toHaveBeenCalledWith({
        inputPath: PATH,
        streamIndex: 2,
        language: 'eng',
      });
    });

    it('offers only the pictures while the words are still being read', async () => {
      const service = buildReading(vi.fn<ReadsPictures>().mockResolvedValue({ state: 'working' }));

      expect(await service.list(MEDIA_ID)).toMatchObject([{ delivery: 'burnIn' }]);
    });

    it('offers the words even where this machine cannot draw the pictures', async () => {
      const service = buildReading(
        vi.fn<ReadsPictures>().mockResolvedValue({ state: 'ready', content: READ }),
        false,
      );

      expect(await service.list(MEDIA_ID)).toMatchObject([{ format: 'ocr', delivery: 'text' }]);
    });

    it('answers with the words when the read track is asked for', async () => {
      const service = buildReading(
        vi.fn<ReadsPictures>().mockResolvedValue({ state: 'ready', content: READ }),
      );
      const tracks = await service.list(MEDIA_ID);

      await expect(service.read(MEDIA_ID, tracks?.[0]?.id ?? '')).resolves.toBe(READ);
    });

    it('lists the pictures as before when the media service cannot be asked', async () => {
      const service = buildReading(
        vi.fn<ReadsPictures>().mockRejectedValue(new Error('unreachable')),
      );

      expect(await service.list(MEDIA_ID)).toMatchObject([{ delivery: 'burnIn' }]);
    });
  });
});
