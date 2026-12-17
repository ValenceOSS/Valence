import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OtpInput } from './OtpInput';

describe('OtpInput', () => {
  it('says when the whole code is in', async () => {
    const onComplete = vi.fn();
    render(<OtpInput aria-label="Sign-in code" length={4} onComplete={onComplete} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Sign-in code' }), '1234');
    expect(onComplete).toHaveBeenCalledWith('1234');
  });

  it('keeps letters out of a number code', async () => {
    const onValueChange = vi.fn();
    render(<OtpInput aria-label="Sign-in code" length={4} onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Sign-in code' }), '1a2');
    expect(onValueChange).toHaveBeenLastCalledWith('12');
  });
});
