import type { AnimatedRef } from "react-native-reanimated";
import type { ARectOnScreen } from "@ValenceMobile/carrying/makeTheCarried.types";

/**
 * Where a view is on screen, from the top left of the layer things are carried in, read at once
 * rather than a frame later, or nothing where it cannot be.
 *
 * @param view - The view.
 * @param layer - The layer.
 * @returns Where the view is.
 */
const whereIs = (view: AnimatedRef, layer: AnimatedRef | null): ARectOnScreen | null => {
  const box = view.current?.getBoundingClientRect();
  const origin = layer?.current?.getBoundingClientRect();

  if (box === undefined || origin === undefined || box.width === 0 || box.height === 0) {
    return null;
  }

  return { x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height };
};

export { whereIs };
