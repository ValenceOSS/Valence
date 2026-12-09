import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CustomWait } from './CustomWait';

/**
 * Draws the field holding the wait given, in minutes.
 */
const drawn = (value: number | null, hasFocus = false) => {
  const onCommit = vi.fn();

  render(
    <>
      <CustomWait
        label="Too slow"
        value={value}
        most={129_600}
        hasFocusOnMount={hasFocus}
        onCommit={onCommit}
      />
      <p>Elsewhere</p>
    </>,
  );

  return {
    onCommit,
    field: screen.getByRole('textbox', { name: 'Too slow' }),
    unit: () => screen.getByRole('button', { name: /Unit/ }),
  };
};

describe('CustomWait', () => {
  it('keeps a whole number of hours, in minutes, once Enter is pressed or the field is left', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(null);

    await actor.type(field, '36{Enter}');

    expect(onCommit).toHaveBeenLastCalledWith(2160);

    await actor.clear(field);
    await actor.type(field, '48');
    await actor.click(screen.getByText('Elsewhere'));

    expect(onCommit).toHaveBeenLastCalledWith(2880);
  });

  it('keeps the number in the unit chosen, as soon as it is chosen', async () => {
    const actor = userEvent.setup();
    const { onCommit, field, unit } = drawn(null);

    await actor.type(field, '30');
    await actor.click(unit());
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Minutes' }));

    expect(onCommit).toHaveBeenLastCalledWith(30);

    await actor.click(unit());
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Days' }));

    expect(onCommit).toHaveBeenLastCalledWith(43_200);
  });

  it('starts in the largest unit the wait is a whole number of', () => {
    const { field, unit } = drawn(2880);

    expect(field).toHaveValue('2');
    expect(unit()).toHaveTextContent('days');
  });

  it('keeps nothing that is not a whole number from one to the most, and says why in its unit', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(null);

    for (const typed of ['0', '2161', '1.5', 'soon']) {
      await actor.clear(field);
      await actor.type(field, `${typed}{Enter}`);
    }

    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a whole number from 1 to 2160.')).toBeInTheDocument();
  });

  it('keeps nothing when Enter only finishes what an input method was composing', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(null);

    await actor.type(field, '36');
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });

    expect(onCommit).not.toHaveBeenCalled();
  });

  it('keeps nothing where the wait is what it already was', async () => {
    const actor = userEvent.setup();
    const { onCommit, field } = drawn(2160);

    await actor.type(field, '{Enter}');

    expect(onCommit).not.toHaveBeenCalled();
  });

  it('names its unit as the number typed needs', async () => {
    const actor = userEvent.setup();
    const { field, unit } = drawn(60);

    expect(unit()).toHaveTextContent('hour');

    await actor.type(field, '0');

    expect(unit()).toHaveTextContent('hours');
  });

  it('takes the focus as it appears only where asked', () => {
    expect(drawn(null, true).field).toHaveFocus();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CustomWait.displayName).toBe('CustomWait');
  });
});
