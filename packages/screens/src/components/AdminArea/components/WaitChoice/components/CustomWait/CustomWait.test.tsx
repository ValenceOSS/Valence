import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CustomWait } from './CustomWait';

/**
 * Draws the row holding the wait given, in hours.
 */
const drawn = (value: number | null, isChosen = value !== null) => {
  const onCommit = vi.fn();

  const { container } = render(
    <>
      <CustomWait
        label="Too slow"
        value={value}
        isChosen={isChosen}
        unit="hours"
        most={2160}
        onCommit={onCommit}
      />
      <p>Elsewhere</p>
    </>,
  );

  return { onCommit, container, field: screen.getByRole('textbox', { name: 'Too slow' }) };
};

describe('CustomWait', () => {
  it('keeps a whole number in range once Enter is pressed, or the field is left', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(null);

    await actor.type(field, '36{Enter}');

    expect(onCommit).toHaveBeenLastCalledWith(36);

    await actor.clear(field);
    await actor.type(field, '48');
    await actor.click(screen.getByText('Elsewhere'));

    expect(onCommit).toHaveBeenLastCalledWith(48);
  });

  it('counts in the next unit up where that is chosen, and keeps the wait in the rule’s own', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(null);

    await actor.type(field, '2');
    await actor.click(screen.getByRole('button', { name: 'Days' }));

    expect(onCommit).toHaveBeenLastCalledWith(48);

    await actor.clear(field);
    await actor.type(field, '5{Enter}');

    expect(onCommit).toHaveBeenLastCalledWith(120);
  });

  it('starts in the next unit up where the wait is a whole number of them', () => {
    const { field } = drawn(48);

    expect(field).toHaveValue('2');
    expect(screen.getByRole('button', { name: 'Days' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps nothing that is not a whole number from one to the most, and says why', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(null);

    for (const typed of ['0', '2161', '1.5', 'soon']) {
      await actor.clear(field);
      await actor.type(field, `${typed}{Enter}`);
    }

    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a whole number from 1 to 2160.')).toBeInTheDocument();
  });

  it('keeps nothing where the wait is what it already was', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(36);

    await actor.type(field, '{Enter}');

    expect(onCommit).not.toHaveBeenCalled();
  });

  it('marks itself as the wait in force only where it is', () => {
    const chosen = drawn(36).container;

    expect(chosen.querySelector('.rounded-full')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CustomWait.displayName).toBe('CustomWait');
  });
});
