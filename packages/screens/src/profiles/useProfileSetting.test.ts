import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";
import type { ProfileChange } from "@ValenceClient/profiles/ProfileChange";
import { useProfileSetting } from "@ValenceScreens/profiles/useProfileSetting";

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock("@ValenceLabs/core/components/Toast/failed", () => ({ failed: notify.failed }));
vi.mock("@ValenceClient/profiles/useProfileChange", () => ({ useProfileChange: vi.fn() }));

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

beforeEach(() => {
  notify.failed.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
});

describe("useProfileSetting", () => {
  it("sends the change it is given", () => {
    const { result } = renderHook(() => useProfileSetting());

    act(() => {
      result.current({ skipsIntros: true });
    });

    expect(change).toHaveBeenCalledWith({ skipsIntros: true });
  });

  it("tells whoever asked when the change was kept, and says nothing", async () => {
    const onKept = vi.fn<() => void>();
    const { result } = renderHook(() => useProfileSetting(onKept));

    act(() => {
      result.current({ prefersBestCopy: true });
    });

    await waitFor(() => {
      expect(onKept).toHaveBeenCalledTimes(1);
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it("says so where the change was not kept, and tells nobody it was", async () => {
    const onKept = vi.fn<() => void>();

    change.mockResolvedValue(false);

    const { result } = renderHook(() => useProfileSetting(onKept));

    act(() => {
      result.current({ prefersBestCopy: true });
    });

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith("Couldn’t save your changes.");
    });
    expect(onKept).not.toHaveBeenCalled();
  });

  it("keeps a change quietly where nobody asked to be told", async () => {
    const { result } = renderHook(() => useProfileSetting());

    act(() => {
      result.current({ showsSeasonalRows: false });
    });

    await waitFor(() => {
      expect(change).toHaveBeenCalledTimes(1);
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });
});
