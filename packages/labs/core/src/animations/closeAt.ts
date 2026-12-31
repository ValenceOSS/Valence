import { closeWith } from "@ValenceLabs/core/animations/closeWith";
import { pointFrames } from "@ValenceLabs/core/animations/pointFrames";

/** Shrinks a popup back into the point it grew from. */
const closeAt = (el: HTMLElement, x: number, y: number) =>
  closeWith(el, () => pointFrames(el, x, y));

export { closeAt };
