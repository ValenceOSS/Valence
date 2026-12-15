import { describe, expect, it } from 'vitest';
import { readLocation, writeLocation, placeIn, HOME } from './readLocation';

const at = (path: string) => readLocation(`http://valence.local${path}`);

describe('readLocation', () => {
  it('reads the root as home', () => {
    expect(at('/')).toEqual(HOME);
  });

  it('reads a section from the path', () => {
    expect(at('/films').section).toBe('films');
  });

  it('lands on home rather than failing on a section that does not exist', () => {
    expect(at('/nowhere').section).toBe('home');
  });

  it('reads what was searched for', () => {
    expect(at('/films?search=open&q=blade').finding).toBe('blade');
  });

  it('reads an item opened over a section', () => {
    expect(at('/films?item=abc').inspecting).toBe('abc');
  });

  it('reads a book opened over a section', () => {
    expect(at('/read?book=def').book).toBe('def');
  });

  it('reads an item addressed on its own', () => {
    expect(at('/media/abc').inspecting).toBe('abc');
  });

  it('reads what is being watched', () => {
    expect(at('/watch/abc').playing).toBe('abc');
  });

  it('says nothing about where to start, that being the server\u2019s to answer', () => {
    expect(at('/watch/abc?t=930')).toStrictEqual(at('/watch/abc'));
  });

  it('is not watching anything when the path names no item', () => {
    expect(at('/watch').playing).toBeNull();
  });

  it('lands on home rather than failing on an address that is not one', () => {
    expect(readLocation('not an address')).toEqual(HOME);
  });
});

describe('writeLocation', () => {
  it('writes home as the root, not as a named section', () => {
    expect(writeLocation(HOME)).toBe('/');
  });

  it('writes a section as a path', () => {
    expect(writeLocation({ ...HOME, section: 'account' })).toBe('/account');
  });

  it('writes what was searched for', () => {
    expect(writeLocation({ ...HOME, section: 'films', finding: 'blade runner' })).toBe(
      '/films?search=open&q=blade+runner',
    );
  });

  it('writes an open series as a query, so an episode can open over it', () => {
    expect(writeLocation({ ...HOME, show: 'a-sign-of-affection' })).toBe(
      '/?show=a-sign-of-affection',
    );
  });

  it('writes an open collection as a query, so a title can open over it', () => {
    expect(writeLocation({ ...HOME, collection: 'saga' })).toBe('/?collection=saga');
  });

  it('reads a collection back out of an address', () => {
    expect(readLocation('http://valence.local/?collection=saga').collection).toBe('saga');
  });

  it('reads a series back out of an address', () => {
    expect(readLocation('http://valence.local/?show=a-sign-of-affection').show).toBe(
      'a-sign-of-affection',
    );
  });

  it('writes an open item as a query, so closing it returns where it opened from', () => {
    expect(writeLocation({ ...HOME, section: 'films', inspecting: 'abc' })).toBe('/films?item=abc');
  });

  it('gives watching the path, since it is the thing worth sending somebody', () => {
    expect(writeLocation({ ...HOME, playing: 'abc' })).toBe('/watch/abc');
  });

  it('keeps no second beside what is playing, so there is one answer and not two', () => {
    expect(writeLocation({ ...HOME, playing: 'abc' })).toBe('/watch/abc');
  });

  it('names the library being browsed, so one can be linked to', () => {
    expect(writeLocation({ ...HOME, library: 'films-id' })).toBe('/?library=films-id');
  });

  it('reads a library back out of an address', () => {
    expect(readLocation('http://valence.local/?library=films-id').library).toBe('films-id');
  });

  it('leaves the library out when none has been chosen', () => {
    expect(writeLocation(HOME)).toBe('/');
  });

  it('writes what it can read back', () => {
    const place = {
      section: 'films',
      search: '',
      inspecting: 'abc',
      book: 'def',
      show: null,
      collection: null,
      person: null,
      shareToken: null,
      playing: null,
      party: null,
      isShuffling: false,
      genre: null,
      filters: null,
      library: null,
      account: null,
      finding: 'blade',
      listen: null,
      asking: null,
      requestsView: null,
      calendarView: null,
      calendarDay: null,
    } as const;

    expect(readLocation(`http://valence.local${writeLocation(place)}`)).toEqual(place);
  });

  it('carries which page of the music section is open', () => {
    const place = { ...HOME, section: 'music', listen: 'album:abc' } as const;

    expect(writeLocation(place)).toBe('/audio?listen=album%3Aabc');
    expect(readLocation(`http://valence.local${writeLocation(place)}`)).toEqual(place);
  });

  it('still reads the music section where it used to live', () => {
    expect(readLocation('http://valence.local/music?listen=album%3Aabc')).toEqual({
      ...HOME,
      section: 'music',
      listen: 'album:abc',
    });
  });

  it('carries a title to ask for over any section, and which view of the requests page is open', () => {
    const asking = { ...HOME, section: 'films', asking: 'film:438631' } as const;
    const mine = { ...HOME, section: 'requests', requestsView: 'mine' } as const;

    expect(writeLocation(asking)).toBe('/films?ask=film%3A438631');
    expect(readLocation(`http://valence.local${writeLocation(asking)}`)).toEqual(asking);
    expect(writeLocation(mine)).toBe('/requests?view=mine');
    expect(readLocation(`http://valence.local${writeLocation(mine)}`)).toEqual(mine);
    expect(placeIn('/films', { view: 'mine' }).requestsView).toBeNull();
  });

  it('carries which view of the calendar is open, and the day it shows', () => {
    const week = {
      ...HOME,
      section: 'calendar',
      calendarView: 'week',
      calendarDay: '2026-10-08',
    } as const;

    expect(writeLocation(week)).toBe('/calendar?view=week&on=2026-10-08');
    expect(readLocation(`http://valence.local${writeLocation(week)}`)).toEqual(week);
    expect(placeIn('/calendar', { on: 'next tuesday' }).calendarDay).toBeNull();
    expect(placeIn('/requests', { on: '2026-10-08' }).calendarDay).toBeNull();
  });

  it('carries a listening party in the music section', () => {
    const place = { ...HOME, section: 'music', party: 'p1' } as const;

    expect(writeLocation(place)).toBe('/audio?party=p1');
    expect(readLocation(`http://valence.local${writeLocation(place)}`)).toEqual(place);
  });

  it('forgets the music page anywhere but the music section', () => {
    expect(placeIn('/films', { listen: 'album:abc' }).listen).toBeNull();
    expect(writeLocation({ ...HOME, section: 'films', listen: 'album:abc' })).toBe('/films');
  });

  it('still answers the address it used to be a page at, so held links keep working', () => {
    expect(placeIn('/admin', {}).section).toBe('home');
  });
});

