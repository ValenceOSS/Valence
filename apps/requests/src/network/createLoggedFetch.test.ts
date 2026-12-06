import { describe, expect, it, vi } from 'vitest';
import { createFailureLog } from './createFailureLog';
import { createLoggedFetch } from './createLoggedFetch';

/**
 * A failure log that keeps its lines.
 *
 * @returns The lines, and the failure log that writes them.
 */
const aLog = () => {
  const lines: string[] = [];

  return { lines, print: createFailureLog((line) => lines.push(line)) };
};

/**
 * A service that answers with each status in turn, or throws where the turn is an error.
 *
 * @param turns - What each request is answered with.
 * @returns How to ask it.
 */
const answering =
  (...turns: (number | Error)[]) =>
  (_url: string, _init: { method?: string }) => {
    const turn = turns.shift() ?? 200;

    return turn instanceof Error
      ? Promise.reject(turn)
      : Promise.resolve(new Response('', { status: turn }));
  };

describe('createLoggedFetch', () => {
  it('logs nothing for a request that is answered well', async () => {
    const { lines, print } = aLog();
    const reach = vi.fn((_url: string, _init: { method?: string }) =>
      Promise.resolve(new Response('ok')),
    );

    expect(
      await (await createLoggedFetch(reach, print, 'qBittorrent')('http://q/', {})).text(),
    ).toBe('ok');
    expect(lines).toEqual([]);
  });

  it('logs an error answer, with the key in the address masked', async () => {
    const { lines, print } = aLog();
    const reach = () => Promise.resolve(new Response('', { status: 429 }));

    const response = await createLoggedFetch(
      reach,
      print,
      'Prowlarr',
    )('http://prowlarr:9696/1/api?t=search&apikey=secret', { method: 'get' });

    expect(response.status).toBe(429);
    expect(lines).toEqual([
      'Prowlarr: GET http://prowlarr:9696/1/api?t=search&apikey=*** answered 429.',
    ]);
  });

  it('leaves out a 409, which says what was asked for is already there', async () => {
    const { lines, print } = aLog();

    await createLoggedFetch(
      () => Promise.resolve(new Response('', { status: 409 })),
      print,
      'qBittorrent',
    )('http://qbittorrent:8080/api/v2/torrents/createCategory', { method: 'POST' });

    expect(lines).toEqual([]);
  });

  it('names an unnamed service by the host it asked', async () => {
    const { lines, print } = aLog();

    await createLoggedFetch(() => Promise.resolve(new Response('', { status: 503 })), print)(
      'http://prowlarr:9696/3/api?t=caps',
      {},
    );

    expect(lines).toEqual(['prowlarr:9696: GET http://prowlarr:9696/3/api?t=caps answered 503.']);
  });

  it('logs a failure with its cause, and throws it on', async () => {
    const { lines, print } = aLog();
    const thrown = new TypeError('fetch failed', {
      cause: new Error('getaddrinfo ENOTFOUND sonarr'),
    });
    const reach = () => Promise.reject(thrown);

    await expect(
      createLoggedFetch(
        reach,
        print,
        'Sonarr',
      )('http://admin:hunter2@sonarr:8989/api/v3/series', {
        method: 'POST',
      }),
    ).rejects.toBe(thrown);
    expect(lines).toEqual([
      'Sonarr: POST http://***:***@sonarr:8989/api/v3/series failed: TypeError: fetch failed (getaddrinfo ENOTFOUND sonarr).',
    ]);
  });

  it('logs a call that keeps failing the same way once, whatever was asked of it', async () => {
    const { lines, print } = aLog();
    const refused = new TypeError('fetch failed', { cause: new Error('connect ECONNREFUSED') });
    const ask = createLoggedFetch(answering(refused, refused, refused), print, 'qBittorrent');

    for (const query of ['a', 'b', 'c']) {
      await expect(ask(`http://q:8080/api/v2/torrents/info?hashes=${query}`, {})).rejects.toBe(
        refused,
      );
    }

    expect(lines).toEqual([
      'qBittorrent: GET http://q:8080/api/v2/torrents/info?hashes=a failed: TypeError: fetch failed (connect ECONNREFUSED).',
    ]);
  });

  it('logs a call again when it fails another way, and once when it is answered again', async () => {
    const { lines, print } = aLog();
    const ask = createLoggedFetch(answering(503, 503, 500, 200, 200, 503), print, 'Sonarr');

    for (let turn = 0; turn < 6; turn += 1) {
      await ask('http://sonarr:8989/api/v3/queue', {});
    }

    expect(lines).toEqual([
      'Sonarr: GET http://sonarr:8989/api/v3/queue answered 503.',
      'Sonarr: GET http://sonarr:8989/api/v3/queue answered 500.',
      'Sonarr: GET http://sonarr:8989/api/v3/queue answers again.',
      'Sonarr: GET http://sonarr:8989/api/v3/queue answered 503.',
    ]);
  });

  it('keeps each call and each service apart, across the fetches made for them', async () => {
    const { lines, print } = aLog();

    await createLoggedFetch(answering(503), print, 'Sonarr')('http://s/api/v3/queue', {});
    await createLoggedFetch(answering(503), print, 'Sonarr')('http://s/api/v3/queue', {});
    await createLoggedFetch(answering(503), print, 'Sonarr')('http://s/api/v3/series', {});
    await createLoggedFetch(answering(503), print, 'Radarr')('http://r/api/v3/queue', {});
    await createLoggedFetch(
      answering(503),
      print,
      'Sonarr',
    )('http://s/api/v3/queue', {
      method: 'POST',
    });

    expect(lines).toEqual([
      'Sonarr: GET http://s/api/v3/queue answered 503.',
      'Sonarr: GET http://s/api/v3/series answered 503.',
      'Radarr: GET http://r/api/v3/queue answered 503.',
      'Sonarr: POST http://s/api/v3/queue answered 503.',
    ]);
  });

  it('says nothing of a call answered well that had not failed', async () => {
    const { lines, print } = aLog();

    await createLoggedFetch(answering(200, 409), print, 'qBittorrent')('http://q/api/v2/app', {});

    expect(lines).toEqual([]);
  });
});
