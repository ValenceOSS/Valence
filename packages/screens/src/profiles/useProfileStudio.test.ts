import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAIN_LOOK } from '@ValenceContracts/schemas/ProfileLook';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import { useKeepFace } from '@ValenceScreens/profiles/useKeepFace';
import { useProfileStudio } from '@ValenceScreens/profiles/useProfileStudio';

const notify = vi.hoisted(() => ({ failed: vi.fn(), say: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceLabs/core/components/Toast/say', () => ({ say: notify.say }));
vi.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: vi.fn() }));
vi.mock('@ValenceScreens/profiles/useKeepFace', () => ({ useKeepFace: vi.fn() }));

const PROFILE = aViewerProfile({ name: 'Marques' });

const DRESSED = { ...PLAIN_LOOK, theme: { from: '#e8503a', to: '#3ac2e8' } };

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

beforeEach(() => {
  notify.failed.mockReset();
  notify.say.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(useKeepFace).mockReset().mockReturnValue(vi.fn());
});

describe('useProfileStudio', () => {
  it('starts dressing up from the look that is kept, with nothing changed yet', () => {
    const { result } = renderHook(() => useProfileStudio(PROFILE, vi.fn()));

    act(() => {
      result.current.customise();
    });

    expect(result.current.draft).toEqual({ look: PROFILE.look ?? PLAIN_LOOK, face: null });
    expect(result.current.isChanged).toBe(false);
  });

  it('keeps a changed look and says so', async () => {
    const onSaved = vi.fn<() => void>();
    const { result } = renderHook(() => useProfileStudio(PROFILE, onSaved));

    act(() => {
      result.current.setDraft({ look: DRESSED, face: null });
    });

    expect(result.current.isChanged).toBe(true);

    await act(async () => {
      await result.current.save();
    });

    expect(change).toHaveBeenCalledWith({ look: DRESSED });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('says when the look was not kept', async () => {
    change.mockResolvedValue(false);
    const onSaved = vi.fn<() => void>();
    const { result } = renderHook(() => useProfileStudio(PROFILE, onSaved));

    act(() => {
      result.current.setDraft({ look: DRESSED, face: null });
    });

    await act(async () => {
      await result.current.save();
    });

    expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
