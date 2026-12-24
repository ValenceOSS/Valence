import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ColourRail } from './ColourRail';

const OFFERED = [
  'Red',
  'Orange',
  'Yellow',
  'Green',
  'Teal',
  'Blue',
  'Purple',
  'Violet',
  'Pink',
] as const;

describe('ColourRail', () => {
  it('names what it chooses', () => {
    render(<ColourRail value="#3a8ee8" onChange={vi.fn()} />);

    expect(screen.getByRole('radiogroup', { name: 'Colour' })).toBeInTheDocument();
  });

  it('offers the ready colours in the order of the rainbow, then one of somebody’s own', () => {
    render(<ColourRail value="#3a8ee8" onChange={vi.fn()} />);

    const swatches = screen.getAllByRole('radio');

    for (const [index, name] of OFFERED.entries()) {
      expect(swatches[index]).toHaveAccessibleName(name);
    }

    expect(screen.getByRole('textbox', { name: 'Custom colour' })).toBeInTheDocument();
  });

  it('leaves out the profile colours it does not offer', () => {
    render(<ColourRail value="#3a8ee8" onChange={vi.fn()} />);

    for (const name of ['Lime', 'Sky blue', 'Indigo', 'Rose', 'Brown', 'Grey', 'Slate']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('marks the colour chosen, and no other', () => {
    render(<ColourRail value="#3a8ee8" onChange={vi.fn()} />);

    expect(screen.getByRole('radio', { name: 'Blue' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Red' })).not.toBeChecked();
  });

  it('marks the chosen colour however its letters are cased', () => {
    render(<ColourRail value="#3A8EE8" onChange={vi.fn()} />);

    expect(screen.getByRole('radio', { name: 'Blue' })).toBeChecked();
  });

  it('tells which colour is pressed', async () => {
    const onChange = vi.fn<(colour: string) => void>();

    render(<ColourRail value="#3a8ee8" onChange={onChange} />);

    await userEvent.setup().click(screen.getByRole('radio', { name: 'Teal' }));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith('#2ec4b6');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ColourRail.displayName).toBe('ColourRail');
  });
});
