import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchHeldVersions } from './fetchHeldVersions';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchHeldVersions', () => {
  it('finds the app by its bundle and reads its versions on the platform asked for', async () => {
    const fetchMock = vi.fn((path: string, _init?: RequestInit) =>
      Promise.resolve(
        Response.json(
          path.includes('/appStoreVersions')
            ? {
                data: [
                  {
                    attributes: {
                      versionString: '1.11.0',
                      appVersionState: 'READY_FOR_DISTRIBUTION',
                      appStoreState: 'READY_FOR_SALE',
                    },
                  },
                  {
                    attributes: {
                      versionString: '1.10.0',
                      appStoreState: 'REPLACED_WITH_NEW_VERSION',
                    },
                  },
                  { attributes: { versionString: '1.12.0', appStoreState: null } },
                ],
              }
            : { data: [{ id: 'app-1' }] },
        ),
      ),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchHeldVersions('token', 'app.valence.ios', 'TV_OS')).resolves.toEqual([
      { version: '1.11.0', state: 'READY_FOR_DISTRIBUTION' },
      { version: '1.10.0', state: 'REPLACED_WITH_NEW_VERSION' },
      { version: '1.12.0', state: 'UNKNOWN' },
    ]);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('filter[bundleId]=app.valence.ios');
    expect(fetchMock.mock.calls[1]?.[0]).toContain(
      '/apps/app-1/appStoreVersions?filter[platform]=TV_OS',
    );
    expect(fetchMock.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ headers: { authorization: 'Bearer token' } }),
    );
  });

  it('reads every page Apple splits the versions across', async () => {
    const pages: Record<string, object> = {
      first: {
        data: [{ attributes: { versionString: '1.199.0', appStoreState: 'READY_FOR_SALE' } }],
        links: {
          next: 'https://api.appstoreconnect.apple.com/v1/apps/app-1/appStoreVersions?cursor=two',
        },
      },
      second: {
        data: [{ attributes: { versionString: '1.199.1', appStoreState: 'READY_FOR_SALE' } }],
        links: { next: null },
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn((address: string) =>
        Promise.resolve(
          Response.json(
            address.includes('cursor=two')
              ? pages['second']
              : address.includes('/appStoreVersions')
                ? pages['first']
                : { data: [{ id: 'app-1' }] },
          ),
        ),
      ),
    );

    await expect(fetchHeldVersions('token', 'app.valence.ios', 'IOS')).resolves.toEqual([
      { version: '1.199.0', state: 'READY_FOR_SALE' },
      { version: '1.199.1', state: 'READY_FOR_SALE' },
    ]);
  });

  it('never sends its token to a next page somewhere other than App Store Connect', async () => {
    const fetchMock = vi.fn((address: string, _init?: RequestInit) =>
      Promise.resolve(
        Response.json(
          address.includes('/appStoreVersions')
            ? { data: [], links: { next: 'https://elsewhere.example/v1/apps' } }
            : { data: [{ id: 'app-1' }] },
        ),
      ),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchHeldVersions('token', 'app.valence.ios', 'IOS')).rejects.toThrow(
      'pointed away from itself',
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('says so where Apple turns the request down or holds no such app', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))),
    );

    await expect(fetchHeldVersions('token', 'app.valence.ios', 'IOS')).rejects.toThrow('401');

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ data: [] }))),
    );

    await expect(fetchHeldVersions('token', 'app.valence.ios', 'IOS')).rejects.toThrow(
      'holds no app called app.valence.ios',
    );
  });
});
