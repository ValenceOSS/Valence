import { render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { saveProfile } from '@ValenceClient/profiles/fetchProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { SkipIntrosChoice } from '@ValenceTv/screens/Account/components/SkipIntrosChoice/SkipIntrosChoice';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/profiles/fetchProfiles', () => ({ saveProfile: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({
  fetchProfileList: jest.fn(() => new Promise(() => undefined)),
}));

/**
 * Draws the choice for a profile, in a cache that already holds it as the one watching.
 *
 * @param profile - The profile watching.
 * @returns What was drawn, and the cache.
 */
const drawFor = async (profile: ViewerProfile) => {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  cache.setQueryData(profileQueries.watching().queryKey, profile);

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <SkipIntrosChoice />
    </QueryClientProvider>,
  );

  return { drawn, cache };
};

beforeEach(() => {
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(saveProfile).mockReset().mockResolvedValue(true);
});

describe('SkipIntrosChoice', () => {
  it('says the profile watches intros until it chooses otherwise', async () => {
    const { drawn } = await drawFor(aViewerProfile({ skipsIntros: false }));

    expect(drawn.getByText('Skip intros automatically')).toBeTruthy();
    expect(drawn.getByText('Off')).toBeTruthy();
  });

  it('saves skipping intros for the profile watching, and says it is on', async () => {
    const profile = aViewerProfile({ skipsIntros: false });
    const { drawn, cache } = await drawFor(profile);

    await userEvent.press(drawn.getByText('Skip intros automatically'));

    expect(saveProfile).toHaveBeenCalledWith(
      profile.id,
      profile.name,
      profile.colour,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      true,
    );
    await waitFor(() => {
      expect(drawn.getByText('On')).toBeTruthy();
    });
    expect(cache.getQueryData(profileQueries.watching().queryKey)?.skipsIntros).toBe(true);
  });

  it('keeps the choice as it was where the server would not save it', async () => {
    jest.mocked(saveProfile).mockResolvedValue(false);
    const { drawn } = await drawFor(aViewerProfile({ skipsIntros: true }));

    await userEvent.press(drawn.getByText('Skip intros automatically'));

    expect(drawn.getByText('On')).toBeTruthy();
  });

  it('offers nothing on a server too old to keep the choice', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    const { drawn } = await drawFor(aViewerProfile());

    expect(drawn.toJSON()).toBeNull();
  });
});
