import { describe, expect, it } from 'vitest';
import { accountPageDetail } from './accountPageDetail';

describe('accountPageDetail', () => {
  it('says what a page holds', () => {
    expect(accountPageDetail('security')).toBe('Password, passkeys and two-factor authentication');
    expect(accountPageDetail('appearance')).toBe('Language, theme and movement');
    expect(accountPageDetail('profiles')).toBe('Everyone who watches on this account');
    expect(accountPageDetail('requests')).toBe('What you’ve requested');
    expect(accountPageDetail('inbox')).toBe('Your notifications');
    expect(accountPageDetail('downloads')).toBe('Kept on this device until you delete them.');
  });

  it('knows the pages the phone and the web name differently', () => {
    expect(accountPageDetail('playback')).toBe(accountPageDetail('watching'));
    expect(accountPageDetail('shares')).toBe(accountPageDetail('links'));
    expect(accountPageDetail('links')).toBe('Share links you’ve created');
  });

  it('says nothing for a page whose name says enough', () => {
    expect(accountPageDetail('discord')).toBeNull();
    expect(accountPageDetail('plugin:listenbrainz:settings')).toBeNull();
  });
});
