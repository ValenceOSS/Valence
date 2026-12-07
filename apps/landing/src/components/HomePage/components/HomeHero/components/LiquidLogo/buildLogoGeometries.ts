import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const DEFAULT_TARGET_WIDTH = 2.4;

const EXTRUDE_OPTIONS: THREE.ExtrudeGeometryOptions = {
  depth: 42,
  bevelEnabled: true,
  bevelThickness: 6.5,
  bevelSize: 2.6,
  bevelOffset: 0,
  bevelSegments: 14,
  curveSegments: 36,
  steps: 1,
};

/**
 * Turns the SVG mark's paths into centered, beveled 3D geometries ready for glass shading, keeping
 * the mark upright and preserving outward triangle winding.
 *
 * @param svgText - Raw SVG markup containing the logo paths.
 * @param targetWidth - World-space width the assembled mark spans after scaling.
 * @returns One extruded geometry per layer of the logo.
 */
const buildLogoGeometries = (
  svgText: string,
  targetWidth = DEFAULT_TARGET_WIDTH,
): THREE.ExtrudeGeometry[] => {
  const loader = new SVGLoader();
  const { paths } = loader.parse(svgText);
  const geometries: THREE.ExtrudeGeometry[] = [];

  for (const path of paths) {
    const shapes = path.toShapes();

    for (const shape of shapes) {
      const geometry = new THREE.ExtrudeGeometry(shape, EXTRUDE_OPTIONS);

      geometry.rotateX(Math.PI);
      geometries.push(geometry);
    }
  }

  if (geometries.length === 0) {
    return geometries;
  }

  const bounds = new THREE.Box3();

  for (const geometry of geometries) {
    geometry.computeBoundingBox();

    if (geometry.boundingBox !== null) {
      bounds.union(geometry.boundingBox);
    }
  }

  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const scale = size.x > 0 ? targetWidth / size.x : 1;

  for (const geometry of geometries) {
    geometry.translate(-center.x, -center.y, -center.z);
    geometry.scale(scale, scale, scale);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }

  return geometries;
};

export { buildLogoGeometries };
