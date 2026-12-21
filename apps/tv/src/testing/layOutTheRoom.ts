import { fireEvent } from '@testing-library/react-native';
import type { RenderResult } from '@testing-library/react-native';

const LAID_OUT = { nativeEvent: { layout: { x: 0, y: 0, width: 1920, height: 1080 } } };

/**
 * Lays out every view drawn that wants to know how big it is, as the television does once a screen
 * is drawn and a test renderer never does, so a list that fills the room it is given is drawn.
 *
 * @param drawn - What was rendered.
 */
const layOutTheRoom = async (drawn: RenderResult): Promise<void> => {
  const views = drawn.container.queryAll(
    (node) => node.type === 'View' && typeof node.props.onLayout === 'function',
  );

  for (const view of views) {
    await fireEvent(view, 'layout', LAID_OUT);
  }
};

export { layOutTheRoom };
