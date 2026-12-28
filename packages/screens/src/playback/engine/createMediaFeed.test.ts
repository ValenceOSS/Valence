import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMediaFeed } from '@ValenceScreens/playback/engine/createMediaFeed';
import { BufferSource, Input, Quality } from 'mediabunny';
import type { InputAudioTrack } from 'mediabunny';

type ConversionAsked = { audio?: (candidate: { id: number }) => object };

const init = vi.fn<(options: ConversionAsked) => Promise<object>>();

const targets = vi.hoisted((): WritableStream<{ data: Uint8Array }>[] => []);

vi.mock('mediabunny', () => ({
  AudioSample: class {},
  AudioSampleSource: class {},
  BufferSource: class {},
  canEncodeAudio: (codec: string) => Promise.resolve(codec === 'flac'),
  Input: class {},
  Conversion: { init: (options: ConversionAsked) => init(options) },
  ConversionCanceledError: class extends Error {},
  Mp4OutputFormat: class {},
  Output: class {},
  Quality: class {
    constructor(readonly asked: object) {}
  },
  StreamTarget: class {
    constructor(writable: WritableStream<{ data: Uint8Array }>) {
      targets.push(writable);
    }
  },
}));

vi.mock('@ValenceScreens/playback/engine/registerCodecExtensions', () => ({
  registerCodecExtensions: () => Promise.resolve(),
}));

vi.mock('@ValenceScreens/playback/engine/loadBrowserDecoders', () => ({
  loadBrowserDecoders: () => Promise.resolve(null),
}));

const nothingBuffered: {
  length: number;
  start: (at: number) => number;
  end: (at: number) => number;
} = { length: 0, start: () => 0, end: () => 0 };

/**
 * A Media Source that opens as soon as it is listened to, recording the buffer it was asked for.
 *
 * @param plays - Which sound types the element takes.
 * @returns The class, and the types it was asked for.
 */
const aMediaSource = (plays: (mimeType: string) => boolean) => {
  const asked: string[] = [];
  const ended = { times: 0 };
  const buffer = Object.assign(new EventTarget(), {
    updating: false,
    timestampOffset: -1,
    buffered: nothingBuffered,
    abort: vi.fn(),
    remove(this: EventTarget) {
      queueMicrotask(() => this.dispatchEvent(new Event('updateend')));
    },
  });

  return {
    asked,
    buffer,
    ended,
    MediaSource: class extends EventTarget {
      static isTypeSupported = plays;
      readyState = 'open';
      duration = 0;
      endOfStream() {
        ended.times += 1;
      }
      override addEventListener(name: string, listener: EventListener) {
        super.addEventListener(name, listener);
        queueMicrotask(() => this.dispatchEvent(new Event(name)));
      }
      addSourceBuffer(mimeType: string) {
        asked.push(mimeType);

        return buffer;
      }
    },
  };
};

/**
 * A sound track of one codec.
 *
 * @param codec - Its codec string.
 * @returns The track.
 */
const aTrack = (
  codec: string,
): Pick<InputAudioTrack, 'id' | 'codec' | 'getCodecParameterString' | 'getNumberOfChannels'> => ({
  id: 2,
  codec: null,
  getCodecParameterString: () => Promise.resolve(codec),
  getNumberOfChannels: () => Promise.resolve(2),
});

/**
 * An opened file, which the mocked conversion never reads.
 *
 * @returns The file.
 */
const anInput = (): Input =>
  new Input({ source: new BufferSource(new ArrayBuffer(0)), formats: [] });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  init.mockReset();
  targets.length = 0;
});

