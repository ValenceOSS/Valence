import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from './DropdownRadioItem';

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = 'Menu';

const open = () => userEvent.click(screen.getByRole('button', { name: 'Options' }));

describe('DropdownRadioItem', () => {
  it('says whether it is the one chosen', async () => {
    render(
      <Menu>
        <DropdownRadioGroup defaultValue="title">
          <DropdownRadioItem value="title">Title</DropdownRadioItem>
          <DropdownRadioItem value="year">Year</DropdownRadioItem>
        </DropdownRadioGroup>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole('menuitemradio', { name: 'Title' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: 'Year' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('carries a quiet note at its end', async () => {
    render(
      <Menu>
        <DropdownRadioGroup defaultValue="one">
          <DropdownRadioItem value="one">Season 1</DropdownRadioItem>
          <DropdownRadioItem value="specials" detail="Not in any library">
            Specials
          </DropdownRadioItem>
        </DropdownRadioGroup>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole('menuitemradio', { name: /Specials/u })).toHaveTextContent(
      'Not in any library',
    );
  });
});
