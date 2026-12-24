import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GradientTile } from './GradientTile';

describe('GradientTile', () => {
  it('offers each end of the gradient its own colour', () => {
    render(<GradientTile from="#111111" to="#eeeeee" onChange={vi.fn()} />);

    expect(screen.getByRole('textbox', { name: 'Top colour' })).toHaveValue('#111111');
    expect(screen.getByRole('textbox', { name: 'Bottom colour' })).toHaveValue('#eeeeee');
  });

  it('hands over both colours when one changes', () => {
    const onChange = vi.fn();

    render(<GradientTile from="#111111" to="#eeeeee" onChange={onChange} />);

    const bottom = screen.getByRole('textbox', { name: 'Bottom colour' });

    fireEvent.change(bottom, { target: { value: '#ff0000' } });
    fireEvent.blur(bottom);

    expect(onChange).toHaveBeenLastCalledWith('#111111', '#ff0000');
  });
});
