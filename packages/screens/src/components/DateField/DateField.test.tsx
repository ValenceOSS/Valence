import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { formatCalendarDate } from '@ValenceCore/functions/formatCalendarDate';
import { localDayOf } from '@ValenceCore/functions/localDayOf';
import { DateField } from './DateField';

describe('DateField', () => {
  it('shows the date it holds, or what to show while it holds none', () => {
    const { rerender } = render(
      <DateField label="Released" value="2016-11-11" onValueChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /Released/ })).toHaveTextContent(
      formatCalendarDate('2016-11-11'),
    );

    rerender(<DateField label="Released" value="" placeholder="No date" onValueChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Released/ })).toHaveTextContent('No date');
  });

  it('goes straight to today, and closes once it has', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<DateField label="Released" value="" onValueChange={onValueChange} />);

    await user.click(screen.getByRole('button', { name: /Released/ }));
    const [, footerToday] = await screen.findAllByRole('button', { name: 'Today' });

    await user.click(footerToday ?? document.body);

    expect(onValueChange).toHaveBeenCalledWith(localDayOf());
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
    });
  });

  it('empties a date it holds, and offers no emptying where it holds none', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    const { rerender } = render(
      <DateField label="Released" value="2016-11-11" onValueChange={onValueChange} />,
    );

    await user.click(screen.getByRole('button', { name: /Released/ }));
    await user.click(await screen.findByRole('button', { name: 'Clear' }));

    expect(onValueChange).toHaveBeenCalledWith('');

    rerender(<DateField label="Released" value="" onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: /Released/ }));

    expect(await screen.findByRole('button', { name: 'Clear' })).toBeDisabled();
  });

  it('cannot be changed where it is disabled', () => {
    render(<DateField label="Released" value="" isDisabled onValueChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Released/ })).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DateField.displayName).toBe('DateField');
  });
});
