import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHookInACache } from '@ValenceClient/testing/renderHookInACache';
import { useMayFindSubtitles } from './useMayFindSubtitles';
import type { MyPermissions } from '@ValenceContracts/schemas/Permission';

const fetchMyPermissions = vi.fn<() => Promise<MyPermissions>>();

vi.mock('@ValenceClient/session/fetchMyPermissions', () => ({
  fetchMyPermissions: () => fetchMyPermissions(),
}));

beforeEach(() => {
  fetchMyPermissions.mockReset();
});

const ALLOWED: MyPermissions[] = [
  { permissions: ['media.subtitles'], isAdministrator: false },
  { permissions: ['media.override'], isAdministrator: false },
  { permissions: [], isAdministrator: true },
];

describe('useMayFindSubtitles', () => {
  it.each(ALLOWED)('offers it to %j', async (held) => {
    fetchMyPermissions.mockResolvedValue(held);

    const { result } = renderHookInACache(() => useMayFindSubtitles());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it('offers it to nobody else', async () => {
    fetchMyPermissions.mockResolvedValue({
      permissions: ['download.media'],
      isAdministrator: false,
    });

    const { result } = renderHookInACache(() => useMayFindSubtitles());

    await waitFor(() => {
      expect(fetchMyPermissions).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });
});
