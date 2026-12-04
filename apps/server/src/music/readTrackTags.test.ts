import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Said } from '@ValenceI18n/SaidSchema';
import { readTrackTags } from './readTrackTags';
import type { TrackTags } from './TrackTags';

/**
 * Writes a second of silence as a WAV, which is the one audio file simple enough to build by hand.
 *
 * @param path - Where to put it.
 */
const writeSilence = async (path: string): Promise<void> => {
  const rate = 8000;
  const data = Buffer.alloc(rate * 2);
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);

  await writeFile(path, Buffer.concat([header, data]));
};

const MPEG_FRAME_BYTES = 417;

const ABOUT_A_SECOND_OF_FRAMES = 40;

/**
 * Writes about a second of MP3 whose ID3 tag carries unsynchronised lyrics, as files ripped from
 * the internet often do: a frame of words with no timed lines beside it.
 *
 * @param path - Where to put it.
 * @param words - What the lyrics frame says.
 */
const writeMp3WithLyrics = async (path: string, words: string): Promise<void> => {
  const lyrics = Buffer.concat([
    Buffer.from([0]),
    Buffer.from('eng', 'latin1'),
    Buffer.from([0]),
    Buffer.from(words, 'latin1'),
  ]);
  const frameHeader = Buffer.alloc(10);

  frameHeader.write('USLT', 0, 'latin1');
  frameHeader.writeUInt32BE(lyrics.length, 4);

  const frames = Buffer.concat([frameHeader, lyrics]);
  const tagHeader = Buffer.from([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, 0]);
  const size = frames.length;

  tagHeader[6] = (size >> 21) & 0x7f;
  tagHeader[7] = (size >> 14) & 0x7f;
  tagHeader[8] = (size >> 7) & 0x7f;
  tagHeader[9] = size & 0x7f;

  const audioFrame = Buffer.alloc(MPEG_FRAME_BYTES);

  audioFrame.set([0xff, 0xfb, 0x90, 0xc4], 0);

  await writeFile(
    path,
    Buffer.concat([
      tagHeader,
      frames,
      ...Array.from({ length: ABOUT_A_SECOND_OF_FRAMES }, () => audioFrame),
    ]),
  );
};

/**
 * Writes an MP4 box: its length, its four-letter type, then what it holds.
 *
 * @param type - Its type.
 * @param parts - What it holds.
 * @returns The box.
 */
const box = (type: string, ...parts: Buffer[]): Buffer => {
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(8);

  head.writeUInt32BE(body.length + 8, 0);
  head.write(type, 4, 'latin1');

  return Buffer.concat([head, body]);
};

/**
 * Writes fields of a box as 32-bit numbers, which is how most of an MP4's headers are laid out.
 *
 * @param values - The numbers, in order.
 * @returns Them, four bytes each.
 */
const words = (...values: number[]): Buffer => {
  const out = Buffer.alloc(values.length * 4);

  values.forEach((value, index) => out.writeUInt32BE(value >>> 0, index * 4));

  return out;
};

/**
 * Writes an M4A whose one track is in the given codec, two seconds long at 48 kHz, with its
 * headers and empty sample tables only: enough for its format and length to be read.
 *
 * @param path - Where to write it.
 * @param codec - The sample entry's four-letter codec, such as `ec-3` for Dolby Digital Plus.
 * @param handler - What kind of track it is: `soun` for sound, `vide` for a picture.
 */
