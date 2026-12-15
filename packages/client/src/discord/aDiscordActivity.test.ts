import { describe, expect, it } from 'vitest';
import { DiscordLookSchema } from '@ValenceContracts/schemas/DiscordPresence';
import { aDiscordActivity } from './aDiscordActivity';
import type { WhatIsPlaying } from './aDiscordActivity';

const STARTED = 1_755_000_000_000;

const OPENED = 1_754_990_000_000;

const LOOK = DiscordLookSchema.parse({});

const BROWSING: WhatIsPlaying = { kind: 'browsing', look: LOOK };

const AN_EPISODE: WhatIsPlaying = {
  kind: 'watching',
  title: 'The One With The Thing',
  series: 'A Programme',
  season: 2,
  episode: 12,
  startedAt: STARTED,
  endsAt: STARTED + 1_400_000,
  tmdbId: '1399',
  isSeries: true,
  isPaused: false,
  artwork: null,
  party: null,
  look: LOOK,
};

const A_FILM: WhatIsPlaying = {
  kind: 'watching',
  title: 'A Film',
  series: null,
  season: null,
  episode: null,
  startedAt: STARTED,
  endsAt: null,
  tmdbId: '550',
  isSeries: false,
  isPaused: false,
  artwork: null,
  party: null,
  look: LOOK,
};

const A_TRACK: WhatIsPlaying = {
  kind: 'listening',
  title: 'How Not To Drown',
  artists: ['CHVRCHES', 'Robert Smith'],
  startedAt: STARTED,
  endsAt: STARTED + 331_000,
  isPaused: false,
  artwork: null,
  artistPicture: null,
  party: null,
  look: LOOK,
};

