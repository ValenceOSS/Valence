import { createHash } from 'node:crypto';

const TAG_LENGTH = 27;

/**
 * The entity tag a book's cover is served under: a digest of the picture and the size asked for,
 * so a browser asks again each time and is told at once that nothing changed, and a cover matched
 * or chosen anew is seen straight away rather than a week later.
 *
 * @param bytes - The cover as it is kept.
 * @param size - The size asked for, if any.
 * @returns The tag, quoted as the header wants it.
 */
const coverTagOf = (bytes: Uint8Array, size: string | undefined): string =>
  `"${createHash('sha256')
    .update(bytes)
    .update(size ?? '')
    .digest('base64url')
    .slice(0, TAG_LENGTH)}"`;

export { coverTagOf };
