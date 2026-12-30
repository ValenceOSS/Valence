import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as Undici from 'undici';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { readSocketPath, createTranscoderClient } from './TranscoderClient';

type FakeSocketEvent = { data?: string };

type FakeSocketListener = (event: FakeSocketEvent) => void;

const socketState = vi.hoisted(() => {
  const made: {
    url: string;
    dispatcher: object | undefined;
    fire: (type: string, event: FakeSocketEvent) => void;
  }[] = [];

  class FakeWebSocket {
    private readonly listeners = new Map<string, FakeSocketListener[]>();

    constructor(
      public readonly url: string,
      public readonly init?: { dispatcher?: object },
    ) {
      made.push({
        url,
        dispatcher: init?.dispatcher,
        fire: (type, event) => {
          this.fire(type, event);
        },
      });
    }

    addEventListener(type: string, listener: FakeSocketListener): void {
      const list = this.listeners.get(type) ?? [];

      list.push(listener);
      this.listeners.set(type, list);
    }

    removeEventListener(type: string, listener: FakeSocketListener): void {
      this.listeners.set(
        type,
        (this.listeners.get(type) ?? []).filter((one) => one !== listener),
      );
    }

    close(): void {
      this.fire('close', {});
    }

    private fire(type: string, event: FakeSocketEvent): void {
      for (const listener of this.listeners.get(type) ?? []) {
        listener(event);
      }
    }
  }

  return { FakeWebSocket, made };
});

vi.mock('undici', async () => {
  const actual = await vi.importActual<typeof Undici>('undici');

  return { ...actual, WebSocket: socketState.FakeWebSocket };
});

describe('readSocketPath', () => {
  it('reads a unix socket address', () => {
    expect(readSocketPath('unix:/run/valence-transcoder.sock')).toBe(
      '/run/valence-transcoder.sock',
    );
  });

  it('reports nothing for an http address', () => {
    expect(readSocketPath('http://127.0.0.1:8477')).toBeNull();
  });
});

describe('what the transcoder says it can do', () => {
  const answering = (body: JsonValue) =>
    createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve(body),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

  const REPORTED = {
    ffmpegVersion: 'ffmpeg version 9.0',
    probeVersion: 1,
    encoders: [],
    hardwareAccels: [],
    toneMapping: 'zscale',
    canBurnTextSubtitles: true,
    canBurnImageSubtitles: true,
    canWriteSubtitles: false,
    concurrentRenders: 0,
    chains: [],
  };

  it('asks which library folders it may read and write, and reads the answer', async () => {
    const reach = await answering([
      { folder: '/media/Films', isReadable: true, isWritable: true },
      { folder: '/music', isReadable: false, isWritable: false },
    ]).reachFolders?.(['/media/Films', '/music']);

    expect(reach).toEqual([
      { folder: '/media/Films', isReadable: true, isWritable: true },
      { folder: '/music', isReadable: false, isWritable: false },
    ]);
  });

  it('keeps the tone mapping it was told about, rather than dropping it', async () => {
    const capabilities = await answering(REPORTED).capabilities();

    expect(capabilities.toneMapping).toBe('zscale');
  });

  it('keeps what it was told about burning in subtitles', async () => {
    const capabilities = await answering(REPORTED).capabilities();

    expect(capabilities.canBurnTextSubtitles).toBe(true);
    expect(capabilities.canBurnImageSubtitles).toBe(true);
  });

  it('assumes a transcoder that says nothing about tone mapping cannot do it', async () => {
    const capabilities = await answering({
      ffmpegVersion: 'ffmpeg version 9.0',
      probeVersion: 1,
      encoders: [],
      hardwareAccels: [],
    }).capabilities();

    expect(capabilities.toneMapping).toBe('unavailable');
  });
});

