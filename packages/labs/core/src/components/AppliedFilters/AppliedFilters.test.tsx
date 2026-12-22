import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppliedFilters } from './AppliedFilters';

const GROUPS = [{ name: 'Genre', options: [{ id: 'drama', label: 'Drama' }] }];

describe('AppliedFilters', () => {
  it('takes one filter off, or all of them', async () => {
    const onRemove = vi.fn();
    const onClear = vi.fn();
    render(
      <AppliedFilters
        groups={GROUPS}
        selected={new Set(['drama'])}
        onRemove={onRemove}
        onClear={onClear}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove Genre: Drama' }));
    expect(onRemove).toHaveBeenCalledWith('drama');
    await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it('draws nothing while no filter is on', () => {
    const { container } = render(
      <AppliedFilters groups={GROUPS} selected={new Set()} onRemove={vi.fn()} onClear={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('has a display name', () => {
    expect(AppliedFilters.displayName).toBe('AppliedFilters');
  });
});