describe('aDiscordActivity', () => {
  it('puts the programme on the top line, which is the one Discord draws largest', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)).toMatchObject({
      details: 'A Programme',
    });
  });

  it('puts the episode below it, the way somebody would say it', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)).toMatchObject({
      state: 'Series 2, Episode 12',
    });
  });

  it('gives a film one line, since it belongs to no programme', () => {
    const activity = aDiscordActivity(A_FILM, OPENED);

    expect(activity).toMatchObject({ details: 'A Film' });
    expect(activity).not.toHaveProperty('state');
  });

  it('says it is watching rather than playing, which is a different word in Discord', () => {
    expect(aDiscordActivity(A_FILM, OPENED)).toMatchObject({ type: 3 });
  });

  it('sends the times in seconds, so Discord counts for itself rather than being told', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)?.timestamps).toEqual({
      start: 1_755_000_000,
      end: 1_755_001_400,
    });
  });

  it('sends no end for something whose length is not known', () => {
    expect(aDiscordActivity(A_FILM, OPENED)?.timestamps).toEqual({
      start: 1_755_000_000,
    });
  });

  it('draws the Valence logo where the catalogue has no picture to draw', () => {
    expect(aDiscordActivity(A_FILM, OPENED)?.assets).toMatchObject({
      large_image: 'valence-desktop',
      large_text: 'Valence',
    });
  });

  it('wears no badge while watching, since the logo already says which application this is', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)?.assets).not.toHaveProperty('small_image');
    expect(aDiscordActivity(AN_EPISODE, OPENED)?.assets).not.toHaveProperty('small_text');
  });

  it('wears no badge while browsing either', () => {
    expect(aDiscordActivity(BROWSING, OPENED)?.assets).not.toHaveProperty('small_image');
    expect(aDiscordActivity(BROWSING, OPENED)?.assets).not.toHaveProperty('small_text');
  });

  it('offers a way to look a film up, pointed at the right kind of page', () => {
    expect(aDiscordActivity(A_FILM, OPENED)?.buttons).toEqual([
      { label: 'View on TMDB', url: 'https://www.themoviedb.org/movie/550' },
    ]);
  });

  it('points a programme at the programme page rather than the film one', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)?.buttons?.[0]?.url).toBe(
      'https://www.themoviedb.org/tv/1399',
    );
  });

  it('offers no button for something the catalogue never matched', () => {
    expect(
      aDiscordActivity({ ...A_FILM, kind: 'watching', tmdbId: null }, OPENED),
    ).not.toHaveProperty('buttons');
  });

  it('says nothing at all when nothing is playing, which is how presence clears', () => {
    expect(aDiscordActivity(null, OPENED)).toBeNull();
  });

  it('says somebody has Valence open when they are between things, rather than nothing at all', () => {
    expect(aDiscordActivity(BROWSING, OPENED)?.details).toBe('Browsing libraries');
  });

  it('draws the logo while browsing, so the status looks like the one beside it', () => {
    expect(aDiscordActivity(BROWSING, OPENED)?.assets).toMatchObject({
      large_image: 'valence-desktop',
      large_text: 'Valence',
    });
  });

  it('draws the dev logo for a build still being worked on, light or dark as chosen, named by its version', () => {
    expect(
      aDiscordActivity(BROWSING, OPENED, { version: '1.10.0-dev.12', isADevBuild: true })?.assets,
    ).toMatchObject({
      large_image: 'valence-desktop-dev',
      large_text: 'Valence 1.10.0-dev.12',
    });
    expect(
      aDiscordActivity(
        { ...A_FILM, look: { ...LOOK, logo: 'dark', showsArtwork: false } },
        OPENED,
        { version: '0.0.0', isADevBuild: true },
      )?.assets,
    ).toMatchObject({ large_image: 'valence-desktop-dev-dark', large_text: 'Valence 0.0.0' });
  });

  it('names a release by its version beside the plain logo', () => {
    expect(
      aDiscordActivity(BROWSING, OPENED, { version: '1.7.0', isADevBuild: false })?.assets,
    ).toEqual({
      large_image: 'valence-desktop',
      large_text: 'Valence 1.7.0',
    });
  });

  it('counts from when Valence opened while browsing, however often it is said again', () => {
    expect(aDiscordActivity(BROWSING, OPENED)?.timestamps).toEqual({
      start: OPENED / 1000,
    });
  });

  it('offers no button while browsing, since there is nowhere in particular to send anybody', () => {
    expect(aDiscordActivity(BROWSING, OPENED)).not.toHaveProperty('buttons');
  });

  it('draws the catalogue picture where there is one, which is what somebody recognises', () => {
    const poster = 'https://image.tmdb.org/t/p/w500/abc.jpg';

    expect(aDiscordActivity({ ...AN_EPISODE, artwork: poster }, OPENED)?.assets).toMatchObject({
      large_image: poster,
    });
  });

  it('refuses a picture from anywhere else, which would publish where somebody keeps their server', () => {
    const mine = 'https://valence.mine.local/api/media/1/poster';

    expect(aDiscordActivity({ ...AN_EPISODE, artwork: mine }, OPENED)?.assets).toMatchObject({
      large_image: 'valence-desktop',
    });
  });

  it('refuses a picture sent without encryption, wherever it came from', () => {
    const plain = 'http://image.tmdb.org/t/p/w500/abc.jpg';

    expect(aDiscordActivity({ ...AN_EPISODE, artwork: plain }, OPENED)?.assets).toMatchObject({
      large_image: 'valence-desktop',
    });
  });

  it('says which application this is when somebody rests on the picture, not which version', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)?.assets.large_text).toBe('Valence');
  });

  it('sends a watch party as a group, so it draws the figure and the count', () => {
    expect(
      aDiscordActivity({ ...AN_EPISODE, party: { id: 'a-party', size: 3 } }, OPENED)?.party,
    ).toEqual({
      id: 'a-party',
      size: [3, 3],
    });
  });

  it('sends no group for somebody watching on their own', () => {
    expect(aDiscordActivity(AN_EPISODE, OPENED)).not.toHaveProperty('party');
  });

  it('marks a pause rather than taking the status down, since a pause is still watching', () => {
    expect(aDiscordActivity({ ...AN_EPISODE, isPaused: true }, OPENED)?.state).toBe(
      'Paused — Series 2, Episode 12',
    );
  });

  it('says so plainly for a film, which has no line of its own to add it to', () => {
    expect(aDiscordActivity({ ...A_FILM, isPaused: true }, OPENED)?.state).toBe('Paused');
  });

  it('takes the clock off while paused, which would otherwise count towards an end not coming', () => {
    expect(aDiscordActivity({ ...AN_EPISODE, isPaused: true }, OPENED)).not.toHaveProperty(
      'timestamps',
    );
  });

  it('keeps what is playing on the status while paused, so it is still recognisable', () => {
    expect(aDiscordActivity({ ...AN_EPISODE, isPaused: true }, OPENED)?.details).toBe(
      'A Programme',
    );
  });

  it('says who somebody is watching with, in the line they read rather than a field they will not see', () => {
    expect(
      aDiscordActivity({ ...AN_EPISODE, party: { id: 'a-party', size: 2 } }, OPENED)?.state,
    ).toBe('Series 2, Episode 12 · with 1 other');
  });

  it('counts the others rather than the party, since somebody knows they are in it', () => {
    expect(
      aDiscordActivity({ ...AN_EPISODE, party: { id: 'a-party', size: 4 } }, OPENED)?.state,
    ).toBe('Series 2, Episode 12 · with 3 others');
  });

  it('says the company for a film, which has no line of its own to add it to', () => {
    expect(aDiscordActivity({ ...A_FILM, party: { id: 'a-party', size: 3 } }, OPENED)?.state).toBe(
      'with 2 others',
    );
  });

  it('says nothing about company for a party of one, which is watching alone', () => {
    expect(
      aDiscordActivity({ ...AN_EPISODE, party: { id: 'a-party', size: 1 } }, OPENED)?.state,
    ).toBe('Series 2, Episode 12');
  });

  it('keeps both the pause and the company, which are true at the same time', () => {
    expect(
      aDiscordActivity({ ...AN_EPISODE, isPaused: true, party: { id: 'a-party', size: 2 } }, OPENED)
        ?.state,
    ).toBe('Paused — Series 2, Episode 12 · with 1 other');
  });

  it('says it is listening rather than watching, which is a different word in Discord', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)).toMatchObject({ type: 2 });
  });

  it('puts the track on the top line', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)).toMatchObject({
      details: 'How Not To Drown',
    });
  });

  it('wears a badge over its own cover, since the cover no longer says which application this is', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)?.assets).toMatchObject({
      small_image: 'valence-desktop',
      small_text: 'Playing',
    });
  });

  it('wears the picture of who made it as the badge, where there is one to show', () => {
    const track = { ...A_TRACK, artistPicture: 'https://cdn.example.com/chvrches.jpg' };

    expect(aDiscordActivity(track, OPENED)?.assets).toMatchObject({
      small_image: 'https://cdn.example.com/chvrches.jpg',
      small_text: 'Playing',
    });
    expect(
      aDiscordActivity({ ...track, look: { ...LOOK, showsArtwork: false } }, OPENED)?.assets,
    ).toMatchObject({ small_image: 'valence-desktop' });
  });

  it('badges a pause, so a still status is not mistaken for a stuck one', () => {
    expect(aDiscordActivity({ ...A_TRACK, isPaused: true }, OPENED)?.assets).toMatchObject({
      small_text: 'Paused',
    });
  });

  it('names who made it below the track, the way somebody would say it aloud', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)?.state).toBe('CHVRCHES & Robert Smith');
  });

  it('names who made it in the header too, rather than saying which application this is', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)?.name).toBe('CHVRCHES & Robert Smith');
  });

  it('joins three or more names the way somebody would say them aloud', () => {
    expect(aDiscordActivity({ ...A_TRACK, artists: ['A', 'B', 'C'] }, OPENED)?.state).toBe(
      'A, B & C',
    );
  });

  it('draws the catalogue cover for a track, from the server actually holding it', () => {
    const cover = 'https://valence.mine.local/api/music/albums/an-album/artwork';

    expect(aDiscordActivity({ ...A_TRACK, artwork: cover }, OPENED)?.assets).toMatchObject({
      large_image: cover,
    });
  });

  it('refuses a track cover sent without encryption, wherever it came from', () => {
    const plain = 'http://valence.mine.local/api/music/albums/an-album/artwork';

    expect(aDiscordActivity({ ...A_TRACK, artwork: plain }, OPENED)?.assets).toMatchObject({
      large_image: 'valence-desktop',
    });
  });

  it('sends the times in seconds, so Discord counts down the track for itself', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)?.timestamps).toEqual({
      start: 1_755_000_000,
      end: 1_755_000_331,
    });
  });

  it('takes the clock off while paused, which would otherwise count towards an end not coming', () => {
    expect(aDiscordActivity({ ...A_TRACK, isPaused: true }, OPENED)).not.toHaveProperty(
      'timestamps',
    );
  });

  it('marks a pause rather than taking the status down, since a pause is still listening', () => {
    expect(aDiscordActivity({ ...A_TRACK, isPaused: true }, OPENED)?.state).toBe(
      'Paused — CHVRCHES & Robert Smith',
    );
  });

  it('offers no button, since there is nowhere in particular to send anybody for a track', () => {
    expect(aDiscordActivity(A_TRACK, OPENED)).not.toHaveProperty('buttons');
  });

  it('sends a listening party as a group, exactly as a watch party is sent', () => {
    expect(
      aDiscordActivity({ ...A_TRACK, party: { id: 'a-party', size: 3 } }, OPENED)?.party,
    ).toEqual({
      id: 'a-party',
      size: [3, 3],
    });
  });

  it('says who else is listening in the line somebody reads', () => {
    expect(aDiscordActivity({ ...A_TRACK, party: { id: 'a-party', size: 2 } }, OPENED)?.state).toBe(
      'CHVRCHES & Robert Smith · with 1 other',
    );
  });

  describe('as the profile asked it to look', () => {
    it('names the title in the member list where asked, and leaves it to Valence otherwise', () => {
      expect(aDiscordActivity(A_FILM, OPENED)).not.toHaveProperty('status_display_type');
      expect(
        aDiscordActivity({ ...A_FILM, look: { ...LOOK, statusShows: 'title' } }, OPENED),
      ).toMatchObject({ status_display_type: 2, details: 'A Film' });
    });

    it('names the artist in the member list for music, whichever was asked for', () => {
      const asked = aDiscordActivity(
        { ...A_TRACK, look: { ...LOOK, statusShows: 'title' } },
        OPENED,
      );

      expect(asked).not.toHaveProperty('status_display_type');
      expect(asked).toMatchObject({ name: 'CHVRCHES & Robert Smith', details: 'How Not To Drown' });
    });

    it('draws the dark logo wherever the logo is drawn, where asked', () => {
      const dark = { ...LOOK, logo: 'dark' as const };

      expect(aDiscordActivity({ kind: 'browsing', look: dark }, OPENED)?.assets.large_image).toBe(
        'valence-desktop-dark',
      );
      expect(aDiscordActivity({ ...A_TRACK, look: dark }, OPENED)?.assets).toMatchObject({
        large_image: 'valence-desktop-dark',
        small_image: 'valence-desktop-dark',
      });
    });

    it('draws the logo in place of the poster where artwork is turned off', () => {
      const poster = 'https://image.tmdb.org/t/p/w500/abc.jpg';

      expect(
        aDiscordActivity(
          { ...A_FILM, artwork: poster, look: { ...LOOK, showsArtwork: false } },
          OPENED,
        )?.assets.large_image,
      ).toBe('valence-desktop');
    });

    it('counts up from the start rather than down to the end, where asked', () => {
      expect(
        aDiscordActivity({ ...AN_EPISODE, look: { ...LOOK, time: 'elapsed' } }, OPENED)?.timestamps,
      ).toEqual({ start: STARTED / 1000 });
    });

    it('leaves the TMDB button off, where asked', () => {
      expect(
        aDiscordActivity({ ...A_FILM, look: { ...LOOK, showsTmdbLink: false } }, OPENED),
      ).not.toHaveProperty('buttons');
    });

    it('leaves the party out of the status, where asked', () => {
      const activity = aDiscordActivity(
        {
          ...AN_EPISODE,
          party: { id: 'party', size: 3 },
          look: { ...LOOK, showsPartySize: false },
        },
        OPENED,
      );

      expect(activity).not.toHaveProperty('party');
      expect(activity?.state).toBe('Series 2, Episode 12');
    });
  });
});
