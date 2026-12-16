import { describe, expect, it } from 'vitest';
import type { ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';
import { createMemoryScreenTimeStore } from './createMemoryScreenTimeStore';

const RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: null,
  bedtime: null,
  counts: 'everything',
  whenTimeIsUp: 'stop',
};

describe('createMemoryScreenTimeStore', () => {
  it('keeps a profile’s rules and lists it while they limit something', async () => {
    const store = createMemoryScreenTimeStore();

    await store.setRules('kid', RULES);
    await store.setRules('open', { ...RULES, weekdayMinutes: null });

    await expect(store.rulesOf('kid')).resolves.toEqual({ rules: RULES, lateUntil: null });
    expect([...(await store.ruled()).keys()]).toEqual(['kid']);

    await store.setRules('kid', null);
    await expect(store.rulesOf('kid')).resolves.toBeNull();
  });

  it('adds use and time given to a day, without a reader changing what is held', async () => {
    const store = createMemoryScreenTimeStore();

    await store.addUse('kid', '2026-12-15', 'books', 40);
    await store.addUse('kid', '2026-12-15', 'books', 2);
    await store.addExtra('kid', '2026-12-15', 60);

    const [read] = await store.daysOf('kid', ['2026-12-15']);

    expect(read).toMatchObject({ booksSeconds: 42, extraSeconds: 60 });

    if (read !== undefined) {
      read.booksSeconds = 0;
    }

    expect((await store.daysOf('kid', ['2026-12-15']))[0]?.booksSeconds).toBe(42);
  });

  it('puts bedtime off only for a profile that has rules', async () => {
    const store = createMemoryScreenTimeStore();
    const until = new Date('2026-12-15T20:15:00.000Z');

    await store.putOffBedtime('nobody', until);
    await store.setRules('kid', RULES);
    await store.putOffBedtime('kid', until);

    await expect(store.rulesOf('nobody')).resolves.toBeNull();
    expect((await store.rulesOf('kid'))?.lateUntil).toEqual(until);
  });
});
