import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Play } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { InputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroup';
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

  it('draws a destructive secondary in the error colour', () => {
    render(<Button variant="secondary-danger">Sign out</Button>);
    expect(screen.getByRole('button', { name: 'Sign out' })).toHaveClass(
      'text-(--color-error-ink)',
    );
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

  it('keeps the name it is given when it opens a menu and shows words', () => {
    render(
      <Button aria-label="Filter films">
        Filters
        <ButtonMenu>
          <DropdownItem>Films</DropdownItem>
        </ButtonMenu>
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Filter films' })).toHaveTextContent('Filters');
  });

  it('looks pressed with a menu too, such as a filter that is narrowing', () => {
    render(
      <Button icon={Play} label="Filter" pressed>
        <ButtonMenu>
          <DropdownItem>Films</DropdownItem>
        </ButtonMenu>
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveAttribute('data-pressed');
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
  it('marks a count with a dot where it is too small an icon to hold the number', () => {
    const { container } = render(
      <Button size="xs" icon={Play} label="Inbox" count={120} countLabel="120 unread" />,
    );

    expect(screen.getByRole('button', { name: 'Inbox, 120 unread' })).toHaveTextContent('');
    expect(container.querySelector('[data-slot="count-dot"]')).not.toBeNull();
  });

  it('draws the dot in the colour that stands out from a filled button', () => {
    const { container } = render(
      <>
        <Button size="xs" variant="primary" icon={Play} label="Filled" count={1} />
        <Button size="xs" variant="ghost" icon={Play} label="Clear" count={1} />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Filled, 1 new' })).toHaveClass(
      '[--mark:var(--on-tone)]',
    );
    expect(screen.getByRole('button', { name: 'Clear, 1 new' })).toHaveClass(
      '[--mark:var(--tone)]',
    );
    container.querySelectorAll('[data-slot="count-dot"]').forEach((dot) => {
      expect(dot).toHaveClass('bg-(--mark)');
    });
  });

  it('speaks its count and progress with its label when it is only an icon', () => {
    const { rerender } = render(<Button icon={Play} label="Inbox" count={120} progress={42} />);
    expect(screen.getByRole('button', { name: 'Inbox, 120 new, Watched 42%' })).toBeInTheDocument();
    expect(screen.getByText('99+')).toBeInTheDocument();
    rerender(<Button icon={Play} label="Inbox" count={3} countLabel="3 unread" tooltip={false} />);
    expect(screen.getByRole('button', { name: 'Inbox, 3 unread' })).toBeInTheDocument();
  });

  it('shows a dashed outline, an avatar, and a second face to swap to', () => {
    const { container } = render(
      <InputGroup size="sm" shape="pill">
        <Button variant="dashed" avatar={{ name: 'Ada' }} swap="Go" shadow loading>
          Play
        </Button>
      </InputGroup>,
    );
    const button = screen.getByRole('button', { name: /Play/u });
    expect(button).toHaveAttribute('data-size', 'sm');
    expect(button).toHaveAttribute('data-swap');
    expect(container.querySelector('[data-slot="dash"]')).toBeInTheDocument();
  });

  it('asks to be held down before it acts, and says so', () => {
    render(<Button hold={{ onConfirm: vi.fn(), done: 'Deleted' }}>Delete</Button>);
    expect(screen.getByText('Press and hold to confirm.')).toBeInTheDocument();
    expect(screen.getByText('Deleted')).toBeInTheDocument();
  });
});