describe('a genre kept in the address', () => {
  it('writes the genre a search is narrowed to', () => {
    expect(writeLocation({ ...HOME, section: 'films', genre: 'Science fiction' })).toBe(
      '/films?genre=Science+fiction',
    );
  });

  it('reads it back', () => {
    expect(readLocation('http://valence.local/search?genre=Horror').genre).toBe('Horror');
  });

  it('has no genre when the address names none', () => {
    expect(readLocation('http://valence.local/search').genre).toBeNull();
  });
});

describe('a person in the address', () => {
  it('reads somebody named in the address', () => {
    expect(readLocation('https://valence.local/films?person=1245').person).toBe(1245);
  });

  it('names nobody when the address names nobody', () => {
    expect(readLocation('https://valence.local/films').person).toBeNull();
  });

  it('names nobody for an identifier that is not one', () => {
    expect(readLocation('https://valence.local/films?person=amy').person).toBeNull();
    expect(readLocation('https://valence.local/films?person=0').person).toBeNull();
    expect(readLocation('https://valence.local/films?person=-3').person).toBeNull();
    expect(readLocation('https://valence.local/films?person=1.5').person).toBeNull();
  });

  it('writes somebody back into the address, so a person can be linked to', () => {
    expect(writeLocation({ ...HOME, section: 'films', person: 1245 })).toBe('/films?person=1245');
  });

  it('leaves the address alone when nobody is open', () => {
    expect(writeLocation({ ...HOME, section: 'films' })).toBe('/films');
  });

  it('carries a person alongside the item they were opened from', () => {
    const written = writeLocation({
      ...HOME,
      section: 'films',
      inspecting: 'abc',
      person: 1245,
    });

    expect(written).toContain('item=abc');
    expect(written).toContain('person=1245');
  });
});

describe('a shared link in the address', () => {
  it('reads the token a link carries', () => {
    expect(readLocation('https://valence.local/share/abc123').shareToken).toBe('abc123');
  });

  it('reads a token that had to be escaped', () => {
    expect(readLocation('https://valence.local/share/a%2Fb').shareToken).toBe('a/b');
  });

  it('carries no token anywhere else', () => {
    expect(readLocation('https://valence.local/films').shareToken).toBeNull();
    expect(readLocation('https://valence.local/share').shareToken).toBeNull();
  });

  it('writes a link back, so it can be copied and sent', () => {
    expect(writeLocation({ ...HOME, shareToken: 'abc123' })).toBe('/share/abc123');
  });

  it('shows nothing else while a link is open, whatever else the place holds', () => {
    const written = writeLocation({
      ...HOME,
      section: 'films',
      inspecting: 'abc',
      shareToken: 'abc123',
    });

    expect(written).toBe('/share/abc123');
  });
});

