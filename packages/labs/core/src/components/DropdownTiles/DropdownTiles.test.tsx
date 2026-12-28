import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { DropdownTile } from '@ValenceLabs/core/components/DropdownTile/DropdownTile';
import { DropdownTiles } from './DropdownTiles';

const open = (names: string[]) => {
  render(
    <DropdownRoot>
      <DropdownTrigger>Account</DropdownTrigger>
      <DropdownPopup label="Account">
        <DropdownTiles label="Profiles">
          {names.map((name) => (
            <DropdownTile key={name} face={<span />}>
              {name}
            </DropdownTile>
          ))}
        </DropdownTiles>
      </DropdownPopup>
    </DropdownRoot>,
  );
  return userEvent.click(screen.getByRole('button', { name: 'Account' }));
};

describe('DropdownTiles', () => {
  it('gathers the tiles under their name, sharing the width between them', async () => {
    await open(['Sam', 'Kit']);
    const group = await screen.findByRole('group', { name: 'Profiles' });
    expect(group).toContainElement(screen.getByRole('menuitem', { name: 'Kit' }));
    expect(screen.getByRole('menuitem', { name: 'Sam' }).parentElement).toHaveClass(
      'auto-cols-[50%]',
    );
  });

  it('keeps four in view and scrolls the rest', async () => {
    await open(['A', 'B', 'C', 'D', 'E']);
    expect((await screen.findByRole('menuitem', { name: 'E' })).parentElement).toHaveClass(
      'auto-cols-[25%]',
    );
  });
});
