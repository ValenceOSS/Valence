import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DropdownRoot } from './DropdownRoot';

describe('DropdownRoot', () => {
  it('opens from its trigger and says so', async () => {
    const onOpenChange = vi.fn();
    render(
      <DropdownRoot onOpenChange={onOpenChange}>
        <DropdownTrigger>Options</DropdownTrigger>
        <DropdownPopup>
          <DropdownItem>Rename</DropdownItem>
        </DropdownPopup>
      </DropdownRoot>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Options' }));
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it('can start open', async () => {
    render(
      <DropdownRoot defaultOpen>
        <DropdownTrigger>Options</DropdownTrigger>
        <DropdownPopup>
          <DropdownItem>Rename</DropdownItem>
        </DropdownPopup>
      </DropdownRoot>,
    );
    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });
});
