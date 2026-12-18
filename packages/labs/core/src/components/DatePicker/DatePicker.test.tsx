import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DatePicker } from './DatePicker';

describe('DatePicker', () => {
  it('picks a day from its calendar', async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="Release date"
        placeholder="Pick a date"
        defaultValue={new Date(2026, 2, 9)}
        locale="en-GB"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Release date/u }));
    await userEvent.click(await screen.findByRole('button', { name: /\b14 March 2026/u }));
    expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 2, 14));
  });

  it('says when nothing is picked', () => {
    render(<DatePicker label="Release date" placeholder="Pick a date" />);
    expect(screen.getByText('Pick a date')).toBeInTheDocument();
  });
});
