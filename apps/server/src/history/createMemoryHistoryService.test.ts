import { describe, expect, it } from 'vitest';
import { createMemoryHistoryService } from './createMemoryHistoryService';
import { SAME_VIEWING_MILLISECONDS } from './decideViewing';
import { asTheServer } from '@ValenceServer/visibility/asTheServer';
import type { Viewer } from '@ValenceServer/visibility/Viewer';

const at = (millisecondsFromStart = 0) => new Date(1_700_000_000_000 + millisecondsFromStart);

const watched = (secondsWatched = 300, isFinished = false, millisecondsFromStart = 0) => ({
  at: at(millisecondsFromStart),
  secondsWatched,
  isFinished,
});

describe('a profile’s viewing history', () => {
  it('has nothing in it to begin with', async () => {
    const history = createMemoryHistoryService();

    expect(await history.list(asTheServer, 'profile-1')).toEqual([]);
  });

  it('remembers something watched', async () => {
    const history = createMemoryHistoryService();

    const viewing = await history.record('profile-1', 'media-1', watched());

    expect(viewing?.secondsWatched).toBe(300);
    expect(await history.list(asTheServer, 'profile-1')).toHaveLength(1);
  });

  it('forgets every episode of a series by one of them, and only for that profile', async () => {
    const history = createMemoryHistoryService({
      viewings: [],
      seriesOf: { 'episode-1': 'severance', 'episode-2': 'severance' },
    });

    await history.record('profile-1', 'episode-1', watched());
    await history.record('profile-1', 'episode-2', watched());
    await history.record('profile-1', 'film', watched());
    await history.record('profile-2', 'episode-1', watched());

    await expect(history.forgetTitle('profile-1', 'episode-2')).resolves.toBe(2);
    expect((await history.list(asTheServer, 'profile-1')).map((one) => one.mediaItemId)).toEqual([
      'film',
    ]);
    expect(await history.list(asTheServer, 'profile-2')).toHaveLength(1);
  });

  it('does not remember something barely opened', async () => {
    const history = createMemoryHistoryService();

    expect(await history.record('profile-1', 'media-1', watched(5))).toBeNull();
    expect(await history.list(asTheServer, 'profile-1')).toEqual([]);
  });

  it('remembers a film watched in the few seconds a player reports at a time', async () => {
    const history = createMemoryHistoryService();

    for (let report = 0; report < 5; report += 1) {
      expect(
        await history.record('profile-1', 'media-1', watched(10, false, report * 10_000)),
      ).toBeNull();
    }

    const viewing = await history.record('profile-1', 'media-1', watched(10, false, 50_000));

    expect(viewing?.secondsWatched).toBe(60);
    expect(await history.list(asTheServer, 'profile-1')).toHaveLength(1);
  });

  it('keeps one sitting as one row however often the player reports', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(300, false, 0));
    await history.record('profile-1', 'media-1', watched(300, false, 30_000));
    await history.record('profile-1', 'media-1', watched(300, false, 60_000));

    const listed = await history.list(asTheServer, 'profile-1');

    expect(listed).toHaveLength(1);
    expect(listed[0]?.secondsWatched).toBe(900);
  });

  it('records a rewatch as its own row', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(7_200, true, 0));
    await history.record('profile-1', 'media-1', watched(7_200, true, SAME_VIEWING_MILLISECONDS));

    expect(await history.list(asTheServer, 'profile-1')).toHaveLength(2);
  });

  it('keeps one profile’s viewing out of another’s', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched());
    await history.record('profile-2', 'media-1', watched());

    expect(await history.list(asTheServer, 'profile-1')).toHaveLength(1);
    expect(await history.list(asTheServer, 'profile-2')).toHaveLength(1);
  });

  it('puts the most recently watched first, which is how it is read', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(300, false, 0));
    await history.record('profile-1', 'media-2', watched(300, false, 60_000));

    expect((await history.list(asTheServer, 'profile-1'))[0]?.mediaItemId).toBe('media-2');
  });

  it('answers a page at a time, since this grows for ever', async () => {
    const history = createMemoryHistoryService();

    for (const index of [0, 1, 2]) {
      await history.record('profile-1', `media-${index.toString()}`, watched(300, false, index));
    }

    expect(await history.list(asTheServer, 'profile-1', { limit: 2 })).toHaveLength(2);
    expect(await history.list(asTheServer, 'profile-1', { limit: 2, offset: 2 })).toHaveLength(1);
  });

  it('lets a viewer forget one thing they watched', async () => {
    const history = createMemoryHistoryService();

    const viewing = await history.record('profile-1', 'media-1', watched());

    expect(await history.forget('profile-1', viewing?.id ?? '')).toBe(true);
    expect(await history.list(asTheServer, 'profile-1')).toEqual([]);
  });

  it('refuses to forget something belonging to somebody else', async () => {
    const history = createMemoryHistoryService();

    const viewing = await history.record('profile-1', 'media-1', watched());

    expect(await history.forget('profile-2', viewing?.id ?? '')).toBe(false);
    expect(await history.list(asTheServer, 'profile-1')).toHaveLength(1);
  });

  it('lets a viewer forget the lot, and leaves everybody else alone', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched());
    await history.record('profile-1', 'media-2', watched());
    await history.record('profile-2', 'media-1', watched());

    expect(await history.forgetAll('profile-1')).toBe(2);
    expect(await history.list(asTheServer, 'profile-1')).toEqual([]);
    expect(await history.list(asTheServer, 'profile-2')).toHaveLength(1);
  });

  it('remembers that something was finished', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(300, false, 0));
    await history.record('profile-1', 'media-1', watched(60, true, 60_000));

    expect((await history.list(asTheServer, 'profile-1'))[0]?.isFinished).toBe(true);
  });

  it('names what was watched, so a listing is not a column of identifiers', async () => {
    const history = createMemoryHistoryService({ viewings: [], titles: { 'media-1': 'Arrival' } });

    await history.record('profile-1', 'media-1', watched());

    expect((await history.list(asTheServer, 'profile-1'))[0]?.title).toBe('Arrival');
  });

  it('still lists a viewing whose item has left the library, unnamed', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched());

    const listed = await history.list(asTheServer, 'profile-1');

    expect(listed).toHaveLength(1);
    expect(listed[0]?.title).toBeNull();
  });

  it('forgets viewings older than the horizon', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(300, false, 0));
    await history.record('profile-2', 'media-2', watched(300, false, 86_400_000));

    expect(await history.prune(at(43_200_000))).toBe(1);
    expect(await history.list(asTheServer, 'profile-1')).toEqual([]);
    expect(await history.list(asTheServer, 'profile-2')).toHaveLength(1);
  });

  it('forgets nothing when everything is recent enough to keep', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched());

    expect(await history.prune(at(-86_400_000))).toBe(0);
  });
});

