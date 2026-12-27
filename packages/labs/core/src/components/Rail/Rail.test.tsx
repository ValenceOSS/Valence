import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { reduceMotion } from '@ValenceLabs/core/testing/reduceMotion';
import { Rail } from './Rail';

class SeenAtOnce {
  constructor(private readonly seen: (entries: { isIntersecting: boolean }[]) => void) {}

  observe(): void {
    this.seen([{ isIntersecting: false }]);
    this.seen([{ isIntersecting: true }]);
  }

  disconnect(): void {
    return undefined;
  }
}

const wide = (scroll = 2000, client = 500) => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
};

const films = (count: number) =>
  Array.from({ length: count }, (_, n) => <div key={n}>Film {n}</div>);

describe('Rail', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is a named row of cards', () => {
    render(
      <Rail title="Continue watching" count={2}>
        <div>Heat</div>
        <div>Arrival</div>
      </Rail>,
    );
    expect(screen.getByRole('region', { name: 'Continue watching' })).toHaveTextContent('Arrival');
  });

  it('turns a page back and forth with its arrows when it runs past its edge', () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(2000);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500);
    render(
      <Rail title="Continue watching" turns="arrows">
        <div>Heat</div>
      </Rail>,
    );
    expect(screen.getByRole('group', { name: 'Turn Continue watching' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Back a page of Continue watching' }),
    ).toBeInTheDocument();
  });

  it('names its arrows in the words it is given', () => {
    wide();
    render(
      <Rail
        title="Films"
        turnLabels={{ group: 'Tourner Films', back: 'Page précédente', forward: 'Page suivante' }}
      >
        <div>Heat</div>
      </Rail>,
    );
    expect(screen.getByRole('group', { name: 'Tourner Films' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page précédente' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page suivante' })).toBeInTheDocument();
  });

  it('links its title to everything in it', () => {
    render(
      <Rail title="Films" href="/films">
        <div>Heat</div>
      </Rail>,
    );
    expect(screen.getByRole('link', { name: /Films/u })).toHaveAttribute('href', '/films');
  });
  it('opens its title in place, through its link or as a button where it has none', () => {
    const onOpen = vi.fn();
    const { rerender } = render(
      <Rail title="Films" href="/films" onOpen={onOpen}>
        <div>Heat</div>
      </Rail>,
    );
    fireEvent.click(screen.getByRole('link', { name: /Films/u }));
    rerender(
      <Rail title="Films" onOpen={onOpen}>
        <div>Heat</div>
      </Rail>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Films/u }));
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
  it('turns a page of whole cards at a time, the other way in a right-to-left page', () => {
    wide();
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
    const scrollTo = vi.fn();
    render(
      <Rail title="Films" count={1200} tag={<span>New</span>} action={<span>See all</span>}>
        {films(6)}
      </Rail>,
    );
    screen.getByRole('list').scrollTo = scrollTo;
    expect(screen.getByText('1,200')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Forward a page of Films' }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 400, behavior: 'smooth' });
    screen.getByRole('list').style.direction = 'rtl';
    fireEvent.click(screen.getByRole('button', { name: 'Forward a page of Films' }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: -400, behavior: 'smooth' });
  });

  it('turns by most of its width when its cards have no width yet, and jumps for less motion', () => {
    reduceMotion();
    wide();
    const scrollTo = vi.fn();
    render(<Rail title="Films">{films(3)}</Rail>);
    screen.getByRole('list').scrollTo = scrollTo;
    fireEvent.click(screen.getByRole('button', { name: 'Forward a page of Films' }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 425, behavior: 'auto' });
  });

  it('shows dots for its pages instead of arrows when asked', () => {
    wide();
    const scrollTo = vi.fn();
    render(
      <Rail title="Films" turns="dots" titleHidden look="section" cards="poster">
        {films(4)}
      </Rail>,
    );
    expect(screen.queryByRole('group', { name: 'Turn Films' })).not.toBeInTheDocument();
    const [track] = screen.getAllByRole('list');
    if (track !== undefined) track.scrollTo = scrollTo;
    fireEvent.click(screen.getByRole('button', { name: /2/u }));
    expect(scrollTo).toHaveBeenCalled();
  });

  it('lays banners out a few to a page', () => {
    render(
      <Rail title="Picks" cards="banner">
        {films(2)}
      </Rail>,
    );
    expect(screen.getByRole('region', { name: 'Picks' })).toHaveAttribute('data-cards', 'banner');
  });

  it('draws more cards as it is scrolled towards its end', () => {
    wide(1200, 500);
    render(<Rail title="Films">{films(30)}</Rail>);
    expect(screen.queryByText('Film 29')).not.toBeInTheDocument();
    fireEvent.scroll(screen.getByRole('list'));
    expect(screen.getByText('Film 29')).toBeInTheDocument();
    fireEvent.scroll(screen.getByRole('list'));
  });

  it('plays its title and cards in once it comes into view', () => {
    vi.stubGlobal('IntersectionObserver', SeenAtOnce);
    const animate = vi.spyOn(HTMLElement.prototype, 'animate');
    const { rerender } = render(<Rail title="Films">{films(2)}</Rail>);
    expect(screen.getByRole('region', { name: 'Films' })).toHaveAttribute('data-arrived');
    expect(animate).toHaveBeenCalledTimes(3);
    reduceMotion();
    rerender(<Rail title="Films">{films(3)}</Rail>);
    expect(animate).toHaveBeenCalledTimes(4);
  });

  it('fits fewer, larger square cards to a page for music', () => {
    render(
      <Rail title="Albums" cards="square">
        <p>Blue</p>
      </Rail>,
    );
    expect(screen.getByText('Blue').closest('[data-cards]')).toHaveAttribute(
      'data-cards',
      'square',
    );
  });
});
