import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PartsField } from './PartsField';

const draw = (onCommit = vi.fn(), isInvalid = false) => {
  render(
    <PartsField
      label="Weekdays"
      parts={[
        { label: 'Weekdays, hours', value: '1', onValueChange: vi.fn(), after: 'h' },
        {
          label: 'Weekdays, minutes',
          value: '30',
          onValueChange: vi.fn(),
          after: 'min',
          isFilling: true,
        },
      ]}
      onCommit={onCommit}
      isInvalid={isInvalid}
    />,
  );

  return { onCommit, actor: userEvent.setup() };
};

describe('PartsField', () => {
  it('reads out as one field holding each number by what it is', () => {
    draw();

    expect(screen.getByRole('group', { name: 'Weekdays' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Weekdays, hours' })).toHaveValue('1');
    expect(screen.getByRole('textbox', { name: 'Weekdays, minutes' })).toHaveValue('30');
  });

  it('takes you to a number from the word after it', async () => {
    const { actor } = draw();

    await actor.click(screen.getByText('min'));

    expect(screen.getByRole('textbox', { name: 'Weekdays, minutes' })).toHaveFocus();

    await actor.click(screen.getByText('h'));

    expect(screen.getByRole('textbox', { name: 'Weekdays, hours' })).toHaveFocus();
  });

  it('keeps what is typed on Enter and as a number is left', async () => {
    const { actor, onCommit } = draw();

    await actor.click(screen.getByRole('textbox', { name: 'Weekdays, hours' }));
    await actor.keyboard('{Enter}');

    expect(onCommit).toHaveBeenCalledTimes(1);

    await actor.tab();

    expect(onCommit).toHaveBeenCalledTimes(2);
  });

  it('edges the field red where what is typed cannot be kept', () => {
    draw(vi.fn(), true);

    expect(screen.getByRole('group', { name: 'Weekdays' })).toHaveClass('border-destructive');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PartsField.displayName).toBe('PartsField');
  });
});
