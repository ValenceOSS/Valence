import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildGlassEnvironment } from './buildGlassEnvironment';

const { updateSpy } = vi.hoisted(() => ({ updateSpy: vi.fn() }));

vi.mock('three', async () => {
  const actual = await vi.importActual<typeof THREE>('three');

  class FakeCubeCamera {
    update = updateSpy;
  }

  class FakeWebGLRenderer {
    getContext() {
      return {};
    }

    setPixelRatio() {
      return undefined;
    }

    setSize() {
      return undefined;
    }

    render() {
      return undefined;
    }

    dispose() {
      return undefined;
    }
  }

  return { ...actual, CubeCamera: FakeCubeCamera, WebGLRenderer: FakeWebGLRenderer };
});

describe('buildGlassEnvironment', () => {
  it('captures a cubemap texture for both dark and light themes and disposes cleanly', () => {
    const renderer = new THREE.WebGLRenderer();
    const darkEnv = buildGlassEnvironment(renderer, 'dark');
    const lightEnv = buildGlassEnvironment(renderer, 'light');

    expect(updateSpy).toHaveBeenCalledTimes(2);
    expect(darkEnv.texture).toBe(darkEnv.renderTarget.texture);
    expect(lightEnv.texture).toBe(lightEnv.renderTarget.texture);

    const darkDispose = vi.spyOn(darkEnv.renderTarget, 'dispose');

    darkEnv.dispose();
    lightEnv.dispose();

    expect(darkDispose).toHaveBeenCalledOnce();
  });
});
