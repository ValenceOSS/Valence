import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { AccountGlow } from './AccountGlow';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileList = { profiles: ViewerProfile[]; chosenProfileId: string | null };

const fetchProfileList = vi.hoisted(() => vi.fn<() => Promise<ProfileList>>());

const isDark = vi.hoisted(() => vi.fn(() => true));

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList }));

vi.mock('@ValenceScreens/library/useIsDarkPage', () => ({ useIsDarkPage: isDark }));

const PROFILE = aViewerProfile({ colour: '#8b5cf6' });

/**
 * The layer the colour falls from, once the profile is known.
 *
 * @returns Its style.
 */
const theColourLayer = async () =>
  (await screen.findByTestId('account-glow')).firstElementChild?.getAttribute('style') ?? '';

beforeEach(() => {
  isDark.mockReturnValue(true);
  fetchProfileList
    .mockReset()
    .mockResolvedValue({ profiles: [PROFILE], chosenProfileId: PROFILE.id });
});

describe('AccountGlow', () => {
  it('lights the list in the colour the profile chose, strongly on a dark page', async () => {
    render(<AccountGlow />, { wrapper: CacheScope });

    const style = await theColourLayer();

    expect(style).toContain('rgb(139, 92, 246) 95%');
    expect(style).not.toContain('rgb(139, 92, 246) 60%');
  });

  it('lights it more softly on a light page', async () => {
    isDark.mockReturnValue(false);

    render(<AccountGlow />, { wrapper: CacheScope });

    expect(await theColourLayer()).toContain('rgb(139, 92, 246) 60%');
  });

  it('draws nothing until it knows who is watching', () => {
    fetchProfileList.mockReturnValue(new Promise(() => undefined));

    render(<AccountGlow />, { wrapper: CacheScope });

    expect(screen.queryByTestId('account-glow')).not.toBeInTheDocument();
  });

  it('is hidden from screen readers, being only light', async () => {
    render(<AccountGlow />, { wrapper: CacheScope });

    expect(await screen.findByTestId('account-glow')).toHaveAttribute('aria-hidden', 'true');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountGlow.displayName).toBe('AccountGlow');
  });
});
