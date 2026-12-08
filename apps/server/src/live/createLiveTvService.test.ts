import { describe, expect, it, vi } from 'vitest';
import { createLiveTvService } from '@ValenceServer/live/createLiveTvService';
import { aLiveTvStore } from '@ValenceServer/testing/aLiveTvStore';
import { aStoredLiveSource } from '@ValenceServer/testing/aStoredLiveSource';
import type { StoredLiveChannel, StoredLiveSource } from '@ValenceServer/live/LiveTvStore';

const addressOf = (input: string | URL | Request): string =>
  input instanceof Request ? input.url : input.toString();

const AT = new Date('2026-11-04T12:00:00.000Z');

const STREAM = aStoredLiveSource();

describe('createLiveTvService isFromThePublicInternet', () => {
  const aChannelOf = (sourceId: string) => ({
    number: null,
    name: 'News',
    group: null,
    logoUrl: null,
    guideId: null,
    streamUrl: 'http://192.168.1.20/news.ts',
    userAgent: null,
    referrer: null,
    id: 'news',
    sourceId,
    position: 0,
    health: null,
    route: null,
    checkedAt: null,
  });

  it('says a channel from a playlist on the public internet is', async () => {
    const playlist = aStoredLiveSource({ kind: 'playlistUrl', address: 'https://8.8.8.8/tv.m3u' });
    const { store } = aLiveTvStore(playlist);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    expect(await service.isFromThePublicInternet(aChannelOf(playlist.id))).toBe(true);
  });

  it('keeps the guard on when the name does not resolve, or answers both ways', async () => {
    const playlist = aStoredLiveSource({
      kind: 'playlistUrl',
      address: 'http://nowhere.example/tv.m3u',
    });
    const { store } = aLiveTvStore(playlist);
    const failing = createLiveTvService({
      store,
      now: () => AT,
      fetcher: vi.fn(),
      resolve: () => Promise.reject(new Error('ENOTFOUND')),
    });
    const mixed = createLiveTvService({
      store,
      now: () => AT,
      fetcher: vi.fn(),
      resolve: () => Promise.resolve(['8.8.8.8', '192.168.1.5']),
    });
    const local = createLiveTvService({
      store,
      now: () => AT,
      fetcher: vi.fn(),
      resolve: () => Promise.resolve(['192.168.1.5']),
    });

    expect(await failing.isFromThePublicInternet(aChannelOf(playlist.id))).toBe(true);
    expect(await mixed.isFromThePublicInternet(aChannelOf(playlist.id))).toBe(true);
    expect(await local.isFromThePublicInternet(aChannelOf(playlist.id))).toBe(false);
  });

  it('remembers the verdict until the source is refreshed', async () => {
    const playlist = aStoredLiveSource({
      kind: 'playlistUrl',
      address: 'http://tv.example/tv.m3u',
    });
    const { store } = aLiveTvStore(playlist);
    const resolve = vi.fn(() => Promise.resolve(['8.8.8.8']));
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn(), resolve });

    await service.isFromThePublicInternet(aChannelOf(playlist.id));
    await service.isFromThePublicInternet(aChannelOf(playlist.id));

    expect(resolve).toHaveBeenCalledTimes(1);

    await service.refresh(playlist.id);
    await service.isFromThePublicInternet(aChannelOf(playlist.id));

    expect(resolve).toHaveBeenCalledTimes(2);
  });

  it('says a channel from this network, or one the administrator gave, is not', async () => {
    for (const source of [
      aStoredLiveSource({ kind: 'playlistUrl', address: 'http://192.168.1.20/tv.m3u' }),
      aStoredLiveSource({ kind: 'tuner', address: 'http://192.168.1.30' }),
      aStoredLiveSource({ kind: 'playlistFile', address: null, playlist: '#EXTM3U' }),
      aStoredLiveSource({ kind: 'stream', address: 'https://8.8.8.8/one.m3u8' }),
    ]) {
      const { store } = aLiveTvStore(source);
      const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

      expect(await service.isFromThePublicInternet(aChannelOf(source.id)), source.kind).toBe(false);
    }
  });
});

