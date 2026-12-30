import { useState } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PinField } from './PinField';

const Typed = ({
  onValueChange,
  onComplete,
}: {
  onValueChange?: (value: string) => void;
  onComplete?: (pin: string) => void;
}) => {
  const [value, setValue] = useState('');

  return (
    <PinField
      label="PIN"
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
      {...(onComplete === undefined ? {} : { onComplete })}
    />
  );
};

afterEach(() => {
  vi.useRealTimers();
});

describe('PinField', () => {
  it('takes only digits, and no more than it has boxes for', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<Typed onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText('PIN'), '12a3456789');

    expect(onValueChange).toHaveBeenLastCalledWith('1234');
  });

  it('keeps its input usable while a PIN is checked, ignoring what is typed meanwhile', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinField label="PIN" value="" onValueChange={onValueChange} disabled />);

    const input = screen.getByLabelText('PIN');

    expect(input).toBeEnabled();

    await user.type(input, '12');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('takes digits tapped on its keys, no more than it has boxes for', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<Typed onValueChange={onValueChange} />);

    for (const digit of ['1', '2', '3', '4', '5']) {
      await user.click(screen.getByRole('button', { name: digit }));
    }

    expect(onValueChange).toHaveBeenLastCalledWith('1234');
  });

  it('hands the PIN on a moment after the last digit, so its dot is seen', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onComplete = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<Typed onComplete={onComplete} />);

    await user.type(screen.getByLabelText('PIN'), '4321');

    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(onComplete).toHaveBeenCalledWith('4321');
  });

  it('takes nothing from its keys while a PIN is checked, and can leave them out', () => {
    const { rerender } = render(
      <PinField label="PIN" value="" onValueChange={vi.fn()} disabled deleteLabel="Back" />,
    );

    expect(screen.getByRole('button', { name: '1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();

    rerender(<PinField label="PIN" value="" onValueChange={vi.fn()} keypad={false} />);

    expect(screen.queryByRole('button', { name: '1' })).not.toBeInTheDocument();
  });

  it('says what is wrong', () => {
    render(<PinField label="PIN" value="" onValueChange={vi.fn()} error="That PIN is wrong." />);

    expect(screen.getAllByText('That PIN is wrong.')).toHaveLength(1);
  });

  it('shakes the boxes for each new wrong PIN, and not for one it has already shaken for', () => {
    const shake = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      configurable: true,
      writable: true,
      value: shake,
    });

    const { rerender } = render(<PinField label="PIN" value="" onValueChange={vi.fn()} />);

    rerender(<PinField label="PIN" value="" onValueChange={vi.fn()} wrongs={1} />);
    rerender(<PinField label="PIN" value="" onValueChange={vi.fn()} wrongs={1} />);

    expect(shake).toHaveBeenCalledTimes(1);

    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  });

  it('asks a password manager to keep a PIN being chosen', () => {
    render(<PinField label="PIN" value="" onValueChange={vi.fn()} choosing />);

    expect(screen.getByLabelText('PIN')).toHaveAttribute('autocomplete', 'new-password');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PinField.displayName).toBe('PinField');
  });
});
