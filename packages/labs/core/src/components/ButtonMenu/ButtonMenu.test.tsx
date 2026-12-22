import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { describe, expect, it } from 'vitest';
import { ButtonMenu } from './ButtonMenu';

describe('ButtonMenu', () => {
  it('draws what it holds as it is', () => {
    render(<ButtonMenu>Rename</ButtonMenu>);
    expect(screen.getByText('Rename')).toBeInTheDocument();
  });

  it('keeps its menu within the room beside the button, and within the height asked', async () => {
    render(
      <>
        <Button>
          Sort
          <ButtonMenu>
            <DropdownItem>Title</DropdownItem>
          </ButtonMenu>
        </Button>
        <Button>
          Group
          <ButtonMenu maxHeight={240}>
            <DropdownItem>News</DropdownItem>
          </ButtonMenu>
        </Button>
      </>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sort' }));
    expect(await screen.findByRole('menu')).toHaveStyle({ maxHeight: 'var(--available-height)' });
    await userEvent.keyboard('{Escape}');

    await userEvent.click(screen.getByRole('button', { name: 'Group' }));
    expect((await screen.findAllByRole('menu')).at(-1)?.getAttribute('style')).toContain(
      'min(240px, var(--available-height))',
    );
  });
});
