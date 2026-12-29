import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SelectionBar } from './SelectionBar';

describe('SelectionBar', () => {
  it('says how many are ticked and clears them', async () => {
    const onClear = vi.fn();
    render(<SelectionBar count={2} onClear={onClear} />);
    expect(screen.getByRole('toolbar', { name: '2 selected' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it('offers to tick every row when only some are', async () => {
    const onSelectAll = vi.fn();
    render(
      <SelectionBar count={2} total={40} onSelectAll={onSelectAll} onClear={() => undefined} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Select all 40' }));
    expect(onSelectAll).toHaveBeenCalledOnce();
  });

  it('says what the caller gives it in place of its own words', () => {
    render(
      <SelectionBar
        count={2}
        total={40}
        onSelectAll={() => undefined}
        onClear={() => undefined}
        countLabel="2 ticked"
        selectAllLabel="Tick all 40"
        clearLabel="Untick"
      />,
    );
    expect(screen.getByRole('toolbar', { name: '2 ticked' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tick all 40' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Untick' })).toBeInTheDocument();
  });
});