describe('createTranscoderClient', () => {
  it('asks how loud a track is, and reads the answer', async () => {
    const calls: string[] = [];
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: (url) => {
        calls.push(url);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ integratedLufs: -12.5, truePeak: 0.98 }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await expect(client.measureLoudness?.('/music/a song.flac')).resolves.toEqual({
      integratedLufs: -12.5,
      truePeak: 0.98,
    });
    expect(calls[0]).toBe('http://127.0.0.1:8477/loudness?path=%2Fmusic%2Fa%20song.flac');
  });

  it('asks whether a live channel is already playing, and reads the answer', async () => {
    const calls: { url: string; body: string | undefined }[] = [];
    const answering = (body: JsonValue, ok = true) =>
      createTranscoderClient({
        baseUrl: 'http://127.0.0.1:8477',
        fetchImpl: (url, init) => {
          calls.push({ url, body: typeof init?.body === 'string' ? init.body : undefined });

          return Promise.resolve({
            ok,
            status: ok ? 200 : 404,
            headers: { get: () => null },
            json: () => Promise.resolve(body),
            arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
          });
        },
      });

    await expect(
      answering({ id: '5933577e48c1f086e38fc370', others: 0 }).joinLive?.('http://a.example/1.ts'),
    ).resolves.toStrictEqual({ id: '5933577e48c1f086e38fc370', others: 0 });
    expect(calls[0]).toStrictEqual({
      url: 'http://127.0.0.1:8477/live/join',
      body: '{"address":"http://a.example/1.ts"}',
    });
    await expect(
      answering({ id: null, others: 2 }).joinLive?.('http://a.example/2.ts'),
    ).resolves.toStrictEqual({ id: null, others: 2 });
  });

  it('says how many streams the provider allows and what the viewer is leaving, where known', async () => {
    const bodies: (string | undefined)[] = [];
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: (_url, init) => {
        bodies.push(typeof init?.body === 'string' ? init.body : undefined);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ id: null, others: 0 }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await client.joinLive?.('http://a.example/2.ts', 1, 'http://a.example/1.ts');
    await client.joinLive?.('http://a.example/2.ts');

    expect(bodies).toStrictEqual([
      '{"address":"http://a.example/2.ts","roomFor":1,"leaving":"http://a.example/1.ts"}',
      '{"address":"http://a.example/2.ts"}',
    ]);
  });

  it('asks for every segment of a recording to be kept', async () => {
    const bodies: (string | undefined)[] = [];
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: (_url, init) => {
        bodies.push(typeof init?.body === 'string' ? init.body : undefined);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ id: '5933577e48c1f086e38fc370' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await expect(
      client.startLive?.('http://a.example/timeshift/u/p/60/2026-12-04:09-00/1.ts', {
        userAgent: null,
        referrer: null,
        proxy: null,
        keepsEverything: true,
      }),
    ).resolves.toBe('5933577e48c1f086e38fc370');
    expect(bodies[0]).toContain('"keepsEverything":true');
  });

  it('says nothing of what is playing where an older media service cannot join', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: false,
          status: 405,
          headers: { get: () => null },
          json: () => Promise.resolve({}),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

    await expect(client.joinLive?.('http://a.example/1.ts')).resolves.toBeNull();
  });

  it('says a silent track has no loudness rather than failing', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: false,
          status: 422,
          headers: { get: () => null },
          json: () => Promise.resolve({ error: 'There was nothing to hear in the track.' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

    await expect(client.measureLoudness?.('/music/silence.flac')).resolves.toBeNull();
  });

  it('fails where the media service could not read the track', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: false,
          status: 500,
          headers: { get: () => null },
          json: () => Promise.resolve({ error: 'broken' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

    await expect(client.measureLoudness?.('/music/broken.flac')).rejects.toThrow();
  });

  it('says a film the media service tried and could not read is unreadable', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: false,
          status: 422,
          headers: { get: () => null },
          json: () => Promise.resolve({ error: 'ffprobe exited with status 1' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

    await expect(client.readKeyframesAhead?.('/media/broken.mkv')).resolves.toBe('unreadable');
  });

  it.each([403, 500])(
    'fails rather than calling a film unreadable where the media service answered %i',
    async (status) => {
      const client = createTranscoderClient({
        baseUrl: 'http://127.0.0.1:8477',
        fetchImpl: () =>
          Promise.resolve({
            ok: false,
            status,
            headers: { get: () => null },
            json: () => Promise.resolve({ error: 'not this file' }),
            arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
          }),
      });

      await expect(client.readKeyframesAhead?.('/media/fine.mkv')).rejects.toThrow();
    },
  );

  it('says what became of a film whose keyframes were asked for', async () => {
    const calls: string[] = [];
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: (url) => {
        calls.push(String(url));

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ state: 'later' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await expect(client.readKeyframesAhead?.('/media/film.mkv', 'job-1')).resolves.toBe('later');
    expect(calls).toEqual(['http://127.0.0.1:8477/keyframes']);
  });

  it('addresses requests to the base url over http', async () => {
    const calls: string[] = [];

    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: (url) => {
        calls.push(url);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ status: 'ok' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await client.isReachable();

    expect(calls[0]).toBe('http://127.0.0.1:8477/health');
  });

  it('uses a placeholder origin for socket requests, since a socket has none', async () => {
    const calls: string[] = [];

    const client = createTranscoderClient({
      baseUrl: 'unix:/run/valence-transcoder.sock',
      fetchImpl: (url) => {
        calls.push(url);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ status: 'ok' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await client.isReachable();

    expect(calls[0]).toBe('http://transcoder.local/health');
    expect(calls[0]).not.toContain('unix:');
  });

  it('presents its secret on every request and every stream, where one is set', async () => {
    const sent: (Record<string, string> | undefined)[] = [];
    const secret = 'a'.repeat(32);

    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      secret,
      fetchImpl: (_url, init) => {
        sent.push(init?.headers);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ status: 'ok' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
      streamFetchImpl: (_url, init) => {
        sent.push(init?.headers);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'video/mp2t' },
          body: new Blob([new Uint8Array(8)]).stream(),
        });
      },
    });

    await client.isReachable();
    await client.readSessionFile('session-1', 'segment-0.ts');

    expect(sent).toHaveLength(2);
    expect(sent).toEqual([
      { authorization: `Bearer ${secret}` },
      expect.objectContaining({ authorization: `Bearer ${secret}` }),
    ]);
  });

  it('sends no authorization where no secret is set', async () => {
    const sent: (Record<string, string> | undefined)[] = [];

    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: (_url, init) => {
        sent.push(init?.headers);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () => Promise.resolve({ status: 'ok' }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      },
    });

    await client.isReachable();

    expect(sent).toEqual([undefined]);
  });

  it('reports an unreachable service rather than throwing', async () => {
    const client = createTranscoderClient({
      baseUrl: 'unix:/run/valence-transcoder.sock',
      fetchImpl: () => Promise.reject(new Error('ENOENT')),
    });

    await expect(client.isReachable()).resolves.toBe(false);
  });

  it('carries every audio stream detail through, rather than dropping what it forgot to declare', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () =>
            Promise.resolve({
              container: 'mkv',
              durationSeconds: 1200,
              bitrateKbps: 4000,
              video: null,
              subtitleStreams: [],
              chapters: [],
              audioStreams: [
                {
                  index: 3,
                  codec: 'aac',
                  channels: 2,
                  language: null,
                  title: "Director's Commentary",
                  isDefault: true,
                  isAtmos: false,
                },
              ],
            }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

    const probe = await client.probe('/media/film.mkv');

    expect(probe.audioStreams[0]).toMatchObject({
      title: "Director's Commentary",
      isDefault: true,
    });
  });

  it('reads a probe from an older service that says nothing about titles', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      fetchImpl: () =>
        Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: () =>
            Promise.resolve({
              container: 'mkv',
              durationSeconds: 1200,
              bitrateKbps: 4000,
              video: null,
              subtitleStreams: [],
              chapters: [],
              audioStreams: [
                { index: 1, codec: 'aac', channels: 2, language: 'eng', isAtmos: false },
              ],
            }),
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        }),
    });

    const probe = await client.probe('/media/film.mkv');

    expect(probe.audioStreams[0]).toMatchObject({ title: null, isDefault: false });
  });
});

