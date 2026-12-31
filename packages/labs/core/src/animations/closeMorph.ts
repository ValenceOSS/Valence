import { closeWith } from "@ValenceLabs/core/animations/closeWith";
import { growFrames } from "@ValenceLabs/core/animations/growFrames";

/** Shrinks a popup back into the trigger that opened it. */
const closeMorph = (el: HTMLElement, trigger: HTMLElement) =>
  closeWith(el, () => growFrames(el, trigger));

export { closeMorph };
