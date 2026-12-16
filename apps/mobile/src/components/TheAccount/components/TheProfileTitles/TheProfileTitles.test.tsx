import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aMediaSummary } from '@ValenceClient/testing/aMediaSummary';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { fetchProfileTitles } from '@ValenceClient/profiles/fetchProfileTitles';
import { fetchItemsAcross, fetchLibraries } from '@ValenceClient/library/fetchLibrary';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { say } from '@ValenceI18n/say';
import { TheProfileTitles } from './TheProfileTitles';

jest.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfileTitles', () => ({
  fetchProfileTitles: jest.fn(),
}));

jest.mock('@ValenceClient/library/fetchLibrary', () => ({
  ...jest.requireActual<object>('@ValenceClient/library/fetchLibrary'),
  fetchLibraries: jest.fn(),
  fetchItemsAcross: jest.fn(),
}));

jest.mock('@ValenceMobile/components/ARemotePicture/ARemotePicture', () => ({
  ARemotePicture: jest.fn(() => null),
}));

const OWNER = aProfile({ hasPin: true });

const KID = aProfile({ id: '00000000-0000-4000-8000-000000000003', name: 'Mia', isOwner: false });

const FILMS = aLibrary({ id: '00000000-0000-4000-8000-0000000000a1', kind: 'movies' });

const MUSIC = aLibrary({ id: '00000000-0000-4000-8000-0000000000a2', kind: 'music' });

const FILM = aMediaSummary({
  id: '00000000-0000-4000-8000-0000000000f1',
  title: 'Arrival',
  certification: 'PG-13',
});

const SERIES_ID = '00000000-0000-4000-8000-0000000000c1';

const EPISODE = aMediaSummary({
  id: '00000000-0000-4000-8000-0000000000e1',
  title: 'Pilot',
  year: 2019,
  seriesId: SERIES_ID,
  seriesTitle: 'A crime drama',
});

const FIND = say('common.findATitle');

beforeEach(() => {
  jest.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  jest
    .mocked(fetchProfileList)
    .mockReset()
    .mockResolvedValue({ profiles: [OWNER, KID], chosenProfileId: OWNER.id });
  jest.mocked(fetchProfileTitles).mockReset().mockResolvedValue([]);
  jest.mocked(fetchLibraries).mockReset().mockResolvedValue([FILMS, MUSIC]);
  jest
    .mocked(fetchItemsAcross)
    .mockReset()
    .mockResolvedValue({ items: [FILM, EPISODE], total: 2 });
});

