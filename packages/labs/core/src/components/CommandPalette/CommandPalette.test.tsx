import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette } from './CommandPalette';

const groups = [
  {
    heading: 'Go to',
    items: [
      { id: 'films', label: 'Films' },
      { id: 'settings', label: 'Settings' },
    ],
  },
];

describe('CommandPalette', () => {
  it('finds a command by name and runs it', async () => {
    const onSelect = vi.fn();
    render(
      <CommandPalette
        label="Commands"
        open
        onOpenChange={() => undefined}
        groups={groups}
        onSelect={onSelect}
      />,
    );
    await userEvent.type(screen.getByRole('combobox'), 'sett');
    expect(screen.queryByRole('option', { name: 'Films' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('settings');
  });

  it('says when nothing matches', async () => {
    render(
      <CommandPalette
        label="Commands"
        open
        onOpenChange={() => undefined}
        groups={groups}
        onSelect={() => undefined}
        emptyLabel="Nothing found"
      />,
    );
    await userEvent.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.getByText(/Nothing found/u)).toBeInTheDocument();
  });
});
