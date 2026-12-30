import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MusicTopBar } from './MusicTopBar';

describe('MusicTopBar', () => {
  it('holds the choices and, at the end, what acts on the page', () => {
    render(
      <MusicTopBar end={<span>Play</span>}>
        <span>Filters</span>
      </MusicTopBar>,
    );

    expect(screen.getByRole('banner')).toHaveClass('sticky');
    expect(screen.getByText('Filters')).toBeInTheDocument();
    expect(screen.getByText('Play')).toBeInTheDocument();
  });

  it('keeps the same edges on every page, those of a list of songs', () => {
    render(
      <MusicTopBar>
        <span>Search</span>
      </MusicTopBar>,
    );

    expect(screen.getByRole('banner')).toHaveClass('px-[calc(var(--music-lane)-0.75rem)]');
  });

  it('says how much the page shows before the end', () => {
    render(<MusicTopBar count="12 albums" />);

    expect(screen.getByText('12 albums')).toHaveClass('tabular-nums');
  });

  it('leaves the end empty where nothing acts on the page', () => {
    const { container } = render(
      <MusicTopBar>
        <span>Search</span>
      </MusicTopBar>,
    );

    expect(container.querySelector('header')?.children).toHaveLength(1);
  });
});
