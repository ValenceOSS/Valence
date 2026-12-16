import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileTitles } from '@ValenceClient/profiles/fetchProfileTitles';
import { fetchItemsAcross, fetchLibraries } from '@ValenceClient/library/fetchLibrary';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aMediaSummary } from '@ValenceClient/testing/aMediaSummary';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { say } from '@ValenceI18n/say';
import { notify } from '@ValenceUI/notify';
import type * as Notify from '@ValenceUI/notify';
import type * as FetchLibrary from '@ValenceClient/library/fetchLibrary';
import { ProfileTitles } from './ProfileTitles';
import type { ProfileTitlesProps } from './ProfileTitles.types';

vi.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: vi.fn() }));

vi.mock('@ValenceClient/profiles/fetchProfileTitles', () => ({ fetchProfileTitles: vi.fn() }));

vi.mock('@ValenceClient/library/fetchLibrary', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchLibrary>()),
  fetchLibraries: vi.fn(),
  fetchItemsAcross: vi.fn(),
}));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn() } };
});

const changed = vi.mocked(changeProfiles);

const held = vi.mocked(fetchProfileTitles);

const found = vi.mocked(fetchItemsAcross);

const KID = aViewerProfile({
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Kid',
  isOwner: false,
});

const FILMS = aLibrary({ id: '00000000-0000-4000-8000-0000000000a1', kind: 'movies' });

const MUSIC = aLibrary({
  id: '00000000-0000-4000-8000-0000000000a2',
  name: 'Music',
  kind: 'music',
});

const FILM = aMediaSummary({ id: '00000000-0000-4000-8000-0000000000f1', title: 'Arrival' });

const SERIES_ID = '00000000-0000-4000-8000-0000000000c1';

const EPISODE = aMediaSummary({
  id: '00000000-0000-4000-8000-0000000000e1',
  title: 'Pilot',
  seriesId: SERIES_ID,
  seriesTitle: 'A crime drama',
});

const BLOCKED_FILM = {
  kind: 'item',
  subjectId: FILM.id,
  title: 'Arrival',
  effect: 'deny',
  artworkMediaId: FILM.id,
} as const;

const ALLOWED_SERIES = {
  kind: 'series',
  subjectId: SERIES_ID,
  title: 'A crime drama',
  effect: 'allow',
  artworkMediaId: EPISODE.id,
} as const;

const draw = (change: Partial<ProfileTitlesProps> = {}) => {
  renderInAnAddress(<ProfileTitles profile={KID} effect="deny" {...change} />);

  return userEvent.setup();
};

const search = async (actor: ReturnType<typeof userEvent.setup>, text: string) => {
  await actor.type(await screen.findByRole('searchbox', { name: say('common.findATitle') }), text);
};

beforeEach(() => {
  changed.mockReset().mockResolvedValue(null);
  held.mockReset().mockResolvedValue([]);
  vi.mocked(fetchLibraries).mockReset().mockResolvedValue([FILMS, MUSIC]);
  found.mockReset().mockResolvedValue({ items: [FILM, EPISODE], total: 2 });
  vi.mocked(notify.failed).mockReset();
});

