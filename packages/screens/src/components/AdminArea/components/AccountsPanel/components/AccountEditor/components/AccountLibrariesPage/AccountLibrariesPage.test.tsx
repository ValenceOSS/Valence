import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import {
  fetchLibraryAccess,
  setCeiling,
  setLibraryAccess,
} from '@ValenceClient/admin/fetchLibraryAccess';
import type { Refusal } from '@ValenceClient/admin/readRefusal';
import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import { AccountLibrariesPage } from './AccountLibrariesPage';

const notify = vi.hoisted(() => ({ failed: vi.fn(), worked: vi.fn() }));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceClient/admin/fetchLibraryAccess', () => ({
  fetchLibraryAccess: vi.fn(),
  setLibraryAccess: vi.fn(),
  setCeiling: vi.fn(),
}));

const FILMS: LibraryReach = {
  id: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  name: 'Films',
  mayView: true,
  maximumAge: null,
  allowsUnrated: false,
};

const SHOWS: LibraryReach = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Shows',
  mayView: false,
  maximumAge: null,
  allowsUnrated: false,
};

/**
 * Draws the page for Dan's account, with what it tells its caller standing in.
 *
 * @returns What it tells its caller.
 */
const draw = () => {
  const onChanged = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

  renderInAnAddress(<AccountLibrariesPage accountId="usr-1" name="Dan" onChanged={onChanged} />);

  return { onChanged };
};

beforeEach(() => {
  notify.failed.mockReset();
  vi.mocked(fetchLibraryAccess).mockReset().mockResolvedValue([FILMS, SHOWS]);
  vi.mocked(setLibraryAccess).mockReset().mockResolvedValue(null);
  vi.mocked(setCeiling).mockReset().mockResolvedValue(null);
});

describe('AccountLibrariesPage', () => {
  it('shows each library, and whether the account may see it', async () => {
    draw();

    expect(await screen.findByRole('switch', { name: 'Give Dan access to Films' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Give Dan access to Shows' })).not.toBeChecked();
  });

  it('takes a library away the moment its switch is turned off', async () => {
    const user = userEvent.setup();
    const { onChanged } = draw();

    await user.click(await screen.findByRole('switch', { name: 'Give Dan access to Films' }));

    expect(setLibraryAccess).toHaveBeenCalledWith('usr-1', FILMS.id, false);
    expect(setCeiling).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
  });

  it('gives a library back the moment its switch is turned on', async () => {
    const user = userEvent.setup();

    draw();

    await user.click(await screen.findByRole('switch', { name: 'Give Dan access to Shows' }));

    expect(setLibraryAccess).toHaveBeenCalledWith('usr-1', SHOWS.id, true);
  });

  it('shows the change at once, and holds the library still while the server is asked', async () => {
    let answer: (refusal: Refusal) => void = () => undefined;

    vi.mocked(setLibraryAccess).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const user = userEvent.setup();
    const { onChanged } = draw();

    await user.click(await screen.findByRole('switch', { name: 'Give Dan access to Films' }));

    const moved = screen.getByRole('switch', { name: 'Give Dan access to Films' });

    expect(moved).not.toBeChecked();
    expect(moved).toBeDisabled();
    expect(onChanged).not.toHaveBeenCalled();

    answer(null);

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
  });

  it('lets another library change while one is on its way', async () => {
    vi.mocked(setLibraryAccess).mockReturnValueOnce(new Promise(() => undefined));

    const user = userEvent.setup();

    draw();

    await user.click(await screen.findByRole('switch', { name: 'Give Dan access to Films' }));

    const shows = screen.getByRole('switch', { name: 'Give Dan access to Shows' });

    expect(shows).toBeEnabled();

    await user.click(shows);

    expect(setLibraryAccess).toHaveBeenLastCalledWith('usr-1', SHOWS.id, true);
  });

  it('says why, and puts the library back, where the server would not have the change', async () => {
    vi.mocked(setLibraryAccess).mockResolvedValue({
      message: 'That would leave the account with nothing to watch.',
    });

    const user = userEvent.setup();

    draw();

    await user.click(await screen.findByRole('switch', { name: 'Give Dan access to Films' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith(
        'That would leave the account with nothing to watch.',
      );
    });
    await waitFor(() => {
      expect(screen.getByRole('switch', { name: 'Give Dan access to Films' })).toBeEnabled();
    });
    expect(screen.getByRole('switch', { name: 'Give Dan access to Films' })).toBeChecked();
  });

  it('limits the age in that library alone', async () => {
    const user = userEvent.setup();

    draw();

    await user.click(
      await screen.findByRole('button', { name: /Age rating limit in Films for Dan/ }),
    );
    await user.click(await screen.findByRole('menuitemradio', { name: /Up to 12/ }));

    expect(setCeiling).toHaveBeenCalledWith('usr-1', FILMS.id, {
      maximumAge: 12,
      allowsUnrated: false,
    });
    expect(setLibraryAccess).not.toHaveBeenCalled();
  });

  it('lifts an age limit again', async () => {
    vi.mocked(fetchLibraryAccess).mockResolvedValue([{ ...FILMS, maximumAge: 12 }]);

    const user = userEvent.setup();

    draw();

    await user.click(
      await screen.findByRole('button', { name: /Age rating limit in Films for Dan/ }),
    );
    await user.click(await screen.findByRole('menuitemradio', { name: /No age limit/ }));

    expect(setCeiling).toHaveBeenCalledWith('usr-1', FILMS.id, null);
  });

  it('lets unrated titles through a limit without losing it', async () => {
    vi.mocked(fetchLibraryAccess).mockResolvedValue([{ ...FILMS, maximumAge: 15 }]);

    const user = userEvent.setup();

    draw();

    await user.click(
      await screen.findByRole('button', { name: /Allow unrated titles in Films for Dan/ }),
    );

    expect(setCeiling).toHaveBeenCalledWith('usr-1', FILMS.id, {
      maximumAge: 15,
      allowsUnrated: true,
    });
  });

  it('warns where the account has been left able to reach no library', async () => {
    vi.mocked(fetchLibraryAccess).mockResolvedValue([{ ...FILMS, mayView: false }, SHOWS]);

    draw();

    expect(await screen.findByText(/can’t access any library/)).toBeInTheDocument();
  });

  it('says nothing of the sort while the account can still reach one', async () => {
    draw();

    await screen.findByRole('switch', { name: 'Give Dan access to Films' });

    expect(screen.queryByText(/can’t access any library/)).not.toBeInTheDocument();
  });

  it('says a limit reaches every profile on the account while one is set', async () => {
    vi.mocked(fetchLibraryAccess).mockResolvedValue([{ ...FILMS, maximumAge: 12 }]);

    draw();

    expect(await screen.findByText(/including every profile on it/)).toBeInTheDocument();
  });

  it('says nothing of a limit while none is set', async () => {
    draw();

    await screen.findByRole('switch', { name: 'Give Dan access to Films' });

    expect(screen.queryByText(/including every profile on it/)).not.toBeInTheDocument();
  });

  it('copes with a server that has no libraries yet', async () => {
    vi.mocked(fetchLibraryAccess).mockResolvedValue([]);

    draw();

    expect(await screen.findByText('There are no libraries yet.')).toBeInTheDocument();
    expect(screen.queryByText(/can’t access any library/)).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountLibrariesPage.displayName).toBe('AccountLibrariesPage');
  });
});
