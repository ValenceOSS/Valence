import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useBrowsingPresence } from './useBrowsingPresence';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { DiscordPresence } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const fetchProfiles = vi.fn<() => Promise<ViewerProfile[]>>();
const chosenProfileId = vi.fn<() => string | null>();

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({
  fetchProfileList: async () => ({
    profiles: await fetchProfiles(),
    chosenProfileId: chosenProfileId(),
  }),
}));

const KindSchema = z
  .object({ kind: z.string(), look: z.object({ logo: z.string() }).optional() })
  .nullable()
  .catch(null);

const seen: (string | null)[] = [];

const logos: (string | null)[] = [];

const heard = (event: Event) => {
  const said = event instanceof CustomEvent ? KindSchema.parse(event.detail) : null;

  seen.push(said === null ? null : said.kind);
  logos.push(said?.look?.logo ?? null);
};

const aProfile = (
  showsWhatIamWatching: boolean,
  discordPresence: DiscordPresence = DEFAULT_DISCORD_PRESENCE,
): ViewerProfile => ({
  id: 'profile-1',
  name: 'Marques',
  colour: '#8b5ce8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 3,
  showsWhatIamWatching,
  discordPresence,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
});

const draw = () => {
  const Showing = () => {
    useBrowsingPresence(true);

    return null;
  };

  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}
    >
      <Showing />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  seen.length = 0;
  logos.length = 0;
  fetchProfiles.mockReset().mockResolvedValue([aProfile(true)]);
  chosenProfileId.mockReset().mockReturnValue('profile-1');
  document.documentElement.dataset['valenceDesktop'] = 'true';
  document.addEventListener('valence:now-watching', heard);
});

afterEach(() => {
  document.removeEventListener('valence:now-watching', heard);
  delete document.documentElement.dataset['valenceDesktop'];
});

describe('useBrowsingPresence', () => {
  it('says somebody has Valence open, so a status stands between the things they watch', async () => {
    draw();

    await waitFor(() => {
      expect(seen).toContain('browsing');
    });
  });

  it('says nothing where the profile never asked to be shown', async () => {
    fetchProfiles.mockResolvedValue([aProfile(false)]);

    draw();

    await waitFor(() => {
      expect(seen.length).toBeGreaterThan(0);
    });

    expect(seen).not.toContain('browsing');
  });

  it('says nothing between things where the profile turned browsing off', async () => {
    fetchProfiles.mockResolvedValue([
      aProfile(true, { ...DEFAULT_DISCORD_PRESENCE, showsBrowsing: false }),
    ]);

    draw();

    await waitFor(() => {
      expect(seen.length).toBeGreaterThan(0);
    });

    expect(seen).not.toContain('browsing');
  });

  it('sends how the profile wants the status to look along with it', async () => {
    fetchProfiles.mockResolvedValue([
      aProfile(true, { ...DEFAULT_DISCORD_PRESENCE, logo: 'dark' }),
    ]);

    draw();

    await waitFor(() => {
      expect(logos).toContain('dark');
    });
  });

  it('says nothing in a browser, which has no window to say it to', async () => {
    delete document.documentElement.dataset['valenceDesktop'];

    draw();

    await waitFor(() => {
      expect(seen.length).toBeGreaterThan(0);
    });

    expect(seen).not.toContain('browsing');
  });

  it('takes the status down on the way out, so a closed client is not left watching', async () => {
    const { unmount } = draw();

    await waitFor(() => {
      expect(seen).toContain('browsing');
    });

    unmount();

    expect(seen.at(-1)).toBeNull();
  });
});