describe('TheProfileTitles', () => {
  it('lists only what is blocked on the page of what is blocked', async () => {
    jest.mocked(fetchProfileTitles).mockResolvedValue([
      { kind: 'item', subjectId: FILM.id, title: 'Arrival', effect: 'deny', artworkMediaId: null },
      {
        kind: 'series',
        subjectId: SERIES_ID,
        title: 'A crime drama',
        effect: 'allow',
        artworkMediaId: EPISODE.id,
      },
    ]);

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText('Arrival')).toBeTruthy();
    expect(drawn.queryByText('A crime drama')).toBeNull();
  });

  it('lists only what is allowed on its page, saying a series is whole', async () => {
    jest.mocked(fetchProfileTitles).mockResolvedValue([
      { kind: 'item', subjectId: FILM.id, title: 'Arrival', effect: 'deny', artworkMediaId: null },
      {
        kind: 'series',
        subjectId: SERIES_ID,
        title: 'A crime drama',
        effect: 'allow',
        artworkMediaId: EPISODE.id,
      },
    ]);

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="allow" />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText('A crime drama')).toBeTruthy();
    expect(drawn.getByText(say('common.wholeSeries'))).toBeTruthy();
    expect(drawn.queryByText('Arrival')).toBeNull();
  });

  it('says nothing is blocked yet', async () => {
    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    expect(
      await drawn.findByText(
        say('phone.theAccount.parentalControls.nothingIsBlockedForName', { name: 'Mia' }),
      ),
    ).toBeTruthy();
  });

  it('says nothing is allowed yet', async () => {
    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="allow" />, {
      wrapper: CacheScope,
    });

    expect(
      await drawn.findByText(
        say('phone.theAccount.parentalControls.nothingIsAllowedForName', { name: 'Mia' }),
      ),
    ).toBeTruthy();
  });

  it('says the titles could not be read', async () => {
    jest.mocked(fetchProfileTitles).mockRejectedValue(new Error('No.'));

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    expect(
      await drawn.findByText(
        say('screens.householdProfiles.namesTitlesCouldNotBeRead', { name: 'Mia' }),
      ),
    ).toBeTruthy();
  });

  it('takes a title off', async () => {
    jest.mocked(fetchProfileTitles).mockResolvedValue([
      {
        kind: 'series',
        subjectId: SERIES_ID,
        title: 'A crime drama',
        effect: 'deny',
        artworkMediaId: null,
      },
    ]);

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    await fireEvent(
      await drawn.findByLabelText(say('common.forgetName', { name: 'A crime drama' })),
      'accessibilityAction',
      { nativeEvent: { actionName: 'remove' } },
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${KID.id}/titles/series/${SERIES_ID}`,
        method: 'DELETE',
      });
    });
  });

  it('finds films and shows, a show taken whole, with each one’s rating and year', async () => {
    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(drawn.getByLabelText(FIND), 'ar');

    expect(
      await drawn.findByRole('button', {
        name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'Arrival' }),
      }),
    ).toBeTruthy();
    expect(
      drawn.getByText(
        [say('core.ageRating.rated', { rating: 'PG-13' }), `${FILM.year ?? ''}`].join(' · '),
      ),
    ).toBeTruthy();
    expect(
      drawn.getByText(
        [
          say('common.wholeSeries'),
          say('screens.adminArea.contentRatingField.noRating'),
          '2019',
        ].join(' · '),
      ),
    ).toBeTruthy();
    expect(fetchItemsAcross).toHaveBeenCalledWith(
      [FILMS.id],
      expect.objectContaining({ search: 'ar' }),
      false,
    );
  });

  it('blocks a title found, and clears the search', async () => {
    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(drawn.getByLabelText(FIND), 'ar');
    await userEvent.press(
      await drawn.findByRole('button', {
        name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'A crime drama' }),
      }),
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${KID.id}/titles`,
        method: 'PUT',
        body: { kind: 'series', subjectId: SERIES_ID, effect: 'deny' },
      });
    });
    await waitFor(() => {
      expect(drawn.getByLabelText(FIND)).toHaveDisplayValue('');
    });
  });

  it('allows a title found on the page of what is allowed', async () => {
    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="allow" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(drawn.getByLabelText(FIND), 'ar');
    await userEvent.press(
      await drawn.findByRole('button', {
        name: say('screens.householdProfiles.allowTitle', { title: 'Arrival' }),
      }),
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${KID.id}/titles`,
        method: 'PUT',
        body: { kind: 'item', subjectId: FILM.id, effect: 'allow' },
      });
    });
  });

  it('leaves out what is already blocked or allowed', async () => {
    jest.mocked(fetchProfileTitles).mockResolvedValue([
      {
        kind: 'item',
        subjectId: FILM.id,
        title: 'Arrival',
        effect: 'deny',
        artworkMediaId: null,
      },
    ]);

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="allow" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(drawn.getByLabelText(FIND), 'ar');

    expect(
      await drawn.findByRole('button', {
        name: say('screens.householdProfiles.allowTitle', { title: 'A crime drama' }),
      }),
    ).toBeTruthy();
    expect(
      drawn.queryByRole('button', {
        name: say('screens.householdProfiles.allowTitle', { title: 'Arrival' }),
      }),
    ).toBeNull();
  });

  it('says nothing matches', async () => {
    jest.mocked(fetchItemsAcross).mockResolvedValue({ items: [], total: 0 });

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(drawn.getByLabelText(FIND), 'zz');

    expect(await drawn.findByText(say('common.nothingMatchesThat'))).toBeTruthy();
  });

  it('says why a title was refused, and keeps the search', async () => {
    jest.mocked(changeProfiles).mockResolvedValue('That title is gone.');

    const drawn = await render(<TheProfileTitles profileId={KID.id} effect="deny" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(drawn.getByLabelText(FIND), 'ar');
    await userEvent.press(
      await drawn.findByRole('button', {
        name: say('screens.adminArea.linkedServersPanel.blockName', { name: 'Arrival' }),
      }),
    );

    expect(await drawn.findByText('That title is gone.')).toBeTruthy();
    expect(drawn.getByLabelText(FIND)).toHaveDisplayValue('ar');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheProfileTitles.displayName).toBe('TheProfileTitles');
  });
});
