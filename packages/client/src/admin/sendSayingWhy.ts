import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import type { z } from 'zod';
import { say } from '@ValenceI18n/say';

/**
 * Asks the server to change something and reads what it answers, or why it refused.
 *
 * @param path - Where the request goes.
 * @param method - How it is asked.
 * @param schema - The shape the answer comes in.
 * @param body - What is sent, where anything is.
 * @returns The answer, or why there is none.
 */
const sendSayingWhy = async <Answer>(
  path: string,
  method: 'POST' | 'PUT' | 'DELETE',
  schema: z.ZodType<Answer>,
  body?: object,
): Promise<Answer | { problem: string }> => {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch(() => null);

  if (response === null) {
    return { problem: say('common.theServerCouldNotBeReached') };
  }

  const answer = await response.json().catch(() => null);
  const read = schema.safeParse(answer);

  if (response.ok && read.success) {
    return read.data;
  }

  const refused = RefusalSchema.safeParse(answer);

  return {
    problem: refused.success
      ? refused.data.error
      : say('client.admin.fetchCorrections.thatCouldNotBeChanged'),
  };
};

export { sendSayingWhy };
