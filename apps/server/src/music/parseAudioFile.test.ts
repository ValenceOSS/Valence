import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
});
