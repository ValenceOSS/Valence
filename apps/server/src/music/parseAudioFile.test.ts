import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseFile } from 'music-metadata';
import { describe, expect, it } from 'vitest';
import { parseAudioFile } from './parseAudioFile';

/**
 * Writes a FLAC block's four-byte header: whether it is the last, its type, and its length.
 *
 * @param isLast - Whether it is the last block.
 * @param type - Its type.
 * @param length - Its length in bytes.
 * @returns The header.
 */
const blockHeader = (isLast: boolean, type: number, length: number): Buffer => {
  const header = Buffer.alloc(4);

  header.writeUInt8((isLast ? 0x80 : 0) | type, 0);
  header.writeUIntBE(length, 1, 3);

  return header;
};

/**
 * Writes the stream information of a second of 16-bit stereo at 44.1 kHz.
 *
 * @returns The block, with its header.
 */
const streamInfo = (): Buffer => {
  const body = Buffer.alloc(34);
  const rate = 44_100;
  const channels = 2;
  const bits = 16;
  const samples = rate;

  body.writeUInt16BE(4096, 0);
  body.writeUInt16BE(4096, 2);
  body.writeUInt32BE(
    ((rate << 12) | ((channels - 1) << 9) | ((bits - 1) << 4) | Math.floor(samples / 2 ** 32)) >>>
      0,
    10,
  );
  body.writeUInt32BE(samples % 2 ** 32, 14);

  return Buffer.concat([blockHeader(false, 0, body.length), body]);
};

/**
 * Writes a Vorbis comment block carrying the given comments.
 *
 * @param comments - Each comment, as `KEY=value`.
 * @returns The block, with its header.
 */
const vorbisComments = (comments: readonly string[]): Buffer => {
  const vendor = Buffer.from('valence test');
  const parts = [Buffer.alloc(4), vendor, Buffer.alloc(4)];

  parts[0]?.writeUInt32LE(vendor.length, 0);
  parts[2]?.writeUInt32LE(comments.length, 0);

  for (const comment of comments) {
    const text = Buffer.from(comment);
    const length = Buffer.alloc(4);

    length.writeUInt32LE(text.length, 0);
    parts.push(length, text);
  }

  const body = Buffer.concat(parts);

  return Buffer.concat([blockHeader(true, 4, body.length), body]);
};

/**
 * Writes a FLAC with the given comments and no audio frames, which is enough for its length to be
 * read from its stream information.
 *
 * @param comments - Each comment, as `KEY=value`.
 * @returns Where it was written.
 */
const writeFlac = async (comments: readonly string[]): Promise<string> => {
  const path = join(await mkdtemp(join(tmpdir(), 'valence-flac-')), 'track.flac');

  await writeFile(
    path,
    Buffer.concat([Buffer.from('fLaC'), streamInfo(), vorbisComments(comments)]),
  );

  return path;
};

/**
 * Writes a picture as a FLAC picture block, then as base64 the way a careless tagger does: with a
 * stray character after the picture's last digit.
 *
 * @returns The comment's value.
 */
const pictureWithStrayCharacter = (): string => {
  const mime = Buffer.from('image/png');
  const head = Buffer.alloc(8);
  const sizes = Buffer.alloc(24);

  head.writeUInt32BE(3, 0);
  head.writeUInt32BE(mime.length, 4);
  sizes.writeUInt32BE(1, 8);
  sizes.writeUInt32BE(1, 12);
  sizes.writeUInt32BE(24, 16);
  sizes.writeUInt32BE(1, 20);

  const block = Buffer.concat([head, mime, sizes, Buffer.from([0x89])]);

  return `${block.toString('base64').replace(/=+$/u, '')}z=`;
};

/**
 * Writes an MP4 box: its length, its type and what it holds.
 *
 * @param type - Its four-letter type.
 * @param parts - What it holds, in order.
 * @returns The box.
 */
const box = (type: string, ...parts: readonly Buffer[]): Buffer => {
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(8);

  head.writeUInt32BE(body.length + 8, 0);
  head.write(type, 4, 'latin1');

  return Buffer.concat([head, body]);
};

/**
 * Writes whole numbers as four bytes each, the way MP4 boxes store most of theirs.
 *
 * @param values - The numbers.
 * @returns Their bytes.
 */
const words = (...values: readonly number[]): Buffer => {
  const bytes = Buffer.alloc(values.length * 4);

  values.forEach((value, at) => {
    bytes.writeUInt32BE(value, at * 4);
  });

  return bytes;
};

/**
 * Writes a track: its header, the handler that says what kind it is, and its sample tables.
 *
 * @param id - Its number.
 * @param handler - What kind it is, `soun` or `text`.
 * @param sampleTables - Its sample tables.
 * @param chapters - The track holding its chapter titles, where it has one.
 * @returns The track.
 */
const track = (
  id: number,
  handler: string,
  sampleTables: readonly Buffer[],
  chapters?: number,
): Buffer => {
  const header = Buffer.alloc(84);

  header.writeUInt32BE(3, 0);
  header.writeUInt32BE(id, 12);
  header.writeUInt32BE(4000, 20);

  return box(
    'trak',
    box('tkhd', header),
    ...(chapters === undefined ? [] : [box('tref', box('chap', words(chapters)))]),
    box(
      'mdia',
      box('mdhd', words(0, 0, 0, 1000, 4000), Buffer.alloc(4)),
      box('hdlr', words(0, 0), Buffer.from(handler, 'latin1'), Buffer.alloc(13)),
      box('minf', box('stbl', ...sampleTables)),
    ),
  );
};

