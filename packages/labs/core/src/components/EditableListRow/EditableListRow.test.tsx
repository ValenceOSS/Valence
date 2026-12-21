import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditableList } from '@ValenceLabs/core/components/EditableList/EditableList';
import { EditableListRow } from './EditableListRow';

const askFor = (reduce: boolean) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('EditableListRow', () => {
  it('folds shut before it is taken away, and hands the focus to the add button', () => {
    askFor(false);
    vi.useFakeTimers();

    const onRemove = vi.fn();

    render(
      <EditableList label="Rules" addLabel="Add a rule" onAdd={vi.fn()}>
        <EditableListRow removeLabel="Remove this rule" onRemove={onRemove}>
          Watched
        </EditableListRow>
      </EditableList>,
    );

    act(() => {
      screen.getByRole('button', { name: 'Remove this rule' }).click();
    });

    expect(screen.getByRole('listitem')).toHaveAttribute('data-leaving');
    expect(screen.getByRole('button', { name: 'Add a rule' })).toHaveFocus();
    expect(onRemove).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(220);
    });

    expect(onRemove).toHaveBeenCalledOnce();
  });

  it('goes at once when less motion is asked for', () => {
    askFor(true);

    const onRemove = vi.fn();

    render(
      <EditableList label="Rules" onAdd={vi.fn()}>
        <EditableListRow onRemove={onRemove}>Watched</EditableListRow>
      </EditableList>,
    );

    act(() => {
      screen.getByRole('button', { name: 'Remove' }).click();
    });

    expect(onRemove).toHaveBeenCalledOnce();
  });

  it('opens into place only when it is added once the list is showing', () => {
    askFor(false);

    const { rerender } = render(
      <EditableList label="Rules" onAdd={vi.fn()}>
        <EditableListRow key="a" onRemove={vi.fn()}>
          Watched
        </EditableListRow>
      </EditableList>,
    );

    rerender(
      <EditableList label="Rules" onAdd={vi.fn()}>
        <EditableListRow key="a" onRemove={vi.fn()}>
          Watched
        </EditableListRow>
        <EditableListRow key="b" onRemove={vi.fn()}>
          Genre
        </EditableListRow>
      </EditableList>,
    );

    const [first, second] = screen.getAllByRole('listitem');

    expect(first).not.toHaveAttribute('data-fresh');
    expect(second).toHaveAttribute('data-fresh');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EditableListRow.displayName).toBe('EditableListRow');
  });
});
