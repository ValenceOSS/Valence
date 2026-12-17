import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Input } from './Input';

describe('Input', () => {
  it('takes what is typed', async () => {
    const onValueChange = vi.fn();
    render(<Input aria-label="Title" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Title' }), 'Heat');
    expect(onValueChange).toHaveBeenLastCalledWith('Heat', expect.anything());
  });

  it('keeps out characters it does not allow', async () => {
    render(<Input aria-label="Port" allow={/^\d*$/u} />);
    const field = screen.getByRole('textbox', { name: 'Port' });
    await userEvent.type(field, '80a80');
    expect(field).toHaveValue('8080');
  });

  it('shows its unit', () => {
    render(<Input aria-label="Bitrate" unit="Mbps" />);
    expect(screen.getByText('Mbps')).toBeInTheDocument();
  });
});
