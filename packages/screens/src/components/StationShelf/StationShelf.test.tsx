import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aRadioStation } from '@ValenceScreens/testing/aRadioStation';
import { StationShelf } from './StationShelf';

vi.mock('@ValenceClient/radio/usePlayStation', () => ({ usePlayStation: () => vi.fn() }));
vi.mock('@ValenceScreens/radio/useFavouriteStation', () => ({
  useFavouriteStation: () => vi.fn(),
}));

describe('StationShelf', () => {
  it('shelves stations under a heading', () => {
    renderInAnAddress(
      <StationShelf
        heading="Your stations"
        stations={[aRadioStation(), aRadioStation({ key: 'rb:2', name: 'Rock FM' })]}
        layout="grid"
        action={<span>more</span>}
      />,
    );

    expect(screen.getByRole('region', { name: 'Your stations' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Rock FM/ })).toBeInTheDocument();
    expect(screen.getByText('more')).toBeInTheDocument();
  });

  it('draws nothing with no stations', () => {
    const { container } = renderInAnAddress(<StationShelf heading="Nothing" stations={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StationShelf.displayName).toBe('StationShelf');
  });
});