/**
 * A media service that answers whatever the test says it does, and records what it was asked.
 */
const scripted = (
  answer: Partial<{
    ok: boolean;
    status: number;
    body: JsonValue;
    bytes: ArrayBuffer;
    headers: Record<string, string>;
  }> = {},
) => {
  const asked: { url: string; init?: { method?: string; body?: string } }[] = [];

  const client = createTranscoderClient({
    baseUrl: 'http://127.0.0.1:8477',
    fetchImpl: (url, init) => {
      asked.push({ url, ...(init === undefined ? {} : { init }) });

      return Promise.resolve({
        ok: answer.ok ?? true,
        status: answer.status ?? 200,
        headers: { get: (name: string) => answer.headers?.[name] ?? null },
        json: () => Promise.resolve(answer.body ?? {}),
        arrayBuffer: () => Promise.resolve(answer.bytes ?? new ArrayBuffer(8)),
      });
    },
    streamFetchImpl: (url, init) => {
      asked.push({ url, ...(init === undefined ? {} : { init }) });

      return Promise.resolve({
        ok: answer.ok ?? true,
        status: answer.status ?? 200,
        headers: { get: (name: string) => answer.headers?.[name] ?? null },
        body: (answer.ok ?? true) ? new Blob([new Uint8Array(8)]).stream() : null,
      });
    },
  });

  return { client, asked };
};

