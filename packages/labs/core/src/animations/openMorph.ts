import { growFrames } from "@ValenceLabs/core/animations/growFrames";
import { openWith } from "@ValenceLabs/core/animations/openWith";

/** Grows a popup out of the trigger that opened it. */
const openMorph = (el: HTMLElement, trigger: HTMLElement) =>
  openWith(el, () => growFrames(el, trigger));

export { openMorph };
