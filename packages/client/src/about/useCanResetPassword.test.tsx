import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { About } from "@ValenceContracts/schemas/About";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { useCanResetPassword } from "@ValenceClient/about/useCanResetPassword";

const fetchServerBuildInfo = vi.fn<() => Promise<About>>();

vi.mock("@ValenceClient/about/fetchServerBuildInfo", () => ({
  fetchServerBuildInfo: () => fetchServerBuildInfo(),
}));

beforeEach(() => {
  fetchServerBuildInfo.mockReset();
});

describe("useCanResetPassword", () => {
  it("is false where the server says it cannot email a reset link", async () => {
    fetchServerBuildInfo.mockResolvedValue({ features: [], canResetPassword: false });

    const { result } = renderHook(() => useCanResetPassword(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });

  it("is true where the server says it can, or is too old to say", async () => {
    fetchServerBuildInfo.mockResolvedValueOnce({ features: [], canResetPassword: true });

    const said = renderHook(() => useCanResetPassword(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(fetchServerBuildInfo).toHaveBeenCalled();
    });
    expect(said.result.current).toBe(true);

    fetchServerBuildInfo.mockResolvedValueOnce({ features: [] });

    const older = renderHook(() => useCanResetPassword(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(fetchServerBuildInfo).toHaveBeenCalledTimes(2);
    });
    expect(older.result.current).toBe(true);
  });
});
