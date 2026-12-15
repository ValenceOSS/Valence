import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Check as CheckIcon } from '@keyline-icons/react';
import { MediaCard } from './MediaCard';
import type * as MotionReact from 'motion/react';

const motion = vi.hoisted(() => ({ isReduced: false }));

vi.mock('motion/react', async () => ({
  ...(await vi.importActual<typeof MotionReact>('motion/react')),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

afterEach(() => {
  motion.isReduced = false;
});

describe('MediaCard', () => {
  it('is a single button covering the whole tile', async () => {
    const onSelect = vi.fn();
    const actor = userEvent.setup();
    render(<MediaCard title="Arrival" subtitle="2016" onSelect={onSelect} />);

    await actor.click(screen.getByRole('button', { name: /Arrival/ }));

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('lays the caller’s own overlay and a title logo over the artwork', () => {
    const { container } = render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        shape="wide"
        imageUrl="/backdrop.jpg"
        logoUrl="/logo.png"
        overlay={<span>Asked by Dan</span>}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText('Asked by Dan')).toBeInTheDocument();
    expect(container.querySelector('img[src="/logo.png"]')).not.toBeNull();
  });

  it('can be activated from the keyboard', async () => {
    const onSelect = vi.fn();
    const actor = userEvent.setup();
    render(<MediaCard title="Arrival" subtitle="2016" onSelect={onSelect} />);

    await actor.tab();
    await actor.keyboard('{Enter}');

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('shows where the keyboard is, so a rail can be walked without a mouse', async () => {
    const actor = userEvent.setup();
    render(<MediaCard title="Arrival" subtitle="2016" onSelect={vi.fn()} />);

    await actor.tab();

    const card = screen.getByRole('button');

    expect(card).toHaveFocus();
    expect(card).toHaveClass('focus-visible:focus-ring');
  });

  it('shows the title and subtitle', () => {
    render(<MediaCard title="Arrival" subtitle="2016 · 1:56" onSelect={vi.fn()} />);

    expect(screen.getByText('Arrival')).toBeInTheDocument();
    expect(screen.getByText('2016 · 1:56')).toBeInTheDocument();
  });

  it('shows badges when given them', () => {
    render(
      <MediaCard title="Arrival" subtitle="2016" badges={['4K', 'HDR10']} onSelect={vi.fn()} />,
    );

    expect(screen.getByText('4K')).toBeInTheDocument();
    expect(screen.getByText('HDR10')).toBeInTheDocument();
  });

  it('falls back to the first letter when there is no artwork', () => {
    render(<MediaCard title="arrival" subtitle="2016" onSelect={vi.fn()} />);

    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('shows artwork when it exists', () => {
    render(<MediaCard title="Arrival" subtitle="2016" imageUrl="/poster.jpg" onSelect={vi.fn()} />);

    expect(screen.getByRole('presentation', { hidden: true })).toHaveAttribute(
      'src',
      '/poster.jpg',
    );
  });

  it('does not announce the poster twice', () => {
    render(<MediaCard title="Arrival" subtitle="2016" imageUrl="/poster.jpg" onSelect={vi.fn()} />);

    expect(screen.getByRole('button', { name: /^Arrival\s*2016$/u })).toBeInTheDocument();
  });

  it('draws no play mark over the artwork, since a card no longer plays when it is rested on', () => {
    const { container } = render(
      <MediaCard title="Dune" subtitle="2021" imageUrl="/dune.jpg" onSelect={vi.fn()} />,
    );

    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });

  it('ticks a card that has been watched all the way through, and draws no bar over it', () => {
    render(<MediaCard title="Arrival" subtitle="2016" watchedFraction={1} onSelect={vi.fn()} />);

    expect(screen.getByRole('img', { name: 'Watched' })).toBeInTheDocument();
  });

  it('draws a bar, and no tick, for something only part watched', () => {
    render(<MediaCard title="Arrival" subtitle="2016" watchedFraction={0.4} onSelect={vi.fn()} />);

    expect(screen.queryByRole('img', { name: 'Watched' })).not.toBeInTheDocument();
  });

  it('draws a status bar along the foot of the artwork, filled to how much is there', () => {
    render(
      <MediaCard
        title="Show"
        subtitle=""
        meter={{ fraction: 0.25, tone: 'busy', label: 'Show · Downloading' }}
        onSelect={vi.fn()}
      />,
    );

    const bar = screen.getByRole('img', { name: 'Show · Downloading' });
    const filled = bar.querySelector('.bg-busy');

    expect(filled).toHaveStyle({ width: '25%' });
  });

  it('keeps a status bar within the artwork whatever it is told', () => {
    render(
      <MediaCard
        title="Show"
        subtitle=""
        meter={{ fraction: 3, tone: 'success', label: 'Show · In the library' }}
        onSelect={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('img', { name: 'Show · In the library' }).querySelector('.bg-success'),
    ).toHaveStyle({ width: '100%' });
  });

  it('draws square artwork, as an album cover is', () => {
    render(
      <MediaCard
        title="Album"
        subtitle=""
        shape="square"
        imageUrl="/cover.jpg"
        onSelect={vi.fn()}
      />,
    );

    expect(document.querySelector('.aspect-square')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MediaCard.displayName).toBe('MediaCard');
  });

  it('sets a lead card apart by wearing its title over the artwork', () => {
    render(
      <MediaCard title="Arrival" subtitle="2016" emphasis="lead" shape="wide" onSelect={vi.fn()} />,
    );

    const card = screen.getByRole('button', { name: /Arrival/ });
    const title = screen.getByText('Arrival');

    expect(card.querySelector('img, span[aria-hidden]')).not.toBeNull();
    expect(title.className).toContain('text-on-scrim');
  });

  it('shows badges over the artwork, where they stay readable', () => {
    render(
      <MediaCard title="Arrival" subtitle="2016" badges={['4K', 'HDR10']} onSelect={vi.fn()} />,
    );

    expect(screen.getByText('4K')).toHaveClass('bg-overlay');
  });

  it('draws the card without its motion for somebody who asked for less', () => {
    motion.isReduced = true;

    render(<MediaCard title="Arrival" subtitle="2016" onSelect={vi.fn()} />);

    expect(screen.getByText('Arrival')).toBeInTheDocument();
  });

  it('marks the corner of the artwork with an icon for one fact worth a glance', () => {
    render(
      <MediaCard
        title="Dune"
        subtitle="2021"
        onSelect={vi.fn()}
        corner={{ icon: CheckIcon, label: 'In the library' }}
      />,
    );

    expect(screen.getByRole('img', { name: 'In the library' })).toBeInTheDocument();
  });

  it('draws no corner mark unless asked', () => {
    render(<MediaCard title="Dune" subtitle="2021" onSelect={vi.fn()} />);

    expect(screen.queryByRole('img', { name: 'In the library' })).not.toBeInTheDocument();
  });

  it('shows a badge short and says what it means in full, on hover and out loud', async () => {
    render(
      <MediaCard
        title="Golden Son"
        subtitle=""
        badges={[{ label: '#2', hint: 'Red Rising, book 2' }]}
        onSelect={() => {}}
      />,
    );

    const badge = screen.getByRole('img', { name: 'Red Rising, book 2' });

    expect(badge).toHaveTextContent('#2');

    await userEvent.hover(badge);

    const said = (await screen.findAllByText('Red Rising, book 2')).find(
      (found) => found.closest('[data-slot="tooltip-content"]') !== null,
    );

    expect(said).toBeDefined();
  });

  it('shows a count in the corner, says what it means, and draws nothing for none', () => {
    const { rerender } = render(
      <MediaCard
        title="Severance"
        subtitle=""
        count={3}
        countLabel="3 episodes left"
        onSelect={() => {}}
      />,
    );

    expect(screen.getByRole('img', { name: '3 episodes left' })).toHaveTextContent('3');

    rerender(
      <MediaCard title="Severance" subtitle="" count={0} countLabel="" onSelect={() => {}} />,
    );

    expect(screen.queryByRole('img', { name: /left/ })).not.toBeInTheDocument();
  });

  it('wears the mark of the server something comes from, where that is another', () => {
    render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        onSelect={vi.fn()}
        origin={{ initial: 'F', colour: '#e8503a', ink: 'light', label: 'From Films' }}
      />,
    );

    expect(screen.getByRole('img', { name: 'From Films' })).toHaveTextContent('F');
  });

  it('draws up to three servers’ marks, and past that two and how many more', () => {
    const mark = (name: string) => ({
      initial: name[0] ?? '',
      colour: '#e8503a',
      ink: 'light' as const,
      label: `From ${name}`,
    });
    const { rerender } = render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        onSelect={vi.fn()}
        origin={mark('Films')}
        alsoFrom={[mark('Anime'), mark('Home')]}
      />,
    );

    expect(screen.getByRole('img', { name: 'From Home' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /more servers have it/ })).not.toBeInTheDocument();

    rerender(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        onSelect={vi.fn()}
        origin={mark('Films')}
        alsoFrom={[mark('Anime'), mark('Home'), mark('Cinema')]}
      />,
    );

    expect(screen.getByRole('img', { name: 'From Anime' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'From Home' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 more servers have it' })).toHaveTextContent('+2');
  });

  it('is a link where it is told where it goes, which a plain click still opens through onSelect', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <MediaCard title="Arrival" subtitle="2016" href="/films?inspecting=a" onSelect={onSelect} />,
    );

    const link = screen.getByRole('link', { name: /Arrival/ });

    expect(link).toHaveAttribute('href', '/films?inspecting=a');

    await user.click(link);

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('shows the words of a status drawn as only its mark while the card has keyboard focus', async () => {
    const actor = userEvent.setup();
    render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        status={{ label: 'Available · 6 of 10', tone: 'success', isIconOnly: true }}
        onSelect={vi.fn()}
      />,
    );

    const tip = () => document.querySelector('[data-slot="tooltip-content"]');
    const card = screen.getByRole('button');
    const matches = card.matches.bind(card);

    vi.spyOn(card, 'matches').mockImplementation(
      (selector) => selector === ':focus-visible' || matches(selector),
    );

    expect(tip()).toBeNull();

    await actor.tab();

    await waitFor(() => {
      expect(tip()).toHaveTextContent('Available · 6 of 10');
    });

    await actor.tab();

    await waitFor(() => {
      expect(tip()).toBeNull();
    });
  });

  it('keeps the words of a status drawn as only its mark hidden when the card is clicked', async () => {
    const actor = userEvent.setup();
    render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        status={{ label: 'Available · 6 of 10', tone: 'success', isIconOnly: true }}
        onSelect={vi.fn()}
      />,
    );

    const card = screen.getByRole('button');
    const matches = card.matches.bind(card);

    vi.spyOn(card, 'matches').mockImplementation(
      (selector) => selector !== ':focus-visible' && matches(selector),
    );

    await actor.click(card);

    expect(card).toHaveFocus();
    expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull();
  });

  it('closes the words of a status drawn as only its mark once neither the pointer nor focus is on it', async () => {
    const actor = userEvent.setup();
    render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        status={{ label: 'Available · 6 of 10', tone: 'success', isIconOnly: true }}
        onSelect={vi.fn()}
      />,
    );

    const tip = () => document.querySelector('[data-slot="tooltip-content"]');
    const card = screen.getByRole('button');
    const mark = screen.getByRole('img', { name: 'Available · 6 of 10' });
    const matches = card.matches.bind(card);

    vi.spyOn(card, 'matches').mockImplementation(
      (selector) => selector === ':focus-visible' || matches(selector),
    );

    await actor.hover(mark);

    await waitFor(() => {
      expect(tip()).toHaveTextContent('Available · 6 of 10');
    });

    await actor.tab();
    await actor.unhover(mark);
    await actor.pointer({ target: document.body, coords: { clientX: 400, clientY: 400 } });

    expect(tip()).toHaveTextContent('Available · 6 of 10');

    await actor.tab();

    await waitFor(() => {
      expect(tip()).toBeNull();
    });
  });

  it('keeps the words of a status drawn as only its mark up while the pointer stays on it after focus leaves', async () => {
    const actor = userEvent.setup();
    render(
      <MediaCard
        title="Arrival"
        subtitle="2016"
        status={{ label: 'Available · 6 of 10', tone: 'success', isIconOnly: true }}
        onSelect={vi.fn()}
      />,
    );

    const tip = () => document.querySelector('[data-slot="tooltip-content"]');
    const card = screen.getByRole('button');
    const mark = screen.getByRole('img', { name: 'Available · 6 of 10' });
    const matches = card.matches.bind(card);

    vi.spyOn(card, 'matches').mockImplementation(
      (selector) => selector === ':focus-visible' || matches(selector),
    );

    await actor.tab();
    await actor.hover(mark);
    await actor.tab();

    expect(tip()).toHaveTextContent('Available · 6 of 10');

    await actor.unhover(mark);

    await waitFor(() => {
      expect(tip()).toBeNull();
    });
  });
});
