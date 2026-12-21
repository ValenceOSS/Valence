import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditableListRow } from '@ValenceLabs/core/components/EditableListRow/EditableListRow';
import { EditableList } from './EditableList';

const motion = () => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('EditableList', () => {
  it('names its rows as one group and adds another when asked', async () => {
    const onAdd = vi.fn();

    render(
      <EditableList label="Rules" addLabel="Add a rule" onAdd={onAdd}>
        <EditableListRow onRemove={vi.fn()}>Watched</EditableListRow>
      </EditableList>,
    );

    expect(screen.getByRole('group', { name: 'Rules' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Add a rule' }));

    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('says what stands in for the rows while there are none', () => {
    render(
      <EditableList label="Rules" onAdd={vi.fn()} empty="With no rules, it holds everything.">
        {[]}
      </EditableList>,
    );

    expect(screen.getByText('With no rules, it holds everything.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('opens the line for none while the last row folds away', () => {
    motion();
    vi.useFakeTimers();

    render(
      <EditableList label="Rules" onAdd={vi.fn()} empty="No rules yet.">
        <EditableListRow removeLabel="Remove this rule" onRemove={vi.fn()}>
          Watched
        </EditableListRow>
      </EditableList>,
    );

    expect(screen.queryByText('No rules yet.')).not.toBeInTheDocument();

    act(() => {
      screen.getByRole('button', { name: 'Remove this rule' }).click();
    });

    expect(screen.getByRole('listitem')).toHaveAttribute('data-leaving');
    expect(screen.getByText('No rules yet.')).toBeInTheDocument();
  });

  it('folds the line for none away as the first row opens', () => {
    motion();
    vi.useFakeTimers();

    const { rerender } = render(
      <EditableList label="Rules" onAdd={vi.fn()} empty="No rules yet.">
        {[]}
      </EditableList>,
    );

    act(() => {
      vi.advanceTimersByTime(0);
    });

    rerender(
      <EditableList label="Rules" onAdd={vi.fn()} empty="No rules yet.">
        <EditableListRow onRemove={vi.fn()}>Watched</EditableListRow>
      </EditableList>,
    );

    const line = screen.getByText('No rules yet.').closest('[data-leaving]');

    expect(line).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(220);
    });

    expect(screen.queryByText('No rules yet.')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EditableList.displayName).toBe('EditableList');
  });
});