describe('createLiveTvService change', () => {
  it('renames a playlist without reading it again', async () => {
    const playlist = aStoredLiveSource({
      kind: 'playlistFile',
      address: null,
      playlist: '#EXTM3U',
    });
    const { store, changes, channels } = aLiveTvStore(playlist);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    const changed = await service.change(playlist.id, { name: 'World news' });

    expect(changed).toMatchObject({ id: playlist.id, name: 'World news' });
    expect(changes).toEqual([{ name: 'World news' }]);
    expect(channels).toEqual([]);
  });

  it('renames a single stream’s channel along with it', async () => {
    const { store, channels } = aLiveTvStore(STREAM);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    await service.change(STREAM.id, { name: 'World news' });

    expect(channels[0]?.[0]?.name).toBe('World news');
  });

  it('refuses a logo address it cannot read', async () => {
    const { store, changes } = aLiveTvStore(STREAM);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    await expect(service.change(STREAM.id, { logoUrl: 'not an address' })).resolves.toMatchObject({
      code: 'error.live.thatAddressCannotBeRead',
    });
    expect(changes).toEqual([]);
  });

  it('reads the channels again from a new address', async () => {
    const { store, changes, channels } = aLiveTvStore(STREAM);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    const changed = await service.change(STREAM.id, {
      address: 'https://streams.example/other.m3u8',
    });

    expect(changed).toMatchObject({ address: 'https://streams.example/other.m3u8' });
    expect(changes[0]).toEqual({ address: 'https://streams.example/other.m3u8' });
    expect(channels[0]?.[0]?.streamUrl).toBe('https://streams.example/other.m3u8');
  });

  it('refuses an address it cannot read and changes nothing', async () => {
    const { store, changes } = aLiveTvStore(STREAM);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    const changed = await service.change(STREAM.id, { address: 'not an address' });

    expect(changed).toMatchObject({ code: 'error.live.thatAddressCannotBeRead' });
    expect(changes).toEqual([]);
  });

  it('answers nothing for a source it does not hold', async () => {
    const { store } = aLiveTvStore(STREAM);
    const service = createLiveTvService({ store, now: () => AT, fetcher: vi.fn() });

    await expect(
      service.change('6b1f0000-0000-4000-8000-000000000009', { name: 'Gone' }),
    ).resolves.toBeNull();
  });
});