/**
 * Writes a four-second m4b whose two chapter titles share one chunk, the way FFmpeg writes them
 * where the titles differ in length: two sample sizes, but one chunk offset. Its audio is never
 * reached, since the reader checks the chapter tables first.
 *
 * @returns Where it was written.
 */
const writeAudiobookWithPackedChapters = async (): Promise<string> => {
  const path = join(await mkdtemp(join(tmpdir(), 'valence-m4b-')), 'book.m4b');
  const movieHeader = Buffer.alloc(100);

  movieHeader.writeUInt32BE(1000, 12);
  movieHeader.writeUInt32BE(4000, 16);
  movieHeader.writeUInt32BE(0x00010000, 20);
  movieHeader.writeUInt16BE(0x0100, 24);
  movieHeader.writeUInt32BE(3, 96);

  const sound = Buffer.alloc(20);

  sound.writeUInt16BE(1, 8);
  sound.writeUInt16BE(16, 10);
  sound.writeUInt32BE(22_050 * 0x10000, 16);

  const soundEntry = Buffer.concat([
    words(36),
    Buffer.from('mp4a', 'latin1'),
    Buffer.alloc(6),
    Buffer.from([0, 1]),
    sound,
  ]);
  const textEntry = Buffer.concat([
    words(16),
    Buffer.from('text', 'latin1'),
    Buffer.alloc(6),
    Buffer.from([0, 1]),
  ]);
  const chapterTables = [
    box('stsd', words(0, 1), textEntry),
    box('stts', words(0, 1, 2, 2000)),
    box('stsc', words(0, 1, 1, 2, 1)),
    box('stsz', words(0, 0, 2, 9, 20)),
    box('stco', words(0, 1, 0)),
  ];

  await writeFile(
    path,
    Buffer.concat([
      box('ftyp', Buffer.from('M4B ', 'latin1'), words(0x200), Buffer.from('M4B isom', 'latin1')),
      box(
        'moov',
        box('mvhd', movieHeader),
        track(
          1,
          'soun',
          [
            box('stsd', words(0, 1), soundEntry),
            box('stts', words(0, 1, 1, 4000)),
            box('stsc', words(0, 1, 1, 1, 1)),
            box('stsz', words(0, 0, 1, 64)),
            box('stco', words(0, 1, 0)),
          ],
          2,
        ),
        track(2, 'text', chapterTables),
      ),
      box('mdat', Buffer.alloc(64)),
    ]),
  );

  return path;
};

describe('parseAudioFile', () => {
  it('reads a file as it is', async () => {
    const meta = await parseAudioFile(await writeFlac(['TITLE=Opening']), { duration: true });

    expect(meta.common.title).toBe('Opening');
    expect(meta.format.duration).toBe(1);
  });

  it('keeps an embedded picture whose base64 ends with a stray character', async () => {
    const value = pictureWithStrayCharacter();

    expect(value.replace(/=+$/u, '').length % 4).toBe(1);

    const meta = await parseAudioFile(
      await writeFlac(['TITLE=Opening', `METADATA_BLOCK_PICTURE=${value}`]),
      { duration: true },
    );

    expect(meta.common.title).toBe('Opening');
    expect(meta.common.picture).toMatchObject([
      { format: 'image/png', data: new Uint8Array([0x89]) },
    ]);
  });

  it('reads a file whose embedded picture cannot be mended, without the picture', async () => {
    const path = await writeFlac(['TITLE=Opening', 'METADATA_BLOCK_PICTURE=AAAAA/9lz=']);

    const meta = await parseAudioFile(path, { duration: true });

    expect(meta.common.title).toBe('Opening');
    expect(meta.format.duration).toBe(1);
    expect(meta.common.picture).toBeUndefined();
  });

  it('gives the first reading’s error where the file cannot be read at all', async () => {
    const path = join(await mkdtemp(join(tmpdir(), 'valence-flac-')), 'track.flac');

    await writeFile(path, Buffer.from('not audio at all'));

    await expect(parseAudioFile(path, { duration: true })).rejects.toThrow();
  });

  it('does not try again where pictures were already being skipped', async () => {
    const path = await writeFlac(['METADATA_BLOCK_PICTURE=AAAAA/9lz=']);

    await expect(parseAudioFile(path, { duration: true, skipCovers: true })).resolves.toMatchObject(
      {
        format: { duration: 1 },
      },
    );
  });

  it('reads an m4b whose chapter titles share a chunk, without its chapters', async () => {
    const path = await writeAudiobookWithPackedChapters();

    await expect(parseFile(path, { duration: true, includeChapters: true })).rejects.toThrow(
      'Expected equal chunk-offset-table & sample-size-table length.',
    );

    const meta = await parseAudioFile(path, { duration: true, includeChapters: true });

    expect(meta.format.duration).toBe(4);
    expect(meta.format.chapters).toBeUndefined();
  });

  it('does not try again without chapters where they were not asked for', async () => {
    const path = await writeAudiobookWithPackedChapters();

    await expect(parseAudioFile(path, { duration: true })).resolves.toMatchObject({
      format: { duration: 4 },
    });
  });
});
