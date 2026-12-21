import { userEvent } from '@testing-library/react-native';
import type { RenderResult } from '@testing-library/react-native';

/**
 * Presses a PIN's digits one after another on the pad of digits drawn, as the remote would.
 *
 * @param drawn - What was rendered, holding the pad.
 * @param digits - The digits to press, in order.
 */
const pressThePin = async (drawn: RenderResult, digits: string): Promise<void> => {
  for (const digit of digits) {
    await userEvent.press(drawn.getByRole('button', { name: digit }));
  }
};

export { pressThePin };
