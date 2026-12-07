import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildLogoGeometries } from './buildLogoGeometries';

const LOGO_SVG = readFileSync(
  join(import.meta.dirname, '..', '..', '..', '..', '..', '..', '..', 'public', 'valence-logo.svg'),
  'utf8',
);

describe('buildLogoGeometries', () => {
  it('builds one centered, scaled 3D layer per path in valence-logo.svg', () => {
    const geometries = buildLogoGeometries(LOGO_SVG);

    expect(geometries).toHaveLength(3);

    const bounds = new THREE.Box3();

    for (const geometry of geometries) {
      expect(geometry.getAttribute('position').count).toBeGreaterThan(0);
      expect(geometry.boundingBox).not.toBeNull();

      if (geometry.boundingBox !== null) {
        bounds.union(geometry.boundingBox);
      }

      geometry.dispose();
    }

    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());

    expect(center.x).toBeCloseTo(0, 3);
    expect(center.y).toBeCloseTo(0, 3);
    expect(center.z).toBeCloseTo(0, 3);
    expect(size.x).toBeCloseTo(2.4, 2);
    expect(size.y).toBeGreaterThan(2);
    expect(size.z).toBeGreaterThan(0.8);
  });

  it('orders the top, middle, and base layers from highest y to lowest y', () => {
    const geometries = buildLogoGeometries(LOGO_SVG);
    const centersY = geometries.map((geometry) => {
      const center = new THREE.Vector3();

      geometry.boundingBox?.getCenter(center);
      geometry.dispose();

      return center.y;
    });

    expect(centersY[0]).toBeGreaterThan(centersY[1] ?? -Infinity);
    expect(centersY[1]).toBeGreaterThan(centersY[2] ?? -Infinity);
  });

  it('returns an empty list when the svg contains no paths', () => {
    const geometries = buildLogoGeometries('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

    expect(geometries).toEqual([]);
  });
});
