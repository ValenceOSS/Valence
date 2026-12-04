import { describe, expect, it, vi } from 'vitest';
import { createLoggedFetch } from './createLoggedFetch';

/**
 * A log that keeps its lines.
 *
 * @returns The lines, and what writes them.
 */
const aLog = () => {
  const lines: string[] = [];

  return { lines, print: (line: string) => lines.push(line) };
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
});
