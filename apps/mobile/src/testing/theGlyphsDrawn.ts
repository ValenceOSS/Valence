import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

const AN_OUTLINE = /"d":"([^"]+)"/gu;

/**
 * Draws something on its own and reads the outline of every glyph in it, so a test can tell which
 * icon was drawn without knowing how the icon set draws one.
 *
 * @param drawing - What to draw.
 * @returns The outline of each path drawn, in order.
 */
const theGlyphsDrawn = async (drawing: ReactElement): Promise<string[]> => {
  const drawn = await render(drawing);
  const outlines = [...JSON.stringify(drawn.toJSON()).matchAll(AN_OUTLINE)].map(
    ([, outline]) => outline ?? '',
  );

  await drawn.unmount();

  return outlines;
};

export { theGlyphsDrawn };
