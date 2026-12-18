import type { MouseEvent } from 'react';

/** Whether a click is a plain left click, not one asking for a new tab or window. */
const isPlainClick = (event: MouseEvent<HTMLAnchorElement>): boolean =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey &&
  !event.defaultPrevented;

export { isPlainClick };
