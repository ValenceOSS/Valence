import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('renders its children as an accessible button', () => {
    render(<Button>Play</Button>);

    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('hands its element to a caller that moves focus between several of it', () => {
    const ref = createRef<HTMLButtonElement>();

    render(<Button ref={ref}>Play</Button>);

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Play' }));
  });

  it('rings itself only for a keyboard, in the quiet focus ring', () => {
    render(<Button>Play</Button>);

    expect(screen.getByRole('button', { name: 'Play' })).toHaveClass('focus-visible:focus-ring');
  });

  it('defaults to type button so it never submits a form implicitly', () => {
    render(<Button>Play</Button>);

    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('type', 'button');
  });

  it('calls onClick when pressed', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Play</Button>);

    await user.click(screen.getByRole('button', { name: 'Play' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not call onClick when disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button disabled onClick={onClick}>
        Play
      </Button>,
    );

    await user.click(screen.getByRole('button', { name: 'Play' }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it('marks itself busy and disabled while loading', () => {
    render(<Button isLoading>Play</Button>);

    const button = screen.getByRole('button', { name: /Play/ });

    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
  });

  it('shows a spinner while loading', () => {
    render(<Button isLoading>Play</Button>);

    expect(screen.getByRole('status', { name: 'Working' })).toBeInTheDocument();
  });

  it('shows no spinner when not loading', () => {
    render(<Button>Play</Button>);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('lets a caller class override a variant default', () => {
    render(<Button className="bg-danger">Play</Button>);

    expect(screen.getByRole('button', { name: 'Play' })).toHaveClass('bg-danger');
  });

  it('offers the confirming treatment for the answer a dialog is asking for', () => {
    render(<Button variant="confirm">Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass(
      'bg-[var(--color-confirm)]',
      'text-[var(--color-on-confirm)]',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(Button.displayName).toBe('Button');
  });

  it('offers a filled treatment for the controls that matter most', () => {
    render(<Button variant="glossy">Play</Button>);

    const play = screen.getByRole('button', { name: 'Play' });

    expect(play).toHaveClass('bg-[var(--surface-hover)]', 'text-text');
    expect(play).not.toHaveClass('valence-raise');
  });

  it('paints every filled control flat, with a hairline rather than a gradient', () => {
    render(<Button variant="secondary">Share</Button>);

    const share = screen.getByRole('button', { name: 'Share' });

    expect(share).toHaveClass('border', 'bg-[var(--surface-hover)]');
    expect(share).not.toHaveClass('valence-raise');
  });

  it('paints no filled control black, so a secondary button is the same gray as the default', () => {
    render(
      <>
        <Button variant="secondary">Share</Button>
        <Button variant="glossy">Play</Button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Share' }).className).not.toContain('bg-background');
    expect(screen.getByRole('button', { name: 'Share' }).className).toContain(
      'bg-[var(--surface-hover)]',
    );
  });

  it('draws a subtle button muted until it is pointed at, with nothing behind it', () => {
    render(<Button variant="subtle">Artist</Button>);

    const button = screen.getByRole('button', { name: 'Artist' });

    expect(button).toHaveClass('bg-transparent', 'text-text-muted', 'hover:text-text');
  });

  it("draws the Discord button in Discord's blue, a touch deeper so white text reads", () => {
    render(<Button variant="discord">Join us</Button>);

    expect(screen.getByRole('button', { name: 'Join us' })).toHaveClass('bg-[#5662f0]');
  });

  it('draws a row button the full width of its list, lit only when pointed at', () => {
    render(<Button variant="row">Open the album</Button>);

    expect(screen.getByRole('button', { name: 'Open the album' })).toHaveClass(
      'w-full',
      'text-start',
      'bg-transparent',
      'hover:bg-[var(--surface-hover)]',
    );
  });

  it('draws a window control as a flat block lit under the pointer, and close in red', () => {
    render(
      <>
        <Button variant="windowControl" label="Minimise" />
        <Button variant="windowClose" label="Close" />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Minimise' })).toHaveClass(
      'rounded-none',
      'hover:bg-[var(--surface-hover)]',
      'active:scale-100',
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass(
      'rounded-none',
      'hover:bg-danger',
      'hover:text-destructive-foreground',
    );
  });

  it('draws the main action in the confirming colour and fills the dangerous one in its own colour', () => {
    render(
      <>
        <Button variant="confirm">Save</Button>
        <Button variant="danger">Delete</Button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('bg-[var(--color-confirm)]');
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('bg-danger');
  });

  it('leaves a control that is not meant to look like one without a fill or an edge', () => {
    render(<Button variant="ghost">Dismiss</Button>);

    expect(screen.getByRole('button', { name: 'Dismiss' })).not.toHaveClass('border');
  });

  it('centres the label of a subtle button in its box, as every other button does', () => {
    render(
      <Button variant="subtle" size="xs">
        Clear all
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Clear all' })).toHaveClass(
      'items-center',
      'justify-center',
    );
  });

  it('rounds a pill of text all the way, so it reads as one soft shape', () => {
    render(<Button isPill>Play</Button>);

    expect(screen.getByRole('button', { name: 'Play' })).toHaveClass('rounded-full');
  });

  it('is a rounded box otherwise', () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('rounded-lg');
  });

  it('offers a size small enough to sit in a strip of heading', () => {
    render(
      <>
        <Button size="xs">Add a webhook</Button>
        <Button size="xs" isIconOnly label="Reload">
          <span aria-hidden>x</span>
        </Button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Add a webhook' })).toHaveClass('h-6', 'text-xs');
    expect(screen.getByRole('button', { name: 'Reload' })).toHaveClass('size-6');
  });

  it('offers a size for a hero control', () => {
    render(
      <Button size="xl" variant="glossy">
        Watch now
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Watch now' })).toHaveClass('h-11');
  });

  describe('wearing only an icon', () => {
    it('takes its accessible name from the label, since a glyph has none', () => {
      render(
        <Button isIconOnly label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      expect(screen.getByRole('button', { name: 'Mute' })).toBeInTheDocument();
    });

    it('becomes square rather than a box with words in it', () => {
      render(
        <Button isIconOnly size="md" label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Mute' });

      expect(button).toHaveClass('size-8');
      expect(button).not.toHaveClass('px-3');
    });

    it('wears the same corner as everything else, since an icon is not a reason to be round', () => {
      render(
        <Button isIconOnly label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Mute' });

      expect(button).toHaveClass('rounded-lg');
      expect(button).not.toHaveClass('rounded-full');
    });

    it('is a circle where one was asked for, which is what a pill means for a glyph', () => {
      render(
        <Button isIconOnly isPill label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      expect(screen.getByRole('button', { name: 'Mute' })).toHaveClass('rounded-full');
    });

    it('still calls onClick', async () => {
      const onClick = vi.fn();
      const user = userEvent.setup();
      render(
        <Button isIconOnly label="Mute" onClick={onClick}>
          <span aria-hidden>x</span>
        </Button>,
      );

      await user.click(screen.getByRole('button', { name: 'Mute' }));

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('still refuses to be pressed when disabled', async () => {
      const onClick = vi.fn();
      const user = userEvent.setup();
      render(
        <Button isIconOnly label="Mute" disabled onClick={onClick}>
          <span aria-hidden>x</span>
        </Button>,
      );

      await user.click(screen.getByRole('button', { name: 'Mute' }));

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('naming itself', () => {
    it('shows the label to whoever rests a pointer on it', async () => {
      const user = userEvent.setup();
      render(
        <Button isIconOnly label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      await user.hover(screen.getByRole('button', { name: 'Mute' }));

      expect(await screen.findByText('Mute')).toBeInTheDocument();
    });

    it('keeps quiet when the name is already written beside it', async () => {
      const user = userEvent.setup();
      render(
        <Button label="Mute" hasTooltip={false}>
          Mute
        </Button>,
      );

      await user.hover(screen.getByRole('button', { name: 'Mute' }));

      expect(screen.getAllByText('Mute')).toHaveLength(1);
    });
  });

  describe('saying what is in force', () => {
    it('says it is pressed rather than only looking it', () => {
      render(<Button isActive>Subtitles</Button>);

      expect(screen.getByRole('button', { name: 'Subtitles' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('claims nothing when it is not a toggle', () => {
      render(<Button>Subtitles</Button>);

      expect(screen.getByRole('button', { name: 'Subtitles' })).not.toHaveAttribute('aria-pressed');
    });
  });

  describe('named looks rather than classes at the call site', () => {
    it('offers a treatment for a control laid over artwork', () => {
      render(<Button variant="overlay">Close</Button>);

      const button = screen.getByRole('button', { name: 'Close' });

      expect(button).toHaveClass('bg-overlay');
      expect(button).toHaveClass('text-on-scrim');
    });

    it('paints an overlay control from tokens, so a theme can move it', () => {
      render(<Button variant="overlay">Close</Button>);

      expect(screen.getByRole('button', { name: 'Close' })).not.toHaveClass('bg-shade/50');
    });

    it('offers a treatment for text that reads as a way somewhere', () => {
      render(<Button variant="link">A Sign of Affection</Button>);

      expect(screen.getByRole('button', { name: 'A Sign of Affection' })).toHaveClass(
        'underline-offset-4',
      );
    });

    it('offers a heading that leads somewhere without underlining it', () => {
      render(<Button variant="heading">Christmas films</Button>);

      expect(screen.getByRole('button', { name: 'Christmas films' })).not.toHaveClass(
        'hover:underline',
      );
    });
  });

  describe('painted by its caller', () => {
    it('imposes no layout on an episode row, a card or a menu row that draws its own', () => {
      render(
        <Button variant="bare" size="none" className="flex flex-col text-start">
          Season 2
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Season 2' });

      expect(button).not.toHaveClass('items-center');
      expect(button).not.toHaveClass('justify-center');
      expect(button).not.toHaveClass('shrink-0');
    });

    it('still centres a control that is not bare', () => {
      render(<Button>Play</Button>);

      const button = screen.getByRole('button', { name: 'Play' });

      expect(button).toHaveClass('items-center');
      expect(button).toHaveClass('justify-center');
    });

    it('keeps a box to lay its own contents out in', () => {
      render(<Button variant="bare" size="none" label="Use red" className="size-9" />);

      expect(screen.getByRole('button', { name: 'Use red' })).toHaveClass('inline-flex');
    });

    it('leaves corners to the caller too', () => {
      render(
        <Button variant="bare" size="none">
          Season 2
        </Button>,
      );

      expect(screen.getByRole('button', { name: 'Season 2' })).not.toHaveClass('rounded-lg');
    });

    it('brings no skin of its own when bare', () => {
      render(
        <Button variant="bare" size="none" className="text-start">
          Season 2
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Season 2' });

      expect(button).not.toHaveClass('bg-accent');
      expect(button).not.toHaveClass('h-10');
      expect(button).toHaveClass('text-start');
    });

    it('keeps the behaviour of a button while wearing none of its look', async () => {
      const onClick = vi.fn();
      const user = userEvent.setup();
      render(
        <Button variant="bare" size="none" onClick={onClick}>
          Season 2
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Season 2' });

      expect(button).toHaveAttribute('type', 'button');

      await user.click(button);

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('can be its own content, for a control that is a coloured square', () => {
      render(<Button variant="bare" size="none" label="Use red" />);

      expect(screen.getByRole('button', { name: 'Use red' })).toBeEmptyDOMElement();
    });
  });

  it('offers a solid raised button for something floating over a picture', () => {
    render(<Button variant="raised">Back to top</Button>);

    const raised = screen.getByRole('button', { name: 'Back to top' });

    expect(raised).toHaveClass('bg-surface-raised', 'shadow-[var(--shadow-lifted)]');
    expect(raised).not.toHaveClass('bg-[var(--surface-hover)]');
  });
});