describe('every question the client asks the media service', () => {
  it('asks where the cast appears', async () => {
    const sightings = [{ personId: '7', seconds: 12, likeness: 0.61 }];
    const { client, asked } = scripted({ body: { pictures: 900, sightings } });
    const request = {
      inputPath: '/media/a.mkv',
      everySeconds: 4,
      people: [{ id: '7', photo: 'aGk=' }],
    };

    await expect(client.findFaces?.(request)).resolves.toEqual(sightings);
    expect(asked[0]?.url).toBe('http://127.0.0.1:8477/faces');
    expect(JSON.parse(asked[0]?.init?.body ?? '')).toEqual(request);
  });

  it('asks which songs play, and when', async () => {
    const heard = [{ songId: 'one', startSeconds: 60, endSeconds: 90, landmarks: 80 }];
    const { client, asked } = scripted({ body: { heard } });
    const request = { inputPath: '/media/a.mkv', songs: [{ id: 'one', path: '/music/a.flac' }] };

    await expect(client.findSongs?.(request)).resolves.toEqual(heard);
    expect(asked[0]?.url).toBe('http://127.0.0.1:8477/songs');
    expect(JSON.parse(asked[0]?.init?.body ?? '')).toEqual(request);
  });

  it('starts a session by sending the whole specification', async () => {
    const { client, asked } = scripted({ body: { id: 'session-1', manifest: 'index.m3u8' } });

    const started = await client.startSession({
      inputPath: '/media/a.mkv',
      startSeconds: 0,
      segmentSeconds: 4,
      hardwareAccel: '',
      video: { kind: 'copy' },
      audio: { kind: 'copy' },
    });

    expect(started.id).toBe('session-1');
    expect(asked[0]?.url).toBe('http://127.0.0.1:8477/sessions');
    expect(asked[0]?.init?.method).toBe('POST');
  });

  it('sends where a session may be placed, and reads the device it went to', async () => {
    const { client, asked } = scripted({
      body: {
        id: 'session-1',
        manifest: 'index.m3u8',
        hardware: { deviceId: 'pci:0000:01:00.0', deviceName: 'RTX 5080', accel: 'nvenc' },
      },
    });
    const placement = {
      devices: [{ id: 'pci:0000:01:00.0', maxStreams: 4 }],
      whenFull: 'software' as const,
    };

    const started = await client.startSession(
      {
        inputPath: '/media/a.mkv',
        startSeconds: 0,
        segmentSeconds: 4,
        hardwareAccel: '',
        video: { kind: 'copy' },
        audio: { kind: 'copy' },
      },
      undefined,
      [],
      placement,
    );

    expect(started.hardware).toEqual({
      deviceId: 'pci:0000:01:00.0',
      deviceName: 'RTX 5080',
      accel: 'nvenc',
    });
    expect(JSON.parse(asked[0]?.init?.body ?? '{}')).toMatchObject({ placement });
  });

  it('sends the pictures offered beside a session apart from the ones started with it', async () => {
    const { client, asked } = scripted({ body: { id: 'session-1', manifest: 'index.m3u8' } });
    const spec = {
      inputPath: '/media/a.mkv',
      startSeconds: 0,
      segmentSeconds: 4,
      hardwareAccel: '',
      video: { kind: 'copy' as const },
      audio: { kind: 'copy' as const },
    };

    await client.startSession(spec, undefined, [], null, [spec]);

    expect(JSON.parse(asked[0]?.init?.body ?? '{}')).toMatchObject({
      deferredVariants: [{ inputPath: '/media/a.mkv' }],
    });
    expect(JSON.parse(asked[0]?.init?.body ?? '{}')).not.toHaveProperty('variants');
  });

  it('leaves placement out of a session where there is none', async () => {
    const { client, asked } = scripted({ body: { id: 'session-1', manifest: 'index.m3u8' } });

    const started = await client.startSession({
      inputPath: '/media/a.mkv',
      startSeconds: 0,
      segmentSeconds: 4,
      hardwareAccel: '',
      video: { kind: 'copy' },
      audio: { kind: 'copy' },
    });

    expect(started.hardware).toBeUndefined();
    expect(JSON.parse(asked[0]?.init?.body ?? '{}')).not.toHaveProperty('placement');
  });

  it('lists the graphics devices the media service found', async () => {
    const { client, asked } = scripted({
      body: {
        devices: [
          {
            id: 'pci:0000:01:00.0',
            name: 'NVIDIA GeForce RTX 5080',
            vendor: 'nvidia',
            accels: ['nvenc'],
            probed: true,
            encoders: ['h264_nvenc'],
            capacity: 8,
            streams: 2,
            busyPercent: 41.5,
          },
        ],
      },
    });

    const devices = await client.listDevices?.();

    expect(asked[0]?.url).toBe('http://127.0.0.1:8477/devices');
    expect(devices?.[0]).toMatchObject({ id: 'pci:0000:01:00.0', capacity: 8, streams: 2 });
  });

  it('reads a maker it does not know as another', async () => {
    const { client } = scripted({
      body: { devices: [{ id: 'a', name: 'A', vendor: 'qualcomm' }] },
    });

    const devices = await client.listDevices?.();

    expect(devices?.[0]?.vendor).toBe('other');
  });

  it('finds no devices on a media service too old to list them', async () => {
    const { client } = scripted({ ok: false, status: 404 });

    await expect(client.listDevices?.()).resolves.toEqual([]);
  });

  it('fails where the media service could not list its devices', async () => {
    const { client } = scripted({ ok: false, status: 500 });

    await expect(client.listDevices?.()).rejects.toThrow();
  });

  it('tells the media service where to place sessions, or that it should stop', async () => {
    const { client, asked } = scripted({ status: 204 });
    const placement = {
      devices: [{ id: 'pci:0000:01:00.0', maxStreams: null }],
      whenFull: 'preferred' as const,
    };

    await client.setPlacement?.(placement);
    await client.setPlacement?.(null);

    expect(asked[0]?.url).toBe('http://127.0.0.1:8477/placement');
    expect(asked[0]?.init?.method).toBe('PUT');
    expect(JSON.parse(asked[0]?.init?.body ?? '{}')).toEqual(placement);
    expect(asked[1]?.init?.body).toBe('null');
  });

  it('says nothing to a media service too old to place sessions', async () => {
    const { client } = scripted({ ok: false, status: 404 });

    await expect(client.setPlacement?.(null)).resolves.toBeUndefined();
  });

  it('fails where the media service refused a placement', async () => {
    const { client } = scripted({ ok: false, status: 400 });

    await expect(client.setPlacement?.(null)).rejects.toThrow();
  });

  it('ends a session, and says whether the service agreed', async () => {
    const { client, asked } = scripted();

    await expect(client.stopSession('session-1')).resolves.toBe(true);
    expect(asked[0]?.init?.method).toBe('DELETE');
  });

  it('reports a session the service would not end', async () => {
    const { client } = scripted({ ok: false, status: 404 });

    await expect(client.stopSession('session-1')).resolves.toBe(false);
  });

  it('says a session is still being watched', async () => {
    const { client, asked } = scripted();

    await expect(client.heartbeatSession('session-1', true)).resolves.toBe(true);
    expect(asked[0]?.url).toContain('/sessions/session-1/heartbeat');
  });

  it('reads a file belonging to a session', async () => {
    const { client } = scripted({ headers: { 'content-type': 'video/mp2t' } });

    const file = await client.readSessionFile('session-1', 'segment-0.ts');

    expect(file).toMatchObject({ contentType: 'video/mp2t' });
  });

  it('hands a segment back as it arrives rather than holding the whole of it', async () => {
    const { client } = scripted({ headers: { 'content-type': 'video/mp2t' } });

    const file = await client.readSessionFile('session-1', 'segment-0.ts');

    expect(file?.body).toBeInstanceOf(ReadableStream);
  });

  it('has nothing for a session file the service does not have', async () => {
    const { client } = scripted({ ok: false, status: 404 });

    await expect(client.readSessionFile('session-1', 'missing.ts')).resolves.toBeNull();
  });

  it('asks for a fingerprint of a stretch of a file', async () => {
    const { client, asked } = scripted({
      body: { hashes: [1, 2, 3], framesPerSecond: 10, startSeconds: 0 },
    });

    const found = await client.fingerprint({
      inputPath: '/media/a.mkv',
      startSeconds: 0,
      durationSeconds: 90,
    });

    expect(found.hashes).toEqual([1, 2, 3]);
    expect(asked[0]?.url).toContain('/fingerprint');
  });

  it('says so when the service will not fingerprint a file', async () => {
    const { client } = scripted({ ok: false, status: 500 });

    await expect(
      client.fingerprint({ inputPath: '/media/a.mkv', startSeconds: 0, durationSeconds: 90 }),
    ).rejects.toThrow('The media service rejected /fingerprint.');
  });

  it('keeps the reason the service gave for refusing, to say beside the file', async () => {
    const { client } = scripted({
      ok: false,
      status: 400,
      body: { error: 'That file has no audio stream.' },
    });

    await expect(
      client.fingerprint({ inputPath: '/media/a.mkv', startSeconds: 0, durationSeconds: 90 }),
    ).rejects.toMatchObject({
      status: 400,
      answer: 'That file has no audio stream.',
      message: 'The media service rejected /fingerprint: That file has no audio stream.',
    });
  });

  it('reads a single frame as bytes rather than as words', async () => {
    const { client, asked } = scripted({ bytes: new ArrayBuffer(16) });

    const frame = await client.readFrame({
      inputPath: '/media/a.mkv',
      atSeconds: 12,
      width: 320,
    });

    expect(frame.byteLength).toBe(16);
    expect(asked[0]?.url).toContain('/frame');
  });

  it('asks for a preview clip', async () => {
    const { client, asked } = scripted({
      body: { id: 'clip-1', url: '/previews/clip-1/clip.mp4', isReady: true },
    });

    await client.requestPreview({
      inputPath: '/media/a.mkv',
      generation: 0,
      quality: 'high',
      wait: true,
    });

    expect(asked[0]?.url).toContain('/previews');
  });

  it('asks for a sheet of thumbnails', async () => {
    const { client, asked } = scripted({
      body: {
        id: 'sheet-1',
        intervalSeconds: 10,
        tileWidth: 160,
        tileHeight: 90,
        columns: 5,
        rows: 5,
        sheets: ['sheet-000.jpg'],
        index: 'index.vtt',
        isReady: true,
      },
    });

    await client.requestTrickplay({
      inputPath: '/media/a.mkv',
      generation: 0,
      intervalSeconds: 10,
      tileWidth: 160,
      columns: 5,
      rows: 5,
    });

    expect(asked[0]?.url).toContain('/trickplay');
  });

  it('reads a thumbnail sheet', async () => {
    const { client } = scripted({ headers: { 'content-type': 'image/jpeg' } });

    await expect(client.readTrickplayFile('sheet-1', 'sheet-000.jpg')).resolves.toMatchObject({
      contentType: 'image/jpeg',
    });
  });

  it('falls back to bytes for a sheet the service does not describe', async () => {
    const { client } = scripted();

    await expect(client.readTrickplayFile('sheet-1', 'sheet-000.jpg')).resolves.toMatchObject({
      contentType: 'application/octet-stream',
    });
  });

  it('has nothing for a sheet that is not there', async () => {
    const { client } = scripted({ ok: false, status: 404 });

    await expect(client.readTrickplayFile('sheet-1', 'sheet-000.jpg')).resolves.toBeNull();
  });

  it('reads a subtitle track as the text inside it', async () => {
    const { client, asked } = scripted({ body: { content: 'WEBVTT\n\n' } });

    await expect(client.readSubtitle({ inputPath: '/a.mkv', streamIndex: 2 })).resolves.toContain(
      'WEBVTT',
    );
    expect(asked[0]?.url).toContain('/subtitles');
  });

  it('asks for the words of a track of pictures, and says where the reading has got to', async () => {
    const { client, asked } = scripted({ body: { state: 'working' } });

    await expect(
      client.readPictureSubtitle?.({ inputPath: '/a.mkv', streamIndex: 4, language: 'eng' }),
    ).resolves.toEqual({ state: 'working' });
    expect(asked[0]?.url).toContain('/subtitles/pictures');
  });

  it('asks for subtitles Whisper wrote, and reads the language they are in', async () => {
    const { client, asked } = scripted({
      body: { state: 'ready', content: 'WEBVTT\n', language: 'en' },
    });

    await expect(
      client.generateSubtitle?.({
        inputPath: '/a.mkv',
        audioStreamIndex: 1,
        model: 'base',
        language: null,
        translate: false,
      }),
    ).resolves.toEqual({ state: 'ready', content: 'WEBVTT\n', language: 'en' });
    expect(asked[0]?.url).toContain('/subtitles/generated');
  });

  it('asks what Whisper hears in a moment of a recording', async () => {
    const { client, asked } = scripted({ body: { text: 'Chapter seven. The Storm.' } });

    await expect(
      client.hearMoment?.({
        inputPath: '/a.m4b',
        startSeconds: 60,
        durationSeconds: 20,
        model: 'base',
        language: null,
      }),
    ).resolves.toBe('Chapter seven. The Storm.');
    expect(asked[0]?.url).toContain('/speech/heard');
  });

  it('reads what the service says about how it is doing', async () => {
    const { client, asked } = scripted({ body: { sessions: 2 } });

    await expect(client.readMonitor()).resolves.toEqual({ sessions: 2 });
    expect(asked[0]?.url).toContain('/monitor');
  });

  it('asks the queue to run a different number at once', async () => {
    const { client, asked } = scripted({ body: {} });

    await client.controlQueue.setConcurrency(3);

    expect(asked[0]?.url).toContain('/queue/concurrency');
    expect(asked[0]?.init?.body).toBe(JSON.stringify({ concurrency: 3 }));
  });

  it('pauses the queue, and resumes it', async () => {
    const { client, asked } = scripted({ body: {} });

    await client.controlQueue.pause();
    await client.controlQueue.resume();

    expect(asked.map((one) => one.url.replace(/^.*\/queue/, '/queue'))).toEqual([
      '/queue/pause',
      '/queue/resume',
    ]);
  });

  it('tells one waiting job to start now, and says whether there was one', async () => {
    const found = scripted({ body: {} });

    await expect(found.client.controlQueue.runNow(7)).resolves.toBe(true);
    expect(found.asked[0]?.url).toContain('/queue/jobs/7/run-now');

    const missing = scripted({ ok: false, status: 404 });

    await expect(missing.client.controlQueue.runNow(7)).resolves.toBe(false);
  });

  it('stops every render one job asked for, and says how many there were', async () => {
    const { client, asked } = scripted({ body: { stopped: 3 } });

    await expect(client.controlQueue.stopJob('job-1')).resolves.toBe(3);
    expect(asked[0]?.url).toContain('/renders/stop');
    expect(asked[0]?.init?.body).toBe(JSON.stringify({ correlationId: 'job-1' }));
  });

  it('raises what the service refused, with the status it refused it with', async () => {
    const { client } = scripted({ ok: false, status: 503 });

    await expect(client.readMonitor()).rejects.toThrow(/rejected/);
  });
});