describe('ProfileTitles', () => {
  it('lists only the blocked titles on the page of what is blocked, each with its poster', async () => {
    held.mockResolvedValue([BLOCKED_FILM, ALLOWED_SERIES]);

    draw({ effect: 'deny' });

    const list = await screen.findByRole('list', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Arrival');
    expect(within(list).queryByText('A crime drama')).not.toBeInTheDocument();
    expect(within(list).getByRole('presentation')).toHaveAttribute(
      'src',
      artworkUrl(FILM.id, 'poster', { isOfTitle: false, size: 'small' }),
    );
  });

  it('lists only the allowed titles on the page of what is allowed, a series as the whole of it', async () => {
    held.mockResolvedValue([BLOCKED_FILM, ALLOWED_SERIES]);

    draw({ effect: 'allow' });

    const list = await screen.findByRole('list', {
      name: say('phone.theAccount.parentalControls.allowedTitles'),
    });
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('A crime drama');
    expect(items[0]).toHaveTextContent(say('common.wholeSeries'));
    expect(within(list).getByRole('presentation')).toHaveAttribute(
      'src',
      artworkUrl(EPISODE.id, 'poster', { isOfTitle: true, size: 'small' }),
    );
  });

  it('draws an empty poster where a title has no artwork', async () => {
    held.mockResolvedValue([{ ...BLOCKED_FILM, artworkMediaId: null }]);

    draw({ effect: 'deny' });

    const list = await screen.findByRole('list', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });

    expect(within(list).queryByRole('presentation')).not.toBeInTheDocument();
  });

  it('says nothing is blocked for the profile where nothing is', async () => {
    held.mockResolvedValue([ALLOWED_SERIES]);

    draw({ effect: 'deny' });

    expect(
      await screen.findByText(
        say('phone.theAccount.parentalControls.nothingIsBlockedForName', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
  });

  it('says nothing is allowed for the profile where nothing is', async () => {
    held.mockResolvedValue([BLOCKED_FILM]);

    draw({ effect: 'allow' });

    expect(
      await screen.findByText(
        say('phone.theAccount.parentalControls.nothingIsAllowedForName', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
  });

  it('puts the search first, above the titles', async () => {
    held.mockResolvedValue([BLOCKED_FILM]);

    draw({ effect: 'deny' });

    const list = await screen.findByRole('list', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });
    const searchbox = screen.getByRole('searchbox', { name: say('common.findATitle') });

    expect(searchbox.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('takes a title off', async () => {
    held.mockResolvedValue([{ ...ALLOWED_SERIES, effect: 'deny' }]);

    const actor = draw({ effect: 'deny' });

    await actor.click(
      await screen.findByRole('button', {
        name: say('common.forgetName', { name: 'A crime drama' }),
      }),
    );

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/titles/series/${SERIES_ID}`,
        method: 'DELETE',
      });
    });
  });

  it('finds a film and offers only to block it, clearing the search once blocked', async () => {
    const actor = draw({ effect: 'deny' });

    await search(actor, 'arr');

    const results = await screen.findByRole('list', { name: say('common.findATitle') });

    expect(
      within(results).queryByRole('button', {
        name: say('screens.householdProfiles.allowTitle', { title: 'Arrival' }),
      }),
    ).not.toBeInTheDocument();

    await actor.click(
      within(results).getByRole('button', {
        name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'Arrival' }),
      }),
    );

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/titles`,
        method: 'PUT',
        body: { kind: 'item', subjectId: FILM.id, effect: 'deny' },
      });
    });
    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: say('common.findATitle') })).toHaveValue('');
    });
  });

  it('finds a show’s episode and offers only to allow the whole series', async () => {
    const actor = draw({ effect: 'allow' });

    await search(actor, 'crime');

    const results = await screen.findByRole('list', { name: say('common.findATitle') });

    expect(within(results).getByText('A crime drama')).toBeInTheDocument();
    expect(within(results).queryByText('Pilot')).not.toBeInTheDocument();
    expect(
      within(results).queryByRole('button', {
        name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'A crime drama' }),
      }),
    ).not.toBeInTheDocument();

    await actor.click(
      within(results).getByRole('button', {
        name: say('screens.householdProfiles.allowTitle', { title: 'A crime drama' }),
      }),
    );

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/titles`,
        method: 'PUT',
        body: { kind: 'series', subjectId: SERIES_ID, effect: 'allow' },
      });
    });
  });

  it('leaves out of the search what is already blocked or allowed', async () => {
    held.mockResolvedValue([ALLOWED_SERIES]);

    const actor = draw({ effect: 'deny' });

    await search(actor, 'a');

    const results = await screen.findByRole('list', { name: say('common.findATitle') });

    expect(within(results).getByText('Arrival')).toBeInTheDocument();
    expect(within(results).queryByText('A crime drama')).not.toBeInTheDocument();
  });

  it('says each found title’s age rating and year, or that it has no rating', async () => {
    found.mockResolvedValue({
      items: [
        { ...FILM, certification: '12A', year: 2016 },
        aMediaSummary({
          id: '00000000-0000-4000-8000-0000000000f2',
          title: 'Arrival again',
          certification: null,
          year: null,
        }),
      ],
      total: 2,
    });

    const actor = draw();

    await search(actor, 'Arr');

    const list = await screen.findByRole('list', { name: say('common.findATitle') });

    expect(
      within(list).getByText(`${say('core.ageRating.rated', { rating: '12A' })} · 2016`),
    ).toBeInTheDocument();
    expect(
      within(list).getByText(say('screens.adminArea.contentRatingField.noRating')),
    ).toBeInTheDocument();
  });

  it('searches only the libraries of films and shows', async () => {
    const actor = draw();

    await search(actor, 'arr');
    await screen.findByRole('button', {
      name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'Arrival' }),
    });

    expect(found).toHaveBeenCalledWith(
      [FILMS.id],
      expect.objectContaining({ search: 'arr' }),
      false,
    );
  });

  it('says so where nothing matches', async () => {
    found.mockResolvedValue({ items: [], total: 0 });

    const actor = draw();

    await search(actor, 'zzz');

    expect(await screen.findByText(say('common.nothingMatchesThat'))).toBeInTheDocument();
  });

  it('says why a title could not be blocked, and keeps the search', async () => {
    changed.mockResolvedValue('That title is not in a library.');

    const actor = draw();

    await search(actor, 'arr');
    await actor.click(
      await screen.findByRole('button', {
        name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'Arrival' }),
      }),
    );

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That title is not in a library.');
    });
    expect(screen.getByRole('searchbox', { name: say('common.findATitle') })).toHaveValue('arr');
  });

  it('hands each change over before making it', async () => {
    held.mockResolvedValue([BLOCKED_FILM]);

    const onChanging = vi.fn<(then: () => void) => void>();
    const actor = draw({ effect: 'deny', onChanging });

    await actor.click(
      await screen.findByRole('button', { name: say('common.forgetName', { name: 'Arrival' }) }),
    );

    expect(onChanging).toHaveBeenCalledTimes(1);
    expect(changed).not.toHaveBeenCalled();

    await act(async () => {
      onChanging.mock.calls[0]?.[0]();
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/titles/item/${FILM.id}`,
        method: 'DELETE',
      });
    });
  });

  it('reads and changes another account’s profile for an administrator', async () => {
    held.mockResolvedValue([{ ...BLOCKED_FILM, effect: 'allow' }]);

    const actor = draw({ effect: 'allow', accountId: 'account-7' });

    await actor.click(
      await screen.findByRole('button', { name: say('common.forgetName', { name: 'Arrival' }) }),
    );

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/titles/item/${FILM.id}`,
        method: 'DELETE',
        accountId: 'account-7',
      });
    });
    expect(held).toHaveBeenCalledWith(KID.id, 'account-7');
  });

  it('says so where the titles could not be read', async () => {
    held.mockRejectedValue(new Error('offline'));

    draw();

    expect(
      await screen.findByText(
        say('screens.householdProfiles.namesTitlesCouldNotBeRead', { name: 'Kid' }),
        { exact: false },
      ),
    ).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfileTitles.displayName).toBe('ProfileTitles');
  });
});
