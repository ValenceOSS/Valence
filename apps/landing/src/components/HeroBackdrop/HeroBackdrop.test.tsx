import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HeroBackdrop } from './HeroBackdrop';

vi.mock('@ValenceUI/TideGround', () => ({ TideGround: () => <div data-testid="tide" /> }));

vi.mock('@ValenceUI/FilmGrain', () => ({ FilmGrain: () => <div data-testid="grain" /> }));

describe('HeroBackdrop', () => {
  it('lays grain over the tide, behind everything and hidden from screen readers', () => {
    const { container, getByTestId } = render(<HeroBackdrop />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden');
    expect(container.firstElementChild).toHaveClass('pointer-events-none', '-z-10');
    expect(getByTestId('tide')).toBeInTheDocument();
    expect(getByTestId('grain')).toBeInTheDocument();
  });

  it('stands as tall as the hero asks', () => {
    const { container } = render(<HeroBackdrop className="h-[30rem]" />);

    expect(container.firstElementChild).toHaveClass('h-[30rem]');
  });
});
