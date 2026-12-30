import type { ReactNode } from 'react';

/**
 * Draws a column's header or cell by calling its render function, so a column rebuilt on every
 * render keeps what it drew mounted rather than starting it afresh as a new component.
 *
 * @param template - The words, or the function that draws them, the column was given.
 * @param props - What the function is told about the header or cell.
 * @returns What to draw.
 */
const drawnCell = <Props extends object>(
  template: string | ((props: Props) => ReactNode) | undefined,
  props: Props,
): ReactNode => (typeof template === 'function' ? template(props) : (template ?? null));

export { drawnCell };
