import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import { isUnknownToServer } from '@ValenceClient/query/isUnknownToServer';
import { saidInRefusal } from '@ValenceClient/query/saidInRefusal';
import { artworkAddresses } from '@ValenceClient/library/artworkAddresses';

/**
 * Reads something from Valence, and throws where it could not be read.
 *
 * Every failure leaves by the same door: a refusal throws `RequestFailed` carrying the status, a
 * server that cannot be reached throws whatever `fetch` threw, and a body that does not match its
 * schema throws the parse error. None of them are turned into a value, which is the whole point —
 * a query that rejects is retried by the cache, and a screen can tell being unable to read something
 * from there being nothing to read.
 *
 * An empty answer now means the server said there is nothing.
 *
 * Where the answer says where pictures are served by name, those are noted on the way, so a card
 * drawn from any answer asks for its picture there.
 *
 * The path is put on whichever server this client watches, which is the page's own origin in a
 * browser and an address a viewer configured in a client with a window of its own.
 *
 * @param path - What to ask for.
 * @param schema - The shape the answer must be in.
 * @param headers - Anything the request has to carry beyond asking for json, such as which face is
 *   watching, where what comes back depends on it.
 * @param signal - What stops the request once nobody wants the answer, such as somebody leaving
 *   the page that asked.
 * @returns The answer, parsed.
 */
const readFromServer = async <Value>(
  path: string,
  schema: { parse: (body: JsonValue) => Value },
  headers: Record<string, string> = {},
  signal: AbortSignal | null = null,
): Promise<Value> => {
  const response = await fetch(path, {
    headers: { accept: 'application/json', ...headers },
    ...(signal === null ? {} : { signal }),
  });

  if (!response.ok) {
    const refusal = await response
      .json()
      .then((value) => JsonValueSchema.parse(value))
      .catch(() => undefined);

    throw new RequestFailed(
      path,
      response.status,
      isUnknownToServer(response.status, refusal),
      saidInRefusal(refusal),
    );
  }

  const body = JsonValueSchema.parse(await response.json());

  const parsed = schema.parse(body);

  artworkAddresses.learnFrom(body);

  return parsed;
};

export { readFromServer };
