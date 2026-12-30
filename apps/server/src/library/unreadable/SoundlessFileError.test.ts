import { describe, expect, it } from 'vitest';
import { toMessage } from '@ValenceI18n/toMessage';
import { SoundlessFileError } from './SoundlessFileError';

describe('SoundlessFileError', () => {
  it('carries the plain reason, and says it as its message', () => {
    const reason = toMessage('server.library.unreadable.noSound');
    const error = new SoundlessFileError(reason);

    expect(error.reason).toBe(reason);
    expect(error.message).toBe('This file opens, but there’s no sound in it.');
    expect(error.name).toBe('SoundlessFileError');
  });
});
