import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aRadioStation } from '@ValenceScreens/testing/aRadioStation';
import { StationTile } from './StationTile';

const play = vi.hoisted(() => vi.fn());
const favourite = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/radio/usePlayStation', () => ({ usePlayStation: () => play }));
vi.mock('@ValenceScreens/radio/useFavouriteStation', () => ({
  useFavouriteStation: () => favourite,
}));

describe('StationTile', () => {
  it('names a station, where it is and two of what it plays, and plays it when chosen', async () => {
    renderInAnAddress(<StationTile station={aRadioStation()} />);

    expect(screen.getByText('GB · jazz · smooth')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Jazz FM/ }));

    expect(play).toHaveBeenCalledWith(aRadioStation());
  });

  it('draws its initials in place of a logo that will not load', () => {
    const { container } = renderInAnAddress(
      <StationTile station={aRadioStation({ logoUrl: 'https://radio.test/gone.png' })} />,
    );
    const logo = container.querySelector('img[src="https://radio.test/gone.png"]');

    expect(logo).not.toBeNull();

    if (logo !== null) {
      fireEvent.error(logo);
    }

    expect(container.querySelector('img[src="https://radio.test/gone.png"]')).toBeNull();
  });

  it('marks a favourite', () => {
    renderInAnAddress(
      <StationTile station={aRadioStation({ isFavourite: true, country: null })} />,
    );

    expect(screen.getByText('jazz · smooth')).toBeInTheDocument();
    expect(screen.getByLabelText('A favourite')).toBeInTheDocument();
  });

  it('plays a station and keeps it as a favourite from its menu', async () => {
    renderInAnAddress(<StationTile station={aRadioStation()} />);

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('button', { name: /Jazz FM/ }),
    });
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Add to favourites' }));

    expect(favourite).toHaveBeenCalledWith(aRadioStation(), true);

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('button', { name: /Jazz FM/ }),
    });
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Play' }));

    expect(play).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StationTile.displayName).toBe('StationTile');
  });
});
