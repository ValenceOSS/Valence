import { compress } from 'hono/compress';

const JSON_TYPE = /^application\/(?:[\w.-]+\+)?json(?:[;\s]|$)/i;

/**
 * Compresses what the API answers in JSON, for a client that says it can take gzip or deflate, so
 * a page's worth of titles crosses the network at a fraction of its size. Nothing else is touched:
 * media, pictures and playlists are already as small as they get or are read as they stream, and a
 * part of a file asked for by range is sent exactly as asked.
 *
 * @returns The middleware.
 */
const compressTheAnswers = () => compress({ contentTypeFilter: JSON_TYPE });

export { compressTheAnswers };
