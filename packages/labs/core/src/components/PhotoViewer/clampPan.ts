import type { Size, Zoom } from "@ValenceLabs/core/components/PhotoViewer/PhotoViewer.types";

/** Keeps a zoomed photo from being dragged further than its own edges, and centred along any side it doesn't fill. */
const clampPan = ({ scale, x, y }: Zoom, picture: Size, stage: Size): Zoom => {
  const across = Math.max((picture.width * scale - stage.width) / 2, 0);
  const down = Math.max((picture.height * scale - stage.height) / 2, 0);
  return {
    scale,
    x: Math.min(Math.max(x, -across), across),
    y: Math.min(Math.max(y, -down), down),
  };
};

export { clampPan };
