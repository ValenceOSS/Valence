import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useLibrariesByOrigin } from './useLibrariesByOrigin';

vi.mock('@ValenceClient/linking/useOriginOf', () => ({
  useOriginOf: () => (libraryId: string) =>
    libraryId.startsWith('their') ? { id: 'friend', name: 'Friend’s server' } : null,
}));
vi.mock('@ValenceScreens/linking/useCardOrigin', () => ({
  useCardOrigin: () => () => ({}),
}));

describe('useLibrariesByOrigin', () => {
  it('gathers libraries by the server each comes from, this server first', () => {
    const groupsOf = renderHook(() => useLibrariesByOrigin()).result.current;

    expect(
      groupsOf([
        { id: 'their-anime' },
        { id: 'films' },
        { id: 'their-films' },
        { id: 'shows' },
      ]).map((group) => [group.name, group.libraries.map((one) => one.id)]),
    ).toEqual([
      ['This server', ['films', 'shows']],
      ['Friend’s server', ['their-anime', 'their-films']],
    ]);
  });
});
