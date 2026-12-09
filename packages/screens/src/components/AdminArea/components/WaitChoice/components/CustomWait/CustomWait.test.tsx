import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CustomWait } from './CustomWait';

/**
 * Draws the field holding the wait given.
 */
const drawn = (value: number | null, unit: 'minutes' | 'hours' = 'hours') => {
  const onCommit = vi.fn();

  render(
    <>
      <CustomWait label="Too slow" value={value} unit={unit} most={2160} onCommit={onCommit} />
      <p>Elsewhere</p>
    </>,
  );

  return { onCommit, field: screen.getByRole('textbox', { name: 'Too slow' }) };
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

  it('names its unit as the number typed needs', async () => {
    const actor = userEvent.setup();
    const { field } = drawn(1);

    expect(screen.getByText('hour')).toBeInTheDocument();

    await actor.type(field, '0');

    expect(screen.getByText('hours')).toBeInTheDocument();

    render(
      <CustomWait
        label="Missing metadata"
        value={45}
        unit="minutes"
        most={10_080}
        onCommit={vi.fn()}
      />,
    );

    expect(screen.getByText('minutes')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CustomWait.displayName).toBe('CustomWait');
  });
});
