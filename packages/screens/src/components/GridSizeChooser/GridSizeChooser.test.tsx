import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GridSizeChooser } from './GridSizeChooser';

describe('GridSizeChooser', () => {
  it('says what the row of controls is for', () => {
    render(<GridSizeChooser value="medium" onValueChange={vi.fn()} />);

    expect(screen.getByRole('group', { name: 'Card size' })).toBeInTheDocument();
  });

  it('offers every size, named by what it does rather than by its glyph alone', () => {
    render(<GridSizeChooser value="medium" onValueChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Small cards, more per row' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Medium cards' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Large cards, fewer per row' })).toBeInTheDocument();
  });

  it('changes the size when one is pressed', async () => {
    const onValueChange = vi.fn<(size: string) => void>();
    const user = userEvent.setup();

    render(<GridSizeChooser value="medium" onValueChange={onValueChange} />);

    await user.click(screen.getByRole('button', { name: 'Large cards, fewer per row' }));

    expect(onValueChange).toHaveBeenCalledWith('large');
  });

  it('says which size is in force rather than only drawing it differently', () => {
    render(<GridSizeChooser value="small" onValueChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Small cards, more per row' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GridSizeChooser.displayName).toBe('GridSizeChooser');
  });
});

describe('how the sizes are drawn', () => {
  it('draws each size with its own glyph, from many small squares to one large one', () => {
    render(<GridSizeChooser value="medium" onValueChange={vi.fn()} />);

    const drawn = ['Small cards, more per row', 'Medium cards', 'Large cards, fewer per row'].map(
      (name) => screen.getByRole('button', { name }).querySelector('svg')?.innerHTML ?? '',
    );

    expect(drawn.every((glyph) => glyph !== '')).toBe(true);
    expect(new Set(drawn).size).toBe(3);
  });

  it('sits in a small track beside the filters', () => {
    render(<GridSizeChooser value="medium" onValueChange={vi.fn()} />);

    expect(screen.getByRole('group', { name: 'Card size' })).toHaveAttribute('data-size', 'sm');
  });
});