describe('reclaiming what nothing addresses any more', () => {
  const USE = { count: 3, bytes: 1024 };

  it('sweeps preview clips, keeping what is still wanted', async () => {
    const { client, asked } = scripted({
      body: { removed: 2, freedBytes: 4096, kept: 5, tooNew: 1 },
    });

    await expect(
      client.sweepPreviews([{ inputPath: '/media/a.mkv', generation: 0, quality: 'high' }]),
    ).resolves.toMatchObject({ removed: 2, freedBytes: 4096, kept: 5, tooNew: 1 });

    expect(asked[0]?.url).toContain('/previews/sweep');
    expect(asked[0]?.init?.body).toContain('/media/a.mkv');
  });

  it('sweeps thumbnail sheets the same way', async () => {
    const { client, asked } = scripted({
      body: { removed: 0, freedBytes: 0, kept: 9, tooNew: 0 },
    });

    await expect(client.sweepTrickplay([])).resolves.toMatchObject({ kept: 9 });
    expect(asked[0]?.url).toContain('/trickplay/sweep');
  });

  it('forgets one item’s preview, and says whether there was one', async () => {
    const { client, asked } = scripted({ body: { forgotten: true } });

    await expect(
      client.forgetPreview({ inputPath: '/media/a.mkv', generation: 0, quality: 'high' }),
    ).resolves.toBe(true);

    expect(asked[0]?.url).toContain('/previews/forget');
  });

  it('forgets one item’s thumbnails', async () => {
    const { client } = scripted({ body: { forgotten: false } });

    await expect(
      client.forgetTrickplay({
        inputPath: '/media/a.mkv',
        generation: 0,
        intervalSeconds: 10,
        tileWidth: 160,
        columns: 5,
        rows: 5,
      }),
    ).resolves.toBe(false);
  });

  it('measures what the cache is holding', async () => {
    const { client } = scripted({
      body: { previews: USE, trickplay: USE, sessions: USE, atMs: 1 },
    });

    await expect(client.measureCache()).resolves.toMatchObject({ previews: { count: 3 } });
  });

  it('has no measurement when the service would not give one', async () => {
    const { client } = scripted({ ok: false, status: 503 });

    await expect(client.measureCache()).resolves.toBeNull();
  });

  it('has no measurement when the answer is not one it recognises', async () => {
    const { client } = scripted({ body: { nope: true } });

    await expect(client.measureCache()).resolves.toBeNull();
  });
});

