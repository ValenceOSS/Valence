import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { fetchMediaRequests } from '@ValenceClient/requests/fetchMediaRequests';
import { fetchEveryone } from '@ValenceClient/profiles/fetchEveryone';
import { ARequestsList } from './ARequestsList';

jest.mock('@ValenceClient/requests/fetchMediaRequests');

jest.mock('@ValenceClient/profiles/fetchEveryone', () => ({
  ...jest.requireActual<object>('@ValenceClient/profiles/fetchEveryone'),
  fetchEveryone: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchEveryone).mockResolvedValue([]);
});

describe('ARequestsList', () => {
  it('lists what was asked for', async () => {
    jest.mocked(fetchMediaRequests).mockResolvedValue([aMediaRequest({ title: 'Dune' })]);

    const drawn = await render(<ARequestsList onAsk={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Dune')).toBeTruthy();
  });

  it('draws a page at a time, with a way to show more', async () => {
    jest
      .mocked(fetchMediaRequests)
      .mockResolvedValue(
        Array.from({ length: 31 }, (_, at) =>
          aMediaRequest({ id: `request-${at.toString()}`, title: `Film ${at.toString()}` }),
        ),
      );

    const drawn = await render(<ARequestsList onAsk={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Film 0')).toBeTruthy();
    expect(drawn.queryByText('Film 30')).toBeNull();

    await userEvent.press(drawn.getByText('Show more'));

    expect(drawn.getByText('Film 30')).toBeTruthy();
  });

  it('says so where nothing has been asked for', async () => {
    jest.mocked(fetchMediaRequests).mockResolvedValue([]);

    const drawn = await render(<ARequestsList onAsk={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('You haven’t requested anything yet.')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ARequestsList.displayName).toBe('ARequestsList');
  });
});
