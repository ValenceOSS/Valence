import { describe, expect, it } from 'vitest';
import { detectEngineSupport } from '@ValenceClient/playback/detectEngineSupport';
import type { EnginesBrowser } from '@ValenceClient/playback/EnginesBrowser';

/**
 * A browser with WebGPU and WebCodecs, answering as told.
 *
 * @param overrides - What it answers differently.
 * @returns The browser.
 */
const aBrowser = (overrides: Partial<EnginesBrowser> = {}): EnginesBrowser => ({
  isSecureContext: true,
  hasGpu: () => Promise.resolve(true),
  canDecodeVideo: ({ codec }) => Promise.resolve(/^(avc1|hvc1\.1|av01\.0\.13M\.08)/.test(codec)),
  canDecodeAudio: ({ codec }) => Promise.resolve(codec === 'vorbis'),
  canEncodeAudio: () => Promise.resolve(true),
  canStream: (mimeType) => /mp4a|opus/.test(mimeType),
  checkToneMapping: () => Promise.resolve({ outcome: 'trusted' }),
  hasDecoders: () => Promise.resolve(false),
  canRunWebAssembly: () => true,
  ...overrides,
});

describe('detectEngineSupport', () => {
  it('claims the pictures the element decodes once repackaged, and HEVC it can tone map', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canDecodeVideo: ({ codec }) => Promise.resolve(codec.startsWith('hvc1')),
        canStream: (mimeType) => /mp4a|opus|hvc1\.2|avc1/.test(mimeType),
      }),
    );

    expect(support.remuxVideoCodecs).toEqual(['h264']);
    expect(support.remuxTenBitVideoCodecs).toEqual(['hevc']);
    expect(support.toneMappedCodecs).toEqual(['hevc']);
  });

  it('repackages no HEVC for a browser that resumes it only from an IDR keyframe', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canDecodeVideo: ({ codec }) => Promise.resolve(codec.startsWith('hvc1')),
        canStream: (mimeType) => /mp4a|opus|hvc1|avc1/.test(mimeType),
        needsIdrKeyframes: true,
      }),
    );

    expect(support.remuxVideoCodecs).toEqual(['h264']);
    expect(support.remuxTenBitVideoCodecs).toEqual([]);
    expect(support.videoCodecs).toContain('hevc');
  });

  it('repackages HEVC for every other browser that streams it', async () => {
    const support = await detectEngineSupport(
      aBrowser({ canStream: (mimeType) => /mp4a|opus|hvc1|avc1/.test(mimeType) }),
    );

    expect(support.remuxVideoCodecs).toContain('hevc');
    expect(support.remuxTenBitVideoCodecs).toContain('hevc');
  });

  it('leaves HDR alone where the browser does not hand the signal over untouched', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canDecodeVideo: ({ codec }) => Promise.resolve(codec.startsWith('hvc1')),
        checkToneMapping: () => Promise.resolve({ outcome: 'changed', grey: 97 }),
      }),
    );

    expect(support.videoCodecs).toContain('hevc');
    expect(support.toneMappedCodecs).toEqual([]);
  });

  it('keeps how each 10-bit codec’s check went, so the player can say why it was not used', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canDecodeVideo: ({ codec }) => Promise.resolve(codec.startsWith('hvc1')),
        checkToneMapping: () => Promise.resolve({ outcome: 'changed', grey: 97 }),
      }),
    );

    expect(support.toneMappingChecks).toEqual({
      hevc: { outcome: 'changed', grey: 97 },
      av1: { outcome: 'notDecodable' },
      vp9: { outcome: 'notDecodable' },
    });
  });

  it('keeps what a check threw as the reason it failed', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canDecodeVideo: ({ codec }) => Promise.resolve(codec.startsWith('hvc1')),
        checkToneMapping: () => Promise.reject(new Error('device lost')),
      }),
    );

    expect(support.toneMappingChecks.hevc).toEqual({ outcome: 'failed', reason: 'device lost' });
    expect(support.toneMappedCodecs).toEqual([]);
  });

  it('claims TrueHD and MPEG-2 where Valence’s own decoders load and the element takes FLAC', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        hasDecoders: () => Promise.resolve(true),
        canStream: (mimeType) => /mp4a|opus|flac/.test(mimeType),
      }),
    );

    expect(support.audioCodecs).toContain('truehd');
    expect(support.videoCodecs).toContain('mpeg2');
  });

  it('leaves TrueHD to the server where the element cannot take FLAC to hand it on in', async () => {
    const support = await detectEngineSupport(
      aBrowser({ hasDecoders: () => Promise.resolve(true) }),
    );

    expect(support.audioCodecs).not.toContain('truehd');
    expect(support.videoCodecs).toContain('mpeg2');
  });

  it('leaves Dolby, DTS, TrueHD and MPEG-2 to the server where the page may not compile WebAssembly', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canRunWebAssembly: () => false,
        hasDecoders: () => Promise.resolve(true),
        canStream: (mimeType) => /mp4a|opus|flac/.test(mimeType),
      }),
    );

    expect(support.audioCodecs).not.toContain('dts');
    expect(support.audioCodecs).not.toContain('ac3');
    expect(support.audioCodecs).not.toContain('truehd');
    expect(support.audioCodecs).toContain('pcm');
    expect(support.videoCodecs).not.toContain('mpeg2');
  });

  it('claims the pictures WebCodecs decodes and the sounds the element takes or the page decodes', async () => {
    expect(await detectEngineSupport(aBrowser())).toEqual({
      videoCodecs: ['h264', 'hevc', 'av1'],
      tenBitVideoCodecs: [],
      remuxVideoCodecs: [],
      remuxTenBitVideoCodecs: [],
      toneMappedCodecs: [],
      toneMappingChecks: {
        hevc: { outcome: 'notDecodable' },
        av1: { outcome: 'notDecodable' },
        vp9: { outcome: 'notDecodable' },
      },
      audioCodecs: ['aac', 'opus', 'vorbis', 'ac3', 'eac3', 'dts', 'pcm'],
    });
  });

  it('claims only the sounds the element takes as they are where nothing can encode Opus', async () => {
    const support = await detectEngineSupport(aBrowser({ canEncodeAudio: null }));

    expect(support.audioCodecs).toEqual(['aac', 'opus']);
  });

  it('claims nothing on a page that is not secure', async () => {
    const support = await detectEngineSupport(aBrowser({ isSecureContext: false }));

    expect(support.videoCodecs).toEqual([]);
  });

  it('still repackages what the element decodes without a GPU to draw with', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        hasGpu: () => Promise.resolve(false),
        canStream: (mimeType) => /mp4a|opus|avc1/.test(mimeType),
        hasDecoders: () => Promise.resolve(true),
      }),
    );

    expect(support.videoCodecs).toEqual([]);
    expect(support.tenBitVideoCodecs).toEqual([]);
    expect(support.toneMappedCodecs).toEqual([]);
    expect(support.remuxVideoCodecs).toEqual(['h264']);
    expect(support.audioCodecs).toContain('aac');
  });

  it('still repackages what the element decodes without WebCodecs to decode with', async () => {
    const support = await detectEngineSupport(
      aBrowser({ canDecodeVideo: null, canStream: (mimeType) => /mp4a|opus|avc1/.test(mimeType) }),
    );

    expect(support.videoCodecs).toEqual([]);
    expect(support.remuxVideoCodecs).toEqual(['h264']);
  });

  it('claims nothing without Media Source Extensions to hand anything to', async () => {
    const support = await detectEngineSupport(aBrowser({ canStream: null }));

    expect(support.videoCodecs).toEqual([]);
    expect(support.remuxVideoCodecs).toEqual([]);
  });

  it('counts a decoder that throws as one that cannot decode', async () => {
    const support = await detectEngineSupport(
      aBrowser({
        canDecodeVideo: ({ codec }) =>
          codec === 'vp8'
            ? Promise.reject(new Error('no'))
            : Promise.resolve(codec === 'avc1.640033'),
      }),
    );

    expect(support.videoCodecs).toEqual(['h264']);
  });

  it('claims nothing where no sound could reach the element', async () => {
    const support = await detectEngineSupport(aBrowser({ canStream: () => false }));

    expect(support.audioCodecs).toEqual([]);
  });
});
