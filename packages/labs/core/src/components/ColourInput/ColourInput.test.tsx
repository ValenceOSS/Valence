import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ColourInput } from './ColourInput';

describe('ColourInput', () => {
  it('takes a colour typed as hex', async () => {
    const onValueChange = vi.fn();
    render(
      <ColourInput aria-label="Accent" defaultValue="#000000" onValueChange={onValueChange} />,
    );
    const field = screen.getByRole('textbox', { name: 'Accent' });
    await userEvent.clear(field);
    await userEvent.type(field, '#ff0000{enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('#ff0000');
  });

  it('opens a picker from its swatch', async () => {
    render(<ColourInput aria-label="Accent" defaultValue="#336699" presets={['#ff0000']} />);
    await userEvent.click(screen.getByRole('button', { name: /Choose a colour/u }));
    expect(await screen.findByRole('slider', { name: 'Hue' })).toBeInTheDocument();
  });
});
