import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PinField } from './PinField';

const boxes = (container: HTMLElement) => container.querySelectorAll('[data-slot="pin-box"]');

const Typed = ({ onValueChange }: { onValueChange?: (value: string) => void }) => {
  const [value, setValue] = useState('');

  return (
    <PinField
      digits={4}
      label="PIN"
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
    />
  );
};

describe('PinField', () => {
  it('shows four boxes before anything is typed', () => {
    const { container } = render(
      <PinField label="PIN" digits={4} value="" onValueChange={vi.fn()} />,
    );

    expect(boxes(container)).toHaveLength(4);
  });

  it('keeps four boxes for a four digit PIN, with no fifth waiting', () => {
    const { container } = render(
      <PinField label="PIN" digits={4} value="1234" onValueChange={vi.fn()} />,
    );

    expect(boxes(container)).toHaveLength(4);
  });

  it('draws a box for each digit it asks for', () => {
    const { container } = render(
      <PinField label="PIN" digits={6} value="12" onValueChange={vi.fn()} />,
    );

    expect(boxes(container)).toHaveLength(6);
  });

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

    render(<PinField label="PIN" digits={4} value="" onValueChange={onValueChange} isDisabled />);

    const input = screen.getByLabelText('PIN');

    expect(input).toBeEnabled();

    await user.type(input, '12');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('takes digits pressed on its pad, no more than it has boxes for', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<Typed onValueChange={onValueChange} />);

    for (const digit of ['1', '2', '3', '4', '5']) {
      await user.click(screen.getByRole('button', { name: digit }));
    }

    expect(onValueChange).toHaveBeenLastCalledWith('1234');
  });

  it('takes nothing from its pad while a PIN is checked', () => {
    render(<PinField label="PIN" digits={4} value="" onValueChange={vi.fn()} isDisabled />);

    expect(screen.getByRole('button', { name: '1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });

  it('says what is wrong once, as an alert', () => {
    render(
      <PinField
        label="PIN"
        digits={4}
        value=""
        onValueChange={vi.fn()}
        error="That PIN is wrong."
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('That PIN is wrong.');
    expect(screen.getAllByText('That PIN is wrong.')).toHaveLength(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PinField.displayName).toBe('PinField');
  });
});
