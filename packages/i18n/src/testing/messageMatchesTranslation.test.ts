import { describe, expect, it } from 'vitest';
import { messageMatchesTranslation } from './messageMatchesTranslation';
import { toMessage } from '@ValenceI18n/toMessage';

describe('messageMatchesTranslation', () => {
  it('matches a message with the words it translates to', () => {
    expect(messageMatchesTranslation(toMessage('common.noReasonGiven'), 'no reason given')).toBe(
      true,
    );
    expect(messageMatchesTranslation(toMessage('common.noReasonGiven'), 'something else')).toBe(
      false,
    );
  });

  it('leaves anything else to the ordinary comparison', () => {
    expect(messageMatchesTranslation('no reason given', 'no reason given')).toBeUndefined();
    expect(messageMatchesTranslation(toMessage('common.noReasonGiven'), 3)).toBeUndefined();
  });
});
