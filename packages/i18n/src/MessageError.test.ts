import { describe, expect, it } from 'vitest';
import { MessageError } from './MessageError';
import { verbatimMessage } from './verbatimMessage';

describe('MessageError', () => {
  it('carries its message for a client to translate, and its English as the error', () => {
    const error = new MessageError(verbatimMessage('disk full'));

    expect(error.message).toBe('disk full');
    expect(error.translatable).toEqual(verbatimMessage('disk full'));
    expect(error.name).toBe('MessageError');
  });
});
