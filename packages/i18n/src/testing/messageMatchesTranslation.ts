import type { expect } from 'vitest';
import { z } from 'zod';
import { MessageSchema } from '@ValenceI18n/MessageSchema';

type Tester = Parameters<typeof expect.addEqualityTesters>[0][number];

/**
 * Lets a test compare a message with the words it should translate to, so an assertion written in
 * words still holds once a server sends its code and values beside them.
 *
 * @param actual - What the code under test produced.
 * @param expected - What the test expects.
 * @returns Whether they match, or nothing where neither is a message against a string.
 */
const messageMatchesTranslation = (
  actual: Parameters<Tester>[0],
  expected: Parameters<Tester>[1],
): boolean | undefined => {
  const message = MessageSchema.safeParse(actual);
  const words = z.string().safeParse(expected);

  return message.success && words.success ? message.data.message === words.data : undefined;
};

export { messageMatchesTranslation };
