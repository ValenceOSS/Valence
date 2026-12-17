import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Calendar } from './Calendar';

const day = (d: number) => new Date(2026, 2, d);

describe('Calendar', () => {
  it('shows the month it is given', () => {
    render(<Calendar label="Release date" month={day(1)} locale="en-GB" />);
    expect(screen.getByRole('grid', { name: 'March 2026' })).toBeInTheDocument();
  });

  it('picks the day pressed', async () => {
    const onValueChange = vi.fn();
    render(
      <Calendar label="Release date" month={day(1)} locale="en-GB" onValueChange={onValueChange} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /14 March 2026/u }));
    expect(onValueChange).toHaveBeenCalledWith(day(14));
  });

  it('marks the chosen day', () => {
    render(<Calendar label="Release date" value={day(9)} locale="en-GB" />);
    expect(
      screen.getByRole('button', { name: /\b9 March 2026/u }).closest('[role="gridcell"]'),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('walks the days with the arrow keys', async () => {
    const onValueChange = vi.fn();
    render(
      <Calendar
        label="Release date"
        defaultValue={day(9)}
        locale="en-GB"
        onValueChange={onValueChange}
      />,
    );
    screen.getByRole('button', { name: /\b9 March 2026/u }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /10 March 2026/u })).toHaveFocus(),
    );
    await userEvent.keyboard('{PageDown}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /10 April 2026/u })).toHaveFocus(),
    );
  });

  it('keeps out days it may not take', () => {
    render(<Calendar label="Release date" month={day(1)} locale="en-GB" min={day(5)} />);
    expect(screen.getByRole('button', { name: /\b4 March 2026/u })).toBeDisabled();
  });
});
