import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RankedChoices } from './RankedChoices';

const OPTIONS = [
  { id: '2160p', label: '2160p' },
  { id: '1080p', label: '1080p' },
  { id: '720p', label: '720p' },
] as const;

/**
 * The setting with the choices given allowed.
 *
 * @param chosen - What is allowed, best first.
 * @returns What it was told.
 */
const show = (chosen: ('2160p' | '1080p' | '720p')[]) => {
  const onChange = vi.fn();

  render(
    <RankedChoices
      label="Resolutions"
      detail="Best first."
      options={OPTIONS}
      chosen={chosen}
      onChange={onChange}
    />,
  );

  return onChange;
};

describe('RankedChoices', () => {
  it('lists only what is allowed, in order and numbered', () => {
    show(['1080p', '2160p']);

    const list = screen.getByRole('list', { name: 'Resolutions' });

    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['11080p', '22160p']);
    expect(within(list).queryByText('720p')).not.toBeInTheDocument();
  });

  it('adds one from its menu last, and offers only what is not allowed yet', async () => {
    const user = userEvent.setup();
    const onChange = show(['1080p']);

    await user.click(screen.getByRole('button', { name: 'Add' }));

    const choice = await screen.findByRole('menuitem', { name: '720p' });

    expect(screen.queryByRole('menuitem', { name: '1080p' })).not.toBeInTheDocument();

    await user.click(choice);

    expect(onChange).toHaveBeenCalledWith(['1080p', '720p']);
  });

  it('takes one out with its cross', async () => {
    const onChange = show(['1080p', '720p']);

    await userEvent.click(screen.getByRole('button', { name: 'Remove 1080p' }));

    expect(onChange).toHaveBeenCalledWith(['720p']);
  });

  it('moves a choice up or down, but not off either end', async () => {
    const onChange = show(['2160p', '1080p']);

    expect(screen.getByRole('button', { name: 'Move 2160p up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move 1080p down' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Move 1080p up' }));

    expect(onChange).toHaveBeenCalledWith(['1080p', '2160p']);
  });

  it('cannot add anything once everything is allowed', () => {
    show(['2160p', '1080p', '720p']);

    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RankedChoices.displayName).toBe('RankedChoices');
  });
});
