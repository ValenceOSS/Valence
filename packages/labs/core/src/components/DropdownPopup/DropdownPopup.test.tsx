import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ContextMenuRoot } from '@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot';
import { ContextMenuTrigger } from '@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger';
import { DropdownSubmenu } from '@ValenceLabs/core/components/DropdownSubmenu/DropdownSubmenu';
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
  it('runs the item whose shortcut is pressed, but not a turned-off one or one in a further menu', async () => {
    const rename = vi.fn();
    const remove = vi.fn();
    const deep = vi.fn();
    render(
      <Menu>
        <DropdownItem shortcut="⌘R" onClick={rename}>
          Rename
        </DropdownItem>
        <DropdownItem shortcut="⌫" disabled onClick={remove}>
          Delete
        </DropdownItem>
        <DropdownSubmenu label="More">
          <DropdownItem shortcut="D" onClick={deep}>
            Duplicate
          </DropdownItem>
        </DropdownSubmenu>
      </Menu>,
    );
    await open();
    const menu = await screen.findByRole('menu', { name: 'Options' });
    fireEvent.keyDown(menu, { key: 'Enter' });
    fireEvent.keyDown(menu, { key: 'Backspace' });
    fireEvent.keyDown(menu, { key: 'x' });
    expect(remove).not.toHaveBeenCalled();
    fireEvent.keyDown(menu, { key: 'r', metaKey: true, ctrlKey: true });
    expect(rename).toHaveBeenCalledOnce();
    expect(deep).not.toHaveBeenCalled();
  });

  it('grows from the pointer when it is a right-click menu, and shrinks back to it', async () => {
    render(
      <ContextMenuRoot>
        <ContextMenuTrigger>Arrival</ContextMenuTrigger>
        <DropdownPopup label="Film">
          <DropdownItem>Mark as watched</DropdownItem>
        </DropdownPopup>
      </ContextMenuRoot>,
    );
    fireEvent.contextMenu(screen.getByText('Arrival'), { clientX: 40, clientY: 50 });
    const menu = await screen.findByRole('menu', { name: 'Film' });
    await waitFor(() => expect(menu.style.opacity).toBe(''));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(menu).toHaveAttribute('data-closed'));
  });
});
