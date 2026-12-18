import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Play } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { ButtonContainer } from '@ValenceLabs/core/components/ButtonContainer/ButtonContainer';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { ButtonSplit } from '@ValenceLabs/core/components/ButtonSplit/ButtonSplit';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { Button } from './Button';

describe('Button', () => {
  it('runs its action when pressed', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('names an icon-only button by its label', () => {
    render(<Button icon={Play} label="Play" />);
    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('data-icon-only');
  });

  it('says it is busy while loading', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-busy', 'true');
  });

  it('can be switched off', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('says whether it is pressed', () => {
    render(<Button pressed>Shuffle</Button>);
    expect(screen.getByRole('button', { name: 'Shuffle' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens its menu', async () => {
    render(
      <Button icon={Play} label="More">
        <ButtonMenu>
          <DropdownItem>Rename</DropdownItem>
        </ButtonMenu>
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });

  it('splits off a menu of other ways to do it', async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick}>
        <ButtonContainer>
          Play
          <ButtonSplit label="Choose edition">
            <DropdownItem>1080p</DropdownItem>
          </ButtonSplit>
        </ButtonContainer>
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(onClick).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Choose edition' }));
    expect(await screen.findByRole('menuitem', { name: '1080p' })).toBeInTheDocument();
  });

  it('shows a count beside its label', () => {
    render(
      <Button count={120} countLabel="120 new">
        Inbox
      </Button>,
    );
    expect(screen.getByText('99+')).toBeInTheDocument();
  });
});
