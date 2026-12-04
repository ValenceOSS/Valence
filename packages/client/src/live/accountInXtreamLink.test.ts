import { describe, expect, it } from 'vitest';
import { accountInXtreamLink } from '@ValenceClient/live/accountInXtreamLink';

describe('accountInXtreamLink', () => {
  it('reads the account from a playlist link', () => {
    expect(
      accountInXtreamLink(
        'http://line.example.com:8080/get.php?username=some%20one&password=p%26ss&type=m3u_plus',
      ),
    ).toStrictEqual({ username: 'some one', password: 'p&ss' });
  });

  it('finds nothing in a bare server address, a half account or no address', () => {
    expect(accountInXtreamLink('http://line.example.com:8080')).toBeNull();
    expect(accountInXtreamLink('http://line.example.com/get.php?username=someone')).toBeNull();
    expect(accountInXtreamLink('not an address')).toBeNull();
  });
});
