import type { Zoom } from "@ValenceLabs/core/components/PhotoViewer/PhotoViewer.types";

/** Zooms to a new scale while keeping the point under the pointer, measured from the stage's centre, where it was. */
const zoomTowards = (from: Zoom, scale: number, point: { x: number; y: number }): Zoom => {
  const grows = scale / from.scale;
  return {
    scale,
    x: point.x - (point.x - from.x) * grows,
    y: point.y - (point.y - from.y) * grows,
  };
};

export { zoomTowards };
