import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aMediaSummary } from '@ValenceClient/testing/aMediaSummary';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { HrefOf } from '@ValenceScreens/navigation/HrefOf';
import { LibraryRail } from './LibraryRail';
import type { LibraryRailProps } from './LibraryRail.types';

const ARRIVAL = aMediaSummary();

const ALIEN = aMediaSummary({ id: '00000000-0000-4000-8000-0000000000f2', title: 'Alien' });

/**
 * Draws a rail of two films, with whatever a test cares about changed.
 *
 * @param change - What differs.
 * @returns What the rail was drawn with.
 */
const draw = (change: Partial<LibraryRailProps> = {}) => {
  const props: LibraryRailProps = {
    rail: { id: 'genre:Drama', title: 'Drama', items: [ARRIVAL, ALIEN] },
    isHome: false,
    progress: new Map(),
    flagOf: () => 'New',
    onPlayFilm: vi.fn(),
    onPlayShow: vi.fn(),
    onInspect: vi.fn(),
    ...change,
  };

  renderInAnAddress(<LibraryRail {...props} />);

  return props;
};

describe('LibraryRail', () => {
  it('draws a row named for the rail, with a card for each of its titles', () => {
    draw();

    const row = screen.getByRole('region', { name: 'Drama' });

    expect(within(row).getByRole('button', { name: /Arrival/ })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: /Alien/ })).toBeInTheDocument();
  });

  it('flags what is new only on the front page', () => {
    draw({ isHome: true });

    expect(screen.getByRole('button', { name: 'Arrival, New' })).toBeInTheDocument();
  });

  it('flags nothing on a page that is not the front one', () => {
    draw();

    expect(screen.queryByRole('button', { name: /, New$/ })).not.toBeInTheDocument();
  });

  it('opens the programme a rail is about from its title', async () => {
    const show = aMediaSummary({ seriesId: 'a-show', seriesTitle: 'Severance' });
    const { onOpenShow } = draw({
      rail: { id: 'show', title: 'Severance', items: [ARRIVAL], showOf: show },
      onOpenShow: vi.fn(),
    });

    await userEvent.click(screen.getByRole('button', { name: 'Severance' }));

    expect(onOpenShow).toHaveBeenCalledWith(show);
  });

  it('opens the page a row was drawn from from its title, where it leads somewhere', async () => {
    const opens = { section: 'search', filters: 'genre:Drama' } as const;
    const { onOpenRail } = draw({
      rail: { id: 'genre:Drama', title: 'Drama', items: [ARRIVAL, ALIEN], opens },
      onOpenRail: vi.fn(),
    });

    await userEvent.click(screen.getByRole('button', { name: 'Drama' }));

    expect(onOpenRail).toHaveBeenCalledWith(opens);
  });

  it('makes the title a link to that page, so it can be opened in a tab of its own', async () => {
    const opens = { section: 'search', filters: 'genre:Drama' } as const;
    const onOpenRail = vi.fn();

    renderInAnAddress(
      <HrefOf.Provider
        value={(change) => `/${String(change.section)}?filters=${String(change.filters)}`}
      >
        <LibraryRail
          rail={{ id: 'genre:Drama', title: 'Drama', items: [ARRIVAL, ALIEN], opens }}
          isHome
          progress={new Map()}
          flagOf={() => null}
          onPlayFilm={vi.fn()}
          onPlayShow={vi.fn()}
          onInspect={vi.fn()}
          onOpenRail={onOpenRail}
        />
      </HrefOf.Provider>,
    );

    const link = screen.getByRole('link', { name: 'Drama' });

    expect(link).toHaveAttribute('href', '/search?filters=genre:Drama');

    await userEvent.click(link);

    expect(onOpenRail).toHaveBeenCalledWith(opens);
  });

  it('keeps the title plain where the page does not open rows', () => {
    draw({
      rail: {
        id: 'genre:Drama',
        title: 'Drama',
        items: [ARRIVAL, ALIEN],
        opens: { section: 'search', filters: 'genre:Drama' },
      },
    });

    expect(screen.queryByRole('button', { name: 'Drama' })).toBeNull();
  });

  it('offers to keep the genre a row is drawn from off the home page', async () => {
    const { onKeepGenreOffHome } = draw({
      rail: { id: 'genre:Drama', title: 'Drama', items: [ARRIVAL, ALIEN], genre: 'Drama' },
      isHome: true,
      onKeepGenreOffHome: vi.fn(),
    });

    await userEvent.click(screen.getByRole('button', { name: 'Drama row options' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Hide Drama from home' }));

    expect(onKeepGenreOffHome).toHaveBeenCalledWith('Drama');
  });

  it('offers no menu on a row that is not drawn from a genre', () => {
    draw({
      rail: { id: 'recent', title: 'Recently added', items: [ARRIVAL, ALIEN] },
      isHome: true,
      onKeepGenreOffHome: vi.fn(),
    });

    expect(screen.queryByRole('button', { name: /row options$/ })).not.toBeInTheDocument();
  });

  it('names each episode of a programme’s own row on the front page', () => {
    const show = aMediaSummary({ seriesId: 'a-show', seriesTitle: 'Severance' });
    const episode = aMediaSummary({
      id: '00000000-0000-4000-8000-0000000000e1',
      title: 'Good News About Hell',
      seriesId: 'a-show',
      seriesTitle: 'Severance',
      seasonNumber: 1,
      episodeNumber: 1,
    });

    draw({
      rail: { id: 'show:a-show', title: 'Severance', items: [episode], showOf: show },
      isHome: true,
    });

    expect(screen.getByText('Good News About Hell')).toBeInTheDocument();
  });

  it('stands its titles on their posters where asked, more to a row', () => {
    draw({ isHome: true, drawsPosters: true });

    const row = screen.getByRole('region', { name: 'Drama' });

    expect(row.querySelector('ul')).toHaveClass('[--rail-per:3]', 'lg:[--rail-per:6]');
  });

  it('draws its cards at the usual size otherwise', () => {
    draw({ isHome: true });

    const row = screen.getByRole('region', { name: 'Drama' });

    expect(row.querySelector('ul')).toHaveClass('[--rail-per:2]', 'xl:[--rail-per:5]');
  });

  it('draws a round rail as large round pictures, each opening its programme', async () => {
    const onOpenShow = vi.fn();

    draw({
      rail: { id: 'your-shows', title: 'Your shows', items: [ARRIVAL], isRound: true },
      isHome: true,
      drawsPosters: true,
      onOpenShow,
    });

    await userEvent.click(screen.getByRole('button', { name: ARRIVAL.title }));

    expect(onOpenShow).toHaveBeenCalledWith(ARRIVAL);
    expect(document.querySelector('.rounded-full.aspect-square')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LibraryRail.displayName).toBe('LibraryRail');
  });
});
