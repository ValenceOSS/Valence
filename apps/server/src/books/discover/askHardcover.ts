/* oxlint-disable valence/no-hard-coded-strings -- Hardcover's own address and header values, read by Hardcover rather than by people */
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

const HARDCOVER = 'https://api.hardcover.app/v1/graphql';

/**
 * Asks Hardcover's GraphQL API one question with the household's key, which may be pasted with or
 * without the "Bearer" Hardcover's settings page shows before it.
 *
 * @param fetcher - How to reach Hardcover.
 * @param key - The Hardcover API key.
 * @param query - The question, in Hardcover's query language.
 * @param variables - What the question is asked about.
 * @returns The answer, or nothing where Hardcover could not be asked or refused.
 */
const askHardcover = async (
  fetcher: typeof fetch,
  key: string,
  query: string,
  variables: Readonly<Record<string, JsonValue>>,
): Promise<JsonValue | null> => {
  const answer = await fetcher(HARDCOVER, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: key.startsWith('Bearer ') ? key : `Bearer ${key}`,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);

  return answer?.ok === true
    ? JsonValueSchema.catch(null).parse(await answer.json().catch(() => null))
    : null;
};

export { askHardcover };