describe('what a viewer may be told they watched', () => {
  const WATCHER: Viewer = {
    kind: 'account',
    accountId: 'account-1',
    profileId: 'profile-1',
    isAdministrator: false,
  };

  it('leaves out what the account may no longer reach, rather than naming it', async () => {
    const history = createMemoryHistoryService({
      viewings: [],
      titles: { 'media-1': 'Arrival', 'media-2': 'Heat' },
      visibleTo: (_viewer, mediaItemId) => mediaItemId !== 'media-2',
    });

    await history.record('profile-1', 'media-1', {
      at: new Date('2026-09-01T00:00:00.000Z'),
      secondsWatched: 60,
      isFinished: false,
    });
    await history.record('profile-1', 'media-2', {
      at: new Date('2026-09-02T00:00:00.000Z'),
      secondsWatched: 60,
      isFinished: false,
    });

    const listed = await history.list(WATCHER, 'profile-1');

    expect(listed.map((one) => one.title)).toEqual(['Arrival']);
  });

  it('names everything where nothing is out of reach', async () => {
    const history = createMemoryHistoryService({
      viewings: [],
      titles: { 'media-1': 'Arrival' },
    });

    await history.record('profile-1', 'media-1', {
      at: new Date('2026-09-01T00:00:00.000Z'),
      secondsWatched: 60,
      isFinished: false,
    });

    expect((await history.list(WATCHER, 'profile-1')).map((one) => one.title)).toEqual(['Arrival']);
  });
});

describe('what a profile watched, summed up', () => {
  it('sums up one profile’s viewings, telling films from episodes by their series', async () => {
    const history = createMemoryHistoryService({
      viewings: [],
      seriesOf: { 'episode-1': 'series-1' },
    });

    await history.record('profile-1', 'film', watched(600, true));
    await history.record('profile-1', 'episode-1', watched(300, true));
    await history.record('profile-2', 'film', watched(900, true));

    expect(await history.summarise(asTheServer, 'profile-1', null)).toEqual({
      secondsWatched: 900,
      filmsFinished: 1,
      episodesFinished: 1,
      showsWatched: 1,
    });
  });

  it('leaves out what the account may no longer reach', async () => {
    const history = createMemoryHistoryService({
      viewings: [],
      visibleTo: (_viewer, mediaItemId) => mediaItemId !== 'media-2',
    });

    await history.record('profile-1', 'media-1', watched(60));
    await history.record('profile-1', 'media-2', watched(60));

    expect((await history.summarise(asTheServer, 'profile-1', null)).secondsWatched).toBe(60);
  });

  it('counts only what was watched since the start of the range', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(60, false, 0));
    await history.record('profile-1', 'media-2', watched(120, false, 86_400_000));

    expect((await history.summarise(asTheServer, 'profile-1', at(1))).secondsWatched).toBe(120);
  });

  it('still counts pruned viewings over all time, but not over a range', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(600, true, 0));
    await history.prune(at(86_400_000));
    await history.record('profile-1', 'media-1', watched(300, true, 2 * 86_400_000));
    await history.prune(at(3 * 86_400_000));

    expect(await history.list(asTheServer, 'profile-1')).toEqual([]);
    expect(await history.summarise(asTheServer, 'profile-1', null)).toMatchObject({
      secondsWatched: 900,
      filmsFinished: 2,
    });
    expect((await history.summarise(asTheServer, 'profile-1', at(1))).secondsWatched).toBe(0);
  });

  it('forgets the pruned tally along with the history', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(600, true, 0));
    await history.prune(at(86_400_000));
    await history.forgetAll('profile-1');

    expect((await history.summarise(asTheServer, 'profile-1', null)).secondsWatched).toBe(0);
  });

  it('forgets one title’s pruned tally when that title is forgotten', async () => {
    const history = createMemoryHistoryService();

    await history.record('profile-1', 'media-1', watched(600, true, 0));
    await history.record('profile-1', 'media-2', watched(300, true, 0));
    await history.prune(at(86_400_000));
    await history.forgetTitle('profile-1', 'media-1');

    expect((await history.summarise(asTheServer, 'profile-1', null)).secondsWatched).toBe(300);
  });
});
