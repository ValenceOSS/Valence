import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DrawnStudio } from './DrawnStudio';

describe('DrawnStudio', () => {
  it('shows every style as the face itself, the one in use marked', () => {
    const { container } = render(
      <DrawnStudio
        step="picture"
        style="thumbs"
        seed="dan"
        colour="#3a8ee8"
        isOnColour
        onChange={vi.fn()}
        onColour={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    const faces = container.querySelectorAll('img[src^="/api/profiles/avatars/"]');

    expect(faces).toHaveLength(6);
    expect(faces[0]).toHaveAttribute('src', '/api/profiles/avatars/adventurer?seed=dan');
    expect(faces[0]).toHaveStyle({ backgroundColor: '#3a8ee8' });
    expect(screen.getByRole('radio', { name: /Thumbs/u })).toBeChecked();
  });

  it('draws the same face in another style', async () => {
    const onChange = vi.fn<(next: { style: string; seed: string }) => void>();

    render(
      <DrawnStudio
        step="picture"
        style="thumbs"
        seed="dan"
        colour="#3a8ee8"
        isOnColour
        onChange={onChange}
        onColour={vi.fn()}
        onClear={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: /Lorelei/u }));

    expect(onChange).toHaveBeenLastCalledWith({ style: 'lorelei', seed: 'dan' });
  });

  it('draws the face on the colour chosen behind it', async () => {
    const onColour = vi.fn();

    render(
      <DrawnStudio
        step="frame"
        style="thumbs"
        seed="dan"
        colour="#3a8ee8"
        isOnColour
        onChange={vi.fn()}
        onColour={onColour}
        onClear={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('radio', { name: 'Green' }));

    expect(onColour).toHaveBeenCalledWith('#3ac47d');
  });

  it('offers drawing the face clear first, and marks it while no colour is chosen', () => {
    render(
      <DrawnStudio
        step="frame"
        style="thumbs"
        seed="dan"
        colour="#3a8ee8"
        isOnColour={false}
        onChange={vi.fn()}
        onColour={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByRole('radio', { name: 'Transparent' })).toBeChecked();
    expect(
      within(screen.getByRole('radiogroup', { name: 'Colour' })).getAllByRole('radio')[0],
    ).toHaveAccessibleName('Transparent');
  });

  it('draws the styles clear until a colour is chosen', () => {
    const { container } = render(
      <DrawnStudio
        step="picture"
        style="thumbs"
        seed="dan"
        colour="#3a8ee8"
        isOnColour={false}
        onChange={vi.fn()}
        onColour={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(container.querySelector('img[src^="/api/profiles/avatars/"]')).toHaveAttribute(
      'src',
      '/api/profiles/avatars/adventurer?seed=dan',
    );
    expect(container.querySelector('img[src^="/api/profiles/avatars/"]')).not.toHaveAttribute(
      'style',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DrawnStudio.displayName).toBe('DrawnStudio');
  });
});
