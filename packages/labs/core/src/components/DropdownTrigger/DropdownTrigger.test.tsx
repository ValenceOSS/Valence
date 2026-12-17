import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { createRef } from 'react';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';

describe('DropdownTrigger', () => {
  it('opens the menu and hands its element to a ref', async () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <DropdownRoot>
        <DropdownTrigger ref={ref}>Options</DropdownTrigger>
        <DropdownPopup>
          <DropdownItem>Rename</DropdownItem>
        </DropdownPopup>
      </DropdownRoot>,
    );
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Options' }));
    await userEvent.click(screen.getByRole('button', { name: 'Options' }));
    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    expect(ref.current).toHaveAttribute('data-popup-open');
  });
});
