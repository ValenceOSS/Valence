import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  it('walks by week, to either end of a week, and by year', () => {
    render(<Calendar label="Release date" month={day(1)} locale="en-GB" weekStartsOn={0} />);
    const grid = screen.getByRole('grid');
    for (const [key, shiftKey] of [
      ['ArrowDown', false],
      ['ArrowUp', false],
      ['ArrowLeft', false],
      ['End', false],
      ['Home', false],
      ['PageUp', false],
      ['PageDown', true],
      ['PageUp', true],
      ['Tab', false],
    ] as const)
      fireEvent.keyDown(grid, { key, shiftKey });
    expect(screen.getByRole('grid', { name: 'January 2026' })).toBeInTheDocument();
  });

  it('reads left and right the other way in a right-to-left page', () => {
    render(<Calendar label="Release date" month={day(1)} locale="en-GB" />);
    const grid = screen.getByRole('grid');
    grid.style.direction = 'rtl';
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(screen.getByRole('grid', { name: 'February 2026' })).toBeInTheDocument();
  });

  it('turns the month with its arrows and picks a day from the next one', async () => {
    const onValueChange = vi.fn();
    render(
      <Calendar
        label="Release date"
        value={null}
        month={day(1)}
        locale="en-GB"
        pickers={false}
        max={day(20)}
        disabled={(d) => d.getDate() === 13}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByText('March 2026')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('button', { name: /\b13 March 2026/u })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /\b1 April 2026/u }));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /\b23 February 2026/u }));
    expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 1, 23));
    expect(screen.getByRole('grid', { name: 'February 2026' })).toBeInTheDocument();
  });

  it('jumps to a month and year from its pickers', async () => {
    render(
      <Calendar label="Release date" month={day(1)} locale="en-GB" min={new Date(2020, 0, 1)} />,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Month' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Jun' }));
    expect(screen.getByRole('grid', { name: 'June 2026' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Year' }));
    await userEvent.click(await screen.findByRole('option', { name: '2021' }));
    expect(screen.getByRole('grid', { name: 'June 2021' })).toBeInTheDocument();
  });
});
