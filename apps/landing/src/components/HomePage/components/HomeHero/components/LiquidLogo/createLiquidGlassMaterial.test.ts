import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createLiquidGlassMaterial } from './createLiquidGlassMaterial';

describe('createLiquidGlassMaterial', () => {
  it('configures solid front-face liquid glass with depth writes and theme-tuned alpha', () => {
    const texture = new THREE.CubeTexture();
    const darkGlass = createLiquidGlassMaterial(texture, 'dark');
    const lightGlass = createLiquidGlassMaterial(texture, 'light');

    expect(darkGlass.transparent).toBe(true);
    expect(darkGlass.depthWrite).toBe(true);
    expect(darkGlass.side).toBe(THREE.FrontSide);
    expect(darkGlass.uniforms['uBaseAlpha']?.value).toBeCloseTo(0.9, 4);
    expect(lightGlass.uniforms['uBaseAlpha']?.value).toBeCloseTo(0.94, 4);

    darkGlass.dispose();
    lightGlass.dispose();
    texture.dispose();
  });
});
