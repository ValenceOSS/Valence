import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NumberField } from './NumberField';

describe('NumberField', () => {
  it('steps its number up and down within its bounds', async () => {
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Streams"
        min={1}
        max={3}
        defaultValue={2}
        lessLabel="Fewer"
        moreLabel="More"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole('button', { name: 'More' })).toBeDisabled();
  });

  it('offers ready values', async () => {
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Streams"
        min={1}
        max={10}
        defaultValue={2}
        presets={[{ label: 'Five', value: 5 }]}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole('group', { name: 'Ready values for streams' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Five' }));
    expect(onValueChange).toHaveBeenLastCalledWith(5);
  });
});
