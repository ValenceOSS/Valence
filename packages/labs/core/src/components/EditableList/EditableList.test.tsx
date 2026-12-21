import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EditableListRow } from '@ValenceLabs/core/components/EditableListRow/EditableListRow';
import { EditableList } from './EditableList';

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

  it('sets a display name so devtools can identify it', () => {
    expect(EditableList.displayName).toBe('EditableList');
  });
});
