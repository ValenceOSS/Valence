import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { MoreHorizontal } from '@keyline-icons/react';
import { TitleMenu } from '@ValenceLabs/screens/media/TitleMenu';

describe('TitleMenu', () => {
  it('offers what can be done to a title', async () => {
    render(
      <Button icon={MoreHorizontal} label="More">
        <ButtonMenu>
          <TitleMenu />
        </ButtonMenu>
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(await screen.findByRole('menuitem', { name: 'Mark as watched' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Fix match' })).toBeInTheDocument();
  });
});
