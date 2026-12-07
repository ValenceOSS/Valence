import { render } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { fetchMediaRequests } from '@ValenceClient/requests/fetchMediaRequests';
import { fetchEveryone } from '@ValenceClient/profiles/fetchEveryone';
import { TheRequests } from './TheRequests';

jest.mock('@ValenceClient/requests/fetchMediaRequests');

jest.mock('@ValenceClient/profiles/fetchEveryone', () => ({
  ...jest.requireActual<object>('@ValenceClient/profiles/fetchEveryone'),
  fetchEveryone: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchEveryone).mockResolvedValue([]);
});

describe('TheRequests', () => {
  it('names the page and lists what was asked for', async () => {
    jest.mocked(fetchMediaRequests).mockResolvedValue([aMediaRequest({ title: 'Dune' })]);

    const drawn = await render(<TheRequests onAsk={jest.fn()} onBack={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getAllByText('Requests').length).toBeGreaterThan(0);
    expect(await drawn.findByText('Dune')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheRequests.displayName).toBe('TheRequests');
  });
});
