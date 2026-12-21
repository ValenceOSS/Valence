import { fireEvent, screen } from '@testing-library/react-native';

/**
 * Types digits on the PIN pad drawn on the screen, one key at a time, as somebody would.
 *
 * @param digits - What to type.
 */
const typeOnThePad = async (digits: string): Promise<void> => {
  for (const digit of digits) {
    await fireEvent.press(screen.getByRole('button', { name: digit }));
  }
};

export { typeOnThePad };
