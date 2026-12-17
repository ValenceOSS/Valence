import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('ticks when pressed', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Include specials" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Include specials' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByRole('checkbox', { name: 'Include specials' })).toBeChecked();
  });

  it('says what it is for', () => {
    render(<Checkbox label="Include specials" description="Extras and behind the scenes" />);
    expect(screen.getByText('Extras and behind the scenes')).toBeInTheDocument();
  });

  it('keeps its name when the label is hidden', () => {
    render(<Checkbox label="Select row" hideLabel />);
    expect(screen.getByRole('checkbox', { name: 'Select row' })).toBeInTheDocument();
  });

  it('can stand for a mix', () => {
    render(<Checkbox label="All" indeterminate />);
    expect(screen.getByRole('checkbox', { name: 'All' })).toHaveAttribute('aria-checked', 'mixed');
  });
});
