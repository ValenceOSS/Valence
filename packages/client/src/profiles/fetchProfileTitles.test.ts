import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchProfileTitles } from './fetchProfileTitles';

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const fetchMock = vi.fn<FetchLike>();

const BLOCKED = {
  kind: 'series',
  subjectId: '00000000-0000-4000-8000-0000000000c1',
  title: 'A crime drama',
  effect: 'deny',
  artworkMediaId: null,
} as const;

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json({ exceptions: [BLOCKED] }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchProfileTitles', () => {
  it('reads each title the profile is blocked from or allowed', async () => {
    await expect(fetchProfileTitles('kid')).resolves.toEqual([BLOCKED]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/profiles/kid/titles');
  });

  it('reads a profile on another account from the admin area', async () => {
    await fetchProfileTitles('kid', 'acc-1');

    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/admin/accounts/acc-1/profiles/kid/titles');
  });

  it('keeps a profile’s id from reaching past its own place in the address', async () => {
    await fetchProfileTitles('a/b');

    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/profiles/a%2Fb/titles');
  });

  it('says so when the server refuses', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'No' }, { status: 404 }));

    await expect(fetchProfileTitles('kid')).rejects.toThrow();
  });

  it('says so when the answer is not the shape it was promised', async () => {
    fetchMock.mockResolvedValue(Response.json({ exceptions: [{ kind: 'film' }] }));

    await expect(fetchProfileTitles('kid')).rejects.toThrow();
  });
});
