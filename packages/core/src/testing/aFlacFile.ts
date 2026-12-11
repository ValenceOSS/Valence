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
 * A FLAC with the given Vorbis comments and no audio frames, for a test that needs one on disk: a
 * second of 16-bit stereo at 44.1 kHz by its stream information, which is enough for its tags and
 * its length to be read, and for its tags to be written.
 *
 * @param comments - Each comment, as `KEY=value`.
 * @returns The file's bytes.
 */
const aFlacFile = (comments: readonly string[]): Buffer =>
  Buffer.concat([Buffer.from('fLaC'), streamInfo(), vorbisComments(comments)]);

export { aFlacFile };
