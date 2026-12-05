const READER = /[\\/]music-metadata[\\/]lib[\\/](.+?):(\d+):\d+/u;

/**
 * Where inside the audio reader a failure was thrown, from the first line of its stack that is the
 * reader's own: the function, and the reader's file and line, such as
 * `VorbisPictureToken.fromBase64 (ogg/vorbis/Vorbis.js:11)`. That says which part of a file the
 * reader was working through when it gave up — its tags, an embedded picture, the sound itself —
 * which the error's own words seldom do.
 *
 * @param error - What the reader threw.
 * @returns Where it was thrown, or nothing where the reader is not in its stack.
 */
const readerFrameOf = (error: Error): string | null => {
  for (const line of (error.stack ?? '').split('\n')) {
    const found = READER.exec(line);

    if (found !== null) {
      const fn = /^\s*at\s+(?:async\s+)?([^\s(]+)\s+\(/u.exec(line)?.[1];
      const place = `${(found[1] ?? '').replaceAll('\\', '/')}:${found[2] ?? ''}`;

      return fn === undefined ? place : `${fn} (${place})`;
    }
  }

  return null;
};

export { readerFrameOf };