describe('a watch party in the address', () => {
  it('reads the party out of a link somebody was sent', () => {
    expect(readLocation('http://valence.local/watch/a-film?party=party-1').party).toBe('party-1');
  });

  it('still reads what is being watched from that link', () => {
    expect(readLocation('http://valence.local/watch/a-film?party=party-1').playing).toBe('a-film');
  });

  it('is in no party for an ordinary watch address', () => {
    expect(readLocation('http://valence.local/watch/a-film').party).toBeNull();
  });

  it('writes an address worth sending somebody', () => {
    expect(writeLocation({ ...HOME, playing: 'a-film', party: 'party-1' })).toBe(
      '/watch/a-film?party=party-1',
    );
  });

  it('leaves the address alone when there is no party', () => {
    expect(writeLocation({ ...HOME, playing: 'a-film' })).toBe('/watch/a-film');
  });

  it('survives a round trip, so a link that was sent arrives where it was made', () => {
    const address = writeLocation({ ...HOME, playing: 'a-film', party: 'party-1' });
    const back = readLocation(`http://valence.local${address}`);

    expect(back.playing).toBe('a-film');
    expect(back.party).toBe('party-1');
  });
});

describe('shuffling in the address', () => {
  it('reads shuffling out of a watch address that says so', () => {
    expect(readLocation('http://valence.local/watch/an-episode?shuffle=on').isShuffling).toBe(true);
  });

  it('is not shuffling for an ordinary watch address', () => {
    expect(readLocation('http://valence.local/watch/an-episode').isShuffling).toBe(false);
  });

  it('is never shuffling away from the player', () => {
    expect(readLocation('http://valence.local/shows?shuffle=on').isShuffling).toBe(false);
  });

  it('writes shuffling beside a watch party, and reads both back', () => {
    const address = writeLocation({
      ...HOME,
      playing: 'an-episode',
      party: 'party-1',
      isShuffling: true,
    });
    const back = readLocation(`http://valence.local${address}`);

    expect(address).toBe('/watch/an-episode?party=party-1&shuffle=on');
    expect(back.isShuffling).toBe(true);
    expect(back.party).toBe('party-1');
  });

  it('leaves shuffling out once nothing is playing', () => {
    expect(writeLocation({ ...HOME, section: 'shows', isShuffling: true })).toBe('/shows');
  });
});

describe('the account, which is a dialog rather than a section', () => {
  it('opens over whichever section it was opened from', () => {
    expect(writeLocation({ ...HOME, section: 'films', account: 'security' })).toBe(
      '/films?account=security',
    );
  });

  it('is shut when nothing in the address says otherwise', () => {
    expect(placeIn('/films', {}).account).toBeNull();
  });

  it('still answers the address it used to be a page at, so held links keep working', () => {
    const place = placeIn('/account', {});

    expect(place.section).toBe('home');
    expect(place.account).toBe('profile');
  });

  it('lets that old address name a panel, rather than always landing on the first', () => {
    expect(placeIn('/account', { account: 'devices' }).account).toBe('devices');
  });
});

describe('downloads, which are a page of the account', () => {
  it('opens the account on its Downloads page, over whichever section it was opened from', () => {
    expect(writeLocation({ ...HOME, section: 'films', account: 'downloads' })).toBe(
      '/films?account=downloads',
    );
  });

  it('still answers the addresses downloads were once a dialog and a page at', () => {
    expect(placeIn('/films', { downloads: 'open' }).account).toBe('downloads');
    expect(placeIn('/downloads', {})).toMatchObject({ section: 'home', account: 'downloads' });
  });
});

describe('search, which is a sheet over whatever section it was opened from', () => {
  it('is written over the section beneath it, carrying what was typed', () => {
    expect(writeLocation({ ...HOME, section: 'films', finding: 'blade' })).toBe(
      '/films?search=open&q=blade',
    );
  });

  it('is written raised before anything is typed', () => {
    expect(writeLocation({ ...HOME, finding: '' })).toBe('/?search=open');
  });

  it('leaves what was typed behind once lowered, so no page filters by it', () => {
    expect(writeLocation({ ...HOME, section: 'films', search: 'blade' })).toBe('/films');
  });

  it('reads the section beneath and what was typed back out of the address', () => {
    const place = placeIn('/films', { search: 'open', q: 'blade' });

    expect(place.section).toBe('films');
    expect(place.finding).toBe('blade');
    expect(place.search).toBe('');
  });

  it('still answers the address it was once a page at, raised over the home page', () => {
    expect(placeIn('/search', { q: 'blade' })).toMatchObject({ section: 'home', finding: 'blade' });
    expect(placeIn('/films', {}).finding).toBeNull();
  });
});
