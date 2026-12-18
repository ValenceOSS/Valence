import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Slider } from './Slider';

describe('Slider', () => {
  it('moves with the arrow keys', async () => {
    const onValueChange = vi.fn();
    render(
      <Slider aria-label="Volume" max={100} defaultValue={50} onValueChange={onValueChange} />,
    );
    screen.getByRole('slider', { name: 'Volume' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith(51);
  });

  it('gives each end of a range its own name', () => {
    render(
      <Slider
        range
        aria-label="Years"
        max={2026}
        min={1900}
        defaultValue={[1990, 2000]}
        handleLabels={['From', 'To']}
      />,
    );
    expect(screen.getByRole('slider', { name: 'From' })).toHaveAttribute('aria-valuenow', '1990');
    expect(screen.getByRole('slider', { name: 'To' })).toHaveAttribute('aria-valuenow', '2000');
  });
});
