import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DitherSparkline } from './DitherSparkline';

describe('DitherSparkline', () => {
  it('is a picture named by what it shows', () => {
    render(<DitherSparkline label="Processor lately" points={[1, 3, 2]} />);

    expect(screen.getByRole('img', { name: 'Processor lately' })).toBeInTheDocument();
  });

  it('draws a second line when given one', () => {
    render(<DitherSparkline label="Network lately" points={[1, 3, 2]} secondPoints={[2, 1, 2]} />);

    expect(
      screen.getByRole('img', { name: 'Network lately' }).querySelectorAll('path'),
    ).toHaveLength(2);
  });

  it('lets go of the reading pointed at when the pointer leaves', () => {
    const { container } = render(<DitherSparkline label="Processor lately" points={[1, 3, 2]} />);
    const box = container.firstElementChild;

    if (box === null) {
      throw new Error('The sparkline was not drawn.');
    }

    fireEvent.pointerLeave(box);

    expect(container.querySelectorAll('span')).toHaveLength(0);
  });
});