describe('reading a file the media service is still writing', () => {
  const streaming = (options: {
    ok?: boolean;
    status?: number;
    contentType?: string | null;
    body?: ReadableStream | null;
  }) => {
    const asked: { url: string; init?: { headers?: Record<string, string> } }[] = [];

    const streamFetch = vi.fn((url: string, init?: { headers?: Record<string, string> }) => {
      asked.push({ url, ...(init === undefined ? {} : { init }) });

      return Promise.resolve({
        ok: options.ok ?? true,
        status: options.status ?? 200,
        headers: {
          get: (name: string) => (name === 'content-type' ? (options.contentType ?? null) : null),
        },
        body: options.body === undefined ? new ReadableStream() : options.body,
      });
    });

    vi.stubGlobal('fetch', streamFetch);

    return { asked };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const client = () => createTranscoderClient({ baseUrl: 'http://127.0.0.1:8477' });

  it('asks for only the stretch a player wanted', async () => {
    const { asked } = streaming({ contentType: 'video/mp4' });

    await client().readFile('/media/Arrival.mkv', 'bytes=0-1023');

    expect(asked[0]?.init?.headers).toMatchObject({ range: 'bytes=0-1023' });
  });

  it('asks for the whole file where no stretch was named', async () => {
    const { asked } = streaming({ contentType: 'video/mp4' });

    await client().readFile('/media/Arrival.mkv', null);

    expect(asked[0]?.init?.headers).toBeUndefined();
  });

  it('carries what the media service said the file is', async () => {
    streaming({ contentType: 'video/mp4' });

    await expect(client().readFile('/media/Arrival.mkv', null)).resolves.toMatchObject({
      contentType: 'video/mp4',
    });
  });

  it('falls back to a sensible type where the media service named none', async () => {
    streaming({ contentType: null });

    await expect(client().readFile('/media/Arrival.mkv', null)).resolves.toMatchObject({
      contentType: 'application/octet-stream',
    });
  });

  it('answers with nothing where the media service refused', async () => {
    streaming({ ok: false, status: 404 });

    await expect(client().readFile('/media/Arrival.mkv', null)).resolves.toBeNull();
  });

  it('answers with nothing where there is no body to read', async () => {
    streaming({ body: null });

    await expect(client().readFile('/media/Arrival.mkv', null)).resolves.toBeNull();
  });

  it('asks for a track at the bitrate a listener wanted', async () => {
    const { asked } = streaming({ contentType: 'audio/mp4' });

    await client().readAudioRendition('/music/Björk/Homogenic/01 Hunter.flac', 160, null);

    expect(asked[0]?.url).toBe(
      `http://127.0.0.1:8477/audio?path=${encodeURIComponent('/music/Björk/Homogenic/01 Hunter.flac')}&kbps=160`,
    );
  });

  it('asks for only the stretch of a track a player wanted', async () => {
    const { asked } = streaming({ contentType: 'audio/mp4' });

    await client().readAudioRendition('/music/Hunter.flac', 96, 'bytes=0-1023');

    expect(asked[0]?.init?.headers).toMatchObject({ range: 'bytes=0-1023' });
  });

  it('asks for the whole track where no stretch was named', async () => {
    const { asked } = streaming({ contentType: 'audio/mp4' });

    await client().readAudioRendition('/music/Hunter.flac', 320, null);
    await client().readAudioRendition('/music/Hunter.flac', 320);

    expect(asked[0]?.init?.headers).toBeUndefined();
    expect(asked[1]?.init?.headers).toBeUndefined();
  });

  it('carries what the media service said the track is', async () => {
    streaming({ contentType: 'audio/mp4', status: 206 });

    await expect(
      client().readAudioRendition('/music/Hunter.flac', 160, 'bytes=0-1'),
    ).resolves.toMatchObject({ contentType: 'audio/mp4', status: 206 });
  });

  it('falls back to the type a rendition always is where the media service named none', async () => {
    streaming({ contentType: null });

    await expect(
      client().readAudioRendition('/music/Hunter.flac', 160, null),
    ).resolves.toMatchObject({ contentType: 'audio/mp4' });
  });

  it('answers with nothing where the media service refused the track', async () => {
    streaming({ ok: false, status: 404 });

    await expect(client().readAudioRendition('/music/Hunter.flac', 160, null)).resolves.toBeNull();
  });

  it('answers with nothing where there is no track to read', async () => {
    streaming({ body: null });

    await expect(client().readAudioRendition('/music/Hunter.flac', 160, null)).resolves.toBeNull();
  });
});

describe('the transcoder monitor socket', () => {
  afterEach(() => {
    socketState.made.length = 0;
  });

  it('hands back the monitor socket once it opens', async () => {
    const opening = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
    }).openMonitorSocket();

    socketState.made[0]?.fire('open', {});

    await expect(opening).resolves.not.toBeNull();
  });

  it('asks for the monitor socket at the ws origin, not http', () => {
    void createTranscoderClient({ baseUrl: 'http://127.0.0.1:8477' }).openMonitorSocket();

    expect(socketState.made[0]?.url).toBe('ws://127.0.0.1:8477/monitor/stream');
  });

  it('answers with nothing where the monitor socket cannot be opened', async () => {
    const opening = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
    }).openMonitorSocket();

    socketState.made[0]?.fire('error', {});

    await expect(opening).resolves.toBeNull();
  });

  it('delivers each message the socket sends', async () => {
    const opening = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
    }).openMonitorSocket();

    socketState.made[0]?.fire('open', {});

    const socket = await opening;
    const received: string[] = [];

    socket?.onMessage((payload) => {
      received.push(payload);
    });
    socketState.made[0]?.fire('message', { data: '{"queued":1}' });

    expect(received).toStrictEqual(['{"queued":1}']);
  });

  it('tells a caller once the socket closes', async () => {
    const opening = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
    }).openMonitorSocket();

    socketState.made[0]?.fire('open', {});

    const socket = await opening;
    let closed = false;

    socket?.onClose(() => {
      closed = true;
    });
    socketState.made[0]?.fire('close', {});

    expect(closed).toBe(true);
  });

  it('opens the monitor socket over the socket dispatcher for a unix address', () => {
    void createTranscoderClient({
      baseUrl: 'unix:/run/valence-transcoder.sock',
    }).openMonitorSocket();

    expect(socketState.made[0]?.url).toBe('ws://transcoder.local/monitor/stream');
    expect(socketState.made[0]?.dispatcher).toBeDefined();
  });
});