const writeM4a = async (path: string, codec: string, handler = 'soun'): Promise<void> => {
  const rate = 48_000;
  const identity = words(0x1_00_00, 0, 0, 0, 0x1_00_00, 0, 0, 0, 0x40_00_00_00);
  const entry = box(
    codec,
    Buffer.alloc(6),
    Buffer.from([0, 1]),
    Buffer.alloc(8),
    Buffer.from([0, 6, 0, 16, 0, 0, 0, 0]),
    words(rate * 0x1_00_00),
  );
  const track = box(
    'trak',
    box('tkhd', words(7, 0, 0, 1, 0, 2 * rate), Buffer.alloc(16), identity, words(0, 0)),
    box(
      'mdia',
      box('mdhd', words(0, 0, 0, rate, 2 * rate), Buffer.from([0x55, 0xc4, 0, 0])),
      box('hdlr', words(0, 0), Buffer.from(handler), Buffer.alloc(13)),
      box(
        'minf',
        box(
          'stbl',
          box('stsd', words(0, 1), entry),
          box('stts', words(0, 0)),
          box('stsc', words(0, 0)),
          box('stsz', words(0, 0, 0)),
          box('stco', words(0, 0)),
        ),
      ),
    ),
  );

  await writeFile(
    path,
    Buffer.concat([
      box('ftyp', Buffer.from('M4A '), words(0), Buffer.from('M4A isom')),
      box(
        'moov',
        box(
          'mvhd',
          words(0, 0, 0, rate, 2 * rate, 0x1_00_00),
          Buffer.from([1, 0]),
          Buffer.alloc(10),
          identity,
          Buffer.alloc(24),
          words(2),
        ),
        track,
      ),
    ]),
  );
};

/**
 * Reads a file's tags, failing the test where the reader said why it could not.
 *
 * @param path - The file.
 * @returns Its tags.
 */
const tagsAt = async (path: string): Promise<TrackTags> => {
  const read = await readTrackTags(path);

  if ('code' in read) {
    throw new Error(`It was not read: ${read.message}`);
  }

  return read;
};

/**
 * Reads why a file is not a track, failing the test where it was read as one.
 *
 * @param path - The file.
 * @returns Why.
 */
const reasonAt = async (path: string): Promise<Said> => {
  const read = await readTrackTags(path);

  if (!('code' in read)) {
    throw new Error('It was read as a track.');
  }

  return read;
};

describe('readTrackTags', () => {
  it('reads a track whose tag carries lyrics with no timed lines', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'valence-music-'));
    const path = join(directory, '02 - 02. Return To Paradise.mp3');

    await writeMp3WithLyrics(path, 'Words to sing along to');

    await expect(readTrackTags(path)).resolves.toMatchObject({
      codec: 'mpeg 1 layer 3',
      lyrics: 'Words to sing along to',
    });
  });

  it('reads a track out of its file, named from the file where it has no tags', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'valence-music-'));
    const path = join(directory, '04. Dangerous.wav');

    await writeSilence(path);

    const tags = await tagsAt(path);

    expect(tags.title).toBe('Dangerous');
    expect(tags.durationSeconds).toBeCloseTo(1);
    expect(tags.sampleRate).toBe(8000);
  });

  it('reads a Dolby Digital Plus track in an M4A, as Dolby Atmos music comes', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'valence-music-'));
    const path = join(directory, '06 - Track.m4a');

    await writeM4a(path, 'ec-3');

    await expect(readTrackTags(path)).resolves.toMatchObject({
      codec: 'e-ac-3',
      durationSeconds: 2,
      sampleRate: 48_000,
    });
  });

  it('says it does not know the sound in a file whose codec it cannot name, and what file it is', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'valence-music-'));
    const path = join(directory, '07 - Track.m4a');

    await writeM4a(path, 'zzzz');

    const why = await reasonAt(path);

    expect(why.code).toBe('server.music.couldNotReadTrackForItsSoundIsUnknown');
    expect(why.values?.container).toBe('M4A');
  });

  it('says there is no sound in an MP4 whose only track is a picture', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'valence-music-'));
    const path = join(directory, '08 - Track.m4a');

    await writeM4a(path, 'avc1', 'vide');

    expect((await reasonAt(path)).code).toBe('server.music.couldNotReadTrackForItHasNoSound');
  });

  it('says why a file that is not audio is not a track', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'valence-music-'));
    const path = join(directory, 'notes.mp3');

    await writeFile(path, 'not a track');

    expect((await reasonAt(path)).code).toMatch(/^server\.music\.couldNotReadTrack/u);
  });

  it('says what reading a file that is not there failed on', async () => {
    const why = await reasonAt('/nowhere/at/all.flac');

    expect(why.code).toBe('server.music.couldNotReadTrackBecause');
    expect(why.values?.reason).toMatch(/ENOENT|no such file/iu);
  });
});
