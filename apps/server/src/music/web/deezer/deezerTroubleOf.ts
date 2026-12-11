import { z } from 'zod';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { TroubleReason } from '@ValenceServer/sources/SourceTrouble';

const QUOTA_EXCEEDED = 4;

const SERVICE_BUSY = 700;

const ErrorSchema = z.object({ error: z.object({ code: z.number() }) });

/**
 * What went wrong where Deezer answered a request with an error of its own rather than what was
 * asked for — it says it is over its quota or busy in an answer that otherwise looks like any other
 * — so that answer is not kept as Deezer having nothing; any other error, such as there being no
 * such album, is an answer like any other.
 *
 * @param answer - What Deezer answered.
 * @returns Why it could not answer, or nothing where it did.
 */
const deezerTroubleOf = (answer: JsonValue): TroubleReason | null => {
  const read = ErrorSchema.safeParse(answer);

  if (!read.success) {
    return null;
  }

  return read.data.error.code === QUOTA_EXCEEDED
    ? 'rateLimited'
    : read.data.error.code === SERVICE_BUSY
      ? 'faulty'
      : null;
};

export { deezerTroubleOf };
