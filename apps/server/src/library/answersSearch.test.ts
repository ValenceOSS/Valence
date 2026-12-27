import { beforeAll, describe, expect, it } from 'vitest';
import { aMigratedDatabase } from '#dialect/aMigratedDatabase';
import { user } from '#dialect/Schema';
import { answersSearch } from './answersSearch';
import type { AnyValenceDatabase } from '#dialect/AnyValenceDatabase';

const NAMES = [
  'Mr. Example',
  'The A-Something',
  'The B‐Something',
  'Ocean’s Eleven',
  'Spider-Man: Homecoming',
  'S.W.A.T.',
  'Law & Order',
  'Amélie',
  'Røyksopp Æon Straße',
  '進撃の巨人',
  'ガンダム',
  'What?',
  '100% [Wolf] \\ C^2',
  'The Art',
  'R&B',
];

let db: AnyValenceDatabase;

beforeAll(async () => {
  db = await aMigratedDatabase();
  await db
    .insert(user)
    .values(NAMES.map((name, at) => ({ id: `u${at}`, name, email: `${at}@example.com` })));
}, 60_000);

describe('answersSearch', () => {
  it.each([
    ['mr example', ['Mr. Example']],
    ['MR. EXAMPLE', ['Mr. Example']],
    ['a something', ['The A-Something']],
    ['a-something', ['The A-Something']],
    ['b-something', ['The B‐Something']],
    ['oceans eleven', ['Ocean’s Eleven']],
    ["ocean's eleven", ['Ocean’s Eleven']],
    ['spiderman homecoming', ['Spider-Man: Homecoming']],
    ['spider man', ['Spider-Man: Homecoming']],
    ['swat', ['S.W.A.T.']],
    ['s.w.a', ['S.W.A.T.']],
    ['law and order', ['Law & Order']],
    ['law & order', ['Law & Order']],
    ['amelie', ['Amélie']],
    ['AMÉLIE', ['Amélie']],
    ['Ame\u0301lie', ['Amélie']],
    ['royksopp aeon strasse', ['Røyksopp Æon Straße']],
    ['røyksopp æon straße', ['Røyksopp Æon Straße']],
    ['進撃', ['進撃の巨人']],
    ['ガンダム', ['ガンダム']],
    ['?', ['What?']],
    ['%', ['100% [Wolf] \\ C^2']],
    ['100 wolf c 2', ['100% [Wolf] \\ C^2']],
    ['r and b', ['R&B']],
    ['heart', []],
    ['nobody', []],
  ])('finds what "%s" names', async (typed, expected) => {
    const found = await db
      .select({ name: user.name })
      .from(user)
      .where(answersSearch(user.name, typed));

    expect(found.map((row) => row.name)).toEqual(expected);
  });

  it('reads a long name and a long search', async () => {
    const long = `${'A sentence that goes on. '.repeat(10)}`;

    await expect(
      db.select({ id: user.id }).from(user).where(answersSearch(user.name, long)),
    ).resolves.toEqual([]);
  });
});
