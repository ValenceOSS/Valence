import { describe, expect, it } from 'vitest';
import { accountEditorPageDetail } from './accountEditorPageDetail';

describe('accountEditorPageDetail', () => {
  it.each([
    ['profile', 'Their name, picture and the details they sign in with'],
    ['profiles', 'Everyone who watches on their account'],
    ['signIn', 'Their setup link, password and sessions'],
    ['devices', 'Devices signed in to their account'],
    ['libraries', 'Which libraries they can see, and up to what age rating'],
    ['roles', 'What they’re allowed to do on this server'],
    ['streaming', 'How fast and how many streams they may play'],
  ])('says what the %s page holds', (page, says) => {
    expect(accountEditorPageDetail(page)).toBe(says);
  });

  it('says nothing for a page it does not know', () => {
    expect(accountEditorPageDetail('appearance')).toBeNull();
  });
});
