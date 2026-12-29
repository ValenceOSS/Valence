import { describe, expect, it } from 'vitest';
import { MessageSchema } from './MessageSchema';

describe('MessageSchema', () => {
  it('reads a message with a message inside it', () => {
    const message = {
      code: 'requests.downloads.clientSaid',
      message: 'NZBGet said: no',
      values: { name: 'NZBGet', said: { code: null, message: 'no', values: {} } },
    };

    expect(MessageSchema.parse(message)).toEqual(message);
  });

  it('refuses something that is not a message', () => {
    expect(MessageSchema.safeParse({ code: 1 }).success).toBe(false);
  });
});
