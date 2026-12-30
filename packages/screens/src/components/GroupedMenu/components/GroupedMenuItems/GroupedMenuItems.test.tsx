import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { GroupedMenuItems } from './GroupedMenuItems';

describe('GroupedMenuItems', () => {
  it('draws named groups, leaves out empty ones, and does the choice made', async () => {
    const onChoose = vi.fn();

    render(
      <DropdownRoot>
        <DropdownTrigger>Open</DropdownTrigger>
        <DropdownPopup>
          <GroupedMenuItems
            groups={[
              { name: 'Play', items: [{ id: 'next', label: 'Play next', onChoose }] },
              { name: 'Empty', items: [] },
              {
                name: 'Folder',
                items: [{ id: 'here', label: 'Here', isCurrent: true, onChoose: vi.fn() }],
              },
            ]}
          />
        </DropdownPopup>
      </DropdownRoot>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('group', { name: 'Play' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Empty' })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Here' })).toHaveAttribute('aria-current', 'true');

    await userEvent.click(await screen.findByRole('menuitem', { name: 'Play next' }));

    expect(onChoose).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GroupedMenuItems.displayName).toBe('GroupedMenuItems');
  });
});
