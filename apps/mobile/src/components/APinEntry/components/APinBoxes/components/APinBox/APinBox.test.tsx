import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { z } from 'zod';
import { APinBox } from './APinBox';

const SHOWS = { at: 0, isLit: false, isWrong: false, isAccepted: false, isStill: false };

const DotSchema = z.object({ width: z.literal(12) });

/**
 * The dot drawn inside the box.
 *
 * @returns The dot.
 */
const theDot = () => {
  const [dot] =
    screen.root?.queryAll(
      (node) => DotSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
    ) ?? [];

  if (dot === undefined) {
    throw new Error('There is no dot in the box.');
  }

  return dot;
};

describe('APinBox', () => {
  it('draws a box a digit fits in', async () => {
    await render(<APinBox {...SHOWS} isFilled={false} />);

    expect(screen.root).toHaveStyle({ width: 56, height: 64 });
  });

  it('draws a narrower box for a row of more boxes than a PIN has', async () => {
    await render(<APinBox {...SHOWS} isFilled={false} isNarrow />);

    expect(screen.root).toHaveStyle({ width: 44, height: 56 });
  });

  it('shows a dot once its digit is typed', async () => {
    await render(<APinBox {...SHOWS} isFilled />);

    expect(theDot()).toHaveStyle({ opacity: 1, transform: [{ scale: 1 }] });
  });

  it('keeps its dot small and hidden until its digit is typed', async () => {
    await render(<APinBox {...SHOWS} isFilled={false} />);

    expect(theDot()).toHaveStyle({ opacity: 0, transform: [{ scale: 0.4 }] });
  });

  it('fades its dot without growing it for somebody who asked for less motion', async () => {
    await render(<APinBox {...SHOWS} isFilled={false} isStill />);

    expect(theDot()).toHaveStyle({ opacity: 0, transform: [{ scale: 1 }] });
  });

  it('shows the digit itself for a code that is not kept secret', async () => {
    await render(<APinBox {...SHOWS} isFilled digit="4" />);

    expect(screen.getByText('4')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APinBox.displayName).toBe('APinBox');
  });
});
