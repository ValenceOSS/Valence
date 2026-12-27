import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterMenu } from './FilterMenu';

const GROUPS = [
  {
    name: 'Genre',
    options: [
      { id: 'drama', label: 'Drama' },
      { id: 'comedy', label: 'Comedy' },
    ],
  },
];

describe('FilterMenu', () => {
  it('ticks a filter from its menu', async () => {
    const onChange = vi.fn();
    render(
      <FilterMenu label="Filter films" groups={GROUPS} selected={new Set()} onChange={onChange} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Filter films' }));
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Comedy' }));
    expect(onChange).toHaveBeenCalledWith(new Set(['comedy']));
  });

  it('takes the look of the group it sits in, and is ghost otherwise', () => {
    const { rerender } = render(
      <FilterMenu label="Filter films" groups={GROUPS} selected={new Set()} onChange={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Filter films' })).toHaveAttribute(
      'data-variant',
      'ghost',
    );
    rerender(
      <FilterMenu
        label="Filter films"
        variant="secondary"
        groups={GROUPS}
        selected={new Set()}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Filter films' })).toHaveAttribute(
      'data-variant',
      'secondary',
    );
  });

  it('clears every filter that is on', async () => {
    const onChange = vi.fn();
    render(
      <FilterMenu
        label="Filter films"
        groups={GROUPS}
        selected={new Set(['drama'])}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Filter films/u }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Clear filters' }));
    expect(onChange).toHaveBeenCalledWith(new Set());
  });

  it('reads out what it narrows and how many are on where it shows words', () => {
    render(
      <FilterMenu
        label="Filter films"
        showsWords
        groups={GROUPS}
        selected={new Set(['drama'])}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Filter films, 1 on' })).toHaveTextContent('Filters');
  });

  it('has a display name', () => {
    expect(FilterMenu.displayName).toBe('FilterMenu');
  });
});