describe('locating a session file', () => {
  it('reads where a session file is, where the media service says so', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      streamFetchImpl: () =>
        Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          body: new Blob([
            JSON.stringify({ files: ['/t/segment_1.m4s'], contentType: 'video/mp4' }),
          ]).stream(),
        }),
    });

    expect(await client.locateSessionFile?.('session-1', 'segment_1.m4s')).toEqual({
      kind: 'located',
      files: ['/t/segment_1.m4s'],
      contentType: 'video/mp4',
    });
  });

  it('keeps the bytes an older media service sends in place of where they are', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      streamFetchImpl: () =>
        Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: (name: string) => (name === 'content-type' ? 'video/mp4' : null) },
          body: new Blob([new Uint8Array(8)]).stream(),
        }),
    });

    expect((await client.locateSessionFile?.('session-1', 'segment_1.m4s'))?.kind).toBe('bytes');
  });

  it('asks with locate=true, which the media service reads as asking where', async () => {
    const asked: string[] = [];
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      streamFetchImpl: (url) => {
        asked.push(url);

        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          body: new Blob([
            JSON.stringify({ files: ['/t/a.m4s'], contentType: 'video/mp4' }),
          ]).stream(),
        });
      },
    });

    await client.locateSessionFile?.('session-1', 'index.m3u8');

    expect(asked[0]).toBe('http://127.0.0.1:8477/sessions/session-1/index.m3u8?locate=true');
  });

  it('says a file cannot be located where the media service refuses the question', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      streamFetchImpl: () =>
        Promise.resolve({
          ok: false,
          status: 400,
          headers: { get: () => 'text/plain' },
          body: new Blob(['Failed to deserialize query string']).stream(),
        }),
    });

    expect(await client.locateSessionFile?.('session-1', 'index.m3u8')).toEqual({
      kind: 'unlocatable',
    });
  });

  it('says nothing is there where the media service has no such session or segment yet', async () => {
    const client = createTranscoderClient({
      baseUrl: 'http://127.0.0.1:8477',
      streamFetchImpl: () =>
        Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, body: null }),
    });

    expect(await client.locateSessionFile?.('session-1', 'index.m3u8')).toBeNull();
  });
});
