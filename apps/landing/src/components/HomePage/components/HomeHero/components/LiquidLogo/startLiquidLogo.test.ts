import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type * as ThreeModule from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startLiquidLogo } from './startLiquidLogo';
import type { LiquidLogoLook } from './LiquidLogo.types';

const LOGO_SVG = readFileSync(
  join(import.meta.dirname, '..', '..', '..', '..', '..', '..', '..', 'public', 'valence-logo.svg'),
  'utf8',
);

const { mockState } = vi.hoisted(() => {
  const sizeCalls: { width: number; height: number }[] = [];

  return {
    mockState: {
      hasContext: true,
      renderCount: 0,
      disposeCount: 0,
      sizeCalls,
      cubeUpdates: 0,
    },
  };
});

vi.mock('three', async () => {
  const actual = await vi.importActual<typeof ThreeModule>('three');

  class FakeCubeCamera {
    update() {
      mockState.cubeUpdates += 1;
    }
  }

  class FakeWebGLRenderer {
    toneMapping = actual.NoToneMapping;

    toneMappingExposure = 1;

    outputColorSpace = actual.SRGBColorSpace;

    constructor() {
      if (!mockState.hasContext) {
        throw new Error('WebGL unavailable');
      }
    }

    setPixelRatio() {
      return undefined;
    }

    setSize(width: number, height: number) {
      mockState.sizeCalls.push({ width, height });
    }

    render() {
      mockState.renderCount += 1;
    }

    dispose() {
      mockState.disposeCount += 1;
    }
  }

  return { ...actual, CubeCamera: FakeCubeCamera, WebGLRenderer: FakeWebGLRenderer };
});

afterEach(() => {
  vi.restoreAllMocks();
  mockState.hasContext = true;
  mockState.renderCount = 0;
  mockState.disposeCount = 0;
  mockState.sizeCalls = [];
  mockState.cubeUpdates = 0;
});

const mountBox = (width = 320, height = 320) => {
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');

  Object.defineProperty(container, 'clientWidth', { value: width, configurable: true });
  Object.defineProperty(container, 'clientHeight', { value: height, configurable: true });
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, width, height));
  container.append(canvas);

  return { container, canvas };
};

describe('startLiquidLogo', () => {
  it('returns null quietly when WebGL context is unavailable', () => {
    mockState.hasContext = false;
    const { container, canvas } = mountBox();
    const handle = startLiquidLogo(container, canvas, () => ({
      src: '/valence-logo.svg',
      theme: 'dark',
      isStill: false,
    }));

    expect(handle).toBeNull();
    expect(mockState.disposeCount).toBe(0);
  });

  it('fetches the logo SVG, renders frames, reacts to theme/motion/pointer, and disposes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(LOGO_SVG, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } }),
    );

    const rafCallbacks: FrameRequestCallback[] = [];

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      rafCallbacks.push(callback);

      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const { container, canvas } = mountBox(360, 360);
    const look: LiquidLogoLook = { src: '/valence-logo.svg', theme: 'dark', isStill: false };
    const handle = startLiquidLogo(container, canvas, () => look);

    expect(handle).not.toBeNull();
    expect(mockState.sizeCalls).toEqual([{ width: 360, height: 360 }]);
    expect(mockState.cubeUpdates).toBe(1);

    await vi.waitFor(() => {
      expect(mockState.renderCount).toBeGreaterThanOrEqual(1);
    });

    const firstFrame = rafCallbacks.shift();

    firstFrame?.(16);
    const secondFrame = rafCallbacks.shift();

    secondFrame?.(32);

    container.dispatchEvent(new Event('pointermove'));
    container.dispatchEvent(new Event('pointerleave'));

    look.theme = 'light';
    handle?.wake();
    expect(mockState.cubeUpdates).toBe(2);

    look.isStill = true;
    handle?.wake();

    const rendersBeforeStop = mockState.renderCount;

    handle?.stop();
    expect(mockState.disposeCount).toBe(1);

    handle?.wake();
    expect(mockState.renderCount).toBe(rendersBeforeStop);
  });
});
