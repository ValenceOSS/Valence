import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilmGrain } from './FilmGrain';

const grain = vi.hoisted((): { tile: string | null } => ({ tile: 'data:image/png;base64,AA' }));

vi.mock('./drawGrain', () => ({ drawGrain: () => grain.tile }));

describe('FilmGrain', () => {
  it('lays its grain over what it covers', () => {
    const { container } = render(<FilmGrain className="rounded-3xl" />);
    const layer = container.firstElementChild;

    expect(layer).toHaveAttribute('aria-hidden');
    expect(layer).toHaveClass('rounded-3xl');
    expect(layer).toHaveStyle({ backgroundImage: 'url(data:image/png;base64,AA)' });
  });

  it('draws nothing where no grain could be painted', () => {
    grain.tile = null;

    const { container } = render(<FilmGrain />);

    expect(container).toBeEmptyDOMElement();
  });
});