describe('createLiveTvService with an Xtream provider', () => {
  const XTREAM = aStoredLiveSource({
    kind: 'xtream',
    name: 'Provider',
    address: 'http://line.example.com',
    xtream: { username: 'someone', password: 'secret', categoryIds: ['1'], account: null },
  });

  const IN_A_MONTH = Math.floor(AT.getTime() / 1000) + 30 * 86_400;

  const aProvider =
    (account: object = { auth: 1, status: 'Active', exp_date: IN_A_MONTH, max_connections: 2 }) =>
    (input: string | URL | Request) => {
      const url = new URL(addressOf(input));
      const action = url.searchParams.get('action');
      const isAccount = url.searchParams.get('password') === 'secret';
      let body: object | string = '';

      if (url.pathname === '/xmltv.php') {
        return Promise.resolve(new Response('<?xml version="1.0"?><tv></tv>'));
      }

      if (url.pathname === '/player_api.php' && !isAccount) {
        body = { user_info: { auth: 0 } };
      } else if (url.pathname === '/player_api.php' && action === null) {
        body = { user_info: account };
      } else if (action === 'get_live_categories') {
        body = [
          { category_id: '1', category_name: 'News' },
          { category_id: '2', category_name: 'Sport' },
        ];
      } else if (action === 'get_live_streams') {
        body = [
          { num: 1, name: 'News One', stream_id: 11, epg_channel_id: 'news.one', category_id: '1' },
          { num: 2, name: 'Sport One', stream_id: 12, category_id: '2' },
        ];
      }

      return Promise.resolve(
        typeof body === 'string'
          ? new Response(body, { status: 404 })
          : new Response(JSON.stringify(body)),
      );
    };

  it('reads the chosen categories’ channels and keeps the account as the provider gives it', async () => {
    const held = aLiveTvStore(XTREAM);
    const service = createLiveTvService({ store: held.store, now: () => AT, fetcher: aProvider() });

    const read = await service.refresh(XTREAM.id);

    expect(read?.problem).toBeNull();
    expect(held.channels[0]?.map((channel) => [channel.name, channel.group])).toStrictEqual([
      ['News One', 'News'],
    ]);
    expect(held.channels[0]?.[0]?.streamUrl).toBe(
      'http://line.example.com/live/someone/secret/11.ts',
    );
    expect(held.changes[0]).toStrictEqual({
      xtream: {
        username: 'someone',
        password: 'secret',
        categoryIds: ['1'],
        account: {
          status: 'active',
          expiresAt: new Date(IN_A_MONTH * 1000).toISOString(),
          maxConnections: 2,
          activeConnections: null,
        },
      },
    });
  });

  it('asks the provider as the user agent the source names, in the format it asks for', async () => {
    const heard: (string | null)[] = [];
    const provider = aProvider();
    const held = aLiveTvStore({
      ...XTREAM,
      xtream: { ...XTREAM.xtream!, userAgent: 'SomePlayer/1.0', streamFormat: 'hls' },
    });
    const service = createLiveTvService({
      store: held.store,
      now: () => AT,
      fetcher: (input, init) => {
        heard.push(new Headers(init?.headers).get('user-agent'));

        return provider(input);
      },
    });

    await service.refresh(XTREAM.id);

    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every((userAgent) => userAgent === 'SomePlayer/1.0')).toBe(true);
    expect(held.channels[0]?.[0]).toMatchObject({
      streamUrl: 'http://line.example.com/live/someone/secret/11.m3u8',
      userAgent: 'SomePlayer/1.0',
    });
  });

  it('asks as Valence where the source names no user agent of its own', async () => {
    const heard: (string | null)[] = [];
    const provider = aProvider();
    const held = aLiveTvStore(XTREAM);
    const service = createLiveTvService({
      store: held.store,
      now: () => AT,
      userAgent: 'Valence/1.4.0',
      fetcher: (input, init) => {
        heard.push(new Headers(init?.headers).get('user-agent'));

        return provider(input);
      },
    });

    await service.refresh(XTREAM.id);

    expect(heard.every((userAgent) => userAgent === 'Valence/1.4.0')).toBe(true);
    expect(held.channels[0]?.[0]?.userAgent).toBe('Valence/1.4.0');
  });

  it('asks as Valence when signing in to a provider before it is added', async () => {
    const heard: (string | null)[] = [];
    const provider = aProvider();
    const service = createLiveTvService({
      store: aLiveTvStore(XTREAM).store,
      now: () => AT,
      userAgent: 'Valence/1.4.0',
      fetcher: (input, init) => {
        heard.push(new Headers(init?.headers).get('user-agent'));

        return provider(input);
      },
    });

    await service.xtreamCategories({
      address: 'http://line.example.com',
      username: 'someone',
      password: 'secret',
    });

    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every((userAgent) => userAgent === 'Valence/1.4.0')).toBe(true);
  });

  it('keeps a new user agent and format, and reads the source again with them', async () => {
    const held = aLiveTvStore(XTREAM);
    const service = createLiveTvService({ store: held.store, now: () => AT, fetcher: aProvider() });

    await service.change(XTREAM.id, { userAgent: 'SomePlayer/1.0', streamFormat: 'hls' });

    expect(held.changes[0]).toMatchObject({
      xtream: { userAgent: 'SomePlayer/1.0', streamFormat: 'hls' },
    });
    expect(held.channels.at(-1)?.[0]?.streamUrl).toBe(
      'http://line.example.com/live/someone/secret/11.m3u8',
    );
  });

  it('shows the username and the chosen categories, never the password', async () => {
    const service = createLiveTvService({
      store: aLiveTvStore(XTREAM).store,
      now: () => AT,
      fetcher: aProvider(),
    });

    const [shown] = await service.sources();

    expect(shown).toMatchObject({
      username: 'someone',
      categoryIds: ['1'],
      userAgent: null,
      streamFormat: 'ts',
    });
    expect(JSON.stringify(shown)).not.toContain('secret');
  });

  it('keeps each channel’s id when the password changes', async () => {
    const before = aLiveTvStore(XTREAM);
    const after = aLiveTvStore({
      ...XTREAM,
      xtream: { username: 'someone', password: 'changed', categoryIds: ['1'], account: null },
    });
    const anyPassword = (input: string | URL | Request) =>
      aProvider()(addressOf(input).replace('password=changed', 'password=secret'));

    await createLiveTvService({ store: before.store, now: () => AT, fetcher: aProvider() }).refresh(
      XTREAM.id,
    );
    await createLiveTvService({ store: after.store, now: () => AT, fetcher: anyPassword }).refresh(
      XTREAM.id,
    );

    expect(after.channels[0]?.[0]?.id).toBe(before.channels[0]?.[0]?.id);
    expect(after.channels[0]?.[0]?.streamUrl).toContain('/changed/');
  });

  it('keeps the channels it had when the login is refused or the account has expired', async () => {
    const refused = aLiveTvStore({
      ...XTREAM,
      xtream: { username: 'someone', password: 'wrong', categoryIds: null, account: null },
    });
    const expired = aLiveTvStore(XTREAM);

    const wasRefused = await createLiveTvService({
      store: refused.store,
      now: () => AT,
      fetcher: aProvider(),
    }).refresh(XTREAM.id);
    const wasExpired = await createLiveTvService({
      store: expired.store,
      now: () => AT,
      fetcher: aProvider({ auth: 1, status: 'Expired', exp_date: null }),
    }).refresh(XTREAM.id);

    expect(wasRefused?.problem?.code).toBe('server.live.theProviderRefusedTheLogin');
    expect(wasExpired?.problem?.code).toBe('server.live.theAccountHasExpired');
    expect(refused.channels).toStrictEqual([]);
    expect(expired.channels).toStrictEqual([]);
    expect(expired.changes[0]).toMatchObject({ xtream: { account: { status: 'expired' } } });
  });

  it('lists the provider’s categories with how many channels each holds, before it is added', async () => {
    const service = createLiveTvService({
      store: aLiveTvStore(XTREAM).store,
      now: () => AT,
      fetcher: aProvider(),
    });

    await expect(
      service.xtreamCategories({
        address: 'http://line.example.com/get.php?username=someone',
        username: 'someone',
        password: 'secret',
      }),
    ).resolves.toMatchObject({
      account: { status: 'active' },
      categories: [
        { id: '1', name: 'News', channelCount: 1 },
        { id: '2', name: 'Sport', channelCount: 1 },
      ],
      chosen: null,
    });
    await expect(
      service.xtreamCategories({
        address: 'http://line.example.com',
        username: 'someone',
        password: 'wrong',
      }),
    ).resolves.toMatchObject({ code: 'server.live.theProviderRefusedTheLogin' });
  });

  it('asks for the categories as the user agent chosen before a source is added, and keeps it', async () => {
    const heard: (string | null)[] = [];
    const provider = aProvider();
    const held = aLiveTvStore(XTREAM);
    let added: StoredLiveSource | null = null;

    held.store.addSource = (source) => {
      added = source;

      return Promise.resolve();
    };

    const service = createLiveTvService({
      store: held.store,
      now: () => AT,
      fetcher: (input, init) => {
        heard.push(new Headers(init?.headers).get('user-agent'));

        return provider(input);
      },
    });

    await service.xtreamCategories({
      address: 'http://line.example.com',
      username: 'someone',
      password: 'secret',
      userAgent: 'VLC/3.0.21 LibVLC/3.0.21',
    });

    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every((userAgent) => userAgent === 'VLC/3.0.21 LibVLC/3.0.21')).toBe(true);

    await service.add({
      kind: 'xtream',
      name: 'Provider',
      address: 'http://line.example.com',
      username: 'someone',
      password: 'secret',
      userAgent: 'VLC/3.0.21 LibVLC/3.0.21',
      categoryIds: null,
      guideUrl: null,
    });

    expect(added).toMatchObject({ xtream: { userAgent: 'VLC/3.0.21 LibVLC/3.0.21' } });
  });

  it('lists a source’s categories with the ones it keeps, and nothing for a source with no login', async () => {
    const service = createLiveTvService({
      store: aLiveTvStore(XTREAM).store,
      now: () => AT,
      fetcher: aProvider(),
    });

    await expect(service.xtreamCategoriesOf(XTREAM.id)).resolves.toMatchObject({ chosen: ['1'] });
    await expect(service.xtreamCategoriesOf('elsewhere')).resolves.toBeNull();
  });

  it('reads the source again with new categories, keeping the rest of the login', async () => {
    const held = aLiveTvStore(XTREAM);
    const service = createLiveTvService({ store: held.store, now: () => AT, fetcher: aProvider() });

    const changed = await service.change(XTREAM.id, { categoryIds: ['1', '2'] });

    expect(changed && 'channelCount' in changed && changed.channelCount).toBe(2);
    expect(held.changes[0]).toStrictEqual({
      xtream: { username: 'someone', password: 'secret', categoryIds: ['1', '2'], account: null },
    });
  });

  it('leaves the provider’s channels out of the hourly check', async () => {
    const held = aLiveTvStore(XTREAM);
    const fetcher = vi.fn(aProvider());

    held.store.listChannels = () =>
      Promise.resolve([
        {
          number: '1',
          name: 'News One',
          group: 'News',
          logoUrl: null,
          guideId: null,
          streamUrl: 'http://line.example.com/live/someone/secret/11.ts',
          userAgent: null,
          referrer: null,
          id: 'news-one',
          sourceId: XTREAM.id,
          position: 0,
          health: null,
          route: null,
          checkedAt: null,
        },
      ]);

    const counts = await createLiveTvService({
      store: held.store,
      now: () => AT,
      fetcher,
    }).checkAll();

    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(0);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe('createLiveTvService catching up, limits and adult channels', () => {
  const XTREAM = aStoredLiveSource({
    kind: 'xtream',
    name: 'Provider',
    address: 'http://line.example.com',
    xtream: {
      username: 'someone',
      password: 'secret',
      categoryIds: null,
      account: { status: 'active', expiresAt: null, maxConnections: 2, activeConnections: null },
    },
  });

  const CHANNEL = {
    number: '1',
    name: 'News One',
    group: 'News',
    logoUrl: null,
    guideId: null,
    streamUrl: 'http://line.example.com/live/someone/secret/11.ts',
    userAgent: null,
    referrer: null,
    id: 'news-one',
    sourceId: XTREAM.id,
    position: 0,
    health: null,
    route: null,
    checkedAt: null,
    isAdult: false,
    archiveDays: 2,
  };

  const provider = (input: string | URL | Request) => {
    const url = new URL(addressOf(input));
    const action = url.searchParams.get('action');
    const body =
      action === 'get_simple_data_table'
        ? {
            epg_listings: [
              {
                title: Buffer.from('Morning news').toString('base64'),
                description: null,
                start_timestamp: String(Date.parse('2026-11-04T09:00:00Z') / 1000),
                stop_timestamp: String(Date.parse('2026-11-04T10:00:00Z') / 1000),
                has_archive: 1,
              },
            ],
          }
        : {
            user_info: { auth: 1, status: 'Active', max_connections: '2', active_cons: '1' },
            server_info: { timezone: 'America/New_York' },
          };

    return Promise.resolve(new Response(JSON.stringify(body)));
  };

  const serviceOf = (channel: StoredLiveChannel | null = CHANNEL) => {
    const held = aLiveTvStore(XTREAM);

    held.store.readChannel = () => Promise.resolve(channel);

    return {
      held,
      service: createLiveTvService({ store: held.store, now: () => AT, fetcher: provider }),
    };
  };

  it('lists a channel’s earlier programmes from its provider', async () => {
    await expect(serviceOf().service.recordingsOf(CHANNEL.id)).resolves.toStrictEqual([
      {
        startsAt: '2026-11-04T09:00:00.000Z',
        endsAt: '2026-11-04T10:00:00.000Z',
        title: 'Morning news',
        description: null,
      },
    ]);
  });

  it('has no recordings for a channel that keeps no archive', async () => {
    await expect(
      serviceOf({ ...CHANNEL, archiveDays: null }).service.recordingsOf(CHANNEL.id),
    ).resolves.toBeNull();
  });

  it('asks for a recording from a start written by the provider’s own clock', async () => {
    await expect(
      serviceOf().service.recordingAddressOf(
        CHANNEL.id,
        new Date('2026-11-04T09:00:00Z'),
        new Date('2026-11-04T10:30:00Z'),
      ),
    ).resolves.toBe('http://line.example.com/timeshift/someone/secret/90/2026-11-04:04-00/11.ts');
  });

  it('refuses a recording before the archive, one not begun, or one too long', async () => {
    const { service } = serviceOf();
    const refusalOf = (startsAt: string, endsAt: string) =>
      service.recordingAddressOf(CHANNEL.id, new Date(startsAt), new Date(endsAt));

    await expect(refusalOf('2026-11-01T09:00:00Z', '2026-11-01T10:00:00Z')).resolves.toMatchObject({
      code: 'error.live.thatProgrammeCannotBeCaughtUpOn',
    });
    await expect(refusalOf('2026-11-04T13:00:00Z', '2026-11-04T14:00:00Z')).resolves.toMatchObject({
      code: 'error.live.thatProgrammeCannotBeCaughtUpOn',
    });
    await expect(refusalOf('2026-11-04T00:00:00Z', '2026-11-04T13:00:00Z')).resolves.toMatchObject({
      code: 'error.live.thatProgrammeCannotBeCaughtUpOn',
    });
  });

  it('asks the provider about the account now, and keeps what it says', async () => {
    const { held, service } = serviceOf();

    await expect(service.accountOf(XTREAM.id)).resolves.toStrictEqual({
      status: 'active',
      expiresAt: null,
      maxConnections: 2,
      activeConnections: 1,
    });
    expect(held.changes[0]).toMatchObject({ xtream: { account: { activeConnections: 1 } } });
    await expect(service.accountOf('elsewhere')).resolves.toBeNull();
  });

  it('keeps the account over the source as it is now, not as it was before the provider answered', async () => {
    const { held, service } = serviceOf();
    const changed = { ...XTREAM, xtream: { ...XTREAM.xtream!, userAgent: 'VLC/3.0.21' } };
    let reads = 0;

    held.store.readSource = () => {
      reads += 1;

      return Promise.resolve(reads === 1 ? XTREAM : changed);
    };

    await service.accountOf(XTREAM.id);

    expect(held.changes.at(-1)).toMatchObject({
      xtream: { userAgent: 'VLC/3.0.21', account: { activeConnections: 1 } },
    });
  });

  it('says how many streams a channel’s provider allows, and nothing for other sources', async () => {
    const { service } = serviceOf();
    const other = createLiveTvService({
      store: aLiveTvStore(STREAM).store,
      now: () => AT,
      fetcher: vi.fn(),
    });

    await expect(service.roomFor(CHANNEL)).resolves.toBe(2);
    await expect(other.roomFor({ ...CHANNEL, sourceId: STREAM.id })).resolves.toBeNull();
  });

  it('leaves channels for adults out of the guide for somebody kept from them', async () => {
    const { held, service } = serviceOf();

    held.store.listChannels = () =>
      Promise.resolve([
        CHANNEL,
        { ...CHANNEL, id: 'late-night', name: 'Late Night', isAdult: true },
      ]);

    const kept = await service.guide(null, AT, AT, false);
    const free = await service.guide(null, AT, AT);

    expect(kept.channels.map((channel) => channel.name)).toStrictEqual(['News One']);
    expect(
      free.channels.map((channel) => [channel.name, channel.isAdult, channel.archiveDays]),
    ).toStrictEqual([
      ['News One', false, 2],
      ['Late Night', true, 2],
    ]);
  });

  it('moves a channel’s programmes by the correction made to its guide, and says how far', async () => {
    const { held, service } = serviceOf();
    const onGuide = { ...CHANNEL, guideId: 'news.us' };
    const offsets: { scope: 'channel' | 'source' | 'guide'; key: string; minutes: number }[] = [];

    held.store.listChannels = () => Promise.resolve([onGuide]);
    held.store.readChannel = () => Promise.resolve(onGuide);
    held.store.listGuideOffsets = () => Promise.resolve(offsets);
    held.store.setGuideOffset = (scope, key, minutes) => {
      offsets.push({ scope, key, minutes });

      return Promise.resolve();
    };
    held.store.listProgrammes = () =>
      Promise.resolve([
        {
          sourceId: XTREAM.id,
          guideId: 'news.us',
          startsAt: new Date('2026-11-04T14:00:00.000Z'),
          endsAt: new Date('2026-11-04T15:00:00.000Z'),
          title: 'Evening news',
          subtitle: null,
          description: null,
          category: null,
        },
      ]);

    await expect(service.offsetGuide(onGuide.id, 'source', -120)).resolves.toBe(-120);

    const guide = await service.guide(null, AT, new Date('2026-11-04T13:00:00.000Z'));

    expect(guide.channels[0]?.guideOffsetMinutes).toBe(-120);
    expect(guide.programmes).toMatchObject([
      { title: 'Evening news', startsAt: '2026-11-04T12:00:00.000Z' },
    ]);
  });
});
