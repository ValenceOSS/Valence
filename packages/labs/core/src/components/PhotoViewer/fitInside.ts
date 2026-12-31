import type { Size } from "@ValenceLabs/core/components/PhotoViewer/PhotoViewer.types";

/** The largest size a photo can be drawn at inside a space while keeping its shape. */
const fitInside = (photo: Size, room: Size): Size => {
  const scale = Math.max(Math.min(room.width / photo.width, room.height / photo.height), 0);
  return { width: Math.round(photo.width * scale), height: Math.round(photo.height * scale) };
};

export { fitInside };
