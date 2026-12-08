import { describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import { createMusicWeb } from './createMusicWeb';
import type { WebFetch } from './createMusicWeb';
import { troubleWatch } from '@ValenceServer/sources/troubleWatch';

const PUBLIC = () => Promise.resolve(['93.184.216.34']);

const answering =
  (...answers: Response[]): WebFetch =>
  () =>
    Promise.resolve(answers.shift() ?? new Response(null, { status: 404 }));

describe('createMusicWeb', () => {
  it('says who is asking', async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({ ok: true })));
    const web = createMusicWeb({ userAgent: 'Valence/1.0', spacingMs: {}, fetchImpl });

    await web.json('https://musicbrainz.org/ws/2/x');

    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://musicbrainz.org/ws/2/x');
    expect(fetchImpl.mock.calls[0]?.[1].headers).toEqual({
      'user-agent': 'Valence/1.0',
      accept: 'application/json',
    });
    expect(fetchImpl.mock.calls[0]?.[1].signal).toBeInstanceOf(AbortSignal);
  });

  it('reads JSON and pictures', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: answering(Response.json({ a: 1 }), new Response(new Uint8Array([1, 2, 3]))),
      resolve: PUBLIC,
    });

    expect(await web.json('https://a.test/')).toEqual({ a: 1 });
    expect(await web.bytes('https://a.test/')).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('sends a query as JSON and reads the answer', async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({ data: 1 })));
    const web = createMusicWeb({ userAgent: 'x', spacingMs: {}, fetchImpl });

    expect(await web.post('https://graphql.test/', { query: 'q' })).toEqual({ data: 1 });
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: '{"query":"q"}',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
    });
  });

  it('answers nothing for a refusal or a site it cannot reach', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      resolve: PUBLIC,
      fetchImpl: async (url) =>
        url.includes('down')
          ? Promise.reject(new Error('down'))
          : new Response(null, { status: 404 }),
    });

    expect(await web.json('https://a.test/missing')).toBeNull();
    expect(await web.bytes('https://down.test/')).toBeNull();
  });

  it('counts a site it cannot reach or that is failing, but not one that has nothing', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: async (url) =>
        url.includes('down')
          ? Promise.reject(new Error('down'))
          : new Response(null, { status: url.includes('broken') ? 500 : 404 }),
      wait: () => Promise.resolve(),
    });

    await web.json('https://a.test/missing');

    expect(web.failures?.()).toBe(0);

    await web.json('https://down.test/');
    await web.json('https://broken.test/');

    expect(web.failures?.()).toBe(2);
  });

  it('says, for one ask, when the site could not be reached rather than refused or had nothing', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: async (url) =>
        url.includes('down')
          ? Promise.reject(new Error('down'))
          : url.includes('busy')
            ? new Response(null, { status: 503 })
            : url.includes('long')
              ? new Response(null, { status: 414 })
              : Response.json({ found: [] }),
      wait: () => Promise.resolve(),
    });

    expect(await web.reachJson?.('https://down.test/')).toBeUndefined();
    expect(await web.reachJson?.('https://busy.test/')).toBeUndefined();
    expect(await web.reachJson?.('https://a.test/long')).toBeNull();
    expect(await web.reachJson?.('https://a.test/')).toEqual({ found: [] });
  });

  it('counts a site that stayed busy however often it was asked again', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: () => Promise.resolve(new Response(null, { status: 503 })),
      wait: () => Promise.resolve(),
    });

    await web.json('https://a.test/');

    expect(web.failures?.()).toBe(1);
  });

  it('spaces requests to one site as far apart as it asks', async () => {
    let clock = 0;
    const waited: number[] = [];
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: { 'musicbrainz.org': 1000 },
      fetchImpl: () => Promise.resolve(Response.json({})),
      now: () => clock,
      wait: (ms) => {
        waited.push(ms);
        clock += ms;

        return Promise.resolve();
      },
    });

    await Promise.all([
      web.json('https://musicbrainz.org/a'),
      web.json('https://musicbrainz.org/b'),
    ]);

    expect(waited).toEqual([1000]);
  });

  it('gives a busy site a moment and asks again', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: answering(new Response(null, { status: 503 }), Response.json({ at: 'last' })),
      wait: () => Promise.resolve(),
    });

    expect(await web.json('https://a.test/')).toEqual({ at: 'last' });
  });

  it('waits as long as a busy site asks before asking again, up to fifteen seconds', async () => {
    const waited: number[] = [];
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: answering(
        new Response(null, { status: 503, headers: { 'retry-after': '6' } }),
        new Response(null, { status: 429, headers: { 'retry-after': '600' } }),
        Response.json({ at: 'last' }),
      ),
      wait: (ms) => {
        waited.push(ms);

        return Promise.resolve();
      },
    });

    expect(await web.json('https://a.test/')).toEqual({ at: 'last' });
    expect(waited.filter((ms) => ms >= 2000)).toEqual([6000, 15_000]);
  });

  it('gives up on a site that does not answer', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      timeoutMs: 10,
      fetchImpl: async (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            reject(new Error('timed out'));
          });
        }),
    });

    expect(await web.bytes('https://slow.test/')).toBeNull();
  });

  it.each([
    ['unreachable', () => Promise.reject(new Error('offline'))],
    ['faulty', () => Promise.resolve(new Response(null, { status: 500 }))],
    ['rateLimited', () => Promise.resolve(new Response(null, { status: 429 }))],
    ['keyRefused', () => Promise.resolve(new Response(null, { status: 401 }))],
    ['refused', () => Promise.resolve(new Response(null, { status: 403 }))],
  ] as const)('reports a site that is %s, naming it', async (reason, fetchImpl) => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl,
      wait: () => Promise.resolve(),
    });

    const { value, trouble } = await troubleWatch.during(() =>
      web.json('https://musicbrainz.org/ws/2/x'),
    );

    expect(value).toBeNull();
    expect(trouble).toEqual({ source: 'MusicBrainz', reason });
  });

  it('reports MusicBrainz staying busy as rate limiting, which is what its 503 means', async () => {
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: () => Promise.resolve(new Response(null, { status: 503 })),
      wait: () => Promise.resolve(),
    });

    const { trouble } = await troubleWatch.during(() => web.json('https://musicbrainz.org/ws/2/x'));

    expect(trouble).toEqual({ source: 'MusicBrainz', reason: 'rateLimited' });
  });

  it('reports nothing for a site that only has nothing', async () => {
    const web = createMusicWeb({ userAgent: 'x', spacingMs: {}, fetchImpl: answering() });

    const { trouble } = await troubleWatch.during(() => web.json('https://musicbrainz.org/ws/2/x'));

    expect(trouble).toBeNull();
  });

  it('fetches no picture from an address that leads inside', async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(new Response(new Uint8Array([1]))));
    const web = createMusicWeb({ userAgent: 'x', spacingMs: {}, fetchImpl, resolve: PUBLIC });

    expect(await web.bytes('http://127.0.0.1:8420/api/x')).toBeNull();
    expect(await web.bytes('https://internal.test/x')).not.toBeNull();
    expect(
      await createMusicWeb({
        userAgent: 'x',
        spacingMs: {},
        fetchImpl,
        resolve: () => Promise.resolve(['10.0.0.5']),
      }).bytes('https://rebinding.test/x'),
    ).toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('checks every address a picture redirects to', async () => {
    const fetchImpl = vi.fn<WebFetch>(() =>
      Promise.resolve(
        new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/x' } }),
      ),
    );
    const web = createMusicWeb({ userAgent: 'x', spacingMs: {}, fetchImpl, resolve: PUBLIC });

    expect(await web.bytes('https://cdn.test/x')).toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('gives up on a picture larger than any picture is', async () => {
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(8 * 1024 * 1024));
      },
    });
    const web = createMusicWeb({
      userAgent: 'x',
      spacingMs: {},
      fetchImpl: answering(new Response(endless)),
      resolve: PUBLIC,
    });

    expect(await web.bytes('https://cdn.test/huge')).toBeNull();
  });

  it('connects a picture only to a public address, even where the name was checked as public', async () => {
    let reached = 0;
    const server = createServer((_request, response) => {
      reached += 1;
      response.end('picture');
    });

    await new Promise<void>((done) => {
      server.listen(0, '127.0.0.1', done);
    });

    try {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      const web = createMusicWeb({ userAgent: 'x', spacingMs: {}, resolve: PUBLIC });

      expect(await web.bytes(`http://localhost:${port}/x`)).toBeNull();
      expect(reached).toBe(0);
    } finally {
      server.close();
    }
  });
});
