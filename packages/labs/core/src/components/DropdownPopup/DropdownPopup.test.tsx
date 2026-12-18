import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = 'Menu';

const open = () => userEvent.click(screen.getByRole('button', { name: 'Options' }));

describe('DropdownPopup', () => {
  it('holds the menu, named', async () => {
    render(
      <Menu>
        <DropdownItem>Rename</DropdownItem>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole('menu', { name: 'Options' })).toContainElement(
      screen.getByRole('menuitem', { name: 'Rename' }),
    );
  });

  it('closes on Escape', async () => {
    render(
      <Menu>
        <DropdownItem>Rename</DropdownItem>
      </Menu>,
    );
    await open();
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Options' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