describe('createMediaFeed', () => {
  it('copies the picture alongside the sound where it is given one', async () => {
    const source = aMediaSource(() => true);

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:film', revokeObjectURL: vi.fn() });

    await createMediaFeed({
      element: document.createElement('video'),
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      picture: { id: 1, getCodecParameterString: () => Promise.resolve('hvc1.2.4.L153.B0') },
      onFault: vi.fn(),
    });

    expect(source.asked).toEqual(['video/mp4; codecs="hvc1.2.4.L153.B0, mp4a.40.2"']);
  });

  it('hands the element the track as it is where the element plays it, placed at the start', async () => {
    const source = aMediaSource((mimeType) => mimeType.includes('mp4a'));

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:sound', revokeObjectURL: vi.fn() });
    init.mockResolvedValue({ isValid: true, execute: () => Promise.resolve(), cancel: vi.fn() });

    const element = document.createElement('video');
    const feed = await createMediaFeed({
      element,
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      onFault: vi.fn(),
    });

    await feed.startAt(12);

    expect(source.asked).toEqual(['audio/mp4; codecs="mp4a.40.2"']);
    expect(source.buffer.timestampOffset).toBe(12);
    expect(init).toHaveBeenCalledWith(expect.objectContaining({ trim: { start: 12 } }));
  });

  it('encodes the sound again as Opus where the element does not play it', async () => {
    const source = aMediaSource((mimeType) => mimeType.includes('opus'));

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:sound', revokeObjectURL: vi.fn() });
    init.mockResolvedValue({ isValid: true, execute: () => Promise.resolve(), cancel: vi.fn() });

    const track = aTrack('dtsc');
    const feed = await createMediaFeed({
      element: document.createElement('video'),
      input: anInput(),
      duration: 60,
      track,
      onFault: vi.fn(),
    });

    await feed.startAt(0);

    expect(source.asked).toEqual(['audio/mp4; codecs="opus"']);

    expect(init.mock.calls[0]?.[0].audio?.(track)).toMatchObject({
      codec: 'opus',
      quality: new Quality({ bitrate: 192_000 }),
    });
  });

  it('keeps the sound lossless as FLAC where the element takes FLAC', async () => {
    const source = aMediaSource((mimeType) => mimeType.includes('flac'));

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:sound', revokeObjectURL: vi.fn() });

    await createMediaFeed({
      element: document.createElement('video'),
      input: anInput(),
      duration: 60,
      track: aTrack('dtsc'),
      onFault: vi.fn(),
    });

    expect(source.asked).toEqual(['audio/mp4; codecs="flac"']);
  });

  it('says a fault where the element refuses what it was given', async () => {
    const source = aMediaSource(() => true);
    const onFault = vi.fn();

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:film', revokeObjectURL: vi.fn() });

    const element = document.createElement('video');

    await createMediaFeed({
      element,
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      onFault,
    });
    element.dispatchEvent(new Event('error'));

    expect(onFault).toHaveBeenCalledOnce();
    expect(onFault).toHaveBeenCalledWith({ stage: 'refused', detail: null });
  });

  it('says nothing of the element once the feed has stopped', async () => {
    const source = aMediaSource(() => true);
    const onFault = vi.fn();

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:film', revokeObjectURL: vi.fn() });

    const element = document.createElement('video');
    const feed = await createMediaFeed({
      element,
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      onFault,
    });

    await feed.stop();
    element.dispatchEvent(new Event('error'));

    expect(onFault).not.toHaveBeenCalled();
  });

  it('says a fault rather than ending where the file stopped being readable part of the way in', async () => {
    const source = aMediaSource(() => true);
    const onFault = vi.fn();

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:sound', revokeObjectURL: vi.fn() });
    init.mockResolvedValue({ isValid: true, execute: () => Promise.resolve(), cancel: vi.fn() });
    source.buffer.buffered = { length: 1, start: () => 0, end: () => 12 };

    const feed = await createMediaFeed({
      element: document.createElement('video'),
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      onFault,
    });

    await feed.startAt(0);

    expect(onFault).toHaveBeenCalledOnce();
    expect(onFault).toHaveBeenCalledWith({
      stage: 'repackaging',
      detail: 'The file stopped being readable before its end.',
    });
    expect(source.ended.times).toBe(0);
  });

  it('ends the stream where the file was read to its end', async () => {
    const source = aMediaSource(() => true);
    const onFault = vi.fn();

    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:sound', revokeObjectURL: vi.fn() });
    init.mockResolvedValue({ isValid: true, execute: () => Promise.resolve(), cancel: vi.fn() });
    source.buffer.buffered = { length: 1, start: () => 0, end: () => 59.5 };

    const feed = await createMediaFeed({
      element: document.createElement('video'),
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      onFault,
    });

    await feed.startAt(0);

    expect(onFault).not.toHaveBeenCalled();
    expect(source.ended.times).toBe(1);
  });

  it('waits for the element to move on when its memory is full and nothing has been played', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });

    const source = aMediaSource(() => true);
    const appended = vi.fn();
    const full = { times: 1 };
    const removed = vi.fn();

    Object.assign(source.buffer, {
      buffered: { length: 1, start: () => 0, end: () => 59.5 },
      appendBuffer(this: EventTarget) {
        appended();

        if (full.times > 0) {
          full.times -= 1;

          throw new DOMException('full', 'QuotaExceededError');
        }

        queueMicrotask(() => this.dispatchEvent(new Event('updateend')));
      },
      remove(this: EventTarget) {
        removed();
        queueMicrotask(() => this.dispatchEvent(new Event('updateend')));
      },
    });
    vi.stubGlobal('MediaSource', source.MediaSource);
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:sound', revokeObjectURL: vi.fn() });
    init.mockResolvedValue({
      isValid: true,
      execute: async () => {
        const writer = targets.at(-1)?.getWriter();

        await writer?.write({ data: new Uint8Array(4) });
      },
      cancel: vi.fn(),
    });

    const feed = await createMediaFeed({
      element: document.createElement('video'),
      input: anInput(),
      duration: 60,
      track: aTrack('mp4a.40.2'),
      onFault: vi.fn(),
    });

    const started = feed.startAt(0);

    await vi.advanceTimersByTimeAsync(0);
    expect(appended).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(500);
    await started;

    expect(appended).toHaveBeenCalledTimes(2);
    expect(removed).toHaveBeenCalledTimes(1);
  });
});
